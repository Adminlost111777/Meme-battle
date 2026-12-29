package com.example.memegame.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable

private val Colors = lightColorScheme(
    primary = Magenta,
    onPrimary = Cream,
    secondary = Marigold,
    onSecondary = Ink,
    background = Teal,
    onBackground = Cream,
    surface = Cream,
    onSurface = Ink,
)

/** One fixed look: the game has its own painted palette, so it ignores system colours. */
@Composable
fun MemeGameTheme(content: @Composable () -> Unit) {
    MaterialTheme(colorScheme = Colors, typography = Typography, content = content)
}
