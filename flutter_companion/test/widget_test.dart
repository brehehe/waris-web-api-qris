import 'package:flutter_test/flutter_test.dart';
import 'package:waris_companion/main.dart';

void main() {
  testWidgets('App renders pairing screen when not paired', (tester) async {
    await tester.pumpWidget(const WarisCompanionApp(
      serverUrl: null,
      deviceToken: null,
      deviceName: 'WARIS Listener',
    ));

    expect(find.text('WARIS Listener'), findsOneWidget);
    expect(find.text('Hubungkan Perangkat'), findsOneWidget);
  });
}
