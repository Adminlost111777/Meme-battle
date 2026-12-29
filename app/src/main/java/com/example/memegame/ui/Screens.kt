package com.example.memegame.ui

import androidx.activity.compose.BackHandler
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.State
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.runtime.collectAsState
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardCapitalization
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.memegame.GameViewModel
import com.example.memegame.UiState
import com.example.memegame.game.GameEngine
import com.example.memegame.game.Phase
import com.example.memegame.game.PlayerView
import com.example.memegame.game.Roster
import com.example.memegame.game.Snapshot
import com.example.memegame.ui.theme.Cream
import com.example.memegame.ui.theme.Ink
import com.example.memegame.ui.theme.Magenta
import com.example.memegame.ui.theme.Marigold
import com.example.memegame.ui.theme.Mint
import com.example.memegame.ui.theme.TealDeep

@Composable
fun MemeBattleApp(vm: GameViewModel) {
    val ui by vm.ui.collectAsState()
    val game = ui.game
    var confirmLeave by rememberSaveable { mutableStateOf(false) }
    BackHandler(enabled = game != null || ui.connecting) {
        if (game == null) vm.leave() else confirmLeave = true
    }
    Sunburst {
        Box(Modifier.fillMaxSize().safeDrawingPadding()) {
            when {
                game == null -> HomeScreen(ui, vm)
                game.phase == Phase.LOBBY -> LobbyScreen(ui, game, vm) { confirmLeave = true }
                game.phase == Phase.CHAMPION -> ChampionScreen(game, vm)
                else -> ArenaScreen(game, vm)
            }
            if (ui.reconnecting) {
                Text(
                    "Connection lost. Reconnecting…",
                    Modifier.align(Alignment.TopCenter).padding(8.dp).sticker(Magenta, 12.dp, 0.dp).padding(12.dp, 8.dp),
                    color = Cream, style = MaterialTheme.typography.labelLarge,
                )
            }
        }
    }
    if (confirmLeave && game != null) {
        AlertDialog(
            onDismissRequest = { confirmLeave = false },
            title = { Text(if (game.isHost) "Close the room?" else "Leave the battle?") },
            text = { Text(if (game.isHost) "You're the host, so this ends the game for everyone." else "You can rejoin with the same code.") },
            confirmButton = {
                TextButton({ confirmLeave = false; vm.leave() }) { Text(if (game.isHost) "Close room" else "Leave") }
            },
            dismissButton = { TextButton({ confirmLeave = false }) { Text("Stay") } },
        )
    }
    ui.error?.let {
        AlertDialog(
            onDismissRequest = vm::clearError,
            text = { Text(it) },
            confirmButton = { TextButton(vm::clearError) { Text("OK") } },
        )
    }
}

@Composable
fun rememberBob(periodMs: Int = 900): State<Float> =
    rememberInfiniteTransition(label = "idle").animateFloat(
        -1f, 1f, infiniteRepeatable(tween(periodMs), RepeatMode.Reverse), label = "bob",
    )

@Composable
private fun HomeScreen(ui: UiState, vm: GameViewModel) {
    val meme = Roster.byId(ui.meme)
    val bob = rememberBob()
    var code by rememberSaveable { mutableStateOf("") }
    Column(
        Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(20.dp, 12.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.Top) {
            Text("MEME\nBATTLE", Modifier.weight(1f), style = MaterialTheme.typography.displayLarge, color = Marigold)
            SmallButton(if (ui.muted) "Sound off" else "Sound on", vm::toggleMute)
        }
        MemeArt(meme.id, Modifier.height(220.dp), bob = { bob.value })
        Text(meme.name, style = MaterialTheme.typography.headlineMedium, color = Cream)
        Text("“${meme.catchphrase}”", style = MaterialTheme.typography.bodyLarge, color = Mint)
        Spacer(Modifier.height(10.dp))
        MemePicker(ui.meme) { vm.setMeme(it); vm.play(if (it == "tung") Sfx.Clip.TUNG else Sfx.Clip.POP) }
        Spacer(Modifier.height(16.dp))
        Column(Modifier.fillMaxWidth().sticker(Cream).padding(16.dp), Arrangement.spacedBy(12.dp)) {
            Field(ui.name, vm::setName, "Your name")
            BigButton(
                if (ui.connecting) "Connecting…" else "Host a battle", vm::host,
                Modifier.fillMaxWidth(), Magenta, Cream, enabled = !ui.connecting,
            )
            Row(horizontalArrangement = Arrangement.spacedBy(10.dp), verticalAlignment = Alignment.CenterVertically) {
                Field(
                    code, { code = it.uppercase().take(15) }, "Room code", Modifier.weight(1f),
                    KeyboardCapitalization.Characters,
                ) { vm.join(code) }
                BigButton("Join", { vm.join(code) }, enabled = code.isNotBlank() && !ui.connecting)
            }
            Text(
                "Everyone needs to be on the same Wi-Fi or phone hotspot.",
                style = MaterialTheme.typography.bodyMedium, color = Ink,
            )
        }
        Spacer(Modifier.height(36.dp))
    }
}

@Composable
fun Field(
    value: String,
    onChange: (String) -> Unit,
    label: String,
    modifier: Modifier = Modifier,
    caps: KeyboardCapitalization = KeyboardCapitalization.Sentences,
    onDone: (() -> Unit)? = null,
) {
    OutlinedTextField(
        value, onChange, modifier.fillMaxWidth(),
        label = { Text(label) }, singleLine = true, shape = RoundedCornerShape(14.dp),
        keyboardOptions = KeyboardOptions(capitalization = caps, imeAction = ImeAction.Done),
        keyboardActions = if (onDone == null) KeyboardActions.Default else KeyboardActions(onDone = { onDone() }),
        colors = OutlinedTextFieldDefaults.colors(
            focusedTextColor = Ink, unfocusedTextColor = Ink, focusedBorderColor = Magenta, unfocusedBorderColor = Ink,
            focusedLabelColor = Magenta, unfocusedLabelColor = Ink, cursorColor = Magenta,
        ),
    )
}

@Composable
private fun MemePicker(selected: String, onPick: (String) -> Unit) {
    val start = Roster.all.indexOfFirst { it.id == selected }.coerceAtLeast(0)
    LazyRow(state = rememberLazyListState((start - 1).coerceAtLeast(0)), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        items(Roster.all, key = { it.id }) { m ->
            val on = m.id == selected
            Box(
                Modifier.size(72.dp, 86.dp).clip(RoundedCornerShape(16.dp))
                    .background(if (on) Marigold else TealDeep)
                    .border(3.dp, if (on) Cream else Ink, RoundedCornerShape(16.dp))
                    .semantics { this.selected = on }
                    .clickable(role = Role.Button) { onPick(m.id) }
                    .padding(6.dp),
                contentAlignment = Alignment.Center,
            ) { MemeArt(m.id) }
        }
    }
}

@Composable
private fun LobbyScreen(ui: UiState, g: Snapshot, vm: GameViewModel, onLeave: () -> Unit) {
    Column(Modifier.fillMaxSize().padding(20.dp, 12.dp), horizontalAlignment = Alignment.CenterHorizontally) {
        Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
            Text("Players ${g.players.size}/${GameEngine.MAX_PLAYERS}", Modifier.weight(1f), style = MaterialTheme.typography.headlineMedium, color = Cream)
            SmallButton("Leave", onLeave)
        }
        Spacer(Modifier.height(10.dp))
        if (g.isHost) {
            Column(Modifier.fillMaxWidth().sticker(Marigold).padding(14.dp), horizontalAlignment = Alignment.CenterHorizontally) {
                if (ui.roomCode != null) {
                    Text("Room code", style = MaterialTheme.typography.labelLarge, color = Ink)
                    Text(ui.roomCode, style = MaterialTheme.typography.displayLarge.copy(letterSpacing = 6.sp), color = Ink)
                } else {
                    Text("Not on Wi-Fi or a hotspot, so friends can't join yet. You can still play against bots.",
                        style = MaterialTheme.typography.bodyLarge, color = Ink, textAlign = TextAlign.Center)
                }
            }
            Spacer(Modifier.height(14.dp))
        }
        Column(Modifier.weight(1f).verticalScroll(rememberScrollState()), Arrangement.spacedBy(8.dp)) {
            g.players.forEach { p -> LobbyRow(p, g, vm) }
        }
        Spacer(Modifier.height(10.dp))
        Text("Change your character", style = MaterialTheme.typography.labelLarge, color = Cream)
        Spacer(Modifier.height(6.dp))
        MemePicker(g.player(g.you)?.meme ?: ui.meme) { vm.setMeme(it); vm.play(Sfx.Clip.POP) }
        Spacer(Modifier.height(12.dp))
        if (g.isHost) {
            val missing = GameEngine.MIN_PLAYERS - g.players.size
            Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                BigButton("Add bot", { vm.send("addBot") }, Modifier.weight(1f), Cream, enabled = g.players.size < GameEngine.MAX_PLAYERS)
                BigButton(
                    if (missing > 0) "Need $missing more" else "Start battle", { vm.send("start") },
                    Modifier.weight(1.6f), Magenta, Cream, enabled = missing <= 0,
                )
            }
        } else {
            Text("Waiting for ${g.player(g.hostId)?.name ?: "the host"} to start…", style = MaterialTheme.typography.titleMedium, color = Marigold)
        }
        Spacer(Modifier.height(34.dp))
    }
}

@Composable
private fun LobbyRow(p: PlayerView, g: Snapshot, vm: GameViewModel) {
    Row(
        Modifier.fillMaxWidth().clip(RoundedCornerShape(16.dp)).background(TealDeep).padding(10.dp, 6.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        MemeArt(p.meme, Modifier.height(56.dp))
        Spacer(Modifier.width(10.dp))
        Column(Modifier.weight(1f)) {
            Text(p.name + if (p.id == g.you) " (you)" else "", style = MaterialTheme.typography.titleMedium, color = Cream, maxLines = 1, overflow = TextOverflow.Ellipsis)
            Text(Roster.byId(p.meme).name, style = MaterialTheme.typography.bodyMedium, color = Mint)
        }
        if (p.bot && g.isHost) SmallButton("Remove", { vm.send("removeBot") { put("id", p.id) } })
        else if (p.bot || p.id == g.hostId) Text(if (p.bot) "Bot" else "Host", style = MaterialTheme.typography.labelLarge, color = Marigold)
    }
}

@Composable
private fun ChampionScreen(g: Snapshot, vm: GameViewModel) {
    val ranked = g.players.sortedWith(compareByDescending<PlayerView> { it.score }.thenByDescending { it.wins })
    val champs = ranked.filter { it.score == ranked[0].score && it.wins == ranked[0].wins }
    val bob = rememberBob(350)
    androidx.compose.runtime.LaunchedEffect(Unit) { vm.play(Sfx.Clip.WIN, rate = .8f) }
    Column(
        Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(20.dp, 12.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        Text(if (champs.size > 1) "It's a tie!" else "Meme champion", style = MaterialTheme.typography.headlineMedium, color = Cream)
        Row(horizontalArrangement = Arrangement.Center) {
            champs.take(3).forEach { MemeArt(it.meme, Modifier.height(if (champs.size > 1) 150.dp else 250.dp), bob = { bob.value * 2 }) }
        }
        Text(
            champs.joinToString(" & ") { it.name }, style = MaterialTheme.typography.displayLarge.copy(fontSize = 40.sp, lineHeight = 42.sp),
            color = Marigold, textAlign = TextAlign.Center,
        )
        if (champs.size == 1) Text("“${Roster.byId(champs[0].meme).catchphrase}”", style = MaterialTheme.typography.bodyLarge, color = Mint)
        Spacer(Modifier.height(16.dp))
        Column(Modifier.fillMaxWidth().sticker(Cream).padding(16.dp), Arrangement.spacedBy(10.dp)) {
            ranked.forEach { p ->
                Row(verticalAlignment = Alignment.CenterVertically) {
                    MemeArt(p.meme, Modifier.height(40.dp))
                    Text(p.name + if (p.id == g.you) " (you)" else "", Modifier.weight(1f).padding(start = 10.dp), style = MaterialTheme.typography.titleMedium, color = Ink, maxLines = 1, overflow = TextOverflow.Ellipsis)
                    Text("${p.wins} ${if (p.wins == 1) "win" else "wins"}", style = MaterialTheme.typography.bodyMedium, color = Ink)
                    Text("${p.score}", Modifier.width(64.dp), style = MaterialTheme.typography.titleMedium, color = Magenta, textAlign = TextAlign.End)
                }
            }
        }
        Spacer(Modifier.height(18.dp))
        if (g.isHost) BigButton("Play again", { vm.send("again") }, Modifier.fillMaxWidth())
        else Text("The host can start another game.", style = MaterialTheme.typography.titleMedium, color = Cream)
        Spacer(Modifier.height(10.dp))
        SmallButton(if (g.isHost) "Close room" else "Leave", vm::leave)
        Spacer(Modifier.height(36.dp))
    }
}
