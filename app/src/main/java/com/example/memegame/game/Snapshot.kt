package com.example.memegame.game

import org.json.JSONArray
import org.json.JSONObject

enum class Phase { LOBBY, INTRO, ATTACK, CLASH, VOTE, RESULT, CHAMPION }

data class PlayerView(
    val id: Int,
    val name: String,
    val meme: String,
    val bot: Boolean,
    val connected: Boolean,
    val score: Int,
    val wins: Int,
)

data class Reaction(val seq: Int, val playerId: Int, val emoji: String)

/** Everything one player is allowed to see. The host sends each player their own copy. */
data class Snapshot(
    val phase: Phase,
    val remainingMs: Long,
    val phaseMs: Long,
    val you: Int,
    val hostId: Int,
    val players: List<PlayerView>,
    val matchNo: Int = 0,
    val matchTotal: Int = 0,
    val a: Int = 0,
    val b: Int = 0,
    val prompt: String = "",
    /** Roast lines, by fighter. Only filled in once both are revealed. */
    val moves: Map<Int, String> = emptyMap(),
    /** Players who have finished what this phase asks of them. */
    val done: Set<Int> = emptySet(),
    /** Your roast cards, if you are fighting. */
    val hand: List<String> = emptyList(),
    val hype: Map<Int, Int> = emptyMap(),
    /** voter -> fighter. Secret until the result. */
    val votes: Map<Int, Int> = emptyMap(),
    /** 0 means a draw. */
    val winner: Int = 0,
    val byHype: Boolean = false,
    val gains: Map<Int, Int> = emptyMap(),
    val reactions: List<Reaction> = emptyList(),
) {
    val isHost get() = you == hostId
    val isFighter get() = you == a || you == b
    fun player(id: Int) = players.firstOrNull { it.id == id }

    fun toJson(): JSONObject = JSONObject()
        .put("t", "state").put("phase", phase.name).put("left", remainingMs).put("len", phaseMs)
        .put("you", you).put("host", hostId)
        .put("players", JSONArray().also { arr ->
            players.forEach {
                arr.put(
                    JSONObject().put("id", it.id).put("name", it.name).put("meme", it.meme)
                        .put("bot", it.bot).put("on", it.connected).put("score", it.score).put("wins", it.wins)
                )
            }
        })
        .put("no", matchNo).put("total", matchTotal).put("a", a).put("b", b).put("prompt", prompt)
        .put("moves", mapJson(moves)).put("done", JSONArray(done.toList())).put("hand", JSONArray(hand))
        .put("hype", mapJson(hype)).put("votes", mapJson(votes)).put("winner", winner).put("byHype", byHype)
        .put("gains", mapJson(gains))
        .put("react", JSONArray().also { arr ->
            reactions.forEach { arr.put(JSONObject().put("s", it.seq).put("p", it.playerId).put("e", it.emoji)) }
        })

    companion object {
        private fun mapJson(m: Map<Int, Any>) =
            JSONObject().also { o -> m.forEach { (k, v) -> o.put(k.toString(), v) } }

        private fun intMap(o: JSONObject) = o.keys().asSequence().associate { it.toInt() to o.getInt(it) }

        fun fromJson(o: JSONObject): Snapshot {
            val players = o.getJSONArray("players")
            val done = o.getJSONArray("done")
            val hand = o.getJSONArray("hand")
            val react = o.getJSONArray("react")
            val moves = o.getJSONObject("moves")
            return Snapshot(
                phase = Phase.valueOf(o.getString("phase")),
                remainingMs = o.getLong("left"),
                phaseMs = o.getLong("len"),
                you = o.getInt("you"),
                hostId = o.getInt("host"),
                players = (0 until players.length()).map { i ->
                    val p = players.getJSONObject(i)
                    PlayerView(
                        p.getInt("id"), p.getString("name"), p.getString("meme"), p.getBoolean("bot"),
                        p.getBoolean("on"), p.getInt("score"), p.getInt("wins"),
                    )
                },
                matchNo = o.getInt("no"),
                matchTotal = o.getInt("total"),
                a = o.getInt("a"),
                b = o.getInt("b"),
                prompt = o.getString("prompt"),
                moves = moves.keys().asSequence().associate { it.toInt() to moves.getString(it) },
                done = (0 until done.length()).map { done.getInt(it) }.toSet(),
                hand = (0 until hand.length()).map { hand.getString(it) },
                hype = intMap(o.getJSONObject("hype")),
                votes = intMap(o.getJSONObject("votes")),
                winner = o.getInt("winner"),
                byHype = o.getBoolean("byHype"),
                gains = intMap(o.getJSONObject("gains")),
                reactions = (0 until react.length()).map { i ->
                    val r = react.getJSONObject(i)
                    Reaction(r.getInt("s"), r.getInt("p"), r.getString("e"))
                },
            )
        }
    }
}
