// tests/quizEngine.test.ts - 出题 / 判定 / 拼写题型 / 防重复作答
import { beforeEach, describe, expect, test } from 'bun:test'
import { QuizEngine, isSpellableWord } from '../src/game/quizEngine'
import { clearWordStats } from '../src/game/wordStats'
import { resolveWordBank } from '../src/game/words'
import type { Word } from '../src/game/words/meta'

const weights = { 1: 0.6, 2: 0.4 }
let bank: Word[]

beforeEach(async () => {
  clearWordStats()
  bank = await resolveWordBank('junior')
})

function makeQuiz(words: Word[] = bank) {
  const quiz = new QuizEngine()
  quiz.setWordBank(words)
  return quiz
}

describe('选择题出题不变量', () => {
  test('300 题：选项 4 个不重复且含正确答案', () => {
    const quiz = makeQuiz()
    for (let i = 0; i < 300; i++) {
      const q = quiz.generateQuestion(weights)!
      expect(q.word).toBeTruthy()
      expect(q.meaning).toBeTruthy()
      if (q.type === 'spell') continue
      expect(q.options).toHaveLength(4)
      expect(new Set(q.options).size).toBe(4)
      expect(q.options[q.correctAnswer]).toBe(q.answerValue)
    }
  })

  test('zh2en 干扰项不含同义兄弟词（双正确答案防护）', () => {
    const words: Word[] = [
      { en: 'learn', zh: '学习', phonetic: '', difficulty: 1 },
      { en: 'study', zh: '学习', phonetic: '', difficulty: 1 },
      ...Array.from({ length: 20 }, (_, i) => ({
        en: `word${i}`, zh: `释义${i}`, phonetic: '', difficulty: 1,
      })),
    ]
    const quiz = makeQuiz(words)
    for (let i = 0; i < 300; i++) {
      const q = quiz.generateQuestion({ 1: 1 })!
      if (q.type !== 'zh2en') continue
      // 正确答案是 learn 时 study 不能在选项里（同译「学习」也是合法答案），反之亦然
      if (q.answerValue === 'learn') expect(q.options).not.toContain('study')
      if (q.answerValue === 'study') expect(q.options).not.toContain('learn')
    }
  })
})

describe('答题结算', () => {
  test('答对计分连击，答错进错词本', () => {
    const quiz = makeQuiz()
    let q = quiz.generateQuestion(weights)!
    const r1 = q.type === 'spell' ? quiz.answerSpelling(q.word) : quiz.answer(q.correctAnswer)
    expect(r1.correct).toBe(true)
    expect(r1.combo).toBe(1)
    expect(r1.sunlightReward).toBeGreaterThan(0)

    q = quiz.generateQuestion(weights)!
    const wrongIdx = q.correctAnswer === 0 ? 1 : 0
    const r2 = q.type === 'spell' ? quiz.answerSpelling('zzzzzz') : quiz.answer(wrongIdx)
    expect(r2.correct).toBe(false)
    expect(r2.combo).toBe(0)
    expect(quiz.wrongWords).toHaveLength(1)
    expect(quiz.wrongWords[0].word).toBe(q.word)
    expect(quiz.wrongWords[0].phonetic).toBe(q.wordPhonetic)
  })

  test('同题重复作答被守卫拦截', () => {
    const quiz = makeQuiz()
    const q = quiz.generateQuestion(weights)!
    const answer = () =>
      q.type === 'spell' ? quiz.answerSpelling(q.word) : quiz.answer(q.correctAnswer)
    expect(answer().correct).toBe(true)
    expect(answer().duplicate).toBe(true)
    expect(quiz.totalAnswered).toBe(1)
  })

  test('超时登记：计入答题数、不计错、清连击', () => {
    const quiz = makeQuiz()
    quiz.generateQuestion(weights)
    expect(quiz.registerTimeout()).toBe(true)
    expect(quiz.timeoutCount).toBe(1)
    expect(quiz.wrongCount).toBe(0)
    expect(quiz.totalAnswered).toBe(1)
  })
})

describe('拼写题型', () => {
  test('可拼写判定', () => {
    expect(isSpellableWord('apple')).toBe(true)
    expect(isSpellableWord('Monday')).toBe(true)
    expect(isSpellableWord('IT')).toBe(false)
    expect(isSpellableWord('no entry')).toBe(false)
    expect(isSpellableWord('well-known')).toBe(false)
    expect(isSpellableWord('internationalization')).toBe(false)
  })

  test('字母池 = 单词字母 + 3 干扰字母', () => {
    const quiz = makeQuiz()
    let spellSeen = 0
    for (let i = 0; i < 400 && spellSeen < 20; i++) {
      const q = quiz.generateQuestion(weights)!
      if (q.type !== 'spell') continue
      spellSeen++
      expect(isSpellableWord(q.word)).toBe(true)
      expect(q.options).toHaveLength(0)
      const tiles = [...q.letters!]
      for (const ch of q.word) {
        const idx = tiles.indexOf(ch)
        expect(idx).toBeGreaterThanOrEqual(0)
        tiles.splice(idx, 1)
      }
      expect(tiles).toHaveLength(3)
    }
    expect(spellSeen).toBeGreaterThan(0)
  })

  test('纯词组词库不出拼写题', () => {
    const phrases: Word[] = Array.from({ length: 20 }, (_, i) => ({
      en: `phrase number ${i}`, zh: `词组${i}`, phonetic: '', difficulty: 1,
    }))
    const quiz = makeQuiz(phrases)
    for (let i = 0; i < 200; i++) {
      expect(quiz.generateQuestion({ 1: 1 })!.type).not.toBe('spell')
    }
  })

  test('拼写判定大小写不敏感', () => {
    const quiz = makeQuiz()
    let q = quiz.generateQuestion(weights)!
    for (let i = 0; i < 200 && q.type !== 'spell'; i++) q = quiz.generateQuestion(weights)!
    expect(q.type).toBe('spell')
    expect(quiz.answerSpelling(q.word.toUpperCase()).correct).toBe(true)
  })
})
