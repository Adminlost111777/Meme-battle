package com.example.memegame

import android.graphics.Bitmap
import android.graphics.Canvas
import android.os.Looper
import androidx.activity.compose.setContent
import androidx.compose.ui.test.SemanticsNodeInteraction
import androidx.compose.ui.test.hasContentDescription
import androidx.compose.ui.test.hasSetTextAction
import androidx.compose.ui.test.hasText
import androidx.compose.ui.test.junit4.createAndroidComposeRule
import androidx.compose.ui.test.onAllNodesWithText
import androidx.compose.ui.test.onFirst
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performScrollTo
import androidx.compose.ui.test.performTextInput
import com.example.memegame.game.Phase
import com.example.memegame.game.Snapshot
import com.example.memegame.net.ClientSession
import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.Shadows.shadowOf
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode
import java.io.File

/** Plays the real app as host, with two network players, and saves screenshots to build/screens. */
@RunWith(RobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(sdk = [35], qualifiers = "w411dp-h891dp-xhdpi")
class UiTest {
    @get:Rule val rule = createAndroidComposeRule<MainActivity>()

    private val vm get() = androidx.lifecycle.ViewModelProvider(rule.activity)[GameViewModel::class.java]

    /** Lets real time (network, game clock) and UI time pass together. */
    private fun run(ms: Int) = repeat(ms / 50) {
        Thread.sleep(50)
        shadowOf(Looper.getMainLooper()).idle()
        rule.mainClock.advanceTimeBy(50)
    }

    private fun waitFor(what: String, ok: (Snapshot) -> Boolean): Snapshot {
        repeat(400) {
            vm.ui.value.game?.let { if (ok(it)) return it }
            run(50)
        }
        error("Timed out: $what; ${vm.ui.value}")
    }

    private fun shot(name: String) {
        val f = File("build/screens/$name.png").apply { parentFile!!.mkdirs() }
        val view = rule.activity.window.decorView
        val bitmap = Bitmap.createBitmap(view.width, view.height, Bitmap.Config.ARGB_8888)
        view.draw(Canvas(bitmap))
        f.outputStream().use { bitmap.compress(Bitmap.CompressFormat.PNG, 90, it) }
    }

    private fun text(s: String): SemanticsNodeInteraction = rule.onAllNodesWithText(s, substring = true).onFirst()

    @Test fun hostPlaysAFight() {
        rule.mainClock.autoAdvance = false
        run(300)
        shot("1-home")
        rule.onNode(hasSetTextAction() and hasText("Your name")).performScrollTo().performTextInput("Mia")
        run(200)
        text("Host a battle").performScrollTo().performClick()
        waitFor("lobby") { it.phase == Phase.LOBBY }
        val c1 = ClientSession("127.0.0.1", "token-asha", "Asha", "sheru")
        val c2 = ClientSession("127.0.0.1", "token-ravi", "Ravi", "chai")
        val friends = listOf(c1, c2)
        try {
            waitFor("friends") { it.players.size == 3 }
            text("Add bot").performClick()
            waitFor("bot") { it.players.size == 4 }
            run(300)
            shot("2-lobby")
            text("Start battle").performClick()
            waitFor("intro") { it.phase == Phase.INTRO }
            run(900)
            shot("3-intro")
            val s = waitFor("attack") { it.phase == Phase.ATTACK }
            run(300)
            shot("4-attack")
            if (s.isFighter) text(s.hand[0]).performScrollTo().performClick()
            friends.forEach { f ->
                f.state.value!!.let { if (it.isFighter) f.send(JSONObject().put("t", "move").put("text", it.hand[0])) }
            }
            waitFor("clash") { it.phase == Phase.CLASH }
            repeat(12) {
                if (s.isFighter) rule.onNode(hasContentDescription("Tap fast to build hype")).performClick()
                friends.forEach { f ->
                    f.send(JSONObject().put("t", "tap").put("n", 2))
                    f.send(JSONObject().put("t", "react").put("e", "🔥"))
                }
                run(200)
            }
            shot("5-clash")
            waitFor("vote") { it.phase == Phase.VOTE }
            run(200)
            if (!s.isFighter) text("Vote ${s.player(s.a)!!.name}").performClick()
            run(200)
            shot("6-vote")
            friends.forEach { it.send(JSONObject().put("t", "vote").put("id", s.a)) }
            val r = waitFor("result") { it.phase == Phase.RESULT }
            // The bot votes at random, so work out who should have won from the votes, then hype.
            val expected = listOf(r.a, r.b).maxWith(
                compareBy({ f -> r.votes.values.count { it == f } }, { f -> r.hype.getValue(f) })
            )
            assertEquals(expected, r.winner)
            run(800)
            shot("7-result")
        } finally {
            friends.forEach { it.close() }
            vm.leave()
        }
    }

    @Test fun allCharactersDraw() {
        rule.mainClock.autoAdvance = false
        for ((name, swing) in listOf("cast-idle" to 0f, "cast-strike" to 1f)) {
            rule.activity.runOnUiThread { rule.activity.setCastSheet(swing) }
            run(200)
            shot(name)
        }
    }
}

private fun MainActivity.setCastSheet(swing: Float) = setContent {
    com.example.memegame.ui.Sunburst {
        androidx.compose.foundation.layout.Column {
            com.example.memegame.game.Roster.all.chunked(2).forEach { row ->
                androidx.compose.foundation.layout.Row(androidx.compose.ui.Modifier.weight(1f)) {
                    row.forEach {
                        com.example.memegame.ui.MemeArt(it.id, androidx.compose.ui.Modifier.weight(1f), swing = { swing })
                    }
                }
            }
        }
    }
}
