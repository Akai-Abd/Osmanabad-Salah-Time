package com.osmanabad.salahtime.flutter_app

import android.content.Intent
import android.content.pm.ApplicationInfo
import android.os.Bundle
import android.webkit.WebView
import androidx.core.content.FileProvider
import io.flutter.embedding.android.FlutterActivity
import io.flutter.embedding.engine.FlutterEngine
import io.flutter.plugin.common.MethodChannel
import java.io.File

class MainActivity : FlutterActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val isDebug = (applicationInfo.flags and ApplicationInfo.FLAG_DEBUGGABLE) != 0
        WebView.setWebContentsDebuggingEnabled(isDebug)
    }

    override fun configureFlutterEngine(flutterEngine: FlutterEngine) {
        super.configureFlutterEngine(flutterEngine)
        MethodChannel(
            flutterEngine.dartExecutor.binaryMessenger,
            "com.osmanabad.salahtime/native"
        ).setMethodCallHandler { call, result ->
            if (call.method == "openPdf") {
                val filename = File(call.argument<String>("filename") ?: "timetable.pdf").name
                val bytes = call.argument<ByteArray>("bytes")
                if (bytes == null) {
                    result.error("INVALID_ARGS", "Missing PDF bytes", null)
                    return@setMethodCallHandler
                }
                val dir = File(cacheDir, "pdfs").apply { mkdirs() }
                val file = File(dir, filename)
                file.writeBytes(bytes)
                val uri = FileProvider.getUriForFile(
                    this,
                    "$packageName.ota_update_provider",
                    file
                )
                val viewIntent = Intent(Intent.ACTION_VIEW).apply {
                    setDataAndType(uri, "application/pdf")
                    addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
                }
                startActivity(Intent.createChooser(viewIntent, filename))
                result.success(null)
            } else {
                result.notImplemented()
            }
        }
    }
}
