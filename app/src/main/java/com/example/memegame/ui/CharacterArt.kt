package com.example.memegame.ui

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.rotate
import androidx.compose.ui.graphics.drawscope.scale
import androidx.compose.ui.graphics.drawscope.withTransform
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import com.example.memegame.game.Roster
import com.example.memegame.ui.theme.Ink

/**
 * Draws a character on a 200 x 240 stage, facing right.
 * [swing] is 0 at rest and 1 at full strike; [bob] is the idle breathing cycle, -1..1.
 * Both are lambdas so animating them only redraws, without recomposing.
 */
@Composable
fun MemeArt(
    id: String,
    modifier: Modifier = Modifier,
    faceLeft: Boolean = false,
    swing: () -> Float = { 0f },
    bob: () -> Float = { 0f },
) {
    val name = Roster.byId(id).name
    Canvas(modifier.aspectRatio(200f / 240f).semantics { contentDescription = name }) {
        val k = size.width / 200f
        withTransform({
            scale(k, k, Offset.Zero)
            if (faceLeft) scale(-1f, 1f, Offset(100f, 0f))
        }) {
            drawOval(Color(0x44000000), Offset(35f, 222f), Size(130f, 16f))
            val b = bob()
            withTransform({ scale(1f - b * .012f, 1f + b * .018f, Offset(100f, 230f)) }) {
                val pen = Pen(this)
                when (id) {
                    "tung" -> pen.tung(swing())
                    "sheru" -> pen.sheru(swing())
                    "tralalero" -> pen.shark(swing())
                    "ballerina" -> pen.ballerina(swing())
                    "patapim" -> pen.patapim(swing())
                    "banana" -> pen.banana(swing())
                    "lirili" -> pen.lirili(swing())
                    else -> pen.chai(swing())
                }
            }
        }
    }
}

/** Sticker-style drawing: every shape gets a thick ink outline. */
private class Pen(val d: DrawScope) {
    private val outline = Stroke(5f, cap = StrokeCap.Round, join = StrokeJoin.Round)

    fun shape(c: Color, build: Path.() -> Unit) {
        val p = Path().apply(build).apply { close() }
        d.drawPath(p, c)
        d.drawPath(p, Ink, style = outline)
    }

    fun flat(c: Color, build: Path.() -> Unit) = d.drawPath(Path().apply(build).apply { close() }, c)

    fun oval(cx: Float, cy: Float, rx: Float, ry: Float, c: Color, ink: Boolean = true) {
        val o = Offset(cx - rx, cy - ry)
        val s = Size(rx * 2, ry * 2)
        d.drawOval(c, o, s)
        if (ink) d.drawOval(Ink, o, s, style = outline)
    }

    fun limb(c: Color, w: Float, vararg p: Float) {
        val path = Path().apply {
            moveTo(p[0], p[1])
            if (p.size == 6) quadraticTo(p[2], p[3], p[4], p[5]) else lineTo(p[2], p[3])
        }
        d.drawPath(path, Ink, style = Stroke(w + 9f, cap = StrokeCap.Round))
        d.drawPath(path, c, style = Stroke(w, cap = StrokeCap.Round))
    }

    fun mark(w: Float, c: Color = Ink, build: Path.() -> Unit) =
        d.drawPath(Path().apply(build), c, style = Stroke(w, cap = StrokeCap.Round, join = StrokeJoin.Round))

    fun eye(cx: Float, cy: Float, r: Float, look: Float = .3f) {
        oval(cx, cy, r, r, Color.White)
        oval(cx + r * look, cy, r * .5f, r * .5f, Ink, ink = false)
        oval(cx + r * look + r * .16f, cy - r * .18f, r * .16f, r * .16f, Color.White, ink = false)
    }

    fun turn(deg: Float, x: Float, y: Float, block: Pen.() -> Unit) =
        d.rotate(deg, Offset(x, y)) { Pen(this).block() }
}

private val Wood = Color(0xFFC98B4E)
private val WoodDark = Color(0xFF8F5A2B)
private val Gold = Color(0xFFFFC933)
private val Tan = Color(0xFFF2C993)

private fun Pen.tung(s: Float) {
    limb(Wood, 11f, 84f, 185f, 80f, 224f); limb(Wood, 11f, 116f, 185f, 122f, 224f)
    oval(76f, 226f, 15f, 7f, WoodDark); oval(128f, 226f, 15f, 7f, WoodDark)
    limb(Wood, 11f, 66f, 120f, 40f, 140f, 48f, 168f)
    // Log body
    shape(Wood) {
        moveTo(62f, 34f); lineTo(138f, 34f); quadraticTo(144f, 110f, 136f, 192f)
        quadraticTo(100f, 206f, 64f, 192f); quadraticTo(56f, 110f, 62f, 34f)
    }
    oval(100f, 34f, 38f, 13f, Color(0xFFE8B878)); oval(100f, 34f, 20f, 6f, Color(0xFFC98B4E), ink = false)
    mark(3f, WoodDark) {
        moveTo(74f, 140f); quadraticTo(78f, 160f, 74f, 184f); moveTo(92f, 150f); lineTo(94f, 190f)
        moveTo(122f, 138f); quadraticTo(118f, 160f, 122f, 180f)
    }
    eye(84f, 76f, 15f); eye(120f, 76f, 15f)
    mark(6f) { moveTo(68f, 56f); lineTo(92f, 60f); moveTo(112f, 60f); lineTo(136f, 56f) }
    shape(WoodDark) { moveTo(101f, 84f); lineTo(112f, 104f); lineTo(97f, 104f) }
    mark(5f) { moveTo(82f, 118f); quadraticTo(104f, 132f, 124f, 114f) }
    turn(-20f + s * 95f, 136f, 124f) {
        shape(Color(0xFFE3A868)) {
            moveTo(156f, 118f); lineTo(163f, 40f); quadraticTo(174f, 26f, 185f, 40f); lineTo(168f, 120f)
        }
        limb(Wood, 11f, 136f, 124f, 152f, 134f, 162f, 116f)
    }
}

private fun Pen.sheru(s: Float) {
    val suit = Color(0xFFFFFBF2)
    val fur = Color(0xFFEBA43C)
    val mane = Color(0xFF9A4A18)
    shape(suit) { moveTo(72f, 170f); lineTo(100f, 170f); lineTo(94f, 222f); lineTo(68f, 222f) }
    shape(suit) { moveTo(100f, 170f); lineTo(130f, 170f); lineTo(134f, 222f); lineTo(108f, 222f) }
    oval(78f, 226f, 17f, 7f, Ink); oval(126f, 226f, 17f, 7f, Ink)
    limb(suit, 17f, 60f, 126f, 34f, 146f, 46f, 172f); oval(47f, 178f, 10f, 10f, fur)
    shape(suit) {
        moveTo(56f, 114f); quadraticTo(100f, 100f, 146f, 114f); lineTo(138f, 188f); lineTo(64f, 188f)
    }
    shape(Color(0xFFE9E0CF)) { moveTo(82f, 110f); lineTo(120f, 110f); lineTo(101f, 160f) }
    mark(4f) { moveTo(101f, 160f); lineTo(101f, 186f) }
    oval(108f, 170f, 2.5f, 2.5f, Ink, ink = false); oval(108f, 180f, 2.5f, 2.5f, Ink, ink = false)
    mark(9f) { moveTo(80f, 112f); quadraticTo(101f, 152f, 122f, 112f) }
    mark(5f, Gold) { moveTo(80f, 112f); quadraticTo(101f, 152f, 122f, 112f) }
    oval(101f, 138f, 8f, 8f, Gold)
    // Mane: a ring of tufts
    shape(mane) {
        for (i in 0 until 28) {
            val a = i * Math.PI / 14
            val r = if (i % 2 == 0) 58.0 else 47.0
            val x = (101 + r * Math.cos(a)).toFloat()
            val y = (64 + r * Math.sin(a)).toFloat()
            if (i == 0) moveTo(x, y) else lineTo(x, y)
        }
    }
    oval(70f, 32f, 11f, 11f, fur); oval(132f, 32f, 11f, 11f, fur)
    oval(101f, 66f, 37f, 38f, fur)
    oval(103f, 84f, 21f, 15f, Color(0xFFFFE3B0))
    shape(Ink) { moveTo(94f, 73f); lineTo(114f, 73f); lineTo(104f, 82f) }
    mark(4f) { moveTo(104f, 82f); lineTo(104f, 88f); quadraticTo(112f, 96f, 120f, 86f) }
    // Aviators
    shape(Color(0xFF2B2540)) { moveTo(66f, 50f); lineTo(98f, 50f); quadraticTo(98f, 72f, 82f, 71f); quadraticTo(68f, 70f, 66f, 50f) }
    shape(Color(0xFF2B2540)) { moveTo(106f, 50f); lineTo(138f, 50f); quadraticTo(136f, 70f, 122f, 71f); quadraticTo(106f, 72f, 106f, 50f) }
    mark(4f, Gold) { moveTo(64f, 49f); lineTo(140f, 49f) }
    mark(3f, Color.White) { moveTo(74f, 62f); lineTo(82f, 55f); moveTo(114f, 62f); lineTo(122f, 55f) }
    turn(-s * 70f, 142f, 126f) {
        limb(suit, 17f, 142f, 126f, 172f, 146f, 160f, 168f)
        oval(160f, 173f, 12f, 11f, fur)
        mark(5f, Gold) { moveTo(152f, 164f); lineTo(169f, 164f) }
    }
}

private fun Pen.shark(s: Float) {
    val blue = Color(0xFF4F8FC0)
    val shoe = Color(0xFF2456D6)
    fun leg(x: Float, foot: Float) {
        limb(blue, 14f, x, 170f, foot, 212f)
        shape(shoe) {
            moveTo(foot - 11f, 208f); lineTo(foot + 6f, 208f); quadraticTo(foot + 10f, 216f, foot + 25f, 218f)
            lineTo(foot + 25f, 228f); lineTo(foot - 12f, 228f)
        }
        mark(5f, Color.White) { moveTo(foot - 8f, 226f); lineTo(foot + 22f, 226f) }
        mark(3f, Color.White) { moveTo(foot - 4f, 218f); quadraticTo(foot + 4f, 222f, foot + 12f, 216f) }
    }
    leg(62f, 48f - s * 6f); leg(94f, 92f); 
    turn(-s * 55f, 126f, 172f) { leg(126f, 138f) }
    shape(blue) { moveTo(40f, 130f); lineTo(6f, 84f); lineTo(20f, 132f); lineTo(4f, 172f); lineTo(46f, 156f) }
    shape(blue) { moveTo(74f, 92f); quadraticTo(72f, 58f, 58f, 44f); quadraticTo(100f, 52f, 114f, 86f) }
    shape(blue) {
        moveTo(30f, 140f); quadraticTo(64f, 76f, 130f, 80f); quadraticTo(176f, 84f, 194f, 116f)
        quadraticTo(180f, 128f, 168f, 132f); quadraticTo(174f, 146f, 150f, 162f); quadraticTo(84f, 200f, 30f, 140f)
    }
    flat(Color(0xFFEAF4FA)) {
        moveTo(46f, 150f); quadraticTo(100f, 158f, 162f, 134f); quadraticTo(168f, 146f, 147f, 159f)
        quadraticTo(90f, 188f, 46f, 150f)
    }
    shape(Color(0xFF7A1B32)) { moveTo(186f, 121f); quadraticTo(154f, 126f, 132f, 124f); quadraticTo(148f, 146f, 168f, 136f) }
    flat(Color.White) {
        moveTo(138f, 125f); lineTo(144f, 134f); lineTo(149f, 126f); lineTo(155f, 134f); lineTo(161f, 126f)
        lineTo(167f, 132f); lineTo(172f, 124f)
    }
    eye(148f, 104f, 10f)
    mark(5f) { moveTo(136f, 90f); lineTo(158f, 94f) }
    mark(4f) { moveTo(108f, 114f); lineTo(104f, 132f); moveTo(98f, 114f); lineTo(94f, 132f) }
    shape(blue) { moveTo(84f, 146f); quadraticTo(92f, 168f, 74f, 186f); quadraticTo(64f, 164f, 68f, 144f) }
}

private fun Pen.ballerina(s: Float) {
    val skin = Color(0xFFF3C6A0)
    val pink = Color(0xFFFF8FB8)
    limb(skin, 10f, 96f, 168f, 94f, 220f)
    turn(-s * 60f, 106f, 166f) {
        limb(skin, 10f, 106f, 166f, 142f, 176f, 128f, 206f)
        oval(127f, 208f, 8f, 7f, pink)
    }
    shape(pink) { moveTo(85f, 212f); lineTo(103f, 212f); lineTo(97f, 232f); lineTo(90f, 232f) }
    limb(skin, 9f, 84f, 120f, 44f, 116f, 38f, 82f)
    shape(pink) { moveTo(80f, 108f); lineTo(122f, 108f); lineTo(116f, 154f); lineTo(86f, 154f) }
    shape(Color(0xFFFFC4DA)) {
        moveTo(86f, 146f); quadraticTo(40f, 148f, 34f, 170f); quadraticTo(48f, 180f, 60f, 172f)
        quadraticTo(74f, 186f, 88f, 175f); quadraticTo(101f, 188f, 114f, 175f); quadraticTo(130f, 186f, 142f, 172f)
        quadraticTo(156f, 180f, 168f, 168f); quadraticTo(160f, 148f, 116f, 146f)
    }
    turn(s * 60f, 118f, 120f) {
        limb(skin, 9f, 118f, 120f, 158f, 116f, 166f, 80f)
    }
    // Cup head
    mark(17f) { moveTo(140f, 48f); cubicTo(172f, 40f, 170f, 84f, 134f, 78f) }
    mark(8f, Color(0xFFFFF7EA)) { moveTo(140f, 48f); cubicTo(172f, 40f, 170f, 84f, 134f, 78f) }
    shape(Color(0xFFFFF7EA)) {
        moveTo(56f, 34f); lineTo(146f, 34f); quadraticTo(144f, 100f, 112f, 104f); lineTo(90f, 104f)
        quadraticTo(58f, 100f, 56f, 34f)
    }
    oval(101f, 34f, 45f, 13f, Color(0xFF8A5530)); oval(101f, 35f, 24f, 6f, Color(0xFFF6E3C6), ink = false)
    mark(4f, Color(0xAAFFFFFF)) {
        moveTo(88f, 16f); quadraticTo(82f, 8f, 90f, 0f); moveTo(112f, 16f); quadraticTo(106f, 8f, 114f, 0f)
    }
    eye(86f, 66f, 9f); eye(118f, 66f, 9f)
    mark(3f) { moveTo(76f, 58f); lineTo(70f, 53f); moveTo(128f, 58f); lineTo(134f, 53f) }
    oval(76f, 80f, 6f, 4f, pink, ink = false); oval(128f, 80f, 6f, 4f, pink, ink = false)
    shape(Color(0xFFD81E5B)) { moveTo(94f, 82f); quadraticTo(102f, 78f, 111f, 82f); quadraticTo(102f, 94f, 94f, 82f) }
}

private fun Pen.patapim(s: Float) {
    val leaf = Color(0xFF3F8F3A)
    val bark = Color(0xFF7D5632)
    // Enormous feet
    fun foot(x: Float) {
        shape(Tan) { moveTo(x, 200f); quadraticTo(x + 20f, 200f, x + 54f, 212f); quadraticTo(x + 62f, 230f, x + 48f, 230f); lineTo(x - 6f, 230f) }
        mark(3f) { moveTo(x + 40f, 214f); lineTo(x + 38f, 222f); moveTo(x + 30f, 212f); lineTo(x + 28f, 220f) }
    }
    limb(bark, 14f, 80f, 176f, 66f, 206f); foot(50f)
    turn(-s * 40f, 116f, 176f) { limb(bark, 14f, 116f, 176f, 124f, 206f); foot(112f) }
    limb(bark, 12f, 62f, 126f, 30f, 150f, 40f, 184f); oval(40f, 188f, 9f, 9f, Tan)
    shape(bark) {
        moveTo(64f, 96f); quadraticTo(52f, 150f, 66f, 188f); quadraticTo(100f, 200f, 132f, 188f)
        quadraticTo(148f, 150f, 136f, 96f)
    }
    mark(3f, Color(0xFF54371D)) { moveTo(80f, 150f); lineTo(82f, 182f); moveTo(104f, 158f); lineTo(104f, 188f); moveTo(122f, 148f); lineTo(120f, 180f) }
    // Leafy crown
    shape(leaf) {
        moveTo(50f, 112f); quadraticTo(24f, 92f, 44f, 70f); quadraticTo(34f, 38f, 68f, 36f)
        quadraticTo(82f, 6f, 108f, 24f); quadraticTo(142f, 10f, 146f, 44f); quadraticTo(174f, 58f, 156f, 84f)
        quadraticTo(168f, 108f, 144f, 114f)
    }
    mark(4f, Color(0xFF7CC46A)) {
        moveTo(64f, 52f); quadraticTo(72f, 44f, 82f, 50f); moveTo(108f, 38f); quadraticTo(118f, 32f, 126f, 40f)
        moveTo(50f, 84f); quadraticTo(54f, 76f, 62f, 78f)
    }
    oval(101f, 92f, 38f, 32f, Tan)
    eye(86f, 82f, 10f); eye(114f, 82f, 10f)
    mark(5f) { moveTo(82f, 114f); quadraticTo(98f, 122f, 112f, 114f) }
    shape(Color(0xFFE59A6B)) {
        moveTo(98f, 86f); quadraticTo(136f, 84f, 142f, 104f); quadraticTo(136f, 120f, 122f, 110f); quadraticTo(110f, 104f, 97f, 104f)
    }
    turn(-s * 90f, 138f, 126f) { limb(bark, 12f, 138f, 126f, 172f, 146f, 162f, 180f); oval(162f, 185f, 11f, 11f, Tan) }
}

private fun Pen.banana(s: Float) {
    val peel = Color(0xFFFFD43B)
    val fur = Color(0xFF7A4B2A)
    limb(fur, 12f, 86f, 184f, 78f, 220f); limb(fur, 12f, 114f, 184f, 124f, 220f)
    oval(76f, 226f, 16f, 7f, Tan); oval(130f, 226f, 16f, 7f, Tan)
    limb(fur, 12f, 66f, 130f, 34f, 132f, 34f, 100f); oval(34f, 95f, 9f, 9f, Tan)
    shape(peel) {
        moveTo(90f, 26f); lineTo(94f, 6f); lineTo(110f, 6f); lineTo(112f, 26f)
        quadraticTo(160f, 70f, 144f, 150f); quadraticTo(134f, 196f, 100f, 200f)
        quadraticTo(66f, 196f, 58f, 150f); quadraticTo(44f, 70f, 90f, 26f)
    }
    flat(Color(0xFF6B4A12)) { moveTo(94f, 5f); lineTo(110f, 5f); lineTo(111f, 14f); lineTo(93f, 14f) }
    oval(64f, 80f, 11f, 13f, fur); oval(140f, 80f, 11f, 13f, fur)
    oval(102f, 80f, 35f, 36f, fur)
    oval(90f, 74f, 15f, 17f, Tan, ink = false); oval(115f, 74f, 15f, 17f, Tan, ink = false); oval(103f, 96f, 23f, 15f, Tan, ink = false)
    eye(91f, 74f, 9f); eye(116f, 74f, 9f)
    oval(100f, 90f, 2f, 2f, Ink, ink = false); oval(108f, 90f, 2f, 2f, Ink, ink = false)
    shape(Color.White) { moveTo(88f, 98f); quadraticTo(104f, 102f, 120f, 96f); quadraticTo(106f, 114f, 88f, 98f) }
    // Peel flaps
    shape(peel) { moveTo(60f, 124f); quadraticTo(34f, 140f, 28f, 176f); quadraticTo(62f, 174f, 84f, 134f) }
    shape(peel) { moveTo(144f, 124f); quadraticTo(168f, 142f, 172f, 178f); quadraticTo(140f, 174f, 118f, 134f) }
    mark(3f, Color(0xFFC99A12)) { moveTo(90f, 146f); lineTo(92f, 188f); moveTo(112f, 146f); lineTo(110f, 188f) }
    turn(s * 85f, 136f, 124f) {
        limb(fur, 12f, 136f, 124f, 172f, 122f, 168f, 86f); oval(168f, 80f, 11f, 11f, Tan)
    }
}

private fun Pen.lirili(s: Float) {
    val cactus = Color(0xFF55A868)
    val dark = Color(0xFF2F7043)
    fun leg(x: Float) {
        shape(cactus) { moveTo(x - 14f, 166f); lineTo(x + 14f, 166f); lineTo(x + 14f, 218f); lineTo(x - 14f, 218f) }
        shape(Color(0xFFB06A34)) { moveTo(x - 19f, 220f); lineTo(x + 24f, 220f); lineTo(x + 24f, 230f); lineTo(x - 19f, 230f) }
        mark(6f, Color(0xFFB06A34)) { moveTo(x - 12f, 216f); quadraticTo(x + 4f, 200f, x + 16f, 216f) }
    }
    leg(66f); leg(116f)
    limb(cactus, 17f, 52f, 134f, 22f, 134f, 22f, 100f)
    shape(cactus) {
        moveTo(48f, 180f); lineTo(48f, 78f); quadraticTo(50f, 18f, 94f, 18f)
        quadraticTo(138f, 18f, 138f, 78f); lineTo(138f, 180f)
    }
    mark(3f, dark) { moveTo(70f, 118f); lineTo(70f, 172f); moveTo(93f, 136f); lineTo(93f, 172f); moveTo(116f, 126f); lineTo(116f, 172f) }
    mark(3f, Color.White) {
        for ((x, y) in listOf(60f to 140f, 82f to 128f, 104f to 156f, 126f to 142f, 80f to 162f, 82f to 32f, 112f to 34f)) {
            moveTo(x - 4f, y - 3f); lineTo(x + 4f, y + 3f); moveTo(x + 4f, y - 3f); lineTo(x - 4f, y + 3f)
        }
    }
    // Flower
    for ((x, y) in listOf(82f to 14f, 106f to 14f, 94f to 5f, 94f to 22f)) oval(x, y, 8f, 7f, Color(0xFFFF6FA3))
    oval(94f, 14f, 5f, 5f, Gold, ink = false)
    // Ear, eyes, trunk
    shape(Color(0xFF7CC58B)) { moveTo(62f, 58f); quadraticTo(18f, 34f, 20f, 76f); quadraticTo(26f, 112f, 62f, 92f) }
    eye(90f, 66f, 11f); eye(120f, 66f, 11f)
    mark(5f) { moveTo(78f, 50f); lineTo(98f, 54f); moveTo(112f, 54f); lineTo(130f, 50f) }
    turn(-s * 65f, 116f, 88f) {
        limb(cactus, 19f, 114f, 90f, 176f, 92f, 164f, 140f)
        mark(3f, dark) { moveTo(136f, 86f); lineTo(134f, 102f); moveTo(152f, 94f); lineTo(144f, 106f); moveTo(170f, 112f); lineTo(156f, 116f) }
    }
    shape(Color.White) { moveTo(106f, 102f); quadraticTo(120f, 122f, 136f, 114f); quadraticTo(124f, 108f, 120f, 98f) }
}

private fun Pen.chai(s: Float) {
    val steel = Color(0xFFB9C4CE)
    val lungi = Color(0xFF2D6CDF)
    limb(Color(0xFF9C6239), 10f, 84f, 196f, 82f, 222f); limb(Color(0xFF9C6239), 10f, 116f, 196f, 118f, 222f)
    oval(80f, 227f, 15f, 6f, Color(0xFF6B3E1E)); oval(122f, 227f, 15f, 6f, Color(0xFF6B3E1E))
    shape(lungi) { moveTo(64f, 164f); lineTo(136f, 164f); lineTo(144f, 208f); lineTo(56f, 208f) }
    mark(3f, Color(0xFFBFD5FF)) {
        moveTo(62f, 180f); lineTo(139f, 180f); moveTo(59f, 194f); lineTo(141f, 194f)
        moveTo(84f, 167f); lineTo(80f, 205f); moveTo(114f, 167f); lineTo(118f, 205f)
    }
    limb(steel, 10f, 50f, 126f, 18f, 140f, 34f, 166f)
    // Handle over the lid
    mark(15f) { moveTo(58f, 62f); cubicTo(58f, 2f, 142f, 2f, 142f, 62f) }
    mark(6f, Color(0xFF5B4636)) { moveTo(58f, 62f); cubicTo(58f, 2f, 142f, 2f, 142f, 62f) }
    // Spout
    shape(steel) { moveTo(142f, 122f); quadraticTo(164f, 112f, 170f, 72f); lineTo(190f, 72f); quadraticTo(190f, 136f, 140f, 154f) }
    shape(steel) {
        moveTo(66f, 62f); lineTo(134f, 62f); quadraticTo(166f, 122f, 142f, 172f); lineTo(58f, 172f); quadraticTo(34f, 122f, 66f, 62f)
    }
    flat(Color(0xFFDFE7ED)) { moveTo(70f, 72f); lineTo(80f, 72f); quadraticTo(58f, 120f, 66f, 160f); quadraticTo(48f, 120f, 70f, 72f) }
    oval(100f, 60f, 37f, 9f, Color(0xFF93A1AE)); oval(100f, 47f, 8f, 7f, Color(0xFFD81E5B))
    eye(88f, 98f, 13f); eye(122f, 98f, 13f)
    mark(7f) { moveTo(72f, 80f); lineTo(98f, 87f); moveTo(112f, 87f); lineTo(138f, 80f) }
    // The moustache
    shape(Ink) {
        moveTo(105f, 118f); quadraticTo(130f, 112f, 140f, 128f); quadraticTo(150f, 128f, 150f, 116f)
        quadraticTo(158f, 142f, 134f, 142f); quadraticTo(114f, 142f, 105f, 130f)
        quadraticTo(96f, 142f, 76f, 142f); quadraticTo(52f, 142f, 60f, 116f); quadraticTo(60f, 128f, 70f, 128f)
        quadraticTo(80f, 112f, 105f, 118f)
    }
    mark(4f) { moveTo(94f, 152f); quadraticTo(106f, 158f, 118f, 150f) }
    turn(-s * 80f, 140f, 146f) {
        limb(steel, 10f, 142f, 146f, 172f, 156f, 162f, 180f)
        shape(Color(0xCCB5651D)) { moveTo(150f, 172f); lineTo(178f, 172f); lineTo(173f, 204f); lineTo(155f, 204f) }
        mark(4f, Color(0xFFF1D3A8)) { moveTo(153f, 177f); lineTo(175f, 177f) }
    }
}
