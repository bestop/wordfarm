// tests/engine.test.ts - 游戏引擎答题流程冒烟（护学/拼写限时/快照防错位）
import { beforeEach, describe, expect, test } from 'bun:test'
import { GameEngine, type EngineZombie } from '../src/game/engine'
import { DIFFICULTY_CONFIG, FEVER, GOLDEN, LEVEL } from '../src/game/constants'
import { clearWordStats } from '../src/game/wordStats'
import { resolveWordBank } from '../src/game/words'
import type { Word } from '../src/game/words/meta'

let bank: Word[]
const LAYOUT = { left: 100, top: 20, width: 600, height: 300, cellW: 120, cellH: 100 }

beforeEach(async () => {
  clearWordStats()
  bank = await resolveWordBank('junior')
})

function makeEngine() {
  const eng = new GameEngine()
  eng.init('junior', bank)
  eng.setLayout(LAYOUT)
  eng.start()
  return eng
}

/** 按当前题型作答（拼写题走文本判定） */
function answerCurrent(eng: GameEngine, wantCorrect: boolean) {
  const q = eng.quiz.getCurrent()!
  if (q.type === 'spell') return eng.answerSpelling(wantCorrect ? q.word : 'zzzzzz', q.id)
  return eng.answerQuiz(wantCorrect ? q.correctAnswer : q.correctAnswer === 0 ? 1 : 0, q.id)
}

describe('引擎答题流程', () => {
  test('开局出题，答对得阳光与分数', () => {
    const eng = makeEngine()
    expect(eng.quiz.getCurrent()).not.toBeNull()
    const sun0 = eng.sunlight
    const r = answerCurrent(eng, true)
    expect(r.correct).toBe(true)
    expect(eng.sunlight).toBeGreaterThan(sun0)
    expect(eng.score).toBeGreaterThan(0)
  })

  test('陈旧题 id 的作答被忽略', () => {
    const eng = makeEngine()
    const q = eng.quiz.getCurrent()!
    const r = eng.answerQuiz(0, q.id + 999999)
    expect(r.correct).toBe(false)
    expect(eng.quiz.getCurrent()!.id).toBe(q.id)
  })

  test('连错 3 次进入护学：下一题限时放宽', () => {
    const eng = makeEngine()
    answerCurrent(eng, false)
    answerCurrent(eng, false)
    answerCurrent(eng, false)
    expect(eng.quiz.wrongStreak).toBe(3)
    // junior 基础限时 15000，放宽 50% 封顶 8000 → +7500
    expect(eng.getSnapshot().quizTimeLimit).toBeGreaterThanOrEqual(15000 + 7500)
  })

  test('拼写题限时比选择题多 10 秒', () => {
    const eng = makeEngine()
    // 推进到拼写题（权重 12%，80 题内几乎必出）
    for (let i = 0; i < 80 && eng.quiz.getCurrent()!.type !== 'spell'; i++) {
      answerCurrent(eng, true)
    }
    expect(eng.quiz.getCurrent()!.type).toBe('spell')
    expect(eng.getSnapshot().quizTimeLimit).toBe(15000 + 10000)
  })
})

describe('v121 短局节奏', () => {
  test('8 关 × 缩短关时 ≈ 一局 5~7 分钟', () => {
    expect(LEVEL.MAX_LEVEL).toBe(8)
    expect(LEVEL.MID_WAVES).toEqual([2, 5])
    expect(LEVEL.KING_WAVE_ESCORTS).toBe(7)
    expect(DIFFICULTY_CONFIG.primary.levelTime).toBe(40000)
    expect(DIFFICULTY_CONFIG.junior.levelTime).toBe(48000)
    expect(DIFFICULTY_CONFIG.senior.levelTime).toBe(58000)
    // 到达末关需推进 7 关 + 终局清场约 45s
    for (const k of ['primary', 'junior'] as const) {
      const mins = (7 * DIFFICULTY_CONFIG[k].levelTime + 45000) / 60000
      expect(mins).toBeGreaterThanOrEqual(5)
      expect(mins).toBeLessThanOrEqual(7)
    }
  })
})

describe('v121 金僵尸', () => {
  test('约 6% 概率, 移速 +25% 血量 ×0.85', () => {
    const eng = makeEngine()
    const spawn = (eng as unknown as { _spawnZombie: (t: string, l: number) => EngineZombie | null })._spawnZombie.bind(eng)
    let golden = 0
    let gSpeed = 0
    let nSpeed = 0
    let gHp = 0
    for (let i = 0; i < 2000; i++) {
      eng.zombies = []
      const z = spawn('bucket', 0)!
      if (z.golden) { golden++; gSpeed = z.speed; gHp = z.maxHealth } else { nSpeed = z.speed }
    }
    expect(golden / 2000).toBeGreaterThan(0.04)
    expect(golden / 2000).toBeLessThan(0.08)
    expect(gSpeed / nSpeed).toBeCloseTo(GOLDEN.SPEED_MULT, 5)
    expect(gHp).toBe(Math.round(6 * GOLDEN.HEALTH_MULT))
  })

  test('击杀爆 3 颗阳光 + 额外分数, 击杀数只 +1', () => {
    const eng = makeEngine()
    const spawn = (eng as unknown as { _spawnZombie: (t: string, l: number) => EngineZombie | null })._spawnZombie.bind(eng)
    const kill = (eng as unknown as { _killZombie: (z: EngineZombie, c: string) => void })._killZombie.bind(eng)
    const z = spawn('bucket', 1)!
    z.golden = true
    eng.suns = []
    const score0 = eng.score
    kill(z, 'shot')
    expect(eng.killedZombies).toBe(1)
    expect(eng.suns).toHaveLength(GOLDEN.SUN_ORBS)
    expect(eng.suns.every((s) => s.value === GOLDEN.SUN_VALUE)).toBe(true)
    expect(eng.score - score0).toBe(100 + GOLDEN.SCORE_BONUS)
  })
})

describe('v121 狂热时刻', () => {
  test('8 连击触发, 阳光翻倍; 狂热中不重复触发, 断连重爬再触发', () => {
    const eng = makeEngine()
    for (let i = 0; i < FEVER.COMBO - 1; i++) answerCurrent(eng, true)
    expect(eng.getSnapshot().feverActive).toBe(false)
    const r8 = answerCurrent(eng, true)
    expect(eng.getSnapshot().feverActive).toBe(true)
    expect(eng.banner?.text).toContain('狂热时刻')
    expect(r8.sunlightReward).toBe(60) // 触发题即翻倍 (30×2)
    const r9 = answerCurrent(eng, true)
    expect(r9.sunlightReward).toBe(60)
    // 狂热中答错断连 → 不重新武装; 狂热过期后爬回 8 也不触发
    answerCurrent(eng, false)
    ;(eng as unknown as { feverTimer: number }).feverTimer = 1
    eng.update(50)
    expect(eng.getSnapshot().feverActive).toBe(false)
    for (let i = 0; i < FEVER.COMBO; i++) answerCurrent(eng, true)
    expect(eng.getSnapshot().feverActive).toBe(false)
    // 非狂热中断连 → 重新武装, 再爬到 8 触发
    answerCurrent(eng, false)
    for (let i = 0; i < FEVER.COMBO; i++) answerCurrent(eng, true)
    expect(eng.getSnapshot().feverActive).toBe(true)
  })

  test('狂热中射手射速 +50%', () => {
    const shootCount = (fever: boolean) => {
      const eng = makeEngine()
      eng.sunlight = 999
      eng.selectPlant('shooter')
      expect(eng.tryPlaceAtPixel(160, 70)).toBe(true) // lane0 col0
      const plant = eng.plants[0]
      plant.attackTimer = 0
      const spawn = (eng as unknown as { _spawnZombie: (t: string, l: number, p: number) => EngineZombie | null })._spawnZombie.bind(eng)
      const z = spawn('football', 0, 0.4)!
      z.speed = 0
      z.health = z.maxHealth = 9999
      z.golden = false
      if (fever) (eng as unknown as { feverTimer: number }).feverTimer = FEVER.DURATION_MS
      // 750ms: 正常 750<1100 不射击; 狂热 750×1.5=1125≥1100 射击
      for (let i = 0; i < 15; i++) eng.update(50)
      return eng.projectiles.length
    }
    expect(shootCount(false)).toBe(0)
    expect(shootCount(true)).toBeGreaterThanOrEqual(1)
  })
})
