// tests/reward.test.ts - 亲子积分结算（通关/败局/防重复/兑换资格）
import { beforeEach, describe, expect, test } from 'bun:test'

// reward 状态存 localStorage；测试环境注入内存版 window.localStorage
const store = new Map<string, string>()
;(globalThis as Record<string, unknown>).window = {
  localStorage: {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
    removeItem: (k: string) => void store.delete(k),
  },
}
beforeEach(() => store.clear())
import { checkRedeem, getWallet, settleLose, settleWin } from '../src/game/reward'
import type { GameSummary } from '../src/game/engine'

let seed = 0
function summary(partial: Partial<GameSummary>): GameSummary {
  seed++
  return {
    result: 'win',
    score: 5000 + seed, // 每局不同，避免同局去重误伤
    level: 10,
    maxCombo: 8,
    killedZombies: 100,
    plantsPlaced: 20,
    correctCount: 40,
    wrongCount: 5,
    totalAnswered: 45,
    timeoutCount: 0,
    accuracy: 0.89,
    stars: 3,
    gameTime: 300000 + seed,
    difficulty: 'junior',
    wrongWords: [],
    ...partial,
  }
}

describe('积分结算', () => {
  test('通关结算发积分，同局重复结算不重复发', () => {
    const before = getWallet().points
    const s = summary({})
    const r1 = settleWin(s)!
    expect(r1.ok).toBe(true)
    expect(r1.earned).toBeGreaterThan(0)
    expect(getWallet().points).toBe(before + r1.earned)

    const r2 = settleWin(s)!
    expect(r2.duplicate).toBe(true)
    expect(r2.earned).toBe(0)
    expect(getWallet().points).toBe(before + r1.earned)
  })

  test('败局不走通关结算，胜局不走败局结算', () => {
    expect(settleWin(summary({ result: 'lose' }))).toBeNull()
    expect(settleLose(summary({ result: 'win' }))).toBeNull()
  })

  test('败局努力积分有资格线（防秒输刷分）', () => {
    expect(settleLose(summary({ result: 'lose', correctCount: 0 }))).toBeNull()
    const r = settleLose(summary({ result: 'lose', correctCount: 30 }))!
    expect(r.ok).toBe(true)
    expect(r.earned).toBeGreaterThan(0)
  })

  test('未知奖励不可兑换', () => {
    const r = checkRedeem('no-such-item')
    expect(r.ok).toBe(false)
  })
})
