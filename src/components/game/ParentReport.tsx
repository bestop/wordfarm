// src/components/game/ParentReport.tsx - 家长学习报告 (v107)
// 基于 v104 Leitner 掌握度数据：概览 / 盒子分布 / 近 7 天答题量 /
// 待加强词（可点读）/ 最近掌握。数据全部来自本地存储，不上传。
'use client'

import { useEffect, useRef, useState } from 'react'
import { getLearningReport, type LearningReport } from '@/game/wordStats'
import { getWallet } from '@/game/reward'
import type { UserData } from '@/game/storage'
import { speakWord } from '@/game/speech'

interface Props {
  userData: UserData
  onClose: () => void
}

const BOX_LABELS = ['1 号盒 · 待加强', '2 号盒', '3 号盒', '4 号盒', '5 号盒 · 已掌握']
const BOX_COLORS = ['#E57373', '#FFB74D', '#FFD54F', '#AED581', '#66BB6A']

export default function ParentReport({ userData, onClose }: Props) {
  // 打开时快照一份报告（弹窗期间数据不变，避免重渲染抖动）
  const [report] = useState<LearningReport>(() => getLearningReport())
  const [wallet] = useState(() => getWallet())
  const closeRef = useRef<HTMLButtonElement | null>(null)

  useEffect(() => {
    closeRef.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const maxBox = Math.max(1, ...report.boxDistribution)
  const maxDay = Math.max(1, ...report.last7Days.map((d) => d.answered))
  const weekAnswered = report.last7Days.reduce((s, d) => s + d.answered, 0)
  const weekCorrect = report.last7Days.reduce((s, d) => s + d.correct, 0)

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#5D4037]/35 backdrop-blur-sm px-4"
      role="dialog"
      aria-modal="true"
      aria-label="家长学习报告"
      onClick={onClose}
    >
      <div
        className="wf-glass-strong w-full max-w-lg max-h-[88vh] overflow-y-auto rounded-3xl p-6 animate-[popIn_0.3s_ease-out]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-black text-[#5D4037]">📊 学习报告</h2>
          <button
            ref={closeRef}
            onClick={onClose}
            className="wf-glass-btn wf-focus w-9 h-9 rounded-full text-[#D4566F] font-bold"
            aria-label="关闭学习报告"
          >
            ✕
          </button>
        </div>

        {report.tracked === 0 ? (
          <div className="text-center py-8 text-[#8D6E63]">
            <p className="text-4xl mb-3">🌱</p>
            <p className="font-bold">还没有学习记录</p>
            <p className="text-sm mt-1">玩一局之后，这里会显示掌握进度、待加强的词和近 7 天练习量。</p>
          </div>
        ) : (
          <div className="space-y-4 text-sm text-[#5D4037]">
            {/* 概览 */}
            <section className="grid grid-cols-4 gap-2 text-center">
              {[
                { label: '接触单词', value: report.tracked, color: '#5D4037' },
                { label: '已掌握', value: report.mastered, color: '#2E7D32' },
                { label: '待加强', value: report.weak, color: '#C62828' },
                { label: '正确率', value: `${Math.round(report.accuracy * 100)}%`, color: '#1565C0' },
              ].map((it) => (
                <div key={it.label} className="wf-glass rounded-2xl py-3">
                  <p className="text-xl font-black" style={{ color: it.color }}>{it.value}</p>
                  <p className="text-[11px] text-[#8D6E63] mt-0.5">{it.label}</p>
                </div>
              ))}
            </section>
            <p className="text-xs text-[#8D6E63] text-center -mt-2">
              累计答题 {report.totalAnswered} 次 · 共玩 {userData.totalGames} 局 · 最高分 {userData.highestScore}
              {wallet.streak > 0 && ` · 连续打卡 ${wallet.streak} 天`}
              {report.due > 0 && ` · 🔁 有 ${report.due} 个词到期复习，开局会自动出现`}
            </p>

            {/* 掌握度分布 */}
            <section className="wf-glass rounded-2xl p-3.5">
              <p className="font-bold mb-2">🌿 掌握度分布</p>
              <div className="space-y-1.5">
                {report.boxDistribution.map((count, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <span className="w-28 shrink-0 text-[11px] text-[#8D6E63]">{BOX_LABELS[i]}</span>
                    <div className="flex-1 h-3.5 rounded-full bg-white/60 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{ width: `${(count / maxBox) * 100}%`, background: BOX_COLORS[i] }}
                      />
                    </div>
                    <span className="w-8 text-right text-xs font-bold tabular-nums">{count}</span>
                  </div>
                ))}
              </div>
              <p className="text-[11px] text-[#8D6E63] mt-2">
                答对升一盒、答错回 1 号盒；盒子越高，复现间隔越长（5 分钟 → 21 天）。
              </p>
            </section>

            {/* 近 7 天 */}
            <section className="wf-glass rounded-2xl p-3.5">
              <p className="font-bold mb-2">
                📅 近 7 天练习
                <span className="text-xs font-normal text-[#8D6E63] ml-2">
                  共答 {weekAnswered} 题{weekAnswered > 0 && `，正确率 ${Math.round((weekCorrect / weekAnswered) * 100)}%`}
                </span>
              </p>
              <div className="flex items-end justify-between gap-1.5 h-24 px-1">
                {report.last7Days.map((d) => (
                  <div key={d.date} className="flex-1 flex flex-col items-center gap-1">
                    <span className="text-[10px] font-bold tabular-nums text-[#8D6E63]">
                      {d.answered || ''}
                    </span>
                    <div
                      className="w-full max-w-[28px] rounded-t-lg bg-gradient-to-t from-[#8BC34A] to-[#C5E1A5] transition-all duration-500"
                      style={{ height: `${Math.max(4, (d.answered / maxDay) * 64)}px` }}
                      title={`${d.date}：答 ${d.answered} 题，对 ${d.correct} 题`}
                    />
                    <span className="text-[10px] text-[#8D6E63]">{d.date.slice(5).replace('-', '/')}</span>
                  </div>
                ))}
              </div>
            </section>

            {/* 待加强词 */}
            {report.weakWords.length > 0 && (
              <section className="wf-glass rounded-2xl p-3.5">
                <p className="font-bold mb-2">💪 待加强的词</p>
                <ul className="space-y-1.5">
                  {report.weakWords.map((w) => (
                    <li key={w.en} className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => speakWord(w.en)}
                        className="wf-glass-chip wf-focus shrink-0 w-7 h-7 rounded-full text-xs leading-none"
                        aria-label={`朗读单词 ${w.en}`}
                        title="听发音"
                      >
                        🔊
                      </button>
                      <span className="font-black">{w.en}</span>
                      {w.phonetic && <span className="text-xs text-[#8D6E63]">{w.phonetic}</span>}
                      <span className="text-xs truncate">{w.meaning}</span>
                      <span className="ml-auto shrink-0 text-[11px] text-[#C62828] font-bold">
                        错 {w.wrong + w.timeout} / 见 {w.seen} 次
                      </span>
                    </li>
                  ))}
                </ul>
                <p className="text-[11px] text-[#8D6E63] mt-2">
                  这些词会在后续局里自动复现，不用专门刷；陪孩子点喇叭跟读两遍效果更好。
                </p>
              </section>
            )}

            {/* 最近掌握 */}
            {report.masteredWords.length > 0 && (
              <section className="wf-glass rounded-2xl p-3.5">
                <p className="font-bold mb-2">🏆 最近掌握</p>
                <div className="flex flex-wrap gap-1.5">
                  {report.masteredWords.map((w) => (
                    <button
                      key={w.en}
                      type="button"
                      onClick={() => speakWord(w.en)}
                      className="wf-glass-chip wf-focus px-2.5 py-1 rounded-full text-xs font-bold text-[#2E7D32]"
                      title={w.meaning ? `${w.meaning} · 点听发音` : '点听发音'}
                    >
                      {w.en}
                    </button>
                  ))}
                </div>
              </section>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
