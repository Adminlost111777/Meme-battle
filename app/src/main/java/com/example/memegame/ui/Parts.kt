package com.example.memegame.ui

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxScope
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.dp
import com.example.memegame.ui.theme.Cream
import com.example.memegame.ui.theme.Ink
import com.example.memegame.ui.theme.Magenta
import com.example.memegame.ui.theme.Marigold
import com.example.memegame.ui.theme.Teal
import com.example.memegame.ui.theme.TealDeep
import kotlin.math.cos
import kotlin.math.sin

/** Painted sunburst with a scalloped truck-art border along the bottom. */
@Composable
fun Sunburst(modifier: Modifier = Modifier, content: @Composable BoxScope.() -> Unit) {
    Box(modifier.fillMaxSize().background(Teal)) {
        Canvas(Modifier.fillMaxSize()) {
            val c = Offset(size.width / 2, size.height * .4f)
            val r = size.height
            for (i in 0 until 14) {
                val a = i * 2 * Math.PI / 14
                val b = a + Math.PI / 14
                drawPath(Path().apply {
                    moveTo(c.x, c.y)
                    lineTo(c.x + r * cos(a).toFloat(), c.y + r * sin(a).toFloat())
                    lineTo(c.x + r * cos(b).toFloat(), c.y + r * sin(b).toFloat())
                    close()
                }, TealDeep.copy(alpha = .45f))
            }
            val w = size.width / 12
            for (i in 0..12) {
                val x = i * w
                drawCircle(Magenta, w * .62f, Offset(x, size.height))
                drawCircle(Marigold, w * .38f, Offset(x, size.height))
                drawCircle(Cream, w * .16f, Offset(x, size.height))
            }
        }
        content()
    }
}

/** Ink outline and a hard drop edge, like the character stickers. */
fun Modifier.sticker(fill: Color, radius: Dp = 18.dp, drop: Dp = 5.dp): Modifier = this
    .drawBehind {
        drawRoundRect(Ink, Offset(0f, drop.toPx()), size, CornerRadius(radius.toPx()))
    }
    .clip(RoundedCornerShape(radius))
    .background(fill)
    .border(3.dp, Ink, RoundedCornerShape(radius))

@Composable
fun BigButton(
    text: String,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    fill: Color = Marigold,
    ink: Color = Ink,
    enabled: Boolean = true,
) {
    val source = remember { MutableInteractionSource() }
    val pressed by source.collectIsPressedAsState()
    Box(
        modifier
            .heightIn(min = 56.dp)
            .offset { IntOffset(0, if (pressed) 4.dp.roundToPx() else 0) }
            .sticker(if (enabled) fill else Color(0xFFB9B4A6), drop = if (pressed) 1.dp else 5.dp)
            .clickable(source, null, enabled = enabled, role = Role.Button, onClick = onClick)
            .padding(horizontal = 18.dp, vertical = 14.dp),
        contentAlignment = Alignment.Center,
    ) {
        Text(text, style = MaterialTheme.typography.titleMedium, color = if (enabled) ink else Ink, textAlign = TextAlign.Center)
    }
}

@Composable
fun SmallButton(text: String, onClick: () -> Unit, modifier: Modifier = Modifier) {
    Box(
        modifier.heightIn(min = 48.dp).clip(RoundedCornerShape(14.dp)).background(TealDeep)
            .clickable(role = Role.Button, onClick = onClick).padding(horizontal = 14.dp),
        contentAlignment = Alignment.Center,
    ) {
        Text(text, style = MaterialTheme.typography.labelLarge, color = Cream)
    }
}
