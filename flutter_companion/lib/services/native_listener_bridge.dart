import 'dart:async';
import 'package:flutter/services.dart';

class NativeListenerBridge {
  static const MethodChannel _methodChannel =
      MethodChannel('id.waris.waris_companion/listener');
  static const EventChannel _eventChannel =
      EventChannel('id.waris.waris_companion/events');

  static Stream<Map<String, dynamic>>? _notificationStream;

  static Future<bool> isNotificationPermissionGranted() async {
    try {
      final granted = await _methodChannel
          .invokeMethod<bool>('isNotificationPermissionGranted');
      return granted ?? false;
    } on PlatformException {
      return false;
    }
  }

  static Future<void> openNotificationSettings() async {
    await _methodChannel.invokeMethod('openNotificationSettings');
  }

  static Future<void> openAppDetailsSettings() async {
    await _methodChannel.invokeMethod('openAppDetailsSettings');
  }

  static Future<void> saveCredentials({
    required String serverUrl,
    required String deviceToken,
    bool enabled = true,
  }) async {
    await _methodChannel.invokeMethod('saveCredentials', {
      'server_url': serverUrl,
      'device_token': deviceToken,
      'enabled': enabled,
    });
  }

  static Future<void> clearCredentials() async {
    await _methodChannel.invokeMethod('clearCredentials');
  }

  static Future<int> getPendingQueueCount() async {
    try {
      final count =
          await _methodChannel.invokeMethod<int>('getPendingQueueCount');
      return count ?? 0;
    } on PlatformException {
      return 0;
    }
  }

  static Future<int> flushPendingQueue() async {
    try {
      final flushed =
          await _methodChannel.invokeMethod<int>('flushPendingQueue');
      return flushed ?? 0;
    } on PlatformException {
      return 0;
    }
  }

  static Stream<Map<String, dynamic>> get notificationEvents {
    _notificationStream ??= _eventChannel.receiveBroadcastStream().map(
          (event) => Map<String, dynamic>.from(event as Map),
        );
    return _notificationStream!;
  }
}
