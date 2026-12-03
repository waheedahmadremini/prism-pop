package com.example.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable

private val PrismPopColorScheme =
  darkColorScheme(
    primary = TreasureGold,
    onPrimary = JungleDeep,
    secondary = JungleEmerald,
    onSecondary = JungleDeep,
    tertiary = BerryCoral,
    background = JungleDeep,
    onBackground = CreamParchment,
    surface = JungleSurface,
    onSurface = CreamParchment,
    surfaceVariant = JungleSurface,
    onSurfaceVariant = SoftMintText,
    outline = JungleBarkBorder,
    error = BerryCoral,
  )

@Composable
fun MyApplicationTheme(
  content: @Composable () -> Unit,
) {
  MaterialTheme(
    colorScheme = PrismPopColorScheme,
    typography = Typography,
    content = content,
  )
}
