package com.example.memegame.game

import org.json.JSONObject
import kotlin.random.Random

/**
 * The rules. Runs only on the host's phone; has no Android or network code in it.
 *
 * Each match: INTRO -> ATTACK (fighters pick a roast) -> CLASH (fighters mash for hype)
 * -> VOTE (everyone else votes) -> RESULT. Every player fights exactly twice per game.
 */
class GameEngine(
    private val rng: Random = Random.Default,
    private val clock: () -> Long = { System.nanoTime() / 1_000_000 },
) {
    private class Player(val id: Int, val token: String, var name: String, var meme: String, val bot: Boolean) {
        var connected = true
        var score = 0
        var wins = 0
        var lastTapAt = 0L
        var lastReactAt = 0L
        val auto get() = bot || !connected
    }

    private class Match(val a: Int, val b: Int, val prompt: String)

    private val players = LinkedHashMap<Int, Player>()
    private var nextId = 1
    private var phase = Phase.LOBBY
    private var phaseEndsAt = 0L
    private var matches: List<Match> = emptyList()
    private var index = 0
    private val hands = HashMap<Int, List<String>>()
    private val moves = HashMap<Int, String>()
    private val hype = HashMap<Int, Int>()
    private val votes = LinkedHashMap<Int, Int>()
    private val botActAt = HashMap<Int, Long>()
    private var winner = 0
    private var byHype = false
    private var gains: Map<Int, Int> = emptyMap()
    private val reactions = ArrayDeque<Reaction>()
    private var reactionSeq = 0
    private var dirty = true

    /** True if something changed since the last call. */
    @Synchronized
    fun consumeDirty(): Boolean = dirty.also { dirty = false }

    /** Adds a player, or reattaches one whose [token] is already known. Returns null if the room is full. */
    @Synchronized
    fun join(token: String, name: String, meme: String): Int? {
        dirty = true
        players.values.firstOrNull { !it.bot && it.token == token }?.let {
            it.connected = true
            return it.id
        }
        if (players.size >= MAX_PLAYERS) return null
        return add(token, cleanName(name), meme, bot = false)
    }

    private fun add(token: String, name: String, meme: String, bot: Boolean): Int {
        val id = nextId++
        players[id] = Player(id, token, name, Roster.byId(meme).id, bot)
        return id
    }

    @Synchronized
    fun disconnect(id: Int) {
        val p = players[id] ?: return
        dirty = true
        if (phase == Phase.LOBBY) players.remove(id) else p.connected = false
    }

    /** Applies one message from player [id]. Anything not allowed right now is ignored. */
    @Synchronized
    fun handle(id: Int, msg: JSONObject) {
        val p = players[id] ?: return
        val host = id == HOST_ID
        when (msg.optString("t")) {
            "meme" -> if (phase == Phase.LOBBY) p.meme = Roster.byId(msg.optString("id")).id
            "addBot" -> if (host && phase == Phase.LOBBY && players.size < MAX_PLAYERS) addBot()
            "removeBot" -> if (host && phase == Phase.LOBBY && players[msg.optInt("id")]?.bot == true) {
                players.remove(msg.optInt("id"))
            }
            "start" -> if (host && phase == Phase.LOBBY && players.size >= MIN_PLAYERS) startGame()
            "again" -> if (host && phase == Phase.CHAMPION) backToLobby()
            "move" -> if (phase == Phase.ATTACK && isFighter(id) && id !in moves) {
                val text = clean(msg.optString("text"), MAX_LINE)
                if (text.isNotEmpty()) moves[id] = text
            }
            "tap" -> tap(p, msg.optInt("n"))
            "vote" -> if (phase == Phase.VOTE && !isFighter(id) && isFighter(msg.optInt("id"))) {
                votes[id] = msg.optInt("id")
            }
            "react" -> react(p, msg.optString("e"))
            else -> return
        }
        dirty = true
    }

    @Synchronized
    fun tick() {
        if (phase == Phase.LOBBY || phase == Phase.CHAMPION) return
        val now = clock()
        runBots(now)
        val finished = when (phase) {
            Phase.ATTACK -> moves.size == 2
            Phase.VOTE -> players.values.all { isFighter(it.id) || it.id in votes || (!it.bot && !it.connected) }
            else -> false
        }
        if (finished || now >= phaseEndsAt) advance()
    }

    private fun advance() {
        when (phase) {
            Phase.INTRO -> enter(Phase.ATTACK)
            Phase.ATTACK -> {
                // Anyone who ran out of time plays their first card.
                fighters().forEach { id -> moves.getOrPut(id) { hands.getValue(id).first() } }
                enter(Phase.CLASH)
            }
            Phase.CLASH -> enter(Phase.VOTE)
            Phase.VOTE -> {
                score()
                enter(Phase.RESULT)
            }
            Phase.RESULT -> if (index + 1 < matches.size) {
                index++
                beginMatch()
            } else {
                enter(Phase.CHAMPION)
            }
            Phase.LOBBY, Phase.CHAMPION -> Unit
        }
    }

    private fun enter(next: Phase) {
        phase = next
        val now = clock()
        phaseEndsAt = now + duration(next)
        botActAt.clear()
        players.values.filter { it.auto }.forEach {
            botActAt[it.id] = now + rng.nextLong(1_200, 5_000)
        }
        dirty = true
    }

    private fun startGame() {
        players.values.forEach { it.score = 0; it.wins = 0 }
        // Shuffle everyone into a circle; each player fights both neighbours, so exactly two fights each.
        val ring = players.keys.shuffled(rng)
        val prompts = Roster.prompts.shuffled(rng)
        val n = ring.size
        // Play even seats before odd ones so people rarely fight twice in a row.
        val order = (0 until n step 2) + (1 until n step 2)
        matches = order.mapIndexed { i, seat -> Match(ring[seat], ring[(seat + 1) % n], prompts[i % prompts.size]) }
        index = 0
        beginMatch()
    }

    private fun beginMatch() {
        moves.clear(); hype.clear(); votes.clear(); hands.clear(); reactions.clear()
        winner = 0
        byHype = false
        gains = emptyMap()
        val generic = Roster.genericLines.shuffled(rng)
        fighters().forEachIndexed { i, id ->
            hype[id] = 0
            val own = Roster.byId(players.getValue(id).meme).lines.shuffled(rng).take(2)
            hands[id] = (own + generic.subList(i * 2, i * 2 + 2)).shuffled(rng)
        }
        enter(Phase.INTRO)
    }

    private fun backToLobby() {
        players.values.removeAll { !it.connected }
        players.values.forEach { it.score = 0; it.wins = 0 }
        matches = emptyList()
        phase = Phase.LOBBY
    }

    private fun score() {
        val (a, b) = fighters()
        val va = votes.values.count { it == a }
        val vb = votes.values.count { it == b }
        val ha = hype.getValue(a)
        val hb = hype.getValue(b)
        byHype = va == vb && ha != hb
        winner = when {
            va != vb -> if (va > vb) a else b
            ha != hb -> if (ha > hb) a else b
            else -> 0
        }
        gains = mapOf(a to va, b to vb).mapValues { (id, v) ->
            v * VOTE_POINTS + if (id == winner) WIN_POINTS else 0
        }
        gains.forEach { (id, g) -> players.getValue(id).score += g }
        players[winner]?.let { it.wins++ }
    }

    private fun tap(p: Player, n: Int) {
        if (phase != Phase.CLASH || !isFighter(p.id) || n <= 0) return
        val now = clock()
        // Caps hype at roughly human tapping speed.
        if (now - p.lastTapAt < 120) return
        p.lastTapAt = now
        hype[p.id] = (hype.getValue(p.id) + n.coerceAtMost(4)).coerceAtMost(MAX_HYPE)
    }

    private fun react(p: Player, emoji: String) {
        val now = clock()
        if (emoji !in Roster.reactions || phase == Phase.LOBBY || now - p.lastReactAt < 200) return
        p.lastReactAt = now
        reactions.addLast(Reaction(++reactionSeq, p.id, emoji))
        while (reactions.size > 12) reactions.removeFirst()
    }

    private fun runBots(now: Long) {
        for (p in players.values) {
            if (!p.auto) continue
            val ready = now >= (botActAt[p.id] ?: Long.MAX_VALUE)
            when (phase) {
                Phase.ATTACK -> if (ready && isFighter(p.id) && p.id !in moves) {
                    moves[p.id] = hands.getValue(p.id).random(rng)
                    dirty = true
                }
                Phase.CLASH -> if (isFighter(p.id)) {
                    if (now - p.lastTapAt > 220 && rng.nextInt(4) == 0) {
                        tap(p, 1 + rng.nextInt(2))
                        dirty = true
                    }
                } else if (p.bot && now - p.lastReactAt > 1500 && rng.nextInt(25) == 0) {
                    react(p, Roster.reactions.random(rng))
                    dirty = true
                }
                // Real players who dropped out don't get a vote cast in their name.
                Phase.VOTE -> if (ready && p.bot && !isFighter(p.id) && p.id !in votes) {
                    val (a, b) = fighters()
                    val wa = 20 + hype.getValue(a)
                    val wb = 20 + hype.getValue(b)
                    votes[p.id] = if (rng.nextInt(wa + wb) < wa) a else b
                    dirty = true
                }
                else -> Unit
            }
        }
    }

    private fun addBot() {
        val used = players.values.map { it.name }.toSet()
        val name = Roster.botNames.shuffled(rng).firstOrNull { it !in used } ?: "Bot"
        val usedMemes = players.values.map { it.meme }.toSet()
        val meme = Roster.all.map { it.id }.shuffled(rng).let { ids -> ids.firstOrNull { it !in usedMemes } ?: ids.first() }
        add("", name, meme, bot = true)
    }

    private fun fighters(): List<Int> = matches[index].let { listOf(it.a, it.b) }
    private fun isFighter(id: Int) = matches.isNotEmpty() && id in fighters()

    @Synchronized
    fun snapshotFor(id: Int): Snapshot {
        val match = matches.getOrNull(index)
        val revealed = phase >= Phase.CLASH
        return Snapshot(
            phase = phase,
            remainingMs = if (duration(phase) == 0L) 0 else (phaseEndsAt - clock()).coerceAtLeast(0),
            phaseMs = duration(phase),
            you = id,
            hostId = HOST_ID,
            players = players.values.map { PlayerView(it.id, it.name, it.meme, it.bot, it.connected, it.score, it.wins) },
            matchNo = if (match == null) 0 else index + 1,
            matchTotal = matches.size,
            a = match?.a ?: 0,
            b = match?.b ?: 0,
            prompt = match?.prompt.orEmpty(),
            moves = if (revealed) moves.toMap() else moves.filterKeys { it == id },
            done = when (phase) {
                Phase.ATTACK -> moves.keys.toSet()
                Phase.VOTE -> votes.keys.toSet()
                else -> emptySet()
            },
            hand = if (phase == Phase.ATTACK) hands[id].orEmpty() else emptyList(),
            hype = hype.toMap(),
            votes = if (phase >= Phase.RESULT) votes.toMap() else votes.filterKeys { it == id },
            winner = winner,
            byHype = byHype,
            gains = gains,
            reactions = reactions.toList(),
        )
    }

    companion object {
        const val HOST_ID = 1
        const val MIN_PLAYERS = 3
        const val MAX_PLAYERS = 8
        const val MAX_LINE = 80
        const val MAX_HYPE = 100
        const val WIN_POINTS = 100
        const val VOTE_POINTS = 25

        fun duration(p: Phase): Long = when (p) {
            Phase.INTRO -> 4_000
            Phase.ATTACK -> 25_000
            Phase.CLASH -> 9_000
            Phase.VOTE -> 15_000
            Phase.RESULT -> 7_000
            Phase.LOBBY, Phase.CHAMPION -> 0
        }

        private fun clean(s: String, max: Int) =
            s.replace(Regex("\\s+"), " ").trim().take(max)

        fun cleanName(s: String) = clean(s, 14).ifEmpty { "Player" }
    }
}
