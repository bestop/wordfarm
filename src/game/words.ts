// src/game/words.ts - 词库按需加载门面 (v105)
// 元数据（words/meta.ts）首屏加载；词条数据按分片动态 import，
// 开局时只下载所选档位需要的分片，不再把 4703 词全量打进首屏包：
//   核心档（小学/初中/高中）→ basic（96KB 源码）
//   KET/PET → basic + exam
//   教材档 → 对应版本分片 textbook-{wy,pep,sh}（71~88KB，只下所选版本）
//   自定义 → 导入词包，无需下载
// 分片由 scripts/gen-web-words.mjs 生成，勿手改 words/ 目录。

import { findTextbookMeta, type Word } from './words/meta'

export type { TextbookBankMeta, TextbookEdition, TextbookEditionKey, TextbookKey, Word } from './words/meta'
export { findTextbookMeta, TEXTBOOK_EDITIONS, TEXTBOOK_META, WORD_BANK_STATS } from './words/meta'

/** 已加载分片缓存：同一档位重开局不重复下载/解析 */
const bankCache = new Map<string, Word[]>()

async function loadBasic(): Promise<Word[]> {
  const cached = bankCache.get('basic')
  if (cached) return cached
  const { WORD_BANK } = await import('./words/basic')
  bankCache.set('basic', WORD_BANK)
  return WORD_BANK
}

async function loadFull(): Promise<Word[]> {
  const cached = bankCache.get('full')
  if (cached) return cached
  const [basic, { EXAM_WORD_BANK }] = await Promise.all([
    loadBasic(),
    import('./words/exam'),
  ])
  // KET/PET 完整词池 = 基础库 + 考试专属词（干扰项跨池，与小程序一致）
  const full = [...basic, ...EXAM_WORD_BANK]
  bankCache.set('full', full)
  return full
}

async function loadTextbook(key: string): Promise<Word[] | null> {
  const cached = bankCache.get(key)
  if (cached) return cached
  const meta = findTextbookMeta(key)
  if (!meta) return null
  const banks =
    meta.edition === 'wy'
      ? (await import('./words/textbook-wy')).TEXTBOOK_BANKS_WY
      : meta.edition === 'pep'
        ? (await import('./words/textbook-pep')).TEXTBOOK_BANKS_PEP
        : (await import('./words/textbook-sh')).TEXTBOOK_BANKS_SH
  const bank = banks[meta.key]
  if (!bank) return null
  bankCache.set(key, bank)
  return bank
}

/**
 * 按难度档位解析词池（原 engine.init 内的同步解析逻辑，改为异步按需加载）：
 * custom → 导入词包；教材档 → 独立词池整库出题；ket/pet → 基础+考试；
 * 其余核心档 → 基础库。教材档解析失败时回退基础库，保证能开局。
 */
export async function resolveWordBank(
  difficulty: string,
  customWords?: Word[],
): Promise<Word[]> {
  if (difficulty === 'custom' && customWords && customWords.length >= 8) {
    return customWords
  }
  if (difficulty === 'ket' || difficulty === 'pet') {
    return loadFull()
  }
  const textbook = await loadTextbook(difficulty)
  if (textbook) return textbook
  return loadBasic()
}
