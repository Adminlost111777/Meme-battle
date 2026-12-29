package com.example.memegame.net

import com.example.memegame.game.GameEngine
import com.example.memegame.game.Snapshot
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import org.json.JSONObject
import java.io.BufferedReader
import java.io.IOException
import java.net.InetSocketAddress
import java.net.ServerSocket
import java.net.Socket
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.Executors
import java.util.concurrent.LinkedBlockingQueue
import java.util.concurrent.RejectedExecutionException
import java.util.concurrent.atomic.AtomicInteger
import kotlin.concurrent.thread

const val GAME_PORT = 47474
private const val MAX_MESSAGE = 32_768
private const val TIMEOUT_MS = 10_000

/** One player's connection to a game: either hosting it or joined to someone else's. */
interface Session {
    val state: StateFlow<Snapshot?>
    /** Set once when the session is over and can't continue. */
    val ended: StateFlow<String?>
    val reconnecting: StateFlow<Boolean>
    fun send(msg: JSONObject)
    fun close()
}

/** Messages are one JSON object per line. Returns null at end of stream. */
private fun BufferedReader.readMessage(): JSONObject? {
    val sb = StringBuilder()
    while (true) {
        val c = read()
        if (c < 0) return null
        if (c == '\n'.code) return try {
            JSONObject(sb.toString())
        } catch (e: org.json.JSONException) {
            throw IOException("Bad message", e)
        }
        sb.append(c.toChar())
        if (sb.length > MAX_MESSAGE) throw IOException("Message too long")
    }
}

private fun Socket.writeLine(s: String) {
    getOutputStream().apply {
        write((s + "\n").toByteArray())
        flush()
    }
}

class HostSession(
    token: String,
    name: String,
    meme: String,
    private val engine: GameEngine = GameEngine(),
    port: Int = GAME_PORT,
) : Session {
    override val state = MutableStateFlow<Snapshot?>(null)
    override val ended = MutableStateFlow<String?>(null)
    override val reconnecting = MutableStateFlow(false)

    private val me = checkNotNull(engine.join(token, name, meme))
    private val server = ServerSocket()
    private val conns = ConcurrentHashMap<Int, Conn>()
    private val open = AtomicInteger()
    @Volatile private var running = true
    val port: Int

    init {
        try {
            server.reuseAddress = true
            server.bind(InetSocketAddress(port))
        } catch (e: IOException) {
            server.close()
            throw e
        }
        this.port = server.localPort
        state.value = engine.snapshotFor(me)
        thread(name = "accept", isDaemon = true) { acceptLoop() }
        thread(name = "game-loop", isDaemon = true) { gameLoop() }
    }

    private fun acceptLoop() {
        while (running) {
            val socket = try {
                server.accept()
            } catch (_: IOException) {
                break
            }
            if (open.get() >= 16) {
                socket.close()
                continue
            }
            open.incrementAndGet()
            thread(name = "client", isDaemon = true) {
                try {
                    Conn(socket).run()
                } finally {
                    open.decrementAndGet()
                }
            }
        }
    }

    private fun gameLoop() {
        var lastSent = 0L
        while (running) {
            engine.tick()
            val now = System.nanoTime() / 1_000_000
            // Resend every second even if nothing changed, so clients know we're alive.
            if (engine.consumeDirty() || now - lastSent > 1_000) {
                lastSent = now
                state.value = engine.snapshotFor(me)
                conns.forEach { (id, c) -> c.offer(engine.snapshotFor(id).toJson().toString()) }
            }
            Thread.sleep(50)
        }
    }

    override fun send(msg: JSONObject) = engine.handle(me, msg)

    override fun close() {
        if (!running) return
        running = false
        thread(name = "host-close") {
            runCatching { server.close() }
            conns.values.forEach { it.shutdown() }
        }
    }

    private inner class Conn(private val socket: Socket) {
        // Holds only the newest snapshot, so a slow phone skips frames instead of lagging behind.
        private val outbox = LinkedBlockingQueue<String>(1)

        @Synchronized
        fun offer(s: String) {
            outbox.clear()
            outbox.offer(s)
        }

        fun shutdown() {
            runCatching { socket.writeLine(JSONObject().put("t", "bye").toString()) }
            runCatching { socket.close() }
        }

        fun run() {
            var id: Int? = null
            var writer: Thread? = null
            try {
                socket.tcpNoDelay = true
                socket.soTimeout = TIMEOUT_MS
                val reader = socket.getInputStream().bufferedReader()
                val hello = reader.readMessage() ?: return
                if (hello.optString("t") != "hello" || hello.optString("token").length < 8) return
                id = engine.join(hello.getString("token"), hello.optString("name"), hello.optString("meme"))
                if (id == null) {
                    socket.writeLine(JSONObject().put("t", "error").put("msg", "That room is full.").toString())
                    return
                }
                conns.put(id, this)?.let { old -> runCatching { old.socket.close() } }
                writer = thread(name = "client-writer", isDaemon = true) {
                    try {
                        while (true) socket.writeLine(outbox.take())
                    } catch (_: InterruptedException) {
                    } catch (_: IOException) {
                        runCatching { socket.close() }
                    }
                }
                while (running) engine.handle(id, reader.readMessage() ?: break)
            } catch (_: IOException) {
                // Lost connection; cleaned up below.
            } finally {
                writer?.interrupt()
                runCatching { socket.close() }
                // If they already reconnected on a newer socket, leave that one alone.
                if (id != null && conns.remove(id, this)) engine.disconnect(id)
            }
        }
    }
}

class ClientSession(
    private val address: String,
    private val token: String,
    private val name: String,
    private val meme: String,
    private val port: Int = GAME_PORT,
) : Session {
    override val state = MutableStateFlow<Snapshot?>(null)
    override val ended = MutableStateFlow<String?>(null)
    override val reconnecting = MutableStateFlow(false)

    private val writer = Executors.newSingleThreadExecutor { Thread(it, "send").apply { isDaemon = true } }
    @Volatile private var socket: Socket? = null
    @Volatile private var running = true

    init {
        thread(name = "client-loop", isDaemon = true) { loop() }
        thread(name = "ping", isDaemon = true) {
            while (running) {
                Thread.sleep(3_000)
                send(JSONObject().put("t", "ping"))
            }
        }
    }

    private fun loop() {
        var failures = 0
        while (running) {
            try {
                Socket().use { s ->
                    s.connect(InetSocketAddress(address, port), 4_000)
                    s.tcpNoDelay = true
                    s.soTimeout = TIMEOUT_MS
                    s.writeLine(
                        JSONObject().put("t", "hello").put("token", token).put("name", name).put("meme", meme).toString()
                    )
                    socket = s
                    val reader = s.getInputStream().bufferedReader()
                    while (running) {
                        val msg = reader.readMessage() ?: break
                        when (msg.optString("t")) {
                            "state" -> {
                                failures = 0
                                reconnecting.value = false
                                state.value = Snapshot.fromJson(msg)
                            }
                            "error" -> return finish(msg.optString("msg"))
                            "bye" -> return finish("The host ended the game.")
                        }
                    }
                }
            } catch (_: IOException) {
                // Retried below.
            } catch (_: org.json.JSONException) {
                return finish("That room is running a different version of the game.")
            } finally {
                socket = null
            }
            if (!running) return
            if (state.value == null) {
                return finish("Couldn't reach that room. Check the code, and that both phones are on the same Wi-Fi or hotspot.")
            }
            if (++failures > 8) return finish("Lost connection to the host.")
            reconnecting.value = true
            Thread.sleep(1_000)
        }
    }

    private fun finish(why: String) {
        if (running) ended.value = why
        close()
    }

    override fun send(msg: JSONObject) {
        try {
            writer.execute { runCatching { socket?.writeLine(msg.toString()) } }
        } catch (_: RejectedExecutionException) {
            // Session already closed.
        }
    }

    override fun close() {
        running = false
        writer.shutdown()
        thread(name = "client-close") { runCatching { socket?.close() } }
    }
}
