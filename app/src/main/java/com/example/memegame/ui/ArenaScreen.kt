package com.example.memegame.ui

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.tween
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxScope
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.onClick
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.memegame.GameViewModel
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
import kotlinx.coroutines.delay

@Composable
fun ArenaScreen(g: Snapshot, vm: GameViewModel) {
    val a = g.player(g.a) ?: return
    val b = g.player(g.b) ?: return
    LaunchedEffect(g.matchNo, g.phase) {
        when (g.phase) {
            Phase.INTRO -> vm.play(Sfx.Clip.TUNG)
            Phase.VOTE -> vm.play(Sfx.Clip.POP)
            Phase.RESULT -> vm.play(Sfx.Clip.WIN)
            else -> Unit
        }
    }
    Column(Modifier.fillMaxSize().padding(horizontal = 16.dp)) {
        Text(
            "Fight ${g.matchNo} of ${g.matchTotal}", Modifier.padding(top = 8.dp),
            style = MaterialTheme.typography.labelLarge, color = Mint,
        )
        Text(g.prompt, style = MaterialTheme.typography.headlineMedium, color = Cream)
        Spacer(Modifier.height(8.dp))
        TimerBar(g)
        Spacer(Modifier.height(8.dp))
        Box(Modifier.weight(1f).fillMaxWidth()) {
            Row(Modifier.fillMaxSize()) {
                Fighter(a, g, vm, left = true, Modifier.weight(1f))
                Fighter(b, g, vm, left = false, Modifier.weight(1f))
            }
            if (g.phase == Phase.INTRO) {
                Text(
                    "VS", Modifier.align(Alignment.Center).graphicsLayer { rotationZ = -8f }
                        .sticker(Magenta, 16.dp).padding(16.dp, 8.dp),
                    style = MaterialTheme.typography.displayLarge, color = Cream,
                )
            }
            FloatingReactions(g)
        }
        Column(
            Modifier.fillMaxWidth().heightIn(min = 230.dp, max = 330.dp).verticalScroll(rememberScrollState()).padding(top = 8.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            when (g.phase) {
                Phase.INTRO -> Note(if (g.isFighter) "You're up. Get ready to roast!" else "You're a judge for this one.")
                Phase.ATTACK -> if (g.isFighter) key(g.matchNo) { AttackPanel(g, vm) } else Note("The fighters are choosing their roasts…")
                Phase.CLASH -> if (g.isFighter) MashButton(vm) else {
                    Note("Watch closely. You vote next.")
                    ReactionBar(vm)
                }
                Phase.VOTE -> if (g.isFighter) {
                    Note("Judges are voting: ${g.done.size} in")
                    ReactionBar(vm)
                } else VotePanel(a, b, g, vm)
                Phase.RESULT -> ResultPanel(a, b, g, vm)
                else -> Unit
            }
        }
        Spacer(Modifier.height(30.dp))
    }
}

@Composable
private fun Note(text: String) = Text(
    text, Modifier.fillMaxWidth().padding(vertical = 14.dp),
    style = MaterialTheme.typography.titleMedium, color = Marigold, textAlign = TextAlign.Center,
)

@Composable
private fun TimerBar(g: Snapshot) {
    val left = remember { Animatable(1f) }
    LaunchedEffect(g.matchNo, g.phase) {
        left.snapTo(g.remainingMs.toFloat() / g.phaseMs.coerceAtLeast(1))
        left.animateTo(0f, tween(g.remainingMs.toInt(), easing = LinearEasing))
    }
    Box(Modifier.fillMaxWidth().height(10.dp).clip(RoundedCornerShape(5.dp)).background(Ink)) {
        Box(
            Modifier.fillMaxSize().graphicsLayer {
                scaleX = left.value
                transformOrigin = androidx.compose.ui.graphics.TransformOrigin(0f, .5f)
            }.background(Marigold)
        )
    }
}

@Composable
private fun Fighter(p: PlayerView, g: Snapshot, vm: GameViewModel, left: Boolean, modifier: Modifier) {
    val foe = if (p.id == g.a) g.b else g.a
    val hype = g.hype[p.id] ?: 0
    val foeHype = g.hype[foe] ?: 0
    val swing = remember(g.matchNo) { Animatable(0f) }
    val hurt = remember(g.matchNo) { Animatable(0f) }
    val enter = remember(g.matchNo) { Animatable(1f) }
    val bob = rememberBob(if (left) 850 else 980)
    val dir = if (left) 1f else -1f
    val lost = g.phase == Phase.RESULT && g.winner != 0 && g.winner != p.id
    val fall by animateFloatAsState(if (lost) 1f else 0f, tween(500), label = "fall")

    LaunchedEffect(g.matchNo) { enter.animateTo(0f, tween(450)) }
    LaunchedEffect(hype) {
        if (g.phase == Phase.CLASH && hype > 0) {
            vm.play(Sfx.Clip.HIT, .6f, if (left) 1f else 1.25f)
            swing.animateTo(1f, tween(70))
            swing.animateTo(0f, tween(130))
        }
    }
    LaunchedEffect(foeHype) {
        if (g.phase == Phase.CLASH && foeHype > 0) {
            hurt.animateTo(1f, tween(60))
            hurt.animateTo(0f, tween(140))
        }
    }

    Column(modifier.fillMaxHeight(), horizontalAlignment = Alignment.CenterHorizontally) {
        Text(
            p.name + if (p.id == g.you) " (you)" else "", style = MaterialTheme.typography.titleMedium,
            color = if (left) Marigold else Mint, maxLines = 1, overflow = TextOverflow.Ellipsis,
        )
        Text(Roster.byId(p.meme).name, style = MaterialTheme.typography.bodyMedium, color = Cream, maxLines = 1, overflow = TextOverflow.Ellipsis)
        if (g.phase >= Phase.CLASH) {
            Spacer(Modifier.height(6.dp))
            HypeBar(hype, if (left) Marigold else Mint)
            Spacer(Modifier.height(6.dp))
            Box(
                Modifier.padding(horizontal = 4.dp).fillMaxWidth().sticker(Cream, 14.dp, 3.dp).padding(10.dp, 8.dp),
                contentAlignment = Alignment.Center,
            ) {
                Text(g.moves[p.id].orEmpty(), style = MaterialTheme.typography.labelLarge, color = Ink, textAlign = TextAlign.Center)
            }
        } else if (g.phase == Phase.ATTACK) {
            Spacer(Modifier.height(6.dp))
            Text(if (p.id in g.done) "Locked in" else "Thinking…", style = MaterialTheme.typography.labelLarge, color = Cream)
        }
        Box(Modifier.weight(1f).fillMaxWidth(), contentAlignment = Alignment.BottomCenter) {
            MemeArt(
                p.meme,
                Modifier.fillMaxHeight().graphicsLayer {
                    translationX = dir * (swing.value * 34f - hurt.value * 16f) * density - dir * enter.value * 260 * density +
                        dir * fall * 45 * density
                    // Shrinks as it falls so the knocked-out loser stays on screen.
                    scaleX = 1f - fall * .4f
                    scaleY = scaleX
                    rotationZ = dir * (swing.value * 9f - hurt.value * 8f - fall * 78f)
                    transformOrigin = androidx.compose.ui.graphics.TransformOrigin(.5f, .95f)
                },
                faceLeft = !left, swing = { swing.value }, bob = { bob.value },
            )
        }
    }
}

@Composable
private fun HypeBar(hype: Int, color: Color) {
    val f by animateFloatAsState(hype / GameEngine.MAX_HYPE.toFloat(), label = "hype")
    Box(
        Modifier.padding(horizontal = 4.dp).fillMaxWidth().height(20.dp).clip(RoundedCornerShape(10.dp)).background(Ink)
            .border(2.dp, Ink, RoundedCornerShape(10.dp)),
    ) {
        Box(Modifier.fillMaxHeight().fillMaxWidth(f.coerceIn(0f, 1f)).background(color))
        Text("Hype $hype", Modifier.align(Alignment.Center).clip(RoundedCornerShape(6.dp)).background(Ink).padding(horizontal = 6.dp),
            style = MaterialTheme.typography.labelLarge.copy(fontSize = 12.sp, lineHeight = 15.sp), color = Cream)
    }
}

@Composable
private fun AttackPanel(g: Snapshot, vm: GameViewModel) {
    val picked = g.moves[g.you]
    if (picked != null) {
        Note("Locked in: “$picked”")
        return
    }
    var custom by rememberSaveable { mutableStateOf("") }
    fun choose(text: String) {
        vm.play(Sfx.Clip.POP)
        vm.send("move") { put("text", text) }
    }
    Column(verticalArrangement = Arrangement.spacedBy(9.dp)) {
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
            Box(Modifier.weight(1f).sticker(Cream, drop = 3.dp).padding(10.dp, 4.dp, 10.dp, 8.dp)) {
                Field(custom, { custom = it.take(GameEngine.MAX_LINE) }, "Write your own roast") {
                    if (custom.isNotBlank()) choose(custom)
                }
            }
            BigButton("Send", { choose(custom) }, fill = Magenta, ink = Cream, enabled = custom.isNotBlank())
        }
        g.hand.forEach { line ->
            Box(
                Modifier.fillMaxWidth().heightIn(min = 48.dp).sticker(Marigold, 14.dp, 3.dp)
                    .clickable(role = Role.Button) { choose(line) }.padding(14.dp, 10.dp),
                contentAlignment = Alignment.CenterStart,
            ) { Text(line, style = MaterialTheme.typography.titleMedium.copy(fontSize = 15.sp), color = Ink) }
        }
        Spacer(Modifier.height(4.dp))
    }
}

@Composable
private fun MashButton(vm: GameViewModel) {
    var pending by remember { mutableIntStateOf(0) }
    var down by remember { mutableStateOf(false) }
    // Taps are bundled so fast mashing doesn't flood the host.
    LaunchedEffect(Unit) {
        while (true) {
            delay(150)
            if (pending > 0) {
                val n = pending
                pending = 0
                vm.send("tap") { put("n", n) }
            }
        }
    }
    Box(
        Modifier.padding(top = 12.dp).size(170.dp).graphicsLayer { val s = if (down) .92f else 1f; scaleX = s; scaleY = s }
            .sticker(Magenta, 85.dp, 8.dp)
            .semantics {
                contentDescription = "Tap fast to build hype"
                onClick { pending++; true }
            }
            .pointerInput(Unit) {
                detectTapGestures(onPress = {
                    pending++
                    down = true
                    tryAwaitRelease()
                    down = false
                })
            },
        contentAlignment = Alignment.Center,
    ) { Text("TAP\nFAST!", style = MaterialTheme.typography.displayLarge.copy(fontSize = 36.sp, lineHeight = 36.sp), color = Cream, textAlign = TextAlign.Center) }
}

@Composable
private fun VotePanel(a: PlayerView, b: PlayerView, g: Snapshot, vm: GameViewModel) {
    val mine = g.votes[g.you]
    Note(if (mine == null) "Who won? Your vote decides." else "Voted. You can still change your mind.")
    Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
        listOf(a to Marigold, b to Mint).forEach { (p, color) ->
            Box(
                Modifier.weight(1f).heightIn(min = 84.dp).sticker(if (mine == p.id) Magenta else color)
                    .clickable(role = Role.Button) {
                        vm.play(Sfx.Clip.POP)
                        vm.send("vote") { put("id", p.id) }
                    }.padding(12.dp),
                contentAlignment = Alignment.Center,
            ) {
                Text(
                    if (mine == p.id) "✓ ${p.name}" else "Vote ${p.name}", style = MaterialTheme.typography.titleMedium,
                    color = if (mine == p.id) Cream else Ink, textAlign = TextAlign.Center,
                )
            }
        }
    }
    ReactionBar(vm)
}

@Composable
private fun ResultPanel(a: PlayerView, b: PlayerView, g: Snapshot, vm: GameViewModel) {
    val w = g.player(g.winner)
    Text(
        if (w == null) "It's a draw!" else if (w.id == g.you) "You win!" else "${w.name} wins!",
        Modifier.padding(top = 6.dp), style = MaterialTheme.typography.displayLarge.copy(fontSize = 38.sp, lineHeight = 40.sp),
        color = Marigold, textAlign = TextAlign.Center,
    )
    if (g.byHype) Text("Votes were tied, so hype decided it.", style = MaterialTheme.typography.bodyLarge, color = Mint)
    Spacer(Modifier.height(10.dp))
    Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
        listOf(a, b).forEach { p ->
            val voters = g.votes.filterValues { it == p.id }.keys.mapNotNull { g.player(it)?.name }
            Column(
                Modifier.weight(1f).clip(RoundedCornerShape(16.dp)).background(TealDeep).padding(12.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
            ) {
                Text("${voters.size} ${if (voters.size == 1) "vote" else "votes"}", style = MaterialTheme.typography.headlineMedium, color = Cream)
                Text(voters.joinToString().ifEmpty { "Nobody" }, style = MaterialTheme.typography.bodyMedium, color = Mint, textAlign = TextAlign.Center)
                Text("+${g.gains[p.id] ?: 0} points", style = MaterialTheme.typography.labelLarge, color = Marigold)
            }
        }
    }
    ReactionBar(vm)
}

@Composable
private fun ReactionBar(vm: GameViewModel) {
    Row(Modifier.fillMaxWidth().padding(top = 12.dp), Arrangement.SpaceEvenly) {
        Roster.reactions.forEach { e ->
            Box(
                Modifier.size(48.dp).clip(RoundedCornerShape(14.dp)).background(TealDeep)
                    .clickable(role = Role.Button) { vm.send("react") { put("e", e) } },
                contentAlignment = Alignment.Center,
            ) { Text(e, fontSize = 24.sp) }
        }
    }
}

@Composable
private fun BoxScope.FloatingReactions(g: Snapshot) {
    g.reactions.forEach { r ->
        key(g.matchNo, r.seq) {
            val t = remember { Animatable(0f) }
            LaunchedEffect(Unit) { t.animateTo(1f, tween(1800, easing = LinearEasing)) }
            if (t.value < 1f) {
                Text(
                    r.emoji,
                    Modifier.align(Alignment.BottomCenter).offset(x = ((r.seq * 67) % 280 - 140).dp)
                        .graphicsLayer {
                            translationY = -t.value * 260 * density
                            // Shrinks away rather than fading: fading clips the tall emoji glyphs.
                            scaleX = 1f - t.value * t.value
                            scaleY = scaleX
                        },
                    fontSize = 38.sp, lineHeight = 50.sp,
                )
            }
        }
    }
}
