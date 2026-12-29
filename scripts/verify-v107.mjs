// scripts/verify-v107.mjs - v107 家长学习报告数据断言（bun 直跑 TS）
// 验证: 报告聚合（概览/盒子分布/正确率）/ 弱词排序与释义快照 /
//       近 7 天每日统计 / 旧字符串调用兼容 / 清空
import {
  clearWordStats, dayKeyOf, getLearningReport, recordWordOutcome,
} from '../src/game/wordStats.ts'

let pass = 0, fail = 0
function assert(cond, label) {
  if (cond) { pass++; console.log(`  ✓ ${label}`) }
  else { fail++; console.log(`  ✗ ${label}`) }
}

const DAY = 24 * 60 * 60 * 1000
const now = Date.now()

console.log('\n[1] 空报告')
clearWordStats()
const empty = getLearningReport(now)
assert(empty.tracked === 0 && empty.accuracy === 0 && empty.weakWords.length === 0,
  '无记录时报告为空')
assert(empty.last7Days.length === 7 && empty.last7Days.every((d) => d.answered === 0),
  '近 7 天骨架完整')

console.log('\n[2] 聚合与分布')
clearWordStats()
// apple 连对 4 次 → 5 号盒（已掌握）；banana 错 3 次 → 1 号盒（弱词第一）
// cat 对 1 次 → 2 号盒；dog 超时 1 次 → 1 号盒
for (let i = 0; i < 4; i++) {
  recordWordOutcome({ en: 'apple', zh: '苹果', phonetic: '/ˈæpl/' }, 'correct', now - i * 1000)
}
for (let i = 0; i < 3; i++) {
  recordWordOutcome({ en: 'banana', zh: '香蕉', phonetic: '/bəˈnɑːnə/' }, 'wrong', now - i * 1000)
}
recordWordOutcome({ en: 'cat', zh: '猫', phonetic: '/kæt/' }, 'correct', now)
recordWordOutcome({ en: 'dog', zh: '狗', phonetic: '/dɒɡ/' }, 'timeout', now)
// 旧版字符串调用兼容（无释义快照）
recordWordOutcome('zebra', 'wrong', now)

const r = getLearningReport(now)
assert(r.tracked === 5, `接触单词 ${r.tracked}`)
assert(r.mastered === 1 && r.learning === 1 && r.weak === 3,
  `掌握/学习中/待加强 = ${r.mastered}/${r.learning}/${r.weak}`)
assert(r.boxDistribution.join(',') === '3,1,0,0,1', `盒子分布 ${r.boxDistribution}`)
assert(r.totalAnswered === 10 && r.totalCorrect === 5 && r.accuracy === 0.5,
  `答题 ${r.totalAnswered} 正确率 ${r.accuracy}`)

console.log('\n[3] 弱词与掌握列表')
assert(r.weakWords[0].en === 'banana' && r.weakWords[0].meaning === '香蕉' &&
  r.weakWords[0].wrong === 3, '弱词第一是 banana 且带释义快照')
assert(r.weakWords.some((w) => w.en === 'dog' && w.timeout === 1), '超时词进弱词列表')
assert(r.weakWords.some((w) => w.en === 'zebra' && w.meaning === ''),
  '旧记录无释义时优雅降级（空字符串）')
assert(r.masteredWords.length === 1 && r.masteredWords[0].en === 'apple',
  '最近掌握含 apple')

console.log('\n[4] 近 7 天每日统计')
clearWordStats()
recordWordOutcome('apple', 'correct', now)
recordWordOutcome('apple', 'wrong', now)
recordWordOutcome('cat', 'correct', now - 2 * DAY)
recordWordOutcome('cat', 'correct', now - 10 * DAY) // 7 天窗口外
const r2 = getLearningReport(now)
const today = r2.last7Days[6]
assert(today.date === dayKeyOf(now) && today.answered === 2 && today.correct === 1,
  `今天答 ${today.answered} 对 ${today.correct}`)
assert(r2.last7Days[4].answered === 1, '2 天前答 1 题')
assert(r2.last7Days.reduce((s, d) => s + d.answered, 0) === 3,
  '10 天前的不计入近 7 天')

console.log('\n[5] 清空')
clearWordStats()
const r3 = getLearningReport(now)
assert(r3.tracked === 0 && r3.last7Days.every((d) => d.answered === 0),
  '清空后掌握度与每日统计归零')

console.log(`\n结果: ${pass} 通过, ${fail} 失败`)
process.exit(fail ? 1 : 0)
