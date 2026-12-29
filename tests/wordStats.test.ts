// tests/wordStats.test.ts - Leitner 掌握度 / 错词复现 / 家长报告聚合
import { beforeEach, describe, expect, test } from 'bun:test'
import {
  clearWordStats,
  dayKeyOf,
  getLearningReport,
  getWordStatsSummary,
  pickDueWord,
  recordWordOutcome,
} from '../src/game/wordStats'
import type { Word } from '../src/game/words/meta'

const DAY = 24 * 60 * 60 * 1000
const bank: Word[] = [
  { en: 'apple', zh: '苹果', phonetic: '/ˈæpl/', difficulty: 1 },
  { en: 'zebra', zh: '斑马', phonetic: '/ˈziːbrə/', difficulty: 1 },
]

beforeEach(() => clearWordStats())

describe('Leitner 盒子', () => {
  test('答错回 1 号盒，5 分钟后到期', () => {
    const now = Date.now()
    const st = recordWordOutcome('apple', 'wrong', now)!
    expect(st.box).toBe(1)
    expect(st.wrong).toBe(1)
    expect(st.dueAt).toBe(now + 5 * 60 * 1000)
  })

  test('连对逐级升盒，封顶 5 号盒', () => {
    const now = Date.now()
    let box = 0
    for (let i = 0; i < 6; i++) box = recordWordOutcome('apple', 'correct', now)!.box
    expect(box).toBe(5)
  })

  test('超时与答错同等处理（回 1 号盒）', () => {
    const now = Date.now()
    recordWordOutcome('apple', 'correct', now)
    recordWordOutcome('apple', 'correct', now)
    const st = recordWordOutcome('apple', 'timeout', now)!
    expect(st.box).toBe(1)
    expect(st.timeout).toBe(1)
  })

  test('大小写不敏感，同一词只记一份', () => {
    recordWordOutcome('Apple', 'correct')
    recordWordOutcome('APPLE', 'wrong')
    expect(getWordStatsSummary().tracked).toBe(1)
  })
})

describe('错词复现', () => {
  test('到期词可被抽中，未到期不抽', () => {
    const now = Date.now()
    recordWordOutcome('zebra', 'wrong', now - 10 * 60 * 1000)
    expect(pickDueWord(bank, now)?.en).toBe('zebra')

    clearWordStats()
    recordWordOutcome('zebra', 'wrong', now) // 5 分钟后才到期
    expect(pickDueWord(bank, now)).toBeNull()
  })

  test('词库外的到期词不抽', () => {
    const now = Date.now()
    recordWordOutcome('outside', 'wrong', now - 10 * 60 * 1000)
    expect(pickDueWord(bank, now)).toBeNull()
  })
})

describe('家长学习报告', () => {
  test('空数据报告骨架完整', () => {
    const r = getLearningReport()
    expect(r.tracked).toBe(0)
    expect(r.accuracy).toBe(0)
    expect(r.last7Days).toHaveLength(7)
    expect(r.boxDistribution).toEqual([0, 0, 0, 0, 0])
  })

  test('聚合、分布与弱词排序', () => {
    const now = Date.now()
    for (let i = 0; i < 4; i++) {
      recordWordOutcome({ en: 'apple', zh: '苹果', phonetic: '/ˈæpl/' }, 'correct', now)
    }
    for (let i = 0; i < 3; i++) {
      recordWordOutcome({ en: 'banana', zh: '香蕉', phonetic: '' }, 'wrong', now)
    }
    recordWordOutcome({ en: 'cat', zh: '猫', phonetic: '' }, 'correct', now)

    const r = getLearningReport(now)
    expect(r.tracked).toBe(3)
    expect(r.mastered).toBe(1)
    expect(r.weak).toBe(1)
    expect(r.boxDistribution).toEqual([1, 1, 0, 0, 1])
    expect(r.totalAnswered).toBe(8)
    expect(r.accuracy).toBeCloseTo(5 / 8)
    expect(r.weakWords[0].en).toBe('banana')
    expect(r.weakWords[0].meaning).toBe('香蕉')
    expect(r.masteredWords[0].en).toBe('apple')
  })

  test('近 7 天窗口只含窗口内答题', () => {
    const now = Date.now()
    recordWordOutcome('apple', 'correct', now)
    recordWordOutcome('apple', 'wrong', now)
    recordWordOutcome('cat', 'correct', now - 2 * DAY)
    recordWordOutcome('cat', 'correct', now - 10 * DAY)

    const r = getLearningReport(now)
    expect(r.last7Days[6].date).toBe(dayKeyOf(now))
    expect(r.last7Days[6]).toMatchObject({ answered: 2, correct: 1 })
    expect(r.last7Days.reduce((s, d) => s + d.answered, 0)).toBe(3)
  })
})
