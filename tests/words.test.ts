// tests/words.test.ts - 词库分片解析与元数据一致性
import { describe, expect, test } from 'bun:test'
import { resolveWordBank } from '../src/game/words'
import { TEXTBOOK_META, WORD_BANK_STATS } from '../src/game/words/meta'

describe('词库按需加载', () => {
  test('核心档 → 基础库', async () => {
    const bank = await resolveWordBank('junior')
    expect(bank).toHaveLength(WORD_BANK_STATS.basic)
  })

  test('KET/PET → 基础 + 考试完整池', async () => {
    const bank = await resolveWordBank('ket')
    expect(bank).toHaveLength(WORD_BANK_STATS.basic + WORD_BANK_STATS.exam)
    expect(bank.some((w) => w.difficulty === 4)).toBe(true)
    expect(bank.some((w) => w.difficulty === 5)).toBe(true)
  })

  test('教材 34 档实际词数与元数据 count 一致', async () => {
    let total = 0
    for (const meta of TEXTBOOK_META) {
      const bank = await resolveWordBank(meta.key)
      expect(bank).toHaveLength(meta.count)
      total += bank.length
    }
    expect(total).toBe(WORD_BANK_STATS.textbook)
    expect(WORD_BANK_STATS.total).toBe(4703)
  })

  test('未知档位回退基础库', async () => {
    const bank = await resolveWordBank('unknown-key')
    expect(bank).toHaveLength(WORD_BANK_STATS.basic)
  })

  test('自定义词包透传，不下载分片', async () => {
    const custom = Array.from({ length: 10 }, (_, i) => ({
      en: `custom${i}`, zh: `自定义${i}`, phonetic: '', difficulty: 1,
    }))
    expect(await resolveWordBank('custom', custom)).toBe(custom)
  })

  test('全部词条字段完整', async () => {
    const bank = await resolveWordBank('pet')
    for (const w of bank) {
      expect(w.en).toBeTruthy()
      expect(w.zh).toBeTruthy()
      expect(typeof w.phonetic).toBe('string')
      expect(w.difficulty).toBeGreaterThanOrEqual(1)
    }
  })
})
