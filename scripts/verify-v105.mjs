// scripts/verify-v105.mjs - v105 词库按需加载断言（bun 直跑 TS）
// 验证: 各档位解析到正确分片与词数 / 教材 34 档元数据 count 与实际词池一致
//       / 未知档位回退基础库 / 自定义词包透传
import { resolveWordBank } from '../src/game/words.ts'
import { TEXTBOOK_META, WORD_BANK_STATS } from '../src/game/words/meta.ts'

let pass = 0, fail = 0
function assert(cond, label) {
  if (cond) { pass++; console.log(`  ✓ ${label}`) }
  else { fail++; console.log(`  ✗ ${label}`) }
}

console.log('\n[1] 核心档与考试档')
const basic = await resolveWordBank('junior')
assert(basic.length === WORD_BANK_STATS.basic, `核心档 → 基础库 ${basic.length} 词`)
const full = await resolveWordBank('ket')
assert(full.length === WORD_BANK_STATS.basic + WORD_BANK_STATS.exam,
  `KET → 基础+考试 ${full.length} 词`)
assert(full.some((w) => w.difficulty === 4) && full.some((w) => w.difficulty === 5),
  '完整池含 KET(4)/PET(5) 难度词')

console.log('\n[2] 教材档分片与元数据一致性')
let textbookTotal = 0
let allMatch = true
for (const meta of TEXTBOOK_META) {
  const bank = await resolveWordBank(meta.key)
  textbookTotal += bank.length
  if (bank.length !== meta.count) {
    allMatch = false
    console.log(`  ✗ ${meta.key}: 实际 ${bank.length} ≠ 元数据 count ${meta.count}`)
  }
}
assert(allMatch, `34 档实际词数与元数据 count 全部一致`)
assert(textbookTotal === WORD_BANK_STATS.textbook, `教材总词数 ${textbookTotal}`)
assert(WORD_BANK_STATS.total === 4968, `全库总词数 ${WORD_BANK_STATS.total}`)

console.log('\n[3] 回退与自定义')
const fallback = await resolveWordBank('unknown-key')
assert(fallback.length === basic.length, '未知档位回退基础库')
const custom = Array.from({ length: 10 }, (_, i) => ({
  en: `custom${i}`, zh: `自定义${i}`, phonetic: '', difficulty: 1,
}))
const resolvedCustom = await resolveWordBank('custom', custom)
assert(resolvedCustom === custom, '自定义词包原样透传（不下载分片）')

console.log(`\n结果: ${pass} 通过, ${fail} 失败`)
process.exit(fail ? 1 : 0)
