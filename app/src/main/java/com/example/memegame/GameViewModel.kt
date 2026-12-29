package com.example.memegame

import android.app.Application
import android.content.Context
import androidx.core.content.edit
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.example.memegame.game.GameEngine
import com.example.memegame.game.Roster
import com.example.memegame.game.Snapshot
import com.example.memegame.net.ClientSession
import com.example.memegame.net.HostSession
import com.example.memegame.net.RoomCode
import com.example.memegame.net.Session
import com.example.memegame.ui.Sfx
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.filterNotNull
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import org.json.JSONObject
import java.io.IOException
import java.util.UUID

data class UiState(
    val name: String,
    val meme: String,
    val muted: Boolean,
    val connecting: Boolean = false,
    val reconnecting: Boolean = false,
    val roomCode: String? = null,
    val error: String? = null,
    val game: Snapshot? = null,
)

class GameViewModel(app: Application) : AndroidViewModel(app) {
    private val prefs = app.getSharedPreferences("player", Context.MODE_PRIVATE)

    /** Identifies this phone to a host, so a dropped player gets their seat back. */
    private val token = prefs.getString("token", null)
        ?: UUID.randomUUID().toString().also { prefs.edit { putString("token", it) } }

    private val _ui = MutableStateFlow(
        UiState(
            name = prefs.getString("name", "").orEmpty(),
            meme = Roster.byId(prefs.getString("meme", "tung").orEmpty()).id,
            muted = prefs.getBoolean("muted", false),
        )
    )
    val ui: StateFlow<UiState> = _ui

    private var session: Session? = null
    private var watcher: Job? = null
    @Volatile private var sfx: Sfx? = null

    init {
        viewModelScope.launch(Dispatchers.IO) { sfx = Sfx(app) }
    }

    fun setName(v: String) {
        _ui.update { it.copy(name = v.take(14)) }
        prefs.edit { putString("name", v.take(14)) }
    }

    fun setMeme(id: String) {
        _ui.update { it.copy(meme = id) }
        prefs.edit { putString("meme", id) }
        send("meme") { put("id", id) }
    }

    fun toggleMute() {
        _ui.update { it.copy(muted = !it.muted) }
        prefs.edit { putBoolean("muted", _ui.value.muted) }
    }

    fun play(clip: Sfx.Clip, volume: Float = 1f, rate: Float = 1f) {
        if (!_ui.value.muted) sfx?.play(clip, volume, rate)
    }

    fun host() = connect {
        val ip = RoomCode.localIp()
        HostSession(token, playerName(), _ui.value.meme) to ip?.let(RoomCode::encode)
    }

    fun join(code: String) {
        val ip = RoomCode.decode(code)
        if (ip == null) {
            _ui.update { it.copy(error = "That code doesn't look right. Check it on the host's screen.") }
            return
        }
        connect { ClientSession(ip, token, playerName(), _ui.value.meme) to null }
    }

    private fun playerName() = GameEngine.cleanName(_ui.value.name)

    private fun connect(open: () -> Pair<Session, String?>) {
        if (_ui.value.connecting || session != null) return
        _ui.update { it.copy(connecting = true, error = null) }
        watcher = viewModelScope.launch {
            var opened: Session? = null
            val (s, code) = try {
                withContext(Dispatchers.IO) { open().also { opened = it.first } }
            } catch (e: CancellationException) {
                // The player backed out while the room was opening; don't leave it running.
                opened?.close()
                throw e
            } catch (_: IOException) {
                _ui.update { it.copy(connecting = false, error = "Couldn't open a room. Close any other copy of the game and try again.") }
                return@launch
            }
            session = s
            _ui.update { it.copy(roomCode = code) }
            launch { s.state.filterNotNull().collect { g -> _ui.update { it.copy(connecting = false, game = g) } } }
            launch { s.reconnecting.collect { r -> _ui.update { it.copy(reconnecting = r) } } }
            val why = s.ended.filterNotNull().first()
            leave()
            _ui.update { it.copy(error = why) }
        }
    }

    fun send(type: String, fill: JSONObject.() -> Unit = {}) {
        session?.send(JSONObject().put("t", type).apply(fill))
    }

    fun clearError() = _ui.update { it.copy(error = null) }

    fun leave() {
        session?.close()
        session = null
        _ui.update { it.copy(connecting = false, reconnecting = false, game = null, roomCode = null) }
        watcher?.cancel()
        watcher = null
    }

    override fun onCleared() {
        session?.close()
        sfx?.release()
    }
}
