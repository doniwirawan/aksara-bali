// The app and the website must write the same: both read these recorded words.
import 'dart:convert';
import 'dart:io';
import 'package:flutter_test/flutter_test.dart';
import 'package:aksara_bali_mobile/converter.dart';

Map<String, dynamic> _read(String name) => jsonDecode(File('../packages/core/test/$name').readAsStringSync());

void main() {
  final golden = _read('golden.json');
  test('Latin to Aksara Bali matches the website', () {
    final words = {..._read('spelling.json'), ...golden['forward'] as Map<String, dynamic>};
    words.forEach((latin, bali) => expect(latinToBalinese(latin), bali, reason: latin));
  });
  test('Aksara Bali to Latin matches the website', () {
    (golden['reverse'] as Map<String, dynamic>).forEach((bali, latin) => expect(balineseToLatin(bali), latin, reason: bali));
  });
}
