// tests/engine.test.ts - 游戏引擎答题流程冒烟（护学/拼写限时/快照防错位）
import { beforeEach, describe, expect, test } from 'bun:test'
import { GameEngine } from '../src/game/engine'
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
    // 推进到拼写题（权重 25%，50 题内几乎必出）
    for (let i = 0; i < 50 && eng.quiz.getCurrent()!.type !== 'spell'; i++) {
      answerCurrent(eng, true)
    }
    expect(eng.quiz.getCurrent()!.type).toBe('spell')
    expect(eng.getSnapshot().quizTimeLimit).toBe(15000 + 10000)
  })
})
