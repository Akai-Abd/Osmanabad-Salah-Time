import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:http/http.dart' as http;
import 'package:ota_update/ota_update.dart';
import 'package:package_info_plus/package_info_plus.dart';

const String kVersionCheckUrl =
    'https://raw.githubusercontent.com/Akai-Abd/Osmanabad-Salah-Time/main/version.json';

const Map<String, Map<String, String>> _strings = {
  'en': {
    'offline': 'Could not reach update server. Check your connection.',
    'upToDate': 'App is up to date',
    'failed': 'Update check failed',
    'title': 'Update Available',
    'available': 'Version {v} is now available.',
    'opening': 'Opening installer...',
    'downloading': 'Downloading: {p}%',
    'later': 'Later',
    'updateNow': 'Update Now',
    'alreadyRunning': 'Update already in progress.',
    'permDenied': 'Permission to install unknown apps was denied.',
    'downloadErr': 'Download error',
  },
  'hi': {
    'offline': 'अपडेट सर्वर से संपर्क नहीं हो सका। इंटरनेट जांचें।',
    'upToDate': 'ऐप अपडेट है',
    'failed': 'अपडेट जांच विफल रही',
    'title': 'नया अपडेट उपलब्ध है',
    'available': 'वर्शन {v} अब उपलब्ध है।',
    'opening': 'इंस्टॉलर खुल रहा है...',
    'downloading': 'डाउनलोड हो रहा है: {p}%',
    'later': 'बाद में',
    'updateNow': 'अभी अपडेट करें',
    'alreadyRunning': 'अपडेट पहले से चल रहा है।',
    'permDenied': 'अनजान ऐप इंस्टॉल करने की अनुमति नहीं मिली।',
    'downloadErr': 'डाउनलोड त्रुटि',
  },
  'ur': {
    'offline': 'اپ ڈیٹ سرور تک رسائی نہیں ہو سکی۔ انٹرنیٹ چیک کریں۔',
    'upToDate': 'ایپ اپ ڈیٹ ہے',
    'failed': 'اپ ڈیٹ چیک ناکام ہو گیا',
    'title': 'نیا اپ ڈیٹ دستیاب ہے',
    'available': 'ورژن {v} اب دستیاب ہے۔',
    'opening': 'انسٹالر کھل رہا ہے...',
    'downloading': 'ڈاؤن لوڈ ہو رہا ہے: {p}%',
    'later': 'بعد میں',
    'updateNow': 'ابھی اپ ڈیٹ کریں',
    'alreadyRunning': 'اپ ڈیٹ پہلے سے جاری ہے۔',
    'permDenied': 'نامعلوم ایپ انسٹال کرنے کی اجازت نہیں ملی۔',
    'downloadErr': 'ڈاؤن لوڈ خرابی',
  },
};

String _tr(String lang, String key) => (_strings[lang] ?? _strings['en']!)[key] ?? _strings['en']![key]!;

/// Checks if an app update is available and presents an update dialog.
Future<void> checkAppUpdate(BuildContext context, {bool manual = false, String lang = 'en'}) async {
  try {
    final info = await PackageInfo.fromPlatform();
    final res = await http
        .get(Uri.parse(kVersionCheckUrl))
        .timeout(const Duration(seconds: 10));

    if (res.statusCode != 200) {
      if (manual && context.mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text(_tr(lang, 'offline'))),
        );
      }
      return;
    }

    final data = jsonDecode(res.body) as Map<String, dynamic>;
    final String latestVersion = (data['version'] ?? '').toString().trim();
    final String apkUrl = (data['apk_url'] ?? '').toString().trim();
    final String notes = (data['notes'] ?? '').toString().trim();

    if (latestVersion.isEmpty || apkUrl.isEmpty) return;

    if (isNewerVersion(info.version, latestVersion) && context.mounted) {
      showDialog(
        context: context,
        barrierDismissible: false,
        builder: (ctx) => _UpdateDialog(
          latestVersion: latestVersion,
          notes: notes,
          apkUrl: apkUrl,
          lang: lang,
        ),
      );
    } else if (manual && context.mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('${_tr(lang, 'upToDate')} (v${info.version}).')),
      );
    }
  } catch (e) {
    debugPrint('App update check skipped: $e');
    if (manual && context.mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('${_tr(lang, 'failed')}: $e')),
      );
    }
  }
}

/// Semver comparison: returns true if [remote] > [current].
@visibleForTesting
bool isNewerVersion(String current, String remote) {
  // Strip non-digit/dot prefixes (e.g. 'v1.0.1' -> '1.0.1')
  final cleanCurrent = current.replaceFirst(RegExp(r'^[^\d]+'), '');
  final cleanRemote = remote.replaceFirst(RegExp(r'^[^\d]+'), '');

  final cParts = cleanCurrent.split('.').map((e) => int.tryParse(e) ?? 0).toList();
  final rParts = cleanRemote.split('.').map((e) => int.tryParse(e) ?? 0).toList();

  final len = cParts.length > rParts.length ? cParts.length : rParts.length;
  for (int i = 0; i < len; i++) {
    final c = i < cParts.length ? cParts[i] : 0;
    final r = i < rParts.length ? rParts[i] : 0;
    if (r > c) return true;
    if (r < c) return false;
  }
  return false;
}

class _UpdateDialog extends StatefulWidget {
  final String latestVersion;
  final String notes;
  final String apkUrl;
  final String lang;

  const _UpdateDialog({
    required this.latestVersion,
    required this.notes,
    required this.apkUrl,
    required this.lang,
  });

  @override
  State<_UpdateDialog> createState() => _UpdateDialogState();
}

class _UpdateDialogState extends State<_UpdateDialog> {
  bool _isDownloading = false;
  String _progress = '0';
  String? _errorMessage;

  void _startUpdate() {
    setState(() {
      _isDownloading = true;
      _errorMessage = null;
    });

    try {
      OtaUpdate()
          .execute(widget.apkUrl, destinationFilename: 'app-release.apk')
          .listen(
        (OtaEvent event) {
          if (!mounted) return;
          if (event.status == OtaStatus.DOWNLOADING) {
            setState(() {
              _progress = event.value ?? '0';
            });
          } else if (event.status == OtaStatus.INSTALLING) {
            setState(() {
              _progress = '100';
            });
            Future.delayed(const Duration(seconds: 1), () {
              if (mounted) Navigator.of(context, rootNavigator: true).pop();
            });
          } else if (event.status == OtaStatus.INSTALLATION_DONE) {
            Navigator.of(context, rootNavigator: true).pop();
          } else if (event.status == OtaStatus.ALREADY_RUNNING_ERROR) {
            setState(() {
              _isDownloading = false;
              _errorMessage = _tr(widget.lang, 'alreadyRunning');
            });
          } else if (event.status == OtaStatus.PERMISSION_NOT_GRANTED_ERROR) {
            setState(() {
              _isDownloading = false;
              _errorMessage = _tr(widget.lang, 'permDenied');
            });
          } else {
            setState(() {
              _isDownloading = false;
              _errorMessage = '${_tr(widget.lang, 'downloadErr')}: ${event.status.name}';
            });
          }
        },
        onError: (err) {
          if (!mounted) return;
          setState(() {
            _isDownloading = false;
            _errorMessage = '${_tr(widget.lang, 'downloadErr')}: $err';
          });
        },
      );
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _isDownloading = false;
        _errorMessage = 'Error: $e';
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    return AlertDialog(
      title: Text(_tr(widget.lang, 'title')),
      content: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(_tr(widget.lang, 'available').replaceFirst('{v}', widget.latestVersion)),
          if (widget.notes.isNotEmpty) ...[
            const SizedBox(height: 8),
            Text(
              widget.notes,
              style: TextStyle(
                fontSize: 13,
                color: Theme.of(context).textTheme.bodySmall?.color,
              ),
            ),
          ],
          if (_isDownloading) ...[
            const SizedBox(height: 16),
            LinearProgressIndicator(
              value: (double.tryParse(_progress) ?? 0) / 100.0,
            ),
            const SizedBox(height: 8),
            Center(
              child: Text(
                _progress == '100'
                    ? _tr(widget.lang, 'opening')
                    : _tr(widget.lang, 'downloading').replaceFirst('{p}', _progress),
                style: const TextStyle(fontSize: 12),
              ),
            ),
          ],
          if (_errorMessage != null) ...[
            const SizedBox(height: 12),
            Text(
              _errorMessage!,
              style: const TextStyle(color: Colors.red, fontSize: 12),
            ),
          ],
        ],
      ),
      actions: _isDownloading
          ? null
          : [
              TextButton(
                onPressed: () => Navigator.of(context, rootNavigator: true).pop(),
                child: Text(_tr(widget.lang, 'later')),
              ),
              FilledButton(
                onPressed: _startUpdate,
                child: Text(_tr(widget.lang, 'updateNow')),
              ),
            ],
    );
  }
}
