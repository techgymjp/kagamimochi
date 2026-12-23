// docs/store/listings/<言語>.txt（1 行目=アプリ名、2 行目=簡単な説明、4 行目から=詳しい説明）を検査し、
// play-publisher が読む listings.json を作る： node scripts/store/listings.js
const fs = require('fs'), path = require('path');
const DIR = path.join(__dirname, '../../docs/store/listings');
const { LANGS } = require('../../src/i18n.js');
const CODES = { 'ja-JP': 'ja', 'en-US': 'en', 'es-ES': 'es', 'pt-BR': 'pt', 'de-DE': 'de', 'fr-FR': 'fr', 'it-IT': 'it', 'ko-KR': 'ko', 'zh-TW': 'zh-Hant',
  id: 'id', 'ru-RU': 'ru', vi: 'vi', 'tr-TR': 'tr', th: 'th', ar: 'ar', 'hi-IN': 'hi', 'bn-BD': 'bn', ur: 'ur', sw: 'sw', 'ta-IN': 'ta' };
module.exports = { CODES };
if (require.main === module) {
  const out = {}; let bad = 0;
  for (const [code, lang] of Object.entries(CODES)) {
    const f = path.join(DIR, code + '.txt');
    if (!fs.existsSync(f)) { console.log(code, 'なし'); bad++; continue; }
    const [title, short, gap, ...rest] = fs.readFileSync(f, 'utf8').trim().split('\n');
    const full = rest.join('\n').trim(), ng = [];
    if (title.length > 30) ng.push('アプリ名が長い');
    if (short.length > 80) ng.push('簡単な説明が長い');
    if (gap !== '') ng.push('3 行目は空行');
    if (full.length < 3000 || full.length > 4000) ng.push('詳しい説明は 3000〜4000 字');
    // ゲーム内のステージ名と「ぴったり！」が説明文と一致しているか
    for (const n of LANGS[lang].names) if (!full.includes(n)) ng.push('ステージ名: ' + n);
    if (!full.includes(LANGS[lang].perfect)) ng.push('掛け声: ' + LANGS[lang].perfect);
    if (/[\u{1F300}-\u{1FAFF}\u2600-\u27BF]/u.test(title + short + full)) ng.push('絵文字');
    console.log(code, title.length, short.length, full.length, ng.length ? 'NG ' + ng.join(' / ') : 'ok');
    bad += ng.length ? 1 : 0;
    out[code] = { title, short, full };
  }
  if (!bad) fs.writeFileSync(path.join(DIR, 'listings.json'), JSON.stringify(out, null, 2) + '\n');
  process.exitCode = bad ? 1 : 0;
}
