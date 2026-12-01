import 'package:flutter/material.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'screens/dashboard_screen.dart';
import 'screens/pairing_screen.dart';

void main() async {
  WidgetsFlutterBinding.ensureInitialized();
  final prefs = await SharedPreferences.getInstance();
  final serverUrl = prefs.getString('server_url');
  final deviceToken = prefs.getString('device_token');
  final deviceName = prefs.getString('device_name') ?? 'WARIS Listener';

  runApp(WarisCompanionApp(
    serverUrl: serverUrl,
    deviceToken: deviceToken,
    deviceName: deviceName,
  ));
}

class WarisCompanionApp extends StatelessWidget {
  final String? serverUrl;
  final String? deviceToken;
  final String deviceName;

  const WarisCompanionApp({
    super.key,
    required this.serverUrl,
    required this.deviceToken,
    required this.deviceName,
  });

  @override
  Widget build(BuildContext context) {
    final isPaired = serverUrl != null &&
        serverUrl!.isNotEmpty &&
        deviceToken != null &&
        deviceToken!.isNotEmpty;

    return MaterialApp(
      title: 'WARIS Listener',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        colorScheme: ColorScheme.fromSeed(seedColor: const Color(0xFF0284C7)),
        useMaterial3: true,
      ),
      home: isPaired
          ? DashboardScreen(
              serverUrl: serverUrl!,
              deviceToken: deviceToken!,
              deviceName: deviceName,
            )
          : const PairingScreen(),
    );
  }
}
