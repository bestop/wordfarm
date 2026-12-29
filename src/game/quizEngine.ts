// src/game/quizEngine.ts - 答题系统引擎
// 完整移植自微信小程序端 utils/quizManager.js (v52/v53)
// 负责: 题目选取、选项生成、答题判定、计分、连击
// 四种题型: en2zh(英→中) / zh2en(中→英) / word2pho(词→音标) / spell(字母块拼写, v106)

import {
  SCORING, QUESTION_TYPES, SUNLIGHT, QUIZ,
  type QuestionTypeKey,
} from './constants'
import type { Word } from './words/meta'
import { pickDueWord, recordWordOutcome } from './wordStats'

export interface QuizQuestion {
  id: number
  type: QuestionTypeKey
  content: string      // 题干
  phonetic: string     // 音标（仅 en2zh 展示）
  word: string         // v104: 本题英文单词（发音/掌握度记录用，与题型无关）
  meaning: string      // v104: 本题中文释义
  wordPhonetic: string // v104: 本题完整音标（zh2en/word2pho 时 phonetic 展示字段为空）
  prompt: string       // 题型提示文案
  options: string[]    // spell 题为空数组
  letters?: string[]   // v106: spell 题字母池（单词字母 + 干扰字母，已打乱）
  correctAnswer: number // spell 题为 -1（走 answerSpelling 文本判定）
  answerValue: string  // 正确答案文本
  difficulty: number
}

export interface AnswerResult {
  correct: boolean
  score: number
  combo: number
  comboMult: number
  sunlightReward: number
  wrongStreak: number
  duplicate?: boolean // v91: 同题重复作答被守卫拦截（不结算）
}

export interface WrongWordEntry {
  word: string
  meaning: string
  phonetic: string
}

let __questionIdSeed = 1

/** v106: 是否适合出拼写题 — 纯字母且长度适中（词组/连字符/撇号/过长词降级 zh2en） */
export function isSpellableWord(en: string): boolean {
  return /^[A-Za-z]+$/.test(en) && en.length >= QUIZ.SPELL.MIN_LEN && en.length <= QUIZ.SPELL.MAX_LEN
}

/**
 * v91: 按权重抽取键值（通用采样器）—— 权重和≠1（配置误差/浮点尾差
 *   0.6+0.3+0.1=0.999…9）时按总和归一化，消除「落空概率全部滑落到
 *   首个键（难度1/最易）」的系统性偏易；全零权重兑底返回最后一个键。
 *   与小程序 quizManager._pickWeighted（v91）同源，对齐 _rollType 工程自觉
 */
function _pickWeighted(weights: Record<string, number>): string | null {
  const entries = Object.entries(weights)
  if (!entries.length) return null
  const totalW = entries.reduce((s, [, w]) => s + (w || 0), 0)
  if (!totalW) return entries[entries.length - 1][0]
  const r = Math.random()
  let acc = 0
  for (const [k, w] of entries) {
    acc += (w || 0) / totalW
    if (r <= acc) return k
  }
  return entries[entries.length - 1][0]
}

export class QuizEngine {
  wordBank: Word[] = []
  usedIds = new Set<string>()
  currentQuestion: QuizQuestion | null = null
  questionStartTime = 0
  combo = 0
  maxCombo = 0
  correctCount = 0
  wrongCount = 0
  totalAnswered = 0
  timeoutCount = 0      // v39: 超时未答次数
  wrongStreak = 0       // v45: 连续答错计数（答对清零；超时不计入）
  answeredQuestionId = 0 // v91: 已结算题目 id（同题防重复作答守卫）
  wrongWords: WrongWordEntry[] = [] // 错词本（结算页回顾）
  optionCount = QUIZ.OPTION_COUNT

  setWordBank(words: Word[]) {
    this.wordBank = words.slice()
  }

  reset() {
    this.usedIds.clear()
    this.currentQuestion = null
    this.combo = 0
    this.maxCombo = 0
    this.correctCount = 0
    this.wrongCount = 0
    this.totalAnswered = 0
    this.timeoutCount = 0
    this.wrongStreak = 0
    this.answeredQuestionId = 0 // v91: 新局清零已答标记
    this.wrongWords = []
  }

  /** 根据难度权重筛选候选词；空池回退全词库（保证任意分布的自定义词包可用）
   *  v91: 采样改走 _pickWeighted 归一化（修复权重和<1 或浮点尾差时
   *  落空概率全部滑落到难度1 的偏易问题，与小程序 v91 同源） */
  private _filterByDifficulty(difficultyWeights: Record<number, number>): Word[] {
    if (!this.wordBank.length) return []
    const targetDiff = parseInt(_pickWeighted(difficultyWeights as unknown as Record<string, number>) || '1')
    const candidates = this.wordBank.filter((w) => w.difficulty === targetDiff)
    return candidates.length ? candidates : this.wordBank
  }

  /**
   * 生成干扰选项
   * v52: 语义公平排除 — zh2en 时与正确词同 zh 的兄弟词也是合法答案
   * (如 learn/study 同译「学习」)，混入干扰项会形成「双正确选项被判错」。
   * 兄弟词进 relax 池: 仅当严格池凑不满时兜底，保住「4 选项不变量」优先于极端数据的公平性。
   * 部分选择采样(只洗前 count 位) O(n)→O(count)，逐项文本去重。
   */
  private _generateDistractors(correct: Word, count: number, field: 'zh' | 'en' | 'phonetic'): Word[] {
    const correctVal = correct[field]
    const isZh2En = field === 'en'
    const strict: Word[] = []
    const relax: Word[] = []
    for (const w of this.wordBank) {
      if (!w[field] || w[field] === correctVal) continue
      if (isZh2En && w.zh === correct.zh) { relax.push(w); continue }
      strict.push(w)
    }
    const seen = new Set<string>([correctVal])
    const picked: Word[] = []
    const pickFrom = (pool: Word[]) => {
      for (let k = 0; k < pool.length && picked.length < count; k++) {
        const j = k + Math.floor(Math.random() * (pool.length - k))
        const tmp = pool[k]; pool[k] = pool[j]; pool[j] = tmp
        const val = pool[k][field]
        if (!seen.has(val)) {
          seen.add(val)
          picked.push(pool[k])
        }
      }
    }
    pickFrom(strict)
    if (picked.length < count) pickFrom(relax)
    return picked
  }

  /** v106: 构建拼写字母池 = 单词全部字母 + 若干干扰字母（避开词内字母，免歧义），打乱 */
  private _buildLetterTiles(word: Word): string[] {
    const tiles = word.en.split('')
    const inWord = new Set(word.en.toLowerCase().split(''))
    const pool = 'abcdefghijklmnopqrstuvwxyz'.split('').filter((c) => !inWord.has(c))
    for (let i = 0; i < QUIZ.SPELL.DISTRACTOR_LETTERS && pool.length; i++) {
      const j = Math.floor(Math.random() * pool.length)
      tiles.push(pool.splice(j, 1)[0])
    }
    for (let i = tiles.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[tiles[i], tiles[j]] = [tiles[j], tiles[i]]
    }
    return tiles
  }

  /** 按权重随机选题型（v91: 改走 _pickWeighted 归一化，浮点尾差时不再固定兑底 en2zh） */
  private _rollQuestionType(): QuestionTypeKey {
    const weights: Record<string, number> = {}
    for (const v of Object.values(QUESTION_TYPES)) weights[v.key] = v.weight
    return (_pickWeighted(weights) || 'en2zh') as QuestionTypeKey
  }

  /** 生成一道题目 */
  generateQuestion(difficultyWeights: Record<number, number>): QuizQuestion | null {
    if (!this.wordBank.length) return null

    // v104: 错词复现 — 以 REVIEW_CHANCE 概率优先抽到期复习词（Leitner 盒子），
    // 让答错/超时的词在后续局反复出现；无到期词时回退常规难度出题。
    // 到期判定本身防立即重复：刚答完的词 dueAt 在未来，不会被马上抽回。
    let word: Word | null = null
    if (Math.random() < QUIZ.REVIEW_CHANCE) {
      word = pickDueWord(this.wordBank)
    }

    if (!word) {
      const candidates = this._filterByDifficulty(difficultyWeights)
      if (!candidates.length) return null

      // 随机选词（尽量避免短期重复）
      for (let tries = 0; tries < 8; tries++) {
        const w = candidates[Math.floor(Math.random() * candidates.length)]
        if (!this.usedIds.has(w.en)) { word = w; break }
      }
      if (!word) word = candidates[Math.floor(Math.random() * candidates.length)]
    }
    this.usedIds.add(word.en)
    if (this.usedIds.size > Math.floor(this.wordBank.length * 0.5)) {
      const arr = Array.from(this.usedIds)
      this.usedIds = new Set(arr.slice(Math.floor(arr.length / 2)))
    }

    // 随机选题型
    let qType = this._rollQuestionType()
    // v106: 拼写题只出给适合拼写的词（词组/过长词降级中译英，题型标记同步降级）
    if (qType === 'spell' && !isSpellableWord(word.en)) qType = 'zh2en'
    let content: string, prompt: string, optionsField: 'zh' | 'en' | 'phonetic', answerValue: string, phonetic = ''

    switch (qType) {
      case 'en2zh':
        content = word.en
        prompt = QUESTION_TYPES.EN_TO_ZH.label
        optionsField = 'zh'
        answerValue = word.zh
        phonetic = word.phonetic || ''
        break
      case 'zh2en':
        content = word.zh
        prompt = QUESTION_TYPES.ZH_TO_EN.label
        optionsField = 'en'
        answerValue = word.en
        break
      case 'word2pho':
        // 无音标的词不适合出 word2pho，降级为 en2zh
        if (!word.phonetic) {
          content = word.en
          prompt = QUESTION_TYPES.EN_TO_ZH.label
          optionsField = 'zh'
          answerValue = word.zh
          phonetic = word.phonetic || ''
        } else {
          content = word.en
          prompt = QUESTION_TYPES.WORD_TO_PHO.label
          optionsField = 'phonetic'
          answerValue = word.phonetic
          phonetic = '' // 不在题干预告答案(音标即选项)
        }
        break
      case 'spell':
        // v106: 题干中文 + 音标提示，点字母块拼英文；发音自动朗读（听音拼写，不泄字母）
        content = word.zh
        prompt = QUESTION_TYPES.SPELL.label
        optionsField = 'en'
        answerValue = word.en
        phonetic = word.phonetic || ''
        break
      default:
        content = word.en
        prompt = QUESTION_TYPES.EN_TO_ZH.label
        optionsField = 'zh'
        answerValue = word.zh
        phonetic = word.phonetic || ''
    }

    let options: { text: string; correct: boolean }[] = []
    let correctAnswer = -1
    let letters: string[] | undefined
    if (qType === 'spell') {
      letters = this._buildLetterTiles(word)
    } else {
      const distractorCount = this.optionCount - 1
      const distractors = this._generateDistractors(word, distractorCount, optionsField)
      options = [
        { text: word[optionsField], correct: true },
        ...distractors.map((d) => ({ text: d[optionsField], correct: false })),
      ]
      // Fisher-Yates 打乱
      for (let i = options.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1))
        ;[options[i], options[j]] = [options[j], options[i]]
      }
      correctAnswer = options.findIndex((o) => o.correct)
    }

    const question: QuizQuestion = {
      id: __questionIdSeed++,
      type: qType,
      content,
      phonetic,
      word: word.en,
      meaning: word.zh,
      wordPhonetic: word.phonetic || '',
      prompt,
      options: options.map((o) => o.text),
      letters,
      correctAnswer,
      answerValue,
      difficulty: word.difficulty,
    }

    this.currentQuestion = question
    this.questionStartTime = Date.now()
    return question
  }

  /** 判定答题（返回形状与成功分支一致 — v6 F12 修复惯例）
   *  v91: 同题防重复作答守卫 —— 同一道题只结算一次。UI 层锁是第一道防线,
   *  此处是引擎层双保险: 防同题连点/快照错位导致重复计分/重复入账阳光。
   *  换题后 id 变化自然放行新题（与小程序 quizManager.answeredQuestionId 同源） */
  answer(optionIndex: number): AnswerResult {
    if (!this.currentQuestion) {
      return { correct: false, score: 0, combo: 0, comboMult: 1, sunlightReward: 0, wrongStreak: 0 }
    }
    return this._settle(optionIndex === this.currentQuestion.correctAnswer)
  }

  /** v106: 拼写题判定（大小写不敏感，如 Monday / IT 拼 monday / it 也算对） */
  answerSpelling(text: string): AnswerResult {
    if (!this.currentQuestion) {
      return { correct: false, score: 0, combo: 0, comboMult: 1, sunlightReward: 0, wrongStreak: 0 }
    }
    const correct = text.trim().toLowerCase() === this.currentQuestion.word.toLowerCase()
    return this._settle(correct)
  }

  /** 答题结算共用（选择题/拼写题同一计分、连击、错词本与掌握度口径） */
  private _settle(correct: boolean): AnswerResult {
    if (!this.currentQuestion) {
      return { correct: false, score: 0, combo: 0, comboMult: 1, sunlightReward: 0, wrongStreak: 0 }
    }
    if (this.answeredQuestionId === this.currentQuestion.id) {
      return { correct: false, score: 0, combo: this.combo, comboMult: 1, sunlightReward: 0,
        wrongStreak: this.wrongStreak, duplicate: true }
    }
    this.answeredQuestionId = this.currentQuestion.id
    // v104: 记录掌握度（答对升盒 / 答错回 1 号盒），驱动错词复现
    // v107: 连带存释义/音标，家长报告列弱词时不必再加载词库反查
    const cq = this.currentQuestion
    recordWordOutcome(
      { en: cq.word, zh: cq.meaning, phonetic: cq.wordPhonetic },
      correct ? 'correct' : 'wrong',
    )
    this.totalAnswered++
    let score = 0
    let comboMult = 1
    let sunlightReward = 0
    if (correct) {
      this.correctCount++
      this.combo++
      this.wrongStreak = 0
      this.maxCombo = Math.max(this.maxCombo, this.combo)
      const idx = Math.min(this.combo - 1, SCORING.COMBO_MULTIPLIERS.length - 1)
      comboMult = SCORING.COMBO_MULTIPLIERS[idx] || SCORING.COMBO_MAX_MULT
      // 速度奖励: 5 秒内答对线性递减
      const elapsed = Date.now() - this.questionStartTime
      let speedBonus = 0
      if (elapsed <= SCORING.SPEED_BONUS_TIME) {
        speedBonus = Math.round(SCORING.SPEED_BONUS_MAX * (1 - elapsed / SCORING.SPEED_BONUS_TIME))
      }
      score = Math.round((SCORING.BASE_SCORE + speedBonus) * comboMult)
      sunlightReward = SUNLIGHT.REWARD_CORRECT
    } else {
      this.wrongCount++
      this.wrongStreak++
      this.combo = 0
      // 错词本（结算页回顾；v104 用 word/meaning/wordPhonetic 统一取值，
      // 修 zh2en 时音标丢失的问题）
      if (this.currentQuestion && this.wrongWords.length < 30) {
        const q = this.currentQuestion
        this.wrongWords.push({ word: q.word, meaning: q.meaning, phonetic: q.wordPhonetic })
      }
    }
    return { correct, score, combo: this.combo, comboMult, sunlightReward, wrongStreak: this.wrongStreak }
  }

  /**
   * v39: 登记一次超时未答（温和处理：换题 + 连击清零，不加速僵尸）
   * 统计口径：计入 totalAnswered（诚实反映漏答），不计入 wrongCount
   */
  registerTimeout(): boolean {
    if (!this.currentQuestion) return false
    // v104: 超时视为未掌握，回 1 号盒等待复现（不计入 wrongCount 的口径不变）
    const tq = this.currentQuestion
    recordWordOutcome({ en: tq.word, zh: tq.meaning, phonetic: tq.wordPhonetic }, 'timeout')
    this.timeoutCount++
    this.totalAnswered++
    this.combo = 0
    // v91: 超时题登记已答 —— 防换题失败(空词库)时旧题可无限重答刷分
    this.answeredQuestionId = this.currentQuestion.id
    return true
  }

  /** v39: 暂停恢复时平移题目起始时钟（防长暂停后速度奖励虚增） */
  shiftQuestionClock(ms: number) {
    if (this.questionStartTime > 0) this.questionStartTime += ms
  }

  getCurrent() {
    return this.currentQuestion
  }

  getAccuracy(): number {
    if (this.totalAnswered === 0) return 0
    return this.correctCount / this.totalAnswered
  }
}
