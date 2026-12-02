import 'dart:async';
import 'package:battery_plus/battery_plus.dart';
import 'package:connectivity_plus/connectivity_plus.dart';
import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import 'package:shared_preferences/shared_preferences.dart';
import '../services/native_listener_bridge.dart';
import '../services/waris_api_service.dart';
import 'pairing_screen.dart';
import 'qr_scanner_screen.dart';

class DashboardScreen extends StatefulWidget {
  final String serverUrl;
  final String deviceToken;
  final String deviceName;

  const DashboardScreen({
    super.key,
    required this.serverUrl,
    required this.deviceToken,
    required this.deviceName,
  });

  @override
  State<DashboardScreen> createState() => _DashboardScreenState();
}

class _DashboardScreenState extends State<DashboardScreen>
    with WidgetsBindingObserver {
  late final WarisApiService _api;
  final Battery _battery = Battery();
  final Connectivity _connectivity = Connectivity();

  bool _permissionGranted = false;
  bool _listenerEnabled = true;
  bool _isLoadingTx = true;
  int? _lastPingMs;
  int _batteryLevel = 100;
  String _networkType = 'WIFI';
  String? _merchantName;
  int _pendingQueueCount = 0;

  Map<String, dynamic> _stats = {
    'today_amount': 0,
    'today_count': 0,
    'today_matched': 0,
  };
  List<Map<String, dynamic>> _transactions = [];

  Timer? _heartbeatTimer;
  StreamSubscription<Map<String, dynamic>>? _eventSub;

  final _idrFormat =
      NumberFormat.currency(locale: 'id_ID', symbol: 'Rp ', decimalDigits: 0);

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    _api = WarisApiService(
      baseUrl: widget.serverUrl,
      deviceToken: widget.deviceToken,
    );
    _initSetup();
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    _heartbeatTimer?.cancel();
    _eventSub?.cancel();
    super.dispose();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.resumed) {
      _checkPermission();
      _loadTransactions();
    }
  }

  Future<void> _initSetup() async {
    final prefs = await SharedPreferences.getInstance();
    _listenerEnabled = prefs.getBool('listener_enabled') ?? true;

    await NativeListenerBridge.saveCredentials(
      serverUrl: widget.serverUrl,
      deviceToken: widget.deviceToken,
      enabled: _listenerEnabled,
    );

    await _checkPermission();
    await _syncOfflineQueue();
    await _loadDeviceStatus();
    await _loadTransactions();
    await _sendHeartbeat();

    _heartbeatTimer = Timer.periodic(
      const Duration(seconds: 30),
      (_) => _sendHeartbeat(),
    );

    _eventSub = NativeListenerBridge.notificationEvents.listen((event) {
      _loadTransactions();
      if (!mounted) return;
      final pkg = event['package_name']?.toString() ?? 'Bank';
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text('Notifikasi masuk dari $pkg dikirim ke server!'),
          behavior: SnackBarBehavior.floating,
        ),
      );
    });
  }

  Future<void> _syncOfflineQueue() async {
    final flushed = await NativeListenerBridge.flushPendingQueue();
    final remaining = await NativeListenerBridge.getPendingQueueCount();
    if (mounted) {
      setState(() => _pendingQueueCount = remaining);
      if (flushed > 0) {
        _loadTransactions();
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text('$flushed notifikasi tertunda berhasil dikirim ulang!'),
            backgroundColor: Colors.green,
          ),
        );
      }
    }
  }

  Future<void> _checkPermission() async {
    final granted = await NativeListenerBridge.isNotificationPermissionGranted();
    if (mounted) {
      setState(() => _permissionGranted = granted);
    }
  }

  Future<void> _loadDeviceStatus() async {
    try {
      final status = await _api.fetchStatus();
      if (mounted) {
        setState(() {
          _merchantName = status['merchant_name']?.toString();
        });
      }
    } catch (_) {}
  }

  Future<void> _sendHeartbeat() async {
    try {
      final level = await _battery.batteryLevel;
      final state = await _battery.batteryState;
      final conn = await _connectivity.checkConnectivity();

      String net = 'MOBILE';
      if (conn.contains(ConnectivityResult.wifi)) {
        net = 'WIFI';
      } else if (conn.contains(ConnectivityResult.none)) {
        net = 'OFFLINE';
      }

      final ping = await _api.sendHeartbeat(
        batteryLevel: level,
        isCharging: state == BatteryState.charging || state == BatteryState.full,
        networkType: net,
        pingMs: _lastPingMs,
      );

      if (mounted) {
        setState(() {
          _batteryLevel = level;
          _networkType = net;
          _lastPingMs = ping;
        });
      }
      await _syncOfflineQueue();
    } catch (_) {
      final remaining = await NativeListenerBridge.getPendingQueueCount();
      if (mounted) {
        setState(() => _pendingQueueCount = remaining);
      }
    }
  }

  Future<void> _loadTransactions() async {
    try {
      final res = await _api.fetchTransactions();
      final list = (res['data'] as List<dynamic>? ?? [])
          .map((e) => Map<String, dynamic>.from(e as Map))
          .toList();
      final stats = res['stats'] as Map<String, dynamic>? ?? {};

      if (mounted) {
        setState(() {
          _transactions = list;
          _stats = stats;
          _isLoadingTx = false;
        });
      }
    } catch (_) {
      if (mounted) {
        setState(() => _isLoadingTx = false);
      }
    }
  }

  Future<void> _toggleListener(bool value) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setBool('listener_enabled', value);
    await NativeListenerBridge.saveCredentials(
      serverUrl: widget.serverUrl,
      deviceToken: widget.deviceToken,
      enabled: value,
    );
    setState(() => _listenerEnabled = value);
  }

  Future<void> _showSimulateDialog() async {
    final amountCtrl = TextEditingController(text: '25000');
    String selectedBank = 'com.shopee.sz.partner';

    final bankTemplates = {
      'com.shopee.sz.partner': 'Shopee Partner (QRIS)',
      'com.gojek.gobiz': 'GoBiz / GoPay',
      'com.bca': 'BCA Mobile / myBCA',
      'id.co.bri.brimo': 'BRI / BRImo',
      'com.bankmandiri.livin': "Mandiri Livin'",
      'id.dana': 'DANA Bisnis',
    };

    await showDialog(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setDialogState) => AlertDialog(
          title: const Text('Simulasi Notifikasi Bank'),
          content: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              DropdownButtonFormField<String>(
                initialValue: selectedBank,
                decoration: const InputDecoration(labelText: 'Aplikasi Bank'),
                items: bankTemplates.entries
                    .map((e) => DropdownMenuItem(
                          value: e.key,
                          child: Text(e.value),
                        ))
                    .toList(),
                onChanged: (v) {
                  if (v != null) setDialogState(() => selectedBank = v);
                },
              ),
              const SizedBox(height: 12),
              TextField(
                controller: amountCtrl,
                keyboardType: TextInputType.number,
                decoration: const InputDecoration(
                  labelText: 'Nominal (Rp)',
                  hintText: '25000',
                ),
              ),
            ],
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(ctx),
              child: const Text('Batal'),
            ),
            ElevatedButton(
              onPressed: () async {
                final rawAmount = amountCtrl.text.trim();
                if (rawAmount.isEmpty) return;
                Navigator.pop(ctx);

                final label = bankTemplates[selectedBank] ?? 'Bank';
                final rawText =
                    '$label: Pembayaran QRIS sebesar Rp$rawAmount berhasil diterima';
                try {
                  final res = await _api.sendNotification(
                    packageName: selectedBank,
                    rawNotificationText: rawText,
                  );
                  await _loadTransactions();
                  if (!mounted) return;
                  ScaffoldMessenger.of(context).showSnackBar(
                    SnackBar(
                      content: Text(res['message']?.toString() ?? 'Terkirim'),
                      backgroundColor: res['match_status'] == 'matched'
                          ? Colors.green
                          : Colors.orange,
                    ),
                  );
                } catch (e) {
                  if (!mounted) return;
                  ScaffoldMessenger.of(context).showSnackBar(
                    SnackBar(
                      content: Text(e.toString()),
                      backgroundColor: Colors.red,
                    ),
                  );
                }
              },
              child: const Text('Kirim Simulasi'),
            ),
          ],
        ),
      ),
    );
  }

  Future<void> _unpair() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.clear();
    await NativeListenerBridge.clearCredentials();
    if (!mounted) return;
    Navigator.of(context).pushReplacement(
      MaterialPageRoute(builder: (_) => const PairingScreen()),
    );
  }

  @override
  Widget build(BuildContext context) {
    final todayAmount = (_stats['today_amount'] as num?)?.toDouble() ?? 0;
    final todayCount = _stats['today_count'] ?? 0;
    final todayMatched = _stats['today_matched'] ?? 0;

    return Scaffold(
      backgroundColor: const Color(0xFFF8FAFC),
      appBar: AppBar(
        backgroundColor: const Color(0xFF0F172A),
        foregroundColor: Colors.white,
        title: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(widget.deviceName,
                style:
                    const TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
            Text(
              _merchantName ?? widget.serverUrl,
              style: const TextStyle(fontSize: 11, color: Color(0xFF94A3B8)),
            ),
          ],
        ),
        actions: [
          IconButton(
            tooltip: 'Scan QRIS / Barcode',
            icon: const Icon(Icons.qr_code_scanner_rounded),
            onPressed: () {
              Navigator.of(context).push(
                MaterialPageRoute(
                  builder: (_) => const QrScannerScreen(),
                ),
              );
            },
          ),
          IconButton(
            tooltip: 'Simulasi Notifikasi',
            icon: const Icon(Icons.bolt_rounded),
            onPressed: _showSimulateDialog,
          ),
          IconButton(
            tooltip: 'Putuskan Perangkat',
            icon: const Icon(Icons.logout_rounded),
            onPressed: _unpair,
          ),
        ],
      ),
      body: RefreshIndicator(
        onRefresh: () async {
          await _checkPermission();
          await _sendHeartbeat();
          await _loadTransactions();
        },
        child: ListView(
          padding: const EdgeInsets.all(16),
          children: [
            if (!_permissionGranted)
              Container(
                margin: const EdgeInsets.only(bottom: 16),
                padding: const EdgeInsets.all(14),
                decoration: BoxDecoration(
                  color: const Color(0xFFFFFBEB),
                  borderRadius: BorderRadius.circular(14),
                  border: Border.all(color: const Color(0xFFFDE68A)),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const Row(
                      children: [
                        Icon(Icons.warning_amber_rounded,
                            color: Color(0xFFD97706)),
                        SizedBox(width: 8),
                        Expanded(
                          child: Text(
                            'Izin Akses Notifikasi Belum Aktif',
                            style: TextStyle(
                              fontWeight: FontWeight.bold,
                              color: Color(0xFF92400E),
                            ),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 6),
                    const Text(
                      'Aktifkan izin Notification Listener agar aplikasi dapat membaca notifikasi pembayaran masuk dari Shopee Partner, GoBiz, BCA, BRI, Mandiri, dan lainnya.\n\nJika tombol izin terkunci di Android 13+, buka Info Aplikasi WARIS Listener → ketuk titik tiga (⋮) di kanan atas → Izinkan setelan terbatas.',
                      style: TextStyle(fontSize: 12, color: Color(0xFF78350F)),
                    ),
                    const SizedBox(height: 10),
                    Wrap(
                      spacing: 8,
                      runSpacing: 8,
                      children: [
                        ElevatedButton.icon(
                          onPressed: () =>
                              NativeListenerBridge.openAppDetailsSettings(),
                          icon: const Icon(Icons.security_rounded, size: 18),
                          label: const Text('1. Buka Info Aplikasi'),
                          style: ElevatedButton.styleFrom(
                            backgroundColor: const Color(0xFF0F172A),
                            foregroundColor: Colors.white,
                          ),
                        ),
                        ElevatedButton.icon(
                          onPressed: () =>
                              NativeListenerBridge.openNotificationSettings(),
                          icon: const Icon(Icons.notifications_active, size: 18),
                          label: const Text('2. Aktifkan Akses Notifikasi'),
                          style: ElevatedButton.styleFrom(
                            backgroundColor: const Color(0xFFD97706),
                            foregroundColor: Colors.white,
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
              ),

            if (_pendingQueueCount > 0)
              Container(
                margin: const EdgeInsets.only(bottom: 16),
                padding: const EdgeInsets.all(14),
                decoration: BoxDecoration(
                  color: const Color(0xFFEFF6FF),
                  borderRadius: BorderRadius.circular(14),
                  border: Border.all(color: const Color(0xFFBFDBFE)),
                ),
                child: Row(
                  children: [
                    const Icon(Icons.cloud_upload_rounded,
                        color: Color(0xFF1D4ED8)),
                    const SizedBox(width: 10),
                    Expanded(
                      child: Text(
                        '$_pendingQueueCount notifikasi tertunda (offline queue) menunggu koneksi.',
                        style: const TextStyle(
                          fontSize: 12,
                          fontWeight: FontWeight.w600,
                          color: Color(0xFF1E3A8A),
                        ),
                      ),
                    ),
                    TextButton(
                      onPressed: _syncOfflineQueue,
                      child: const Text('Kirim Ulang'),
                    ),
                  ],
                ),
              ),

            // Status & Telemetry Card
            Container(
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(16),
                border: Border.all(color: const Color(0xFFE2E8F0)),
              ),
              child: Column(
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Row(
                        children: [
                          Container(
                            width: 10,
                            height: 10,
                            decoration: BoxDecoration(
                              shape: BoxShape.circle,
                              color: _listenerEnabled && _permissionGranted
                                  ? Colors.green
                                  : Colors.orange,
                            ),
                          ),
                          const SizedBox(width: 8),
                          Text(
                            _listenerEnabled
                                ? 'Auto-Listener Aktif'
                                : 'Auto-Listener Dijeda',
                            style: const TextStyle(
                                fontWeight: FontWeight.w600, fontSize: 15),
                          ),
                        ],
                      ),
                      Switch(
                        value: _listenerEnabled,
                        onChanged: _toggleListener,
                      ),
                    ],
                  ),
                  const Divider(),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceAround,
                    children: [
                      _telemetryChip(
                          Icons.battery_std, '$_batteryLevel%', 'Baterai'),
                      _telemetryChip(Icons.wifi, _networkType, 'Jaringan'),
                      _telemetryChip(Icons.speed,
                          _lastPingMs != null ? '${_lastPingMs}ms' : '-', 'Ping'),
                    ],
                  ),
                ],
              ),
            ),

            const SizedBox(height: 14),

            // Today Stats
            Row(
              children: [
                Expanded(
                  child: _statCard(
                    'Total Hari Ini',
                    _idrFormat.format(todayAmount),
                    const Color(0xFF0284C7),
                  ),
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: _statCard(
                    'Cocok / Masuk',
                    '$todayMatched / $todayCount',
                    const Color(0xFF16A34A),
                  ),
                ),
              ],
            ),

            const SizedBox(height: 20),
            const Text(
              'Riwayat Notifikasi Masuk',
              style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold),
            ),
            const SizedBox(height: 10),

            if (_isLoadingTx)
              const Center(
                child: Padding(
                  padding: EdgeInsets.all(24),
                  child: CircularProgressIndicator(),
                ),
              )
            else if (_transactions.isEmpty)
              Container(
                padding: const EdgeInsets.all(24),
                decoration: BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.circular(14),
                  border: Border.all(color: const Color(0xFFE2E8F0)),
                ),
                child: const Text(
                  'Belum ada notifikasi pembayaran yang tercatat. Gunakan tombol petir di kanan atas untuk simulasi.',
                  textAlign: TextAlign.center,
                  style: TextStyle(color: Color(0xFF64748B)),
                ),
              )
            else
              ..._transactions.map((tx) {
                final isMatched = tx['match_status'] == 'matched';
                final amount = (tx['amount'] as num?)?.toDouble() ?? 0;
                return Container(
                  margin: const EdgeInsets.only(bottom: 10),
                  padding: const EdgeInsets.all(14),
                  decoration: BoxDecoration(
                    color: Colors.white,
                    borderRadius: BorderRadius.circular(14),
                    border: Border.all(color: const Color(0xFFE2E8F0)),
                  ),
                  child: Row(
                    children: [
                      CircleAvatar(
                        backgroundColor: isMatched
                            ? const Color(0xFFDCFCE7)
                            : const Color(0xFFF1F5F9),
                        child: Icon(
                          isMatched
                              ? Icons.check_circle_rounded
                              : Icons.notifications_none_rounded,
                          color: isMatched
                              ? const Color(0xFF16A34A)
                              : const Color(0xFF64748B),
                        ),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Row(
                              mainAxisAlignment: MainAxisAlignment.spaceBetween,
                              children: [
                                Text(
                                  tx['bank']?.toString() ?? 'QRIS',
                                  style: const TextStyle(
                                      fontWeight: FontWeight.bold,
                                      fontSize: 13),
                                ),
                                Text(
                                  _idrFormat.format(amount),
                                  style: const TextStyle(
                                    fontWeight: FontWeight.bold,
                                    color: Color(0xFF0F172A),
                                  ),
                                ),
                              ],
                            ),
                            const SizedBox(height: 4),
                            Text(
                              tx['raw_text']?.toString() ?? '',
                              maxLines: 2,
                              overflow: TextOverflow.ellipsis,
                              style: const TextStyle(
                                  fontSize: 12, color: Color(0xFF475569)),
                            ),
                            const SizedBox(height: 4),
                            Row(
                              mainAxisAlignment: MainAxisAlignment.spaceBetween,
                              children: [
                                Text(
                                  isMatched
                                      ? 'Matched: ${tx['reference_id'] ?? 'TOPUP'}'
                                      : 'Unmatched',
                                  style: TextStyle(
                                    fontSize: 11,
                                    fontWeight: FontWeight.w600,
                                    color: isMatched
                                        ? const Color(0xFF16A34A)
                                        : const Color(0xFF94A3B8),
                                  ),
                                ),
                                Text(
                                  tx['time_formatted']?.toString() ?? '',
                                  style: const TextStyle(
                                      fontSize: 11, color: Color(0xFF94A3B8)),
                                ),
                              ],
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                );
              }),
          ],
        ),
      ),
    );
  }

  Widget _telemetryChip(IconData icon, String value, String label) {
    return Column(
      children: [
        Icon(icon, size: 18, color: const Color(0xFF475569)),
        const SizedBox(height: 4),
        Text(value,
            style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13)),
        Text(label,
            style: const TextStyle(fontSize: 11, color: Color(0xFF94A3B8))),
      ],
    );
  }

  Widget _statCard(String title, String value, Color accent) {
    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: const Color(0xFFE2E8F0)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(title,
              style: const TextStyle(fontSize: 12, color: Color(0xFF64748B))),
          const SizedBox(height: 6),
          Text(
            value,
            style: TextStyle(
              fontSize: 17,
              fontWeight: FontWeight.bold,
              color: accent,
            ),
          ),
        ],
      ),
    );
  }
}
