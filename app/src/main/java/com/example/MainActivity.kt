package com.example

import android.graphics.Color
import android.os.Build
import android.os.Bundle
import android.view.WindowManager
import androidx.activity.ComponentActivity
import androidx.activity.SystemBarStyle
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import com.example.ui.theme.MyApplicationTheme
import kotlin.math.abs

class MainActivity : ComponentActivity() {

  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    enableEdgeToEdge(
      statusBarStyle = SystemBarStyle.dark(Color.TRANSPARENT),
      navigationBarStyle = SystemBarStyle.dark(Color.TRANSPARENT),
    )
    window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
    requestHighRefreshRate()

    setContent {
      MyApplicationTheme {
        var showExitDialog by remember { mutableStateOf(false) }

        Surface(
          modifier = Modifier.fillMaxSize(),
          color = MaterialTheme.colorScheme.background,
        ) {
          BubbleWebViewScreen(
            onActiveGameStateChanged = { /* Managed via WebView __onAndroidBackPressed */ },
            onRequestExit = {
              runOnUiThread { showExitDialog = true }
            },
            modifier = Modifier.fillMaxSize(),
          )

          if (showExitDialog) {
            AlertDialog(
              onDismissRequest = { showExitDialog = false },
              containerColor = MaterialTheme.colorScheme.surface,
              titleContentColor = MaterialTheme.colorScheme.onSurface,
              textContentColor = MaterialTheme.colorScheme.onSurfaceVariant,
              title = {
                Text(text = stringResource(id = R.string.exit_dialog_title))
              },
              text = {
                Text(text = stringResource(id = R.string.exit_dialog_message))
              },
              confirmButton = {
                Button(
                  onClick = {
                    showExitDialog = false
                    finish()
                  },
                  colors = ButtonDefaults.buttonColors(
                    containerColor = MaterialTheme.colorScheme.primary,
                    contentColor = MaterialTheme.colorScheme.onPrimary,
                  ),
                  modifier = Modifier.testTag("confirm_exit_button"),
                ) {
                  Text(text = stringResource(id = R.string.exit_dialog_confirm))
                }
              },
              dismissButton = {
                TextButton(
                  onClick = { showExitDialog = false },
                  modifier = Modifier.testTag("cancel_exit_button"),
                ) {
                  Text(text = stringResource(id = R.string.exit_dialog_cancel))
                }
              },
            )
          }
        }
      }
    }
  }

  override fun onAttachedToWindow() {
    super.onAttachedToWindow()
    requestHighRefreshRate()
  }

  override fun onResume() {
    super.onResume()
    requestHighRefreshRate()
  }

  private fun requestHighRefreshRate() {
    val activeDisplay = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
      display
    } else {
      @Suppress("DEPRECATION")
      windowManager.defaultDisplay
    } ?: return

    val currentMode = activeDisplay.mode
    val sameResolutionModes = activeDisplay.supportedModes.filter {
      it.physicalWidth == currentMode.physicalWidth &&
        it.physicalHeight == currentMode.physicalHeight
    }.ifEmpty { activeDisplay.supportedModes.toList() }

    val targetMode = sameResolutionModes
      .filter { it.refreshRate >= 119f }
      .minByOrNull { abs(it.refreshRate - 120f) }
      ?: sameResolutionModes.maxByOrNull { it.refreshRate }
      ?: return

    val params = window.attributes
    if (params.preferredDisplayModeId != targetMode.modeId ||
      params.preferredRefreshRate != targetMode.refreshRate
    ) {
      params.preferredDisplayModeId = targetMode.modeId
      params.preferredRefreshRate = targetMode.refreshRate
      window.attributes = params
    }
  }
}
