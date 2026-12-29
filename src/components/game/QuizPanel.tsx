// src/components/game/QuizPanel.tsx - 答题面板: 四种题型 + 倒计时 + 答题反馈
// v106: 字母块拼写题 — 点选字母块填槽，退格/清空修正，拼满后点「检查」提交；
//       桌面端支持物理键盘（字母键选块 / Backspace 退格 / Enter 提交）
// 与小程序 quiz-panel 组件同构: 题目区在上, 选项区 2×2 网格
// v104: 单词发音 — 出题自动朗读（zh2en 除外，防泄题）+ 题干旁喇叭按钮重听
'use client'

import { useEffect, useState } from 'react'
import { QUIZ } from '@/game/constants'
import type { ViewSnapshot } from '@/game/engine'
import { speakWord } from '@/game/speech'

interface Props {
  snap: ViewSnapshot
  /** v91: 第二参数为快照题 id —— 引擎侧校验防 ≤80ms 快照延迟期间错题错答 */
  onAnswer: (index: number, questionId: number) => void
  /** v106: 拼写题提交拼出的文本 */
  onAnswerSpelling: (text: string, questionId: number) => void
}

const TYPE_BADGE: Record<string, string> = {
  en2zh: '英 → 中',
  zh2en: '中 → 英',
  word2pho: '选音标',
  spell: '拼单词',
}

export default function QuizPanel({ snap, onAnswer, onAnswerSpelling }: Props) {
  const q = snap.question
  const fb = snap.feedback
  const remain = snap.quizRemainMs
  const ratio = remain !== null && snap.quizTimeLimit ? remain / snap.quizTimeLimit : 1
  const danger = remain !== null && remain <= QUIZ.TIMER_DANGER_MS
  // v57: 仅在无题时锁定；新题加载后立即可答（对齐小程序温和化设计），
  //   feedback 残留期间不再锁按钮
  const locked = !q

  // v104: 出题自动发音。zh2en 题干是中文、答案是英文，答题前朗读会泄题，
  // 故跳过（答完后由 PvZGame 朗读正确答案）。延迟 650ms 等上一题的
  // 反馈/朗读播完，快速连答时只读最后一题，避免语音堆积。
  const qId = q?.id
  const qType = q?.type
  const qWord = q?.word
  useEffect(() => {
    if (!qId || !qWord || qType === 'zh2en') return
    const timer = setTimeout(() => speakWord(qWord), 650)
    return () => clearTimeout(timer)
  }, [qId, qType, qWord])

  // v106: 拼写题已选字母块下标（顺序即拼写顺序）；状态带题 id，换题自动视为清空
  const [spellState, setSpellState] = useState<{ qId: number | undefined; picked: number[] }>({
    qId: undefined,
    picked: [],
  })
  const picked = spellState.qId === qId ? spellState.picked : []
  const setPicked = (updater: number[] | ((prev: number[]) => number[])) => {
    setSpellState((prev) => {
      const cur = prev.qId === qId ? prev.picked : []
      return { qId, picked: typeof updater === 'function' ? updater(cur) : updater }
    })
  }
  const isSpell = q?.type === 'spell' && !!q.letters
  const spellLen = isSpell ? q.word.length : 0
  const spelled = isSpell ? picked.map((i) => q.letters![i]).join('') : ''
  const submitSpelling = () => {
    if (q && picked.length === spellLen) onAnswerSpelling(spelled, q.id)
  }

  // v106: 物理键盘拼写（字母选块 / 退格 / 回车提交）
  useEffect(() => {
    if (!isSpell || !q?.letters) return
    const letters = q.letters
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      if (e.key === 'Backspace') {
        setPicked((prev) => prev.slice(0, -1))
      } else if (e.key === 'Enter') {
        submitSpelling()
      } else if (/^[a-zA-Z]$/.test(e.key)) {
        setPicked((prev) => {
          if (prev.length >= spellLen) return prev
          const idx = letters.findIndex(
            (l, i) => l.toLowerCase() === e.key.toLowerCase() && !prev.includes(i),
          )
          return idx >= 0 ? [...prev, idx] : prev
        })
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [isSpell, qId, picked, spellLen])

  return (
    <div
      className={`w-full border-t backdrop-blur-xl shadow-[0_-4px_22px_rgba(93,64,55,0.07)] select-none transition-colors duration-300 ${
        fb?.kind === 'correct'
          ? 'border-[#8BC34A]/70 bg-[#F1F8E9]/85'
          : fb?.kind === 'wrong'
            ? 'border-[#E57373]/70 bg-[#FDEBEA]/85'
            : 'border-white/70 bg-white/70'
      }`}
      role="group"
      aria-label="答题面板"
    >
      {/* 倒计时条 */}
      <div className="h-1 w-full bg-[#F0E6DC]/60">
        <div
          className={`h-full transition-[width] duration-150 ease-linear ${danger ? 'bg-[#E57373]' : 'bg-[#8BC34A]'}`}
          style={{ width: `${Math.max(0, ratio * 100)}%` }}
        />
      </div>

      {q && (
        <div className="px-3 pt-2 pb-2.5 max-w-2xl mx-auto w-full">
          {/* 题头: 题型 + 剩余秒数 */}
          <div className="flex items-center justify-between mb-1">
            <span className="text-[11px] font-bold text-[#B08080]">
              {TYPE_BADGE[q.type] ?? '答题'} · {q.prompt}
            </span>
            {remain !== null && (
              <span
                className={`text-[11px] font-black tabular-nums ${danger ? 'text-[#E57373] animate-[wfDanger_0.8s_ease-in-out_infinite]' : 'text-[#8D6E63]'}`}
              >
                ⏱ {Math.ceil(remain / 1000)}s
              </span>
            )}
          </div>

          {/* 题干 */}
          <div className="flex items-center gap-2 justify-center mb-2 min-h-[40px]">
            <span className="text-[26px] sm:text-3xl font-black text-[#5D4037] break-all text-center leading-tight">
              {q.content}
            </span>
            {q.phonetic && (
              <span className="text-xs sm:text-sm text-[#8D6E63] whitespace-nowrap">{q.phonetic}</span>
            )}
            {/* v104: 发音按钮（zh2en 答题前隐藏，防泄题） */}
            {q.type !== 'zh2en' && (
              <button
                type="button"
                onClick={() => speakWord(q.word)}
                className="wf-glass-chip wf-focus shrink-0 w-9 h-9 rounded-full text-base leading-none hover:bg-white/85 transition-colors"
                aria-label={`朗读单词 ${q.word}`}
                title="听发音"
              >
                🔊
              </button>
            )}
          </div>

          {/* v106: 拼写题 — 字母槽 + 字母池 + 退格/清空/检查 */}
          {isSpell && q.letters ? (
            <div>
              <div className="flex items-center justify-center gap-1.5 mb-2.5" aria-label={`已拼 ${spelled || '空'}`}>
                {Array.from({ length: spellLen }, (_, i) => (
                  <span
                    key={i}
                    className={`w-8 h-10 sm:w-9 flex items-center justify-center rounded-lg text-lg font-black border-b-4 ${
                      picked[i] !== undefined
                        ? 'bg-[#E8F5E9] text-[#2E7D32] border-[#8BC34A]'
                        : 'bg-white/60 text-transparent border-[#D7CCC8]'
                    }`}
                  >
                    {picked[i] !== undefined ? q.letters![picked[i]] : '_'}
                  </span>
                ))}
              </div>
              <div className="flex flex-wrap items-center justify-center gap-1.5">
                {q.letters.map((letter, i) => {
                  const used = picked.includes(i)
                  return (
                    <button
                      key={`${q.id}-tile-${i}`}
                      type="button"
                      disabled={used || picked.length >= spellLen}
                      onClick={() => setPicked((prev) => [...prev, i])}
                      className={`wf-glass-tile wf-focus w-10 h-11 rounded-xl text-lg font-black text-[#5D4037] transition-all ${
                        used ? 'opacity-25 pointer-events-none' : 'active:scale-95'
                      }`}
                      aria-label={`字母 ${letter}`}
                    >
                      {letter}
                    </button>
                  )
                })}
              </div>
              <div className="flex items-center justify-center gap-2 mt-2.5">
                <button
                  type="button"
                  onClick={() => setPicked((prev) => prev.slice(0, -1))}
                  disabled={!picked.length}
                  className="wf-glass-chip wf-focus px-4 py-1.5 rounded-full text-sm font-bold text-[#8D6E63] disabled:opacity-40"
                >
                  ⌫ 退格
                </button>
                <button
                  type="button"
                  onClick={() => setPicked([])}
                  disabled={!picked.length}
                  className="wf-glass-chip wf-focus px-4 py-1.5 rounded-full text-sm font-bold text-[#8D6E63] disabled:opacity-40"
                >
                  清空
                </button>
                <button
                  type="button"
                  onClick={submitSpelling}
                  disabled={picked.length !== spellLen}
                  className="wf-focus px-6 py-1.5 rounded-full text-sm font-black text-white disabled:opacity-40 transition-all active:scale-95"
                  style={{
                    background: 'linear-gradient(180deg, #9BDF7F 0%, #6FCF5E 50%, #4EA944 100%)',
                    boxShadow: '0 3px 0 #35742C',
                  }}
                >
                  检查 ✓
                </button>
              </div>
            </div>
          ) : (
          <>
          {/* 选项 2×2 */}
          {/* v57 修复: 选项不再按 correctAnswer 高亮 —— 引擎换题后 feedback 仍残留
              0.7~0.9s，旧逻辑会把「新题」的正确答案染绿直接剧透；与小程序对齐：
              反馈只走面板底色 + 文字横幅，选项保持中性色，新题立即可答 */}
          <div className="grid grid-cols-2 gap-2">
            {q.options.map((opt, i) => {
              return (
                <button
                  key={`${q.id}-${i}`}
                  onClick={() => onAnswer(i, q.id)}
                  disabled={locked}
                  className={`wf-glass-tile wf-focus rounded-xl px-2 py-2.5 text-sm sm:text-base font-bold text-[#5D4037] ${
                    locked ? 'cursor-default opacity-80' : ''
                  }`}
                >
                  {opt}
                </button>
              )
            })}
          </div>
          </>
          )}

          {/* 反馈条 */}
          {/* v57 修复: 不再展示「正确答案: xxx」文字 —— 同理会在新题上剧透答案，
              与小程序一致只提示对/错 + 惩罚预告 */}
          {/* v90 对齐小程序 v61 分层反馈: note 优先（护学回归认可），错词按连错阶梯鼓励 */}
          <div className="h-5 mt-1 text-center text-xs font-bold" aria-live="polite">
            {fb?.kind === 'correct' && (
              <span className="text-[#66BB6A]">{fb.note || '✅ 答对啦！阳光 +30'}</span>
            )}
            {fb?.kind === 'wrong' && (
              <span className="text-[#E57373]">
                ❌ 答错啦！
                {(snap.wrongStreak || 0) === 2 && ' · 💪 别灰心，慢慢想，你可以的！'}
                {(snap.wrongStreak || 0) === 3 && ' · 🌿 僵尸们也歇了口气，深呼吸～'}
                {(snap.wrongStreak || 0) > 3 && ' · 🌱 稳住！多读两遍题目，你能行！'}
                {(snap.wrongStreak || 0) <= 1 && ' · 再错一次会加速哦'}
              </span>
            )}
            {fb?.kind === 'timeout' && <span className="text-[#FFB300]">⏰ 超时啦，换一道题（不计错）</span>}
          </div>
        </div>
      )}
    </div>
  )
}
