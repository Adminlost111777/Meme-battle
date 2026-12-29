package com.example.memegame

import com.example.memegame.game.GameEngine
import com.example.memegame.game.Phase
import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import kotlin.random.Random

class GameTest {
    private var now = 1_000L
    private fun engine(seed: Int = 1) = GameEngine(Random(seed)) { now }
    private fun msg(t: String, vararg kv: Pair<String, Any>) =
        JSONObject().put("t", t).also { o -> kv.forEach { o.put(it.first, it.second) } }

    private fun GameEngine.runUntil(phase: Phase) {
        repeat(5_000) {
            if (snapshotFor(1).phase == phase) return
            now += 50
            tick()
        }
        error("Never reached $phase")
    }

    private fun humans(n: Int) = engine().also { e -> repeat(n) { e.join("token-$it", "P$it", "sheru") } }

    @Test fun needsThreePlayers() {
        val e = humans(2)
        e.handle(1, msg("start"))
        assertEquals(Phase.LOBBY, e.snapshotFor(1).phase)
        e.handle(1, msg("addBot"))
        e.handle(1, msg("start"))
        assertEquals(Phase.INTRO, e.snapshotFor(1).phase)
    }

    @Test fun onlyHostCanStart() {
        val e = humans(3)
        e.handle(2, msg("start"))
        assertEquals(Phase.LOBBY, e.snapshotFor(1).phase)
    }

    @Test fun mostVotesWins_evenWithLessHype() {
        val e = humans(5)
        e.handle(1, msg("start"))
        e.runUntil(Phase.CLASH)
        val s = e.snapshotFor(1)
        now += 500
        e.handle(s.b, msg("tap", "n" to 4))
        e.runUntil(Phase.VOTE)
        val voters = s.players.map { it.id } - setOf(s.a, s.b)
        e.handle(s.b, msg("vote", "id" to s.b)) // fighters can't vote
        e.handle(voters[0], msg("vote", "id" to s.a))
        e.handle(voters[1], msg("vote", "id" to s.a))
        assertTrue("votes stay secret", e.snapshotFor(voters[2]).votes.isEmpty())
        e.handle(voters[2], msg("vote", "id" to s.b))
        e.tick()
        val r = e.snapshotFor(1)
        assertEquals(Phase.RESULT, r.phase)
        assertEquals(s.a, r.winner)
        assertEquals(150, r.player(s.a)!!.score)
        assertEquals(25, r.player(s.b)!!.score)
    }

    @Test fun tiedVotesGoToHype() {
        val e = humans(4)
        e.handle(1, msg("start"))
        e.runUntil(Phase.CLASH)
        val s = e.snapshotFor(1)
        now += 500
        e.handle(s.b, msg("tap", "n" to 3))
        e.runUntil(Phase.VOTE)
        val voters = s.players.map { it.id } - setOf(s.a, s.b)
        e.handle(voters[0], msg("vote", "id" to s.a))
        e.handle(voters[1], msg("vote", "id" to s.b))
        e.tick()
        val r = e.snapshotFor(1)
        assertEquals(s.b, r.winner)
        assertTrue(r.byHype)
    }

    @Test fun rosterSizesAllFinishWithTwoFightsEach() {
        for (n in 3..8) {
            val e = engine(n)
            e.join("host-token", "Host", "tung")
            repeat(n - 1) { e.handle(1, msg("addBot")) }
            e.handle(1, msg("start"))
            val fights = HashMap<Int, Int>()
            var last = 0
            while (e.snapshotFor(1).phase != Phase.CHAMPION) {
                val s = e.snapshotFor(1)
                if (s.matchNo != last) {
                    last = s.matchNo
                    fights.merge(s.a, 1, Int::plus)
                    fights.merge(s.b, 1, Int::plus)
                }
                now += 50
                e.tick()
            }
            assertEquals(n, last)
            assertEquals(n, fights.size)
            assertTrue(fights.values.all { it == 2 })
        }
    }

    @Test fun leavingMidGameDoesNotStallIt_andRejoinKeepsSeat() {
        val e = humans(3)
        e.handle(1, msg("start"))
        e.disconnect(3)
        e.runUntil(Phase.RESULT)
        assertEquals(3, e.join("token-2", "whatever", "tung"))
        assertEquals(3, e.snapshotFor(1).players.size)
        e.runUntil(Phase.CHAMPION)
    }

    @Test fun opponentRoastHiddenUntilClash() {
        val e = humans(3)
        e.handle(1, msg("start"))
        e.runUntil(Phase.ATTACK)
        val s = e.snapshotFor(1)
        e.handle(s.a, msg("move", "text" to "secret"))
        assertNull(e.snapshotFor(s.b).moves[s.a])
        assertEquals("secret", e.snapshotFor(s.a).moves[s.a])
        e.handle(s.b, msg("move", "text" to "x".repeat(500)))
        e.tick()
        assertEquals(80, e.snapshotFor(s.a).moves[s.b]!!.length)
    }
}
