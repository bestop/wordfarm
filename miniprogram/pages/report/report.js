// pages/report/report.js - 家长学习报告
// 基于 Leitner 掌握度数据（utils/wordStats.js，与网页版 ParentReport 同结构）：
// 概览 / 盒子分布 / 近 7 天答题量 / 待加强词 / 最近掌握。数据全本地，不上传。
// 注：小程序无原生 TTS，弱词列表不提供点读（网页版有发音按钮）。

const wordStats = require('../../utils/wordStats.js');
const storageManager = require('../../utils/storageManager.js');

const BOX_LABELS = ['1 号盒 · 待加强', '2 号盒', '3 号盒', '4 号盒', '5 号盒 · 已掌握'];
const BOX_COLORS = ['#E57373', '#FFB74D', '#FFD54F', '#AED581', '#66BB6A'];

Page({
  data: {
    empty: true,
    tracked: 0,
    mastered: 0,
    weak: 0,
    due: 0,
    accuracyPct: 0,
    totalAnswered: 0,
    totalGames: 0,
    highestScore: 0,
    boxRows: [],       // [{ label, count, pct, color }]
    weekRows: [],      // [{ dateLabel, answered, correct, pct, isToday }]
    weekAnswered: 0,
    weekAccuracyPct: 0,
    weakWords: [],
    masteredWords: []
  },

  onShow() {
    this._refresh();
  },

  _refresh() {
    const report = wordStats.getLearningReport();
    const userData = storageManager.loadUserData();
    const maxBox = Math.max(1, ...report.boxDistribution);
    const maxDay = Math.max(1, ...report.last7Days.map(d => d.answered));
    const weekAnswered = report.last7Days.reduce((s, d) => s + d.answered, 0);
    const weekCorrect = report.last7Days.reduce((s, d) => s + d.correct, 0);
    this.setData({
      empty: report.tracked === 0,
      tracked: report.tracked,
      mastered: report.mastered,
      weak: report.weak,
      due: report.due,
      accuracyPct: Math.round(report.accuracy * 100),
      totalAnswered: report.totalAnswered,
      totalGames: userData.totalGames || 0,
      highestScore: userData.highestScore || 0,
      boxRows: report.boxDistribution.map((count, i) => ({
        label: BOX_LABELS[i],
        count,
        pct: Math.round((count / maxBox) * 100),
        color: BOX_COLORS[i]
      })),
      weekRows: report.last7Days.map((d, i) => ({
        dateLabel: d.date.slice(5).replace('-', '/'),
        answered: d.answered,
        correct: d.correct,
        pct: Math.round((d.answered / maxDay) * 100),
        isToday: i === report.last7Days.length - 1
      })),
      weekAnswered,
      weekAccuracyPct: weekAnswered ? Math.round((weekCorrect / weekAnswered) * 100) : 0,
      weakWords: report.weakWords,
      masteredWords: report.masteredWords
    });
  }
});
