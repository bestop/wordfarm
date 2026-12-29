// utils/wordStats.js - 单词掌握度与错词复现 + 家长学习报告数据
// 与网页版 src/game/wordStats.ts（v104 Leitner + v107 报告）同语义移植：
//   · Leitner 盒子 1~5：答对升一盒、答错/超时回 1 号盒，间隔 5min/1d/3d/7d/21d
//   · 每日答题统计（保留 60 天），供家长报告近 7 天趋势
//   · 存储键与 web 同名 word_farm_word_stats / word_farm_daily_stats，数据结构一致
// 小程序无 localStorage：走 wx.getStorageSync/setStorageSync，全部 try/catch，
// 无 wx 环境（node 脚本验证）退化为内存存储，逻辑照常工作。

const WORD_STATS_KEY = 'word_farm_word_stats';
const DAILY_STATS_KEY = 'word_farm_daily_stats';

/** 各盒子复现间隔：1 号盒 5 分钟后（本局后段/下一局就能再见），之后逐级拉长 */
const BOX_INTERVAL_MS = {
  1: 5 * 60 * 1000,
  2: 24 * 60 * 60 * 1000,
  3: 3 * 24 * 60 * 60 * 1000,
  4: 7 * 24 * 60 * 60 * 1000,
  5: 21 * 24 * 60 * 60 * 1000
};

let cache = null;       // StatsMap: { [enLower]: WordStat }
let dailyCache = null;  // DailyMap: { 'YYYY-MM-DD': { answered, correct } }

function _storageGet(key) {
  try {
    if (typeof wx !== 'undefined' && wx.getStorageSync) {
      const raw = wx.getStorageSync(key);
      if (!raw) return null;
      // wx 存储直接存对象；兼容历史/外部写入的 JSON 字符串
      const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
      return parsed && typeof parsed === 'object' ? parsed : null;
    }
  } catch (e) { /* 存储异常静默，退化内存 */ }
  return null;
}

function _storageSet(key, value) {
  try {
    if (typeof wx !== 'undefined' && wx.setStorageSync) {
      wx.setStorageSync(key, value);
    }
  } catch (e) { /* 存储满时静默失败，内存缓存仍在本会话内生效 */ }
}

function _storageRemove(key) {
  try {
    if (typeof wx !== 'undefined' && wx.removeStorageSync) {
      wx.removeStorageSync(key);
    }
  } catch (e) { /* ignore */ }
}

/** 本地日期键 YYYY-MM-DD（按设备时区，家长看的「今天」） */
function dayKeyOf(ts) {
  const d = new Date(ts);
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return d.getFullYear() + '-' + mm + '-' + dd;
}

function load() {
  if (cache) return cache;
  cache = _storageGet(WORD_STATS_KEY) || {};
  return cache;
}

function loadDaily() {
  if (dailyCache) return dailyCache;
  dailyCache = _storageGet(DAILY_STATS_KEY) || {};
  return dailyCache;
}

function recordDaily(outcome, now) {
  const daily = loadDaily();
  const key = dayKeyOf(now);
  const day = daily[key] || { answered: 0, correct: 0 };
  day.answered += 1;
  if (outcome === 'correct') day.correct += 1;
  daily[key] = day;
  // 修剪 60 天前的记录，防无限膨胀
  const cutoff = dayKeyOf(now - 60 * 24 * 60 * 60 * 1000);
  for (const k of Object.keys(daily)) {
    if (k < cutoff) delete daily[k];
  }
  _storageSet(DAILY_STATS_KEY, daily);
}

function keyOf(en) {
  return String(en || '').trim().toLowerCase();
}

/**
 * 记录一次答题结果，更新盒子等级与到期时间。
 * @param {string|{en:string, zh?:string, phonetic?:string}} word
 *        传对象时连带保存释义/音标快照（家长报告列弱词用）；传字符串兼容旧调用
 * @param {'correct'|'wrong'|'timeout'} outcome
 * @param {number} [now]
 * @returns {Object|null} 更新后的 WordStat
 */
function recordAnswer(word, outcome, now) {
  const ts = typeof now === 'number' ? now : Date.now();
  const en = typeof word === 'string' ? word : (word && word.en);
  const key = keyOf(en);
  if (!key) return null;
  const stats = load();
  const prev = stats[key] || {
    seen: 0, correct: 0, wrong: 0, timeout: 0, box: 1, lastSeenAt: 0, dueAt: 0
  };
  const next = Object.assign({}, prev, { seen: prev.seen + 1, lastSeenAt: ts });
  if (typeof word !== 'string' && word) {
    if (word.zh) next.meaning = word.zh;
    if (word.phonetic) next.phonetic = word.phonetic;
  }
  if (outcome === 'correct') {
    next.correct = prev.correct + 1;
    next.box = Math.min(5, prev.box + 1);
  } else if (outcome === 'wrong') {
    next.wrong = prev.wrong + 1;
    next.box = 1;
  } else {
    next.timeout = prev.timeout + 1;
    next.box = 1;
  }
  next.dueAt = ts + (BOX_INTERVAL_MS[next.box] || BOX_INTERVAL_MS[1]);
  stats[key] = next;
  _storageSet(WORD_STATS_KEY, stats);
  recordDaily(outcome, ts);
  return next;
}

/**
 * 从当前词库里挑一个到期的复习词（错词优先）。
 * 只考虑词库内存在的词；到期词中盒子越低、逾期越久权重越高。
 * 无到期词返回 null，调用方回退到常规出题。
 * @param {Array<{en:string}>} bank
 * @param {number} [now]
 */
function pickDueWord(bank, now) {
  if (!bank || !bank.length) return null;
  const ts = typeof now === 'number' ? now : Date.now();
  const stats = load();
  const due = [];
  for (const word of bank) {
    const stat = stats[keyOf(word.en)];
    if (!stat || stat.dueAt > ts) continue;
    // 权重：盒子越低越优先；逾期天数封顶加权，避免陈年旧词霸屏
    const overdueDays = Math.min(7, (ts - stat.dueAt) / (24 * 60 * 60 * 1000));
    const weight = (6 - stat.box) + overdueDays * 0.5;
    due.push({ word, weight });
  }
  if (!due.length) return null;
  const total = due.reduce((sum, d) => sum + d.weight, 0);
  let r = Math.random() * total;
  for (const d of due) {
    r -= d.weight;
    if (r <= 0) return d.word;
  }
  return due[due.length - 1].word;
}

/** 到期复习词条目（报告/调试用）：[{ en, stat }]，按盒子升序、逾期降序 */
function getDueWords(now) {
  const ts = typeof now === 'number' ? now : Date.now();
  const stats = load();
  return Object.keys(stats)
    .filter(en => stats[en].dueAt <= ts)
    .map(en => ({ en, stat: stats[en] }))
    .sort((a, b) => a.stat.box - b.stat.box || a.stat.dueAt - b.stat.dueAt);
}

/** 概览统计（首页「待复习」提示 / 家长报告共用） */
function getSummary(now) {
  const ts = typeof now === 'number' ? now : Date.now();
  const stats = load();
  let due = 0;
  let mastered = 0;
  const entries = Object.values(stats);
  for (const stat of entries) {
    if (stat.dueAt <= ts) due++;
    if (stat.box >= 4) mastered++;
  }
  return { tracked: entries.length, due, mastered };
}

/** 清空全部掌握度记录（设置页/调试用） */
function clearWordStats() {
  cache = {};
  dailyCache = {};
  _storageRemove(WORD_STATS_KEY);
  _storageRemove(DAILY_STATS_KEY);
}

/** 家长学习报告（与 web getLearningReport 同结构） */
function getLearningReport(now) {
  const ts = typeof now === 'number' ? now : Date.now();
  const stats = load();
  const entries = Object.entries(stats);
  const boxDistribution = [0, 0, 0, 0, 0];
  let due = 0;
  let totalAnswered = 0;
  let totalCorrect = 0;
  const toReportWord = ([en, st]) => ({
    en,
    meaning: st.meaning || '',
    phonetic: st.phonetic || '',
    box: st.box,
    seen: st.seen,
    correct: st.correct,
    wrong: st.wrong,
    timeout: st.timeout,
    lastSeenAt: st.lastSeenAt
  });
  for (const [, st] of entries) {
    boxDistribution[Math.min(5, Math.max(1, st.box)) - 1]++;
    if (st.dueAt <= ts) due++;
    totalAnswered += st.seen;
    totalCorrect += st.correct;
  }
  const weakWords = entries
    .filter(([, st]) => st.box <= 2 && st.wrong + st.timeout > 0)
    .sort((a, b) =>
      (b[1].wrong + b[1].timeout) - (a[1].wrong + a[1].timeout) ||
      a[1].box - b[1].box ||
      b[1].lastSeenAt - a[1].lastSeenAt)
    .slice(0, 10)
    .map(toReportWord);
  const masteredWords = entries
    .filter(([, st]) => st.box >= 4)
    .sort((a, b) => b[1].lastSeenAt - a[1].lastSeenAt)
    .slice(0, 10)
    .map(toReportWord);
  const daily = loadDaily();
  const last7Days = Array.from({ length: 7 }, (_, i) => {
    const dayTs = ts - (6 - i) * 24 * 60 * 60 * 1000;
    const date = dayKeyOf(dayTs);
    const day = daily[date];
    return { date, answered: (day && day.answered) || 0, correct: (day && day.correct) || 0 };
  });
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
    last7Days
  };
}

module.exports = {
  recordAnswer,
  recordWordOutcome: recordAnswer, // 与 web 命名对齐的别名
  pickDueWord,
  getDueWords,
  getSummary,
  getWordStatsSummary: getSummary,
  getLearningReport,
  clearWordStats,
  dayKeyOf,
  BOX_INTERVAL_MS,
  WORD_STATS_KEY,
  DAILY_STATS_KEY
};
