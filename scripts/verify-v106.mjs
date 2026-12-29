// scripts/verify-v106.mjs - v106 字母块拼写题断言（bun 直跑 TS）
// 验证: 拼写题生成（字母池完整性/干扰字母/仅可拼词）/ 文本判定（大小写/答错/防重复）
//       / 不可拼词降级 / 题型分布
import { QuizEngine, isSpellableWord } from '../src/game/quizEngine.ts'
import { resolveWordBank } from '../src/game/words.ts'

let pass = 0, fail = 0
function assert(cond, label) {
  if (cond) { pass++; console.log(`  ✓ ${label}`) }
  else { fail++; console.log(`  ✗ ${label}`) }
}

console.log('\n[1] 可拼写判定')
assert(isSpellableWord('apple') && isSpellableWord('Monday') && isSpellableWord('IT') === false,
  '普通词可拼；IT 长度不足不可拼')
assert(!isSpellableWord('no entry') && !isSpellableWord('well-known') && !isSpellableWord("don't"),
  '词组/连字符/撇号不可拼')
assert(!isSpellableWord('internationalization'), '超长词不可拼')

console.log('\n[2] 拼写题生成与字母池')
const bank = await resolveWordBank('junior')
const quiz = new QuizEngine()
quiz.setWordBank(bank)
const weights = { 1: 0.6, 2: 0.4 }
let spellCount = 0
let tilesOk = true
let spellableOk = true
const total = 600
for (let i = 0; i < total; i++) {
  const q = quiz.generateQuestion(weights)
  if (q.type !== 'spell') continue
  spellCount++
  if (!isSpellableWord(q.word)) spellableOk = false
  // 字母池 = 单词字母（多重集包含）+ 3 个干扰字母
  const tiles = [...q.letters]
  for (const ch of q.word) {
    const idx = tiles.indexOf(ch)
    if (idx < 0) { tilesOk = false; break }
    tiles.splice(idx, 1)
  }
  if (tiles.length !== 3) tilesOk = false
  if (q.options.length !== 0 || q.correctAnswer !== -1) tilesOk = false
  if (q.content !== q.meaning || q.answerValue !== q.word) tilesOk = false
}
assert(spellCount > 0, `600 题中出现拼写题 ${spellCount} 道`)
assert(spellableOk, '拼写题单词全部可拼写')
assert(tilesOk, '字母池含单词全部字母 + 3 干扰字母，options 为空')
const ratio = spellCount / total
assert(ratio > 0.15 && ratio < 0.4, `拼写题占比 ${(ratio * 100).toFixed(0)}%（权重 25% 附近）`)

console.log('\n[3] 不可拼词库降级')
const phraseBank = Array.from({ length: 20 }, (_, i) => ({
  en: `phrase number ${i}`, zh: `词组${i}`, phonetic: '', difficulty: 1,
}))
const quiz2 = new QuizEngine()
quiz2.setWordBank(phraseBank)
let spellInPhrases = 0
for (let i = 0; i < 200; i++) {
  if (quiz2.generateQuestion({ 1: 1 }).type === 'spell') spellInPhrases++
}
assert(spellInPhrases === 0, '纯词组词库不出拼写题（降级中译英）')

console.log('\n[4] 拼写判定')
const quiz3 = new QuizEngine()
quiz3.setWordBank([{ en: 'Monday', zh: '星期一', phonetic: '/ˈmʌndeɪ/', difficulty: 1 },
  ...bank.slice(0, 30)])
// 强制生成拼写题（单候选难度权重 + 重试）
let sq = null
for (let i = 0; i < 200 && !sq; i++) {
  const q = quiz3.generateQuestion(weights)
  if (q.type === 'spell') sq = q
}
assert(!!sq, '成功生成拼写题用于判定测试')
const r1 = quiz3.answerSpelling(sq.word.toLowerCase())
assert(r1.correct === true, `小写拼写判定正确（${sq.word}）`)
const r2 = quiz3.answerSpelling(sq.word)
assert(r2.duplicate === true, '同题重复提交被守卫拦截')

const quiz4 = new QuizEngine()
quiz4.setWordBank(bank)
let sq2 = null
for (let i = 0; i < 200 && !sq2; i++) {
  const q = quiz4.generateQuestion(weights)
  if (q.type === 'spell') sq2 = q
}
const wrong = quiz4.answerSpelling('zzzzzz')
assert(wrong.correct === false && quiz4.wrongWords.length === 1 &&
  quiz4.wrongWords[0].word === sq2.word, '拼错判定错误且进错词本')

console.log(`\n结果: ${pass} 通过, ${fail} 失败`)
process.exit(fail ? 1 : 0)
