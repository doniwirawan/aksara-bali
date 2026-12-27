// On-device Latin <-> Aksara Bali. A port of the website's converter
// (packages/core/src/latin-to-bali.js and bali-to-latin.js), where the rules are
// explained. test/converter_test.dart checks both against the same words.
import 'fixed_spellings.dart';

const _adeg = '\u1B44';
const Map<String, String> _consonants = {
  'k': 'ᬓ', 'kh': 'ᬔ', 'g': 'ᬕ', 'gh': 'ᬖ', 'ng': 'ᬗ', 'c': 'ᬘ', 'ch': 'ᬙ', 'j': 'ᬚ', 'jh': 'ᬛ', 'ny': 'ᬜ',
  'ṭ': 'ᬝ', 'ṭh': 'ᬞ', 'ḍ': 'ᬟ', 'ḍh': 'ᬠ', 'ṇ': 'ᬡ', 't': 'ᬢ', 'th': 'ᬣ', 'd': 'ᬤ', 'dh': 'ᬥ', 'n': 'ᬦ',
  'p': 'ᬧ', 'ph': 'ᬨ', 'b': 'ᬩ', 'bh': 'ᬪ', 'm': 'ᬫ', 'y': 'ᬬ', 'r': 'ᬭ', 'l': 'ᬮ', 'w': 'ᬯ', 'ś': 'ᬰ', 'ṣ': 'ᬱ', 's': 'ᬲ', 'h': 'ᬳ',
};
// x is pepet, the convention Balinese typing tools have used for years.
const Map<String, String> _vowels = {'a': 'ᬅ', 'ā': 'ᬆ', 'i': 'ᬇ', 'ī': 'ᬈ', 'u': 'ᬉ', 'ū': 'ᬊ', 'e': 'ᬏ', 'o': 'ᬑ', 'x': 'ᬅ\u1B42'};
const Map<String, String> _signs = {
  'a': '', 'ā': '\u1B35', 'i': '\u1B36', 'ī': '\u1B37', 'u': '\u1B38', 'ū': '\u1B39', 'e': '\u1B3E', 'o': '\u1B40', 'x': '\u1B42',
};
const Map<String, String> _other = {
  ' ': '\u200B', '.': '᭟', ',': '᭞',
  '0': '᭐', '1': '᭑', '2': '᭒', '3': '᭓', '4': '᭔', '5': '᭕', '6': '᭖', '7': '᭗', '8': '᭘', '9': '᭙',
};
const Map<String, String> _diacritics = {
  'é': 'e', 'è': 'e', 'ê': 'e', 'ě': 'x', 'ĕ': 'x', 'ö': 'x', 'â': 'ā', 'î': 'ī', 'û': 'ū',
  'ṛ': 'rx', 'ṝ': 'rx', 'ñ': 'ny', 'ṅ': 'ng', 'ṁ': 'ng', 'ṃ': 'ng', 'ḥ': 'h', 'ç': 'ś', 'v': 'w', 'f': 'p',
};
const Map<String, String> _nasal = {'c': 'ny', 's': 'ny', 't': 'n', 'k': 'ng', 'p': 'm', 'b': 'm'};

String _swap(String s, Map<String, String> table) => s.split('').map((c) => table[c] ?? c).join();

String _normalize(String word) => _swap(word, _diacritics)
    .replaceFirst(RegExp('^aa'), 'ā').replaceFirst(RegExp('^ii'), 'ī').replaceFirst(RegExp('^uu'), 'ū')
    .replaceAll('nna', 'ṇa').replaceAll('ssa', 'ṣa').replaceAll('thh', 'ṭh').replaceAll('dhh', 'ḍh').replaceAll('sh', 'ś');

bool _isVowel(String? t) => _vowels.containsKey(t);
bool _isConsonant(String? t) => _consonants.containsKey(t);

final _token = RegExp('ng|ny|[kgcjṭḍtdpb]h|.', dotAll: true);

String _spell(String word) {
  final tokens = _token.allMatches(_normalize(word)).map((m) => m[0]!).toList();
  String? at(int i) => i >= 0 && i < tokens.length ? tokens[i] : null;
  var out = '';

  for (var i = 0; i < tokens.length; i++) {
    final t = tokens[i];
    final before = at(i - 1), next = at(i + 1), after = at(i + 2);
    if (_isVowel(t)) {
      if (!_isConsonant(before)) {
        out += _vowels[t]!;
      } else if (t != 'x' || (before != 'r' && before != 'l')) {
        out += _signs[t]!;
      }
      continue;
    }
    if (!_isConsonant(t)) { out += t; continue; }

    // Pepet with r and l has its own letters.
    if (next == 'x' && (t == 'r' || t == 'l')) {
      final below = out.endsWith(_adeg);
      if (t == 'r') {
        out = below ? '${out.substring(0, out.length - 1)}\u1B3A' : '$outᬋ';
      } else {
        out += below ? 'ᬮ\u1B42' : 'ᬍ';
      }
      continue;
    }

    // Finals (tengenan): after a vowel, with no vowel of their own.
    if (_isVowel(before) && !_isVowel(next)) {
      final last = next == null;
      final head = at(i - 2);
      final doubled = at(i + 2) == before && at(i + 3) == t && (next == head || (head != null && _nasal[next] == head));
      if (t == 'r') { out += '\u1B03'; continue; }
      if (t == 'h' && (last || doubled)) { out += '\u1B04'; continue; }
      if (t == 'ng') {
        final stacks = _isConsonant(after) && !(['k', 'g'].contains(next) && ['r', 'y', 'w'].contains(after));
        if (last || doubled || stacks || !_isConsonant(next)) { out += '\u1B02'; continue; }
      }
    }

    var letter = _consonants[t]!;
    if (t == 'n' && ['c', 'ch', 'j', 'jh'].contains(next)) letter = 'ᬜ';
    if (t == 'n' && before == 'r' && out.endsWith('\u1B03')) letter = 'ᬡ';
    out += letter + (_isVowel(next) ? '' : _adeg);
  }
  return out;
}

String? _fixed(String word) => kFixedSpellings[
    _swap(word.replaceAll('sh', 's'), const {'é': 'e', 'è': 'e', 'ê': 'e', 'ě': 'e', 'ĕ': 'e', 'v': 'w'})];

final _ending = RegExp('^(.+?)(ny?an[eé]|n[eé])\$');
final _final = RegExp('[aiueoxāīūéèěĕ](h|ng|r)\$');

String _convertWord(String word) {
  final whole = _fixed(word);
  if (whole != null) return whole;
  // The endings -né and -nyané leave the word before them as it is.
  final m = _ending.firstMatch(word);
  if (m != null && (_fixed(m[1]!) != null || _final.hasMatch(m[1]!))) return _convertWord(m[1]!) + _spell(m[2]!);
  return _spell(word);
}

String latinToBalinese(String text) => text.toLowerCase().trim().replaceAllMapped(
    RegExp(r'[\p{Script=Latin}\p{M}]+|[ .,0-9]', unicode: true), (m) => _other[m[0]] ?? _convertWord(m[0]!));

// ── Aksara Bali -> Latin, in everyday spelling ───────────────────────────────
const Map<String, String> _onsets = {
  'ᬓ': 'k', 'ᬔ': 'kh', 'ᬕ': 'g', 'ᬖ': 'gh', 'ᬗ': 'ng', 'ᬘ': 'c', 'ᬙ': 'ch', 'ᬚ': 'j', 'ᬛ': 'jh', 'ᬜ': 'ny',
  'ᬝ': 't', 'ᬞ': 'th', 'ᬟ': 'd', 'ᬠ': 'dh', 'ᬡ': 'n', 'ᬢ': 't', 'ᬣ': 'th', 'ᬤ': 'd', 'ᬥ': 'dh', 'ᬦ': 'n',
  'ᬧ': 'p', 'ᬨ': 'ph', 'ᬩ': 'b', 'ᬪ': 'bh', 'ᬫ': 'm', 'ᬬ': 'y', 'ᬭ': 'r', 'ᬮ': 'l', 'ᬯ': 'w',
  'ᬰ': 's', 'ᬱ': 's', 'ᬲ': 's', 'ᬳ': 'h',
};
const Map<String, String> _readSigns = {
  _adeg: '', '\u1B35': 'a', '\u1B36': 'i', '\u1B37': 'i', '\u1B38': 'u', '\u1B39': 'u', '\u1B3E': 'e', '\u1B40': 'o',
  '\u1B3F': 'ai', '\u1B41': 'au', '\u1B42': 'e', '\u1B43': 'ö', '\u1B3A': 're', '\u1B3B': 'rö', '\u1B3C': 'le', '\u1B3D': 'lö',
};
const Map<String, String> _readOther = {
  '\u200B': ' ', '᭟': '.', '᭞': ',', '᭝': ':', '᭠': '-',
  '᭐': '0', '᭑': '1', '᭒': '2', '᭓': '3', '᭔': '4', '᭕': '5', '᭖': '6', '᭗': '7', '᭘': '8', '᭙': '9',
  'ᬅ': 'a', 'ᬆ': 'a', 'ᬇ': 'i', 'ᬈ': 'i', 'ᬉ': 'u', 'ᬊ': 'u', 'ᬏ': 'e', 'ᬐ': 'ai', 'ᬑ': 'o', 'ᬒ': 'au',
  'ᬋ': 're', 'ᬌ': 'rö', 'ᬍ': 'le', 'ᬎ': 'lö',
  '\u1B02': 'ng', '\u1B01': 'ng', '\u1B00': 'om', '\u1B03': 'r', '\u1B04': 'h',
};

String balineseToLatin(String text) {
  final chars = text
      .replaceAll('\u1B05\u1B35', 'ᬆ').replaceAll('\u1B3E\u1B35', '\u1B40') // the one-character forms
      .replaceAll('ᬒ\u1B01', 'ong').replaceAll('ᬅ\u1B42', 'e').split('');
  final buf = StringBuffer();
  for (var i = 0; i < chars.length; i++) {
    final c = chars[i];
    final onset = _onsets[c];
    if (onset == null) { buf.write(_readOther[c] ?? c); continue; }
    final next = i + 1 < chars.length ? chars[i + 1] : '';
    final n = c == 'ᬜ' && next == _adeg && i + 2 < chars.length && 'ᬘᬙᬚᬛ'.contains(chars[i + 2]);
    buf.write((n ? 'n' : onset) + (_readSigns[next] ?? 'a'));
    if (_readSigns.containsKey(next)) i++;
  }
  return buf.toString();
}
