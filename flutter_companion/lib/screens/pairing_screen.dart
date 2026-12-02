import 'dart:convert';
import 'dart:io';
import 'package:device_info_plus/device_info_plus.dart';
import 'package:flutter/material.dart';
import 'package:shared_preferences/shared_preferences.dart';
import '../services/native_listener_bridge.dart';
import '../services/waris_api_service.dart';
import 'dashboard_screen.dart';
import 'qr_scanner_screen.dart';

class PairingScreen extends StatefulWidget {
  const PairingScreen({super.key});

  @override
  State<PairingScreen> createState() => _PairingScreenState();
}

class _PairingScreenState extends State<PairingScreen> {
  final _formKey = GlobalKey<FormState>();
  final _serverUrlCtrl =
      TextEditingController(text: 'https://webapiqris.biz.id');
  final _pairingCodeCtrl = TextEditingController();

  bool _isLoading = false;
  String? _errorMessage;

  @override
  void dispose() {
    _serverUrlCtrl.dispose();
    _pairingCodeCtrl.dispose();
    super.dispose();
  }

  Future<Map<String, String>> _getDeviceInfo() async {
    final deviceInfo = DeviceInfoPlugin();
    if (Platform.isAndroid) {
      final info = await deviceInfo.androidInfo;
      return {
        'model': '${info.manufacturer} ${info.model}',
        'version': 'Android ${info.version.release}',
      };
    }
    return {'model': 'Flutter Device', 'version': 'Mobile'};
  }

  void _handleScannedPairing(String scanned) {
    final trimmed = scanned.trim();
    try {
      final decoded = jsonDecode(trimmed);
      if (decoded is Map<String, dynamic>) {
        final code = decoded['pairing_code']?.toString().trim();
        final server = decoded['server_url']?.toString().trim();

        if (server != null && server.isNotEmpty) {
          _serverUrlCtrl.text = server.replaceAll(RegExp(r'/+$'), '');
        }
        if (code != null && code.isNotEmpty) {
          _pairingCodeCtrl.text = code.toUpperCase();
          _submitPair();
          return;
        }
      }
    } catch (_) {
      // Fallback: treat as plain pairing code string
    }

    _pairingCodeCtrl.text = trimmed.toUpperCase();
  }

  Future<void> _submitPair() async {
    if (!_formKey.currentState!.validate()) return;

    setState(() {
      _isLoading = true;
      _errorMessage = null;
    });

    try {
      final baseUrl =
          _serverUrlCtrl.text.trim().replaceAll(RegExp(r'/+$'), '');
      final code = _pairingCodeCtrl.text.trim().toUpperCase();
      final info = await _getDeviceInfo();

      final api = WarisApiService(baseUrl: baseUrl);
      final data = await api.pair(
        pairingCode: code,
        deviceModel: info['model'] ?? 'Android',
        androidVersion: info['version'] ?? 'Android',
      );

      final token = data['device_token']?.toString() ?? '';
      final deviceName = data['device_name']?.toString() ?? 'WARIS Listener';

      final prefs = await SharedPreferences.getInstance();
      await prefs.setString('server_url', baseUrl);
      await prefs.setString('device_token', token);
      await prefs.setString('device_name', deviceName);
      await prefs.setString('pairing_code', code);

      await NativeListenerBridge.saveCredentials(
        serverUrl: baseUrl,
        deviceToken: token,
        enabled: true,
      );

      if (!mounted) return;
      Navigator.of(context).pushReplacement(
        MaterialPageRoute(
          builder: (_) => DashboardScreen(
            serverUrl: baseUrl,
            deviceToken: token,
            deviceName: deviceName,
          ),
        ),
      );
    } catch (e) {
      setState(() {
        _errorMessage = e.toString();
      });
    } finally {
      if (mounted) {
        setState(() {
          _isLoading = false;
        });
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: const Color(0xFFF8FAFC),
      body: SafeArea(
        child: Center(
          child: SingleChildScrollView(
            padding: const EdgeInsets.all(24),
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 420),
              child: Form(
                key: _formKey,
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Container(
                      padding: const EdgeInsets.all(18),
                      decoration: BoxDecoration(
                        color: const Color(0xFF0F172A),
                        borderRadius: BorderRadius.circular(18),
                      ),
                      child: Column(
                        children: [
                          Image.asset(
                            'assets/images/waris-logo.png',
                            height: 64,
                            fit: BoxFit.contain,
                          ),
                          const SizedBox(height: 12),
                          const Text(
                            'WARIS Listener',
                            style: TextStyle(
                              color: Colors.white,
                              fontSize: 22,
                              fontWeight: FontWeight.bold,
                            ),
                          ),
                          const SizedBox(height: 6),
                          const Text(
                            'Hubungkan HP Android Anda untuk menangkap notifikasi pembayaran QRIS secara otomatis (Shopee Partner, GoBiz, BCA, BRI, Mandiri, DANA, dll).',
                            textAlign: TextAlign.center,
                            style: TextStyle(
                              color: Color(0xFF94A3B8),
                              fontSize: 13,
                            ),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 24),
                    if (_errorMessage != null) ...[
                      Container(
                        padding: const EdgeInsets.all(12),
                        decoration: BoxDecoration(
                          color: const Color(0xFFFEF2F2),
                          borderRadius: BorderRadius.circular(12),
                          border: Border.all(color: const Color(0xFFFECACA)),
                        ),
                        child: Text(
                          _errorMessage!,
                          style: const TextStyle(
                              color: Color(0xFFB91C1C), fontSize: 13),
                        ),
                      ),
                      const SizedBox(height: 16),
                    ],
                    TextFormField(
                      controller: _serverUrlCtrl,
                      keyboardType: TextInputType.url,
                      decoration: InputDecoration(
                        labelText: 'URL Server WARIS',
                        hintText: 'https://webapiqris.biz.id',
                        prefixIcon: const Icon(Icons.dns_rounded),
                        filled: true,
                        fillColor: Colors.white,
                        border: OutlineInputBorder(
                          borderRadius: BorderRadius.circular(12),
                        ),
                      ),
                      validator: (val) {
                        if (val == null || val.trim().isEmpty) {
                          return 'URL server wajib diisi';
                        }
                        if (!val.startsWith('http://') &&
                            !val.startsWith('https://')) {
                          return 'Harus diawali http:// atau https://';
                        }
                        return null;
                      },
                    ),
                    const SizedBox(height: 16),
                    TextFormField(
                      controller: _pairingCodeCtrl,
                      textCapitalization: TextCapitalization.characters,
                      decoration: InputDecoration(
                        labelText: 'Kode Pairing (dari Dashboard Web)',
                        hintText: 'Contoh: A1B2C3 atau WRS-DEMO',
                        prefixIcon: const Icon(Icons.link_rounded),
                        suffixIcon: IconButton(
                          tooltip: 'Scan QR / Barcode Pairing',
                          icon: const Icon(Icons.qr_code_scanner_rounded),
                          onPressed: () async {
                            final scanned = await Navigator.of(context).push<String>(
                              MaterialPageRoute(
                                builder: (_) => const QrScannerScreen(
                                  returnResultOnly: true,
                                  title: 'Scan QR Pairing',
                                ),
                              ),
                            );
                            if (scanned != null && scanned.isNotEmpty) {
                              _handleScannedPairing(scanned);
                            }
                          },
                        ),
                        filled: true,
                        fillColor: Colors.white,
                        border: OutlineInputBorder(
                          borderRadius: BorderRadius.circular(12),
                        ),
                      ),
                      validator: (val) {
                        if (val == null || val.trim().length < 4) {
                          return 'Masukkan kode pairing yang valid';
                        }
                        return null;
                      },
                    ),
                    const SizedBox(height: 24),
                    ElevatedButton(
                      onPressed: _isLoading ? null : _submitPair,
                      style: ElevatedButton.styleFrom(
                        backgroundColor: const Color(0xFF0284C7),
                        foregroundColor: Colors.white,
                        padding: const EdgeInsets.symmetric(vertical: 16),
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(12),
                        ),
                      ),
                      child: _isLoading
                          ? const SizedBox(
                              height: 20,
                              width: 20,
                              child: CircularProgressIndicator(
                                strokeWidth: 2,
                                color: Colors.white,
                              ),
                            )
                          : const Text(
                              'Hubungkan Perangkat',
                              style: TextStyle(
                                  fontSize: 16, fontWeight: FontWeight.w600),
                            ),
                    ),
                  ],
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}
