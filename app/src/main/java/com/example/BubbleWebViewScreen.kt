package com.example

import android.annotation.SuppressLint
import android.graphics.Color
import android.view.View
import android.view.ViewGroup
import android.webkit.WebChromeClient
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.activity.compose.BackHandler
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.displayCutout
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.systemBars
import androidx.compose.foundation.layout.union
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.viewinterop.AndroidView
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import androidx.lifecycle.compose.LocalLifecycleOwner

private const val GAME_ASSET_URL = "file:///android_asset/index.html"
private const val BRIDGE_NAME = "AndroidBridge"

@SuppressLint("SetJavaScriptEnabled")
@Composable
fun BubbleWebViewScreen(
  onActiveGameStateChanged: (Boolean) -> Unit,
  onRequestExit: () -> Unit,
  modifier: Modifier = Modifier,
) {
  val context = LocalContext.current
  val lifecycleOwner = LocalLifecycleOwner.current
  val density = LocalDensity.current
  val layoutDirection = LocalLayoutDirection.current
  val safeInsets = WindowInsets.systemBars.union(WindowInsets.displayCutout)

  val topInsetDp = with(density) { safeInsets.getTop(this).toDp().value }
  val bottomInsetDp = with(density) { safeInsets.getBottom(this).toDp().value }
  val leftInsetDp = with(density) { safeInsets.getLeft(this, layoutDirection).toDp().value }
  val rightInsetDp = with(density) { safeInsets.getRight(this, layoutDirection).toDp().value }

  var webViewRef by remember { mutableStateOf<WebView?>(null) }
  var isPageLoaded by remember { mutableStateOf(false) }

  BackHandler(enabled = true) {
    val wv = webViewRef
    if (wv != null && isPageLoaded) {
      wv.evaluateJavascript(
        "(window.__onAndroidBackPressed ? window.__onAndroidBackPressed() : 'exit')",
      ) { result ->
        if (result == null || result.contains("exit")) {
          onRequestExit()
        }
      }
    } else {
      onRequestExit()
    }
  }

  val bridge = remember(context) {
    AndroidGameBridge(
      context = context.applicationContext,
      onActiveGameStateChanged = onActiveGameStateChanged,
    )
  }

  val webViewLabel = stringResource(id = R.string.webview_description)

  fun pushSafeAreaInsets(webView: WebView?) {
    webView?.evaluateJavascript(
      "window.__setAndroidSafeArea && window.__setAndroidSafeArea($topInsetDp, $bottomInsetDp, $leftInsetDp, $rightInsetDp);",
      null,
    )
  }

  LaunchedEffect(isPageLoaded, topInsetDp, bottomInsetDp, leftInsetDp, rightInsetDp) {
    if (isPageLoaded) {
      pushSafeAreaInsets(webViewRef)
    }
  }

  DisposableEffect(lifecycleOwner, webViewRef) {
    val observer = LifecycleEventObserver { _, event ->
      val wv = webViewRef ?: return@LifecycleEventObserver
      when (event) {
        Lifecycle.Event.ON_RESUME -> {
          wv.onResume()
          wv.resumeTimers()
          wv.evaluateJavascript("window.__onAndroidResume && window.__onAndroidResume();", null)
        }
        Lifecycle.Event.ON_PAUSE -> {
          wv.evaluateJavascript("window.__onAndroidPause && window.__onAndroidPause();", null)
          wv.onPause()
        }
        else -> Unit
      }
    }
    lifecycleOwner.lifecycle.addObserver(observer)
    onDispose {
      lifecycleOwner.lifecycle.removeObserver(observer)
    }
  }

  Box(
    modifier = modifier
      .fillMaxSize()
      .background(MaterialTheme.colorScheme.background),
  ) {
    AndroidView(
      modifier = Modifier
        .fillMaxSize()
        .testTag("prism_pop_webview")
        .semantics { contentDescription = webViewLabel },
      factory = { viewContext ->
        WebView(viewContext).apply {
          layoutParams = ViewGroup.LayoutParams(
            ViewGroup.LayoutParams.MATCH_PARENT,
            ViewGroup.LayoutParams.MATCH_PARENT,
          )
          setBackgroundColor(Color.parseColor("#0F3D2E"))
          setLayerType(View.LAYER_TYPE_HARDWARE, null)
          keepScreenOn = true
          overScrollMode = View.OVER_SCROLL_NEVER
          isVerticalScrollBarEnabled = false
          isHorizontalScrollBarEnabled = false
          isFocusable = true
          isFocusableInTouchMode = true
          isLongClickable = false
          setOnLongClickListener { true }
          isHapticFeedbackEnabled = true

          settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            allowFileAccess = true
            allowContentAccess = false
            setSupportZoom(false)
            builtInZoomControls = false
            displayZoomControls = false
            useWideViewPort = true
            loadWithOverviewMode = true
            mediaPlaybackRequiresUserGesture = false
            cacheMode = WebSettings.LOAD_NO_CACHE
            textZoom = 100
          }

          addJavascriptInterface(bridge, BRIDGE_NAME)

          webChromeClient = WebChromeClient()
          webViewClient = object : WebViewClient() {
            override fun onPageFinished(view: WebView?, url: String?) {
              super.onPageFinished(view, url)
              isPageLoaded = true
              pushSafeAreaInsets(view)
            }
          }

          loadUrl(GAME_ASSET_URL)
          webViewRef = this
        }
      },
      onRelease = { webView ->
        webView.removeJavascriptInterface(BRIDGE_NAME)
        webView.stopLoading()
        webView.destroy()
        webViewRef = null
      },
    )
  }
}
