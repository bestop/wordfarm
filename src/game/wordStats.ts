// src/game/wordStats.ts - 单词掌握度与错词复现 (v104) + 家长学习报告数据 (v107)
// Leitner 盒子法：每个词一个盒子等级 1~5，答对升一盒、答错/超时回 1 号盒，
// 盒子越高复现间隔越长。出题时 quizEngine 以一定概率优先抽「到期」的词，
// 让错词在后续局里反复出现直到掌握，而不是结算页看一眼就消失。
// 存储：localStorage（键名与小程序端预留同名 word_farm_word_stats，
// 小程序移植时数据结构保持一致）。无 localStorage 环境（SSR/脚本验证）
// 退化为内存存储，逻辑照常工作。

import { STORAGE_KEYS } from './constants'
import type { Word } from './words/meta'

export interface WordStat {
  seen: number
  correct: number
  wrong: number
  timeout: number
  /** v107: 释义/音标快照（家长报告列弱词用；旧记录可能缺失） */
  meaning?: string
  phonetic?: string
  /** Leitner 盒子 1~5，越高越熟练 */
  box: number
  lastSeenAt: number
  /** 下次应复现的时间戳 */
  dueAt: number
}

export type WordOutcome = 'correct' | 'wrong' | 'timeout'

/** 各盒子复现间隔：1 号盒 5 分钟后（本局后段/下一局就能再见），之后逐级拉长 */
const BOX_INTERVAL_MS: Record<number, number> = {
  1: 5 * 60 * 1000,
  2: 24 * 60 * 60 * 1000,
  3: 3 * 24 * 60 * 60 * 1000,
  4: 7 * 24 * 60 * 60 * 1000,
  5: 21 * 24 * 60 * 60 * 1000,
}

type StatsMap = Record<string, WordStat>

let cache: StatsMap | null = null

// ---- v107: 每日答题量（家长报告近 7 天趋势；只保留最近 60 天） ----
export interface DayStat {
  answered: number
  correct: number
}
type DailyMap = Record<string, DayStat>
let dailyCache: DailyMap | null = null

/** 本地日期键 YYYY-MM-DD（按设备时区，家长看的「今天」） */
export function dayKeyOf(ts: number): string {
  const d = new Date(ts)
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  const dd = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${mm}-${dd}`
}

function loadDaily(): DailyMap {
  if (dailyCache) return dailyCache
  dailyCache = {}
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const raw = window.localStorage.getItem(STORAGE_KEYS.DAILY_STATS)
      if (raw) {
        const parsed = JSON.parse(raw) as DailyMap
        if (parsed && typeof parsed === 'object') dailyCache = parsed
      }
    }
  } catch {
    dailyCache = {}
  }
  return dailyCache
}

function recordDaily(outcome: WordOutcome, now: number) {
  const daily = loadDaily()
  const key = dayKeyOf(now)
  const day = daily[key] || { answered: 0, correct: 0 }
  day.answered += 1
  if (outcome === 'correct') day.correct += 1
  daily[key] = day
  // 修剪 60 天前的记录，防无限膨胀
  const cutoff = dayKeyOf(now - 60 * 24 * 60 * 60 * 1000)
  for (const k of Object.keys(daily)) {
    if (k < cutoff) delete daily[k]
  }
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(STORAGE_KEYS.DAILY_STATS, JSON.stringify(daily))
    }
  } catch {
    /* 存储满时静默失败 */
  }
}

// ---- 订阅机制（供 useSyncExternalStore 使用，与 storage.ts 同款模式） ----
const listeners = new Set<() => void>()
let summaryCache: WordStatsSummary | null = null

export function subscribeWordStats(cb: () => void) {
  listeners.add(cb)
  return () => {
    listeners.delete(cb)
  }
}

function notifyWordStats() {
  summaryCache = null
  for (const cb of listeners) cb()
}

function keyOf(en: string): string {
  return en.trim().toLowerCase()
}

function load(): StatsMap {
  if (cache) return cache
  cache = {}
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const raw = window.localStorage.getItem(STORAGE_KEYS.WORD_STATS)
      if (raw) {
        const parsed = JSON.parse(raw) as StatsMap
        if (parsed && typeof parsed === 'object') cache = parsed
      }
    }
  } catch {
    cache = {}
  }
  return cache
}

function save() {
  try {
    if (typeof window !== 'undefined' && window.localStorage && cache) {
      window.localStorage.setItem(STORAGE_KEYS.WORD_STATS, JSON.stringify(cache))
    }
  } catch {
    // 存储满/隐私模式时静默失败，内存缓存仍在本会话内生效
  }
}

/** 记录一次答题结果，更新盒子等级与到期时间。
 *  word 传对象时连带保存释义/音标快照（v107 家长报告用）；传字符串兼容旧调用 */
export function recordWordOutcome(
  word: string | { en: string; zh?: string; phonetic?: string },
  outcome: WordOutcome,
  now: number = Date.now(),
): WordStat | null {
  const en = typeof word === 'string' ? word : word.en
  const key = keyOf(en || '')
  if (!key) return null
  const stats = load()
  const prev: WordStat = stats[key] || {
    seen: 0, correct: 0, wrong: 0, timeout: 0, box: 1, lastSeenAt: 0, dueAt: 0,
  }
  const next: WordStat = { ...prev, seen: prev.seen + 1, lastSeenAt: now }
  if (typeof word !== 'string') {
    if (word.zh) next.meaning = word.zh
    if (word.phonetic) next.phonetic = word.phonetic
  }
  if (outcome === 'correct') {
    next.correct = prev.correct + 1
    next.box = Math.min(5, prev.box + 1)
  } else if (outcome === 'wrong') {
    next.wrong = prev.wrong + 1
    next.box = 1
  } else {
    next.timeout = prev.timeout + 1
    next.box = 1
  }
  next.dueAt = now + (BOX_INTERVAL_MS[next.box] || BOX_INTERVAL_MS[1])
  stats[key] = next
  save()
  recordDaily(outcome, now)
  notifyWordStats()
  return next
}

/**
 * 从当前词库里挑一个到期的复习词（错词优先）。
 * 只考虑词库内存在的词；到期词中盒子越低、逾期越久权重越高。
 * 无到期词返回 null，调用方回退到常规出题。
 */
export function pickDueWord(bank: Word[], now: number = Date.now()): Word | null {
  if (!bank.length) return null
  const stats = load()
  const due: { word: Word; weight: number }[] = []
  for (const word of bank) {
    const stat = stats[keyOf(word.en)]
    if (!stat || stat.dueAt > now) continue
    // 权重：盒子越低越优先；逾期天数封顶加权，避免陈年旧词霸屏
    const overdueDays = Math.min(7, (now - stat.dueAt) / (24 * 60 * 60 * 1000))
    const weight = (6 - stat.box) + overdueDays * 0.5
    due.push({ word, weight })
  }
  if (!due.length) return null
  const total = due.reduce((sum, d) => sum + d.weight, 0)
  let r = Math.random() * total
  for (const d of due) {
    r -= d.weight
    if (r <= 0) return d.word
  }
  return due[due.length - 1].word
}

export interface WordStatsSummary {
  tracked: number
  due: number
  mastered: number
}

/** 概览统计（首页「待复习」提示 / 将来家长报告共用） */
export function getWordStatsSummary(now: number = Date.now()): WordStatsSummary {
  const stats = load()
  let due = 0
  let mastered = 0
  const entries = Object.values(stats)
  for (const stat of entries) {
    if (stat.dueAt <= now) due++
    if (stat.box >= 4) mastered++
  }
  return { tracked: entries.length, due, mastered }
}

/** 缓存版概览（getSnapshot 必须返回稳定引用，记录变化时失效重算） */
export function getWordStatsSummaryCached(): WordStatsSummary {
  if (!summaryCache) summaryCache = getWordStatsSummary()
  return summaryCache
}

/** 清空全部掌握度记录（设置页/调试用） */
export function clearWordStats() {
  cache = {}
  dailyCache = {}
  notifyWordStats()
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.removeItem(STORAGE_KEYS.WORD_STATS)
      window.localStorage.removeItem(STORAGE_KEYS.DAILY_STATS)
    }
  } catch {
    /* ignore */
  }
}

// ============ v107: 家长学习报告 ============

export interface ReportWord {
  en: string
  meaning: string
  phonetic: string
  box: number
  seen: number
  correct: number
  wrong: number
  timeout: number
  lastSeenAt: number
}

export interface LearningReport {
  tracked: number          // 接触过的词数
  mastered: number         // 已掌握（4~5 号盒）
  learning: number         // 学习中（2~3 号盒）
  weak: number             // 待加强（1 号盒）
  due: number              // 当前到期复习词
  totalAnswered: number
  totalCorrect: number
  accuracy: number         // 0~1，无数据为 0
  boxDistribution: number[] // 下标 0~4 对应 1~5 号盒词数
  weakWords: ReportWord[]  // 最需要加强的词（错+超时多、盒子低优先，最多 10）
  masteredWords: ReportWord[] // 最近掌握的词（最多 10）
  last7Days: { date: string; answered: number; correct: number }[]
}

export function getLearningReport(now: number = Date.now()): LearningReport {
  const stats = load()
  const entries = Object.entries(stats)
  const boxDistribution = [0, 0, 0, 0, 0]
  let due = 0
  let totalAnswered = 0
  let totalCorrect = 0
  const toReportWord = ([en, st]: [string, WordStat]): ReportWord => ({
    en,
    meaning: st.meaning || '',
    phonetic: st.phonetic || '',
    box: st.box,
    seen: st.seen,
    correct: st.correct,
    wrong: st.wrong,
    timeout: st.timeout,
    lastSeenAt: st.lastSeenAt,
  })
  for (const [, st] of entries) {
    boxDistribution[Math.min(5, Math.max(1, st.box)) - 1]++
    if (st.dueAt <= now) due++
    totalAnswered += st.seen
    totalCorrect += st.correct
  }
  const weakWords = entries
    .filter(([, st]) => st.box <= 2 && st.wrong + st.timeout > 0)
    .sort((a, b) =>
      (b[1].wrong + b[1].timeout) - (a[1].wrong + a[1].timeout) ||
      a[1].box - b[1].box ||
      b[1].lastSeenAt - a[1].lastSeenAt)
    .slice(0, 10)
    .map(toReportWord)
  const masteredWords = entries
    .filter(([, st]) => st.box >= 4)
    .sort((a, b) => b[1].lastSeenAt - a[1].lastSeenAt)
    .slice(0, 10)
    .map(toReportWord)
  const daily = loadDaily()
  const last7Days = Array.from({ length: 7 }, (_, i) => {
    const ts = now - (6 - i) * 24 * 60 * 60 * 1000
    const date = dayKeyOf(ts)
    const day = daily[date]
    return { date, answered: day?.answered || 0, correct: day?.correct || 0 }
  })
  return {
    tracked: entries.length,
    mastered: boxDistribution[3] + boxDistribution[4],
    learning: boxDistribution[1] + boxDistribution[2],
    weak: boxDistribution[0],
    due,
    totalAnswered,
    totalCorrect,
    accuracy: totalAnswered ? totalCorrect / totalAnswered : 0,
    boxDistribution,
    weakWords,
    masteredWords,
    last7Days,
  }
}
