// src/game/speech.ts - 单词发音 (v104)
// 浏览器原生 speechSynthesis TTS，零音频文件、零后端。
// 跟随音效开关（audioManager.isEnabled）：关音效 = 不发音。
// 语音选择：优先 en-US 本地语音，其次任意 en-*；voices 异步加载，
// 首次调用时列表可能为空，监听 voiceschanged 后刷新缓存。

import { audioManager } from './audio'

let cachedVoice: SpeechSynthesisVoice | null = null
let voiceListenerBound = false

function pickVoice(): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null
  const voices = window.speechSynthesis.getVoices()
  if (!voices.length) return null
  const enUS = voices.filter((v) => v.lang.replace('_', '-').toLowerCase().startsWith('en-us'))
  const en = voices.filter((v) => v.lang.toLowerCase().startsWith('en'))
  const pool = enUS.length ? enUS : en
  if (!pool.length) return null
  // 本地语音优先（离线可用、延迟低），其次默认语音
  return pool.find((v) => v.localService) || pool.find((v) => v.default) || pool[0]
}

function ensureVoiceListener() {
  if (voiceListenerBound || typeof window === 'undefined' || !('speechSynthesis' in window)) return
  voiceListenerBound = true
  window.speechSynthesis.addEventListener('voiceschanged', () => {
    cachedVoice = pickVoice()
  })
}

export function isSpeechSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window
}

/** 朗读一个英文单词/短语。打断上一句，避免快速答题时语音排队堆积。 */
export function speakWord(text: string) {
  if (!text || !isSpeechSupported()) return
  if (!audioManager.isEnabled()) return
  try {
    ensureVoiceListener()
    if (!cachedVoice) cachedVoice = pickVoice()
    const synth = window.speechSynthesis
    synth.cancel()
    const utter = new SpeechSynthesisUtterance(text)
    utter.lang = 'en-US'
    if (cachedVoice) utter.voice = cachedVoice
    utter.rate = 0.85 // 儿童向放慢一点，听清音节
    utter.pitch = 1.05
    utter.volume = 1
    synth.speak(utter)
  } catch {
    // TTS 不可用时静默失败，不阻断游戏流程
  }
}

export function stopSpeaking() {
  if (!isSpeechSupported()) return
  try {
    window.speechSynthesis.cancel()
  } catch {
    /* ignore */
  }
}
