// scripts/verify-v104.mjs - v104 发音字段 + 错词复现（Leitner）断言（bun 直跑 TS）
// 验证: 答错回 1 号盒且到期可抽 / 答对升盒延期 / 超时记未掌握
//       / 出题以 REVIEW_CHANCE 优先抽到期词 / 题目携带 word/meaning/wordPhonetic
import { QuizEngine } from '../src/game/quizEngine.ts'
import {
  clearWordStats, getWordStatsSummary, pickDueWord, recordWordOutcome,
} from '../src/game/wordStats.ts'

let pass = 0, fail = 0
function assert(cond, label) {
  if (cond) { pass++; console.log(`  ✓ ${label}`) }
  else { fail++; console.log(`  ✗ ${label}`) }
}

const bank = [
  { en: 'apple', zh: '苹果', phonetic: '/ˈæpl/', difficulty: 1 },
  { en: 'zebra', zh: '斑马', phonetic: '/ˈziːbrə/', difficulty: 1 },
  ...Array.from({ length: 18 }, (_, i) => ({
    en: `word${i}`, zh: `词${i}`, phonetic: `/w${i}/`, difficulty: 1,
  })),
]
const now = Date.now()

console.log('\n[1] Leitner 盒子升降与到期')
clearWordStats()
const wrongStat = recordWordOutcome('apple', 'wrong', now - 10 * 60 * 1000)
assert(wrongStat.box === 1 && wrongStat.dueAt <= now, `答错回 1 号盒且已到期 (box=${wrongStat.box})`)
assert(pickDueWord(bank, now)?.en === 'apple', '到期词可被抽中')
assert(pickDueWord(bank.filter((w) => w.en !== 'apple'), now) === null, '词库外到期词不抽')
const rightStat = recordWordOutcome('apple', 'correct', now)
assert(rightStat.box === 2 && rightStat.dueAt > now + 12 * 60 * 60 * 1000,
  `答对升 2 号盒并延期约 1 天 (box=${rightStat.box})`)
assert(pickDueWord(bank, now) === null, '升盒后不再到期')

console.log('\n[2] 出题优先抽到期错词')
clearWordStats()
recordWordOutcome('zebra', 'wrong', now - 10 * 60 * 1000)
const quiz = new QuizEngine()
quiz.setWordBank(bank)
let zebraCount = 0
let fieldsOk = true
for (let i = 0; i < 200; i++) {
  const q = quiz.generateQuestion({ 1: 1 })
  if (q.word === 'zebra') zebraCount++
  if (!q.word || !q.meaning || q.wordPhonetic === undefined) fieldsOk = false
}
assert(zebraCount > 30, `200 题中到期词 zebra 出现 ${zebraCount} 次（期望 ≈35% 概率抽中）`)
assert(fieldsOk, '每道题都携带 word/meaning/wordPhonetic（发音与记录用）')

console.log('\n[3] 答题/超时自动记录掌握度')
clearWordStats()
const quiz2 = new QuizEngine()
quiz2.setWordBank(bank)
const q1 = quiz2.generateQuestion({ 1: 1 })
quiz2.answer(q1.correctAnswer === 0 ? 1 : 0) // 答错
let summary = getWordStatsSummary()
assert(summary.tracked === 1 && summary.due === 0, `答错已记录且 5 分钟后才到期 (tracked=${summary.tracked})`)
assert(pickDueWord(bank, now + 6 * 60 * 1000)?.en === q1.word, '5 分钟后错词到期可复现')
const q2 = quiz2.generateQuestion({ 1: 1 })
quiz2.registerTimeout()
summary = getWordStatsSummary()
assert(summary.tracked === (q2.word === q1.word ? 1 : 2), `超时已记录 (tracked=${summary.tracked})`)
assert(quiz2.wrongWords[0]?.word === q1.word && quiz2.wrongWords[0]?.phonetic === q1.wordPhonetic,
  '错词本含完整音标（zh2en 不再丢失）')

console.log(`\n结果: ${pass} 通过, ${fail} 失败`)
process.exit(fail ? 1 : 0)
