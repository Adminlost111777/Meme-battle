package com.example.memegame

import com.example.memegame.game.Phase
import com.example.memegame.game.Snapshot
import com.example.memegame.net.ClientSession
import com.example.memegame.net.HostSession
import com.example.memegame.net.RoomCode
import com.example.memegame.net.Session
import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Test

class NetTest {
    private fun msg(t: String, vararg kv: Pair<String, Any>) =
        JSONObject().put("t", t).also { o -> kv.forEach { o.put(it.first, it.second) } }

    @Test fun roomCodesRoundTrip() {
        for (ip in listOf("192.168.1.7", "192.168.255.255", "10.0.2.2", "172.20.10.1")) {
            assertEquals(ip, RoomCode.decode(RoomCode.encode(ip).lowercase()))
        }
        assertEquals(4, RoomCode.encode("192.168.43.1").length)
        assertEquals("10.0.2.2", RoomCode.decode("10.0.2.2"))
        assertNull(RoomCode.decode("nope!"))
        assertNull(RoomCode.decode("9999"))
    }

    private fun Session.await(what: String, ok: (Snapshot) -> Boolean): Snapshot {
        repeat(600) {
            state.value?.let { if (ok(it)) return it }
            Thread.sleep(50)
        }
        error("Timed out waiting for $what; last=${state.value} ended=${ended.value}")
    }

    @Test fun threePhonesPlayAMatchOverRealSockets() {
        val host = HostSession("host-token", "Host", "tung", port = 0)
        val c1 = ClientSession("127.0.0.1", "token-one", "Asha 🔥", "sheru", host.port)
        val c2 = ClientSession("127.0.0.1", "token-two", "Ravi", "chai", host.port)
        try {
            val sessions = listOf(host, c1, c2)
            host.await("lobby") { it.players.size == 3 }
            assertNotNull(c1.await("name") { it.players.size == 3 }.players.firstOrNull { it.name == "Asha 🔥" })
            host.send(msg("start"))
            sessions.forEach { s ->
                val snap = s.await("attack") { it.phase == Phase.ATTACK }
                if (snap.isFighter) s.send(msg("move", "text" to snap.hand.first()))
            }
            val target = host.await("clash") { it.phase == Phase.CLASH }.a
            sessions.forEach { s ->
                val snap = s.await("vote") { it.phase == Phase.VOTE }
                if (!snap.isFighter) s.send(msg("vote", "id" to target))
            }
            sessions.forEach { s -> assertEquals(target, s.await("result") { it.phase == Phase.RESULT }.winner) }
            host.close()
            repeat(100) { if (c1.ended.value == null) Thread.sleep(50) }
            assertEquals("The host ended the game.", c1.ended.value)
        } finally {
            listOf(host, c1, c2).forEach { it.close() }
        }
    }
}
