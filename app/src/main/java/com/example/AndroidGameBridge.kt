package com.example

import android.content.Context
import android.os.Build
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import android.webkit.JavascriptInterface

/**
 * Native Android JavaScript bridge providing reliable hardware vibration and
 * active game state reporting to the host Activity.
 */
class AndroidGameBridge(
  private val context: Context,
  private val onActiveGameStateChanged: (Boolean) -> Unit,
) {

  @JavascriptInterface
  fun vibrate(durationMs: Long) {
    val safeDuration = durationMs.coerceIn(10L, 250L)
    try {
      val vibrator = getVibrator() ?: return
      if (!vibrator.hasVibrator()) return
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
        val effect =
          VibrationEffect.createOneShot(
            safeDuration,
            VibrationEffect.DEFAULT_AMPLITUDE,
          )
        vibrator.vibrate(effect)
      } else {
        @Suppress("DEPRECATION")
        vibrator.vibrate(safeDuration)
      }
    } catch (_: SecurityException) {
      // Ignore if device restricts vibration
    } catch (_: RuntimeException) {
      // Ignore transient vibrator service errors
    }
  }

  @JavascriptInterface
  fun onGameStateChanged(isActiveGame: Boolean) {
    onActiveGameStateChanged(isActiveGame)
  }

  private fun getVibrator(): Vibrator? {
    return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
      val manager = context.getSystemService(Context.VIBRATOR_MANAGER_SERVICE) as? VibratorManager
      manager?.defaultVibrator
    } else {
      @Suppress("DEPRECATION")
      context.getSystemService(Context.VIBRATOR_SERVICE) as? Vibrator
    }
  }
}
