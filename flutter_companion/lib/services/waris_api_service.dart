import 'dart:convert';
import 'package:http/http.dart' as http;

class WarisApiException implements Exception {
  final String message;
  final int? statusCode;

  WarisApiException(this.message, [this.statusCode]);

  @override
  String toString() => message;
}

class WarisApiService {
  final String baseUrl;
  final String? deviceToken;

  WarisApiService({
    required String baseUrl,
    this.deviceToken,
  }) : baseUrl = baseUrl.trim().replaceAll(RegExp(r'/+$'), '');

  Map<String, String> get _headers => {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        if (deviceToken != null && deviceToken!.isNotEmpty)
          'X-DEVICE-TOKEN': deviceToken!,
      };

  Future<Map<String, dynamic>> pair({
    required String pairingCode,
    required String deviceModel,
    required String androidVersion,
  }) async {
    final response = await http
        .post(
          Uri.parse('$baseUrl/api/v1/listener/pair'),
          headers: _headers,
          body: jsonEncode({
            'pairing_code': pairingCode.trim().toUpperCase(),
            'device_model': deviceModel,
            'android_version': androidVersion,
          }),
        )
        .timeout(const Duration(seconds: 12));

    final data = _decode(response);
    if (response.statusCode < 200 || response.statusCode >= 300) {
      throw WarisApiException(
        data['message']?.toString() ?? 'Gagal pairing perangkat.',
        response.statusCode,
      );
    }

    return data['data'] as Map<String, dynamic>;
  }

  Future<Map<String, dynamic>> fetchStatus() async {
    final response = await http
        .get(
          Uri.parse('$baseUrl/api/v1/listener/status'),
          headers: _headers,
        )
        .timeout(const Duration(seconds: 10));

    final data = _decode(response);
    if (response.statusCode < 200 || response.statusCode >= 300) {
      throw WarisApiException(
        data['message']?.toString() ?? 'Gagal memeriksa status perangkat.',
        response.statusCode,
      );
    }

    return data['data'] as Map<String, dynamic>;
  }

  Future<int> sendHeartbeat({
    required int batteryLevel,
    required bool isCharging,
    required String networkType,
    int? pingMs,
  }) async {
    final sw = Stopwatch()..start();
    final response = await http
        .post(
          Uri.parse('$baseUrl/api/v1/listener/heartbeat'),
          headers: _headers,
          body: jsonEncode({
            'battery_level': batteryLevel,
            'is_charging': isCharging,
            'network_type': networkType,
            'ping_ms': ?pingMs,
          }),
        )
        .timeout(const Duration(seconds: 10));
    sw.stop();

    if (response.statusCode < 200 || response.statusCode >= 300) {
      final data = _decode(response);
      throw WarisApiException(
        data['message']?.toString() ?? 'Heartbeat gagal.',
        response.statusCode,
      );
    }

    return sw.elapsedMilliseconds;
  }

  Future<Map<String, dynamic>> sendNotification({
    required String packageName,
    required String rawNotificationText,
    int? timestampMs,
  }) async {
    final response = await http
        .post(
          Uri.parse('$baseUrl/api/v1/listener/notify'),
          headers: _headers,
          body: jsonEncode({
            'package_name': packageName,
            'raw_notification_text': rawNotificationText,
            'notification_timestamp':
                timestampMs ?? DateTime.now().millisecondsSinceEpoch,
          }),
        )
        .timeout(const Duration(seconds: 12));

    final data = _decode(response);
    if (response.statusCode < 200 || response.statusCode >= 300) {
      throw WarisApiException(
        data['message']?.toString() ?? 'Gagal mengirim notifikasi.',
        response.statusCode,
      );
    }

    return data;
  }

  Future<Map<String, dynamic>> fetchTransactions() async {
    final response = await http
        .get(
          Uri.parse('$baseUrl/api/v1/listener/transactions'),
          headers: _headers,
        )
        .timeout(const Duration(seconds: 10));

    final data = _decode(response);
    if (response.statusCode < 200 || response.statusCode >= 300) {
      throw WarisApiException(
        data['message']?.toString() ?? 'Gagal memuat riwayat mutasi.',
        response.statusCode,
      );
    }

    return data;
  }

  Map<String, dynamic> _decode(http.Response response) {
    try {
      final decoded = jsonDecode(response.body);
      if (decoded is Map<String, dynamic>) {
        return decoded;
      }
      return {'message': response.body};
    } catch (_) {
      return {'message': 'Respons server tidak valid (${response.statusCode}).'};
    }
  }
}
