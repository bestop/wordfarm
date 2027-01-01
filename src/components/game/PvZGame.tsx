// src/components/game/PvZGame.tsx - 主组件: 菜单 ⇄ 游戏, 引擎驱动 + Canvas 渲染
// 架构对应小程序端 game.js 页面壳: 逻辑在 engine(逻辑层), UI 在 React(视图层),
// 通过 engine.subscribe(80ms 节流) 同步视图, 主循环由本组件 requestAnimationFrame 驱动
'use client'

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { GRID, type DifficultyKey, type PlantType } from '@/game/constants'
import { GameEngine, type GameSummary, type ViewSnapshot } from '@/game/engine'
import { render } from '@/game/renderer'
import { audioManager } from '@/game/audio'
import { loadPack, loadPackCached, subscribePack, type SavedPack } from '@/game/customPack'
import {
  DEFAULT_USER_DATA, loadUserData, loadUserDataCached, saveUserData,
  subscribeUserData,
} from '@/game/storage'
import { settleWin, settleLose, type SettleResult } from '@/game/reward'
import { speakWord, stopSpeaking } from '@/game/speech'
import { resolveWordBank } from '@/game/words'
import { rollGameSkin } from '@/game/zombieSkin'

import MenuScreen from './MenuScreen'
import Hud from './Hud'
import PlantShop from './PlantShop'
import QuizPanel from './QuizPanel'
import ResultOverlay from './ResultOverlay'
import PauseOverlay from './PauseOverlay'
import RewardCenter from './RewardCenter'

export default function PvZGame() {
  const [screen, setScreen] = useState<'menu' | 'game'>('menu')
  const [result, setResult] = useState<{ summary: GameSummary; settle: SettleResult | null; isRecord: boolean } | null>(null)
  const [showRewards, setShowRewards] = useState(false)
  const [difficulty, setDifficulty] = useState<DifficultyKey>('junior')
  const [starting, setStarting] = useState(false) // v105: 词库分片加载中

  // 引擎实例（惰性初始化: GameEngine 构造函数纯内存操作, SSR 安全）
  const [engine] = useState(() => new GameEngine())

  // 游戏视图快照（引擎 80ms 节流推送）
  const [snap, setSnap] = useState<ViewSnapshot>(() => engine.getSnapshot())

  // localStorage 数据（useSyncExternalStore: SSR 安全 + 写入即通知）
  const userData = useSyncExternalStore(subscribeUserData, loadUserDataCached, () => DEFAULT_USER_DATA)
  const pack = useSyncExternalStore(subscribePack, loadPackCached, () => null as SavedPack | null)

  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const stageRef = useRef<HTMLDivElement | null>(null)

  // ---- 引擎订阅 / 音效初始化 / 结算回调 ----
  useEffect(() => {
    audioManager.init(loadUserData().soundEnabled)
    const unsub = engine.subscribe(() => setSnap(engine.getSnapshot()))
    // 调试探针：仅开发环境暴露，生产环境不给控制台留作弊入口
    if (process.env.NODE_ENV !== 'production') {
      ;(window as unknown as { __wf?: GameEngine }).__wf = engine
    }
    return () => {
      unsub()
    }
  }, [engine])

  // ---- 结算回调: 存储最高分/局数 + 亲子积分结算 ----
  useEffect(() => {
    const unbind = engine.bindGameOver((summary) => {
      const data = loadUserData()
      const isRecord = summary.score > data.highestScore
      saveUserData({
        highestScore: Math.max(data.highestScore, summary.score),
        totalGames: data.totalGames + 1,
        difficulty: summary.difficulty,
      })
      const settle = summary.result === 'win' ? settleWin(summary) : settleLose(summary)
      setResult({ summary, settle, isRecord })
    })
    return unbind
  }, [engine])

  // ---- 布局: house 条 + 草地网格(3 行 × 5 列) ----
  const computeLayout = useCallback(() => {
    const canvas = canvasRef.current
    const stage = stageRef.current
    if (!canvas || !stage) return
    const W = stage.clientWidth
    const H = stage.clientHeight
    if (W < 10 || H < 10) return
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    // v112: 尺寸未变不重置 canvas —— 重置 width/height 会清空画布造成整屏闪烁
    // （选中植物曾因卡片边框变宽撑高商店栏触发 ResizeObserver 而闪屏）
    const nextW = Math.round(W * dpr)
    const nextH = Math.round(H * dpr)
    if (canvas.width !== nextW || canvas.height !== nextH) {
      canvas.width = nextW
      canvas.height = nextH
      canvas.style.width = `${W}px`
      canvas.style.height = `${H}px`
    }
    const houseW = Math.max(64, Math.min(122, W * 0.14))
    const top = Math.max(8, H * 0.045)
    const fieldW = W - houseW - 8
    const fieldH = H - top - 6
    engine.setLayout({
      left: houseW,
      top,
      width: fieldW,
      height: fieldH,
      cellW: fieldW / GRID.COLS,
      cellH: fieldH / GRID.ROWS,
    })
  }, [engine])

  // ---- 主循环: phase === playing 时 RAF 驱动 ----
  const phase = snap.phase
  useEffect(() => {
    if (screen !== 'game' || phase !== 'playing') return
    let raf = 0
    let last = performance.now()
    const loop = (t: number) => {
      const dt = Math.min(50, t - last)
      last = t
      engine.update(dt)
      const canvas = canvasRef.current
      const ctx = canvas?.getContext('2d')
      if (canvas && ctx) {
        const dpr = Math.min(window.devicePixelRatio || 1, 2)
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
        render(ctx, engine, dpr)
      }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [screen, phase, engine])

  // 非playing 状态也渲染一帧（暂停/结算画面静帧）
  useEffect(() => {
    if (screen !== 'game' || phase === 'playing') return
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (canvas && ctx) {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      render(ctx, engine, dpr)
    }
  }, [screen, phase, snap.version, engine])

  // ---- ResizeObserver 自适应 ----
  useEffect(() => {
    if (screen !== 'game') return
    computeLayout()
    const stage = stageRef.current
    if (!stage) return
    const ro = new ResizeObserver(() => computeLayout())
    ro.observe(stage)
    return () => ro.disconnect()
  }, [screen, computeLayout])

  // ---- 切后台自动暂停 ----
  useEffect(() => {
    const onVis = () => {
      if (document.hidden && engine.phase === 'playing') {
        engine.pauseAt(Date.now())
      }
    }
    document.addEventListener('visibilitychange', onVis)
    return () => document.removeEventListener('visibilitychange', onVis)
  }, [engine])

  // ---- Esc 暂停/继续（v91: 奖励中心打开时让位, 避免同一按键同时暂停游戏+关弹窗） ----
  useEffect(() => {
    if (screen !== 'game') return
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      if (showRewards) return
      if (engine.phase === 'playing') engine.pauseAt(Date.now())
      else if (engine.phase === 'paused') engine.resumeAt(Date.now())
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [screen, engine, showRewards])

  // ---- 交互 handlers ----
  // v105: 开局先按需加载所选档位词库分片（动态 import），加载完再 init
  const handleStart = useCallback(
    async (diff: DifficultyKey) => {
      const packWords = diff === 'custom' ? loadPack()?.words : undefined
      if (diff === 'custom' && (!packWords || packWords.length < 8)) return
      setDifficulty(diff)
      saveUserData({ difficulty: diff })
      audioManager.unlock()
      setStarting(true)
      try {
        const wordBank = await resolveWordBank(diff, packWords)
        rollGameSkin() // 每局随机造型（毛绒/玩具），植物+僵尸整局统一
        engine.init(diff, wordBank)
      } finally {
        setStarting(false)
      }
      setResult(null)
      setScreen('game')
      // 等布局就绪后启动
      requestAnimationFrame(() => {
        computeLayout()
        engine.start()
      })
    },
    [engine, computeLayout]
  )

  const handleRestart = useCallback(() => {
    handleStart(difficulty)
  }, [handleStart, difficulty])

  const handleMenu = useCallback(() => {
    stopSpeaking()
    setResult(null)
    setScreen('menu')
  }, [])

  // v91: 透传快照题 id（引擎侧校验, 防快照延迟期错题错答 + 同题重复作答）
  // v104: 答完朗读正确答案 — zh2en 答题前没读过，此时补读；
  // 答错时任何题型都重读一遍正确单词，强化记忆
  const handleAnswer = useCallback(
    (index: number, questionId: number) => {
      const q = engine.quiz.getCurrent()
      const result = engine.answerQuiz(index, questionId)
      if (q && q.id === questionId && !('duplicate' in result && result.duplicate)) {
        if (q.type === 'zh2en' || !result.correct) speakWord(q.word)
      }
      return result
    },
    [engine],
  )

  // v106: 拼写题提交 — 答完必读一遍正确发音（拼对确认 / 拼错纠正）
  const handleAnswerSpelling = useCallback(
    (text: string, questionId: number) => {
      const q = engine.quiz.getCurrent()
      const result = engine.answerSpelling(text, questionId)
      if (q && q.id === questionId && !('duplicate' in result && result.duplicate)) {
        speakWord(q.word)
      }
      return result
    },
    [engine],
  )

  const handleSelectPlant = useCallback(
    (type: PlantType | null) => {
      engine.selectPlant(type)
    },
    [engine]
  )

  // v90 同步小程序 v66: 铲子工具切换
  const handleSelectShovel = useCallback(() => engine.selectShovel(), [engine])

  const handlePause = useCallback(() => {
    stopSpeaking()
    engine.pauseAt(Date.now())
  }, [engine])
  const handleResume = useCallback(() => engine.resumeAt(Date.now()), [engine])

  const handleCanvasTap = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      // v91: 非进行中不响应画布点击（对齐小程序 onCanvasTap 暂停拦截;
      //   遮罩层是第一道防线, 此处引擎层兜底防遮罩外边缘情况）
      if (engine.phase !== 'playing') return
      const canvas = canvasRef.current
      if (!canvas) return
      const rect = canvas.getBoundingClientRect()
      const x = e.clientX - rect.left
      const y = e.clientY - rect.top
      engine.tapAtPixel(x, y)
    },
    [engine]
  )

  const handleToggleSound = useCallback(() => {
    const next = !loadUserData().soundEnabled
    saveUserData({ soundEnabled: next })
    audioManager.setEnabled(next)
    if (!next) stopSpeaking() // v104: 关音效同时停发音
  }, [])

  // ---- 渲染 ----
  if (screen === 'menu') {
    return (
      <>
        <MenuScreen
          userData={userData}
          starting={starting}
          onStart={handleStart}
          onOpenRewards={() => setShowRewards(true)}
          onToggleSound={handleToggleSound}
        />
        {showRewards && <RewardCenter onClose={() => setShowRewards(false)} />}
      </>
    )
  }

  return (
    <div className="h-screen w-full flex flex-col bg-[#E8F7FB] overflow-hidden select-none">
      <Hud snap={snap} onPause={handlePause} />

      {/* 画布舞台 */}
      <div ref={stageRef} className="relative flex-1 min-h-0 w-full">
        <canvas
          ref={canvasRef}
          onClick={handleCanvasTap}
          className="absolute inset-0 block cursor-pointer"
          aria-label="游戏画布: 点击种植植物或收集阳光"
        />
        {snap?.banner && (
          <div className="absolute inset-x-0 top-[28%] flex justify-center pointer-events-none" aria-live="polite">
            <div className="wf-glass-strong px-6 py-3 rounded-2xl text-center animate-[popIn_0.25s_ease-out]">
              <p className="text-xl font-black text-[#E91E63]">{snap.banner.text}</p>
              <p className="text-xs text-[#8D6E63] mt-0.5">{snap.banner.sub}</p>
            </div>
          </div>
        )}
      </div>

      {snap && <PlantShop snap={snap} onSelect={handleSelectPlant} onShovel={handleSelectShovel} />}
      {snap && <QuizPanel snap={snap} onAnswer={handleAnswer} onAnswerSpelling={handleAnswerSpelling} />}

      {snap.phase === 'paused' && (
        <PauseOverlay onResume={handleResume} onRestart={handleRestart} onMenu={handleMenu} />
      )}
      {result && (
        <ResultOverlay
          summary={result.summary}
          settle={result.settle}
          highestScore={userData.highestScore}
          isRecord={result.isRecord}
          onRestart={handleRestart}
          onMenu={handleMenu}
        />
      )}
      {showRewards && <RewardCenter onClose={() => setShowRewards(false)} />}
    </div>
  )
}
