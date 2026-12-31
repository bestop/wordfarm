// src/game/words/meta.ts - 词库元数据（首屏加载，不含词条数据）（自动生成，勿手改）
// 生成器: scripts/gen-web-words.mjs —— 编辑词库请改小程序端 miniprogram/data/*.js 后重跑
// 难度: 基础/考试库 1=小学 2=初中 3=高中 4=KET(A2) 5=PET(B1)；教材库 1=基础 2=进阶

export interface Word {
  en: string
  zh: string
  phonetic: string
  difficulty: number
}

// ============ 教材词库（v88 同步小程序 v82~v87: 沪教 10 档 + 人教PEP 12 档 + 外研 12 档） ============
// 独立词池模式（与 custom 档同机制: 整库出题，不混全量池）；词条数据在 textbook-*.ts 分片
export type TextbookEditionKey = 'wy' | 'pep' | 'sh'

export type TextbookKey =
  | 'wy1'
  | 'wy2'
  | 'wy3'
  | 'wy4'
  | 'wy5'
  | 'wy6'
  | 'wy1b'
  | 'wy2b'
  | 'wy3b'
  | 'wy4b'
  | 'wy5b'
  | 'wy6b'
  | 'pep1'
  | 'pep2'
  | 'pep3'
  | 'pep4'
  | 'pep5'
  | 'pep6'
  | 'pep1b'
  | 'pep2b'
  | 'pep3b'
  | 'pep4b'
  | 'pep5b'
  | 'pep6b'
  | 'sh1'
  | 'sh2'
  | 'sh3'
  | 'sh4'
  | 'sh5'
  | 'sh1b'
  | 'sh2b'
  | 'sh3b'
  | 'sh4b'
  | 'sh5b'

export interface TextbookBankMeta {
  key: TextbookKey
  name: string       // 全名，如「外研版三年级上册」
  short: string      // 短名，如「外研三上」
  desc: string       // 副注
  edition: TextbookEditionKey
  grade: number
  vol: 'up' | 'down'
  color: string      // 版本主题色
  count: number      // 本档词数（首页展示用，避免为显示词数加载整池）
}

export const TEXTBOOK_META: TextbookBankMeta[] = [
    { key: 'wy1', name: '外研版一年级上册', short: '外研一上', desc: '外研教材·一年级起点', edition: 'wy' as TextbookEditionKey, grade: 1, vol: 'up' as 'up' | 'down', color: '#7EE0A8', count: 83 },
    { key: 'wy2', name: '外研版二年级上册', short: '外研二上', desc: '外研教材·一年级起点', edition: 'wy' as TextbookEditionKey, grade: 2, vol: 'up' as 'up' | 'down', color: '#7EE0A8', count: 71 },
    { key: 'wy3', name: '外研版三年级上册', short: '外研三上', desc: '外研教材·一年级起点', edition: 'wy' as TextbookEditionKey, grade: 3, vol: 'up' as 'up' | 'down', color: '#7EE0A8', count: 75 },
    { key: 'wy4', name: '外研版四年级上册', short: '外研四上', desc: '外研教材·一年级起点', edition: 'wy' as TextbookEditionKey, grade: 4, vol: 'up' as 'up' | 'down', color: '#7EE0A8', count: 82 },
    { key: 'wy5', name: '外研版五年级上册', short: '外研五上', desc: '外研教材·一年级起点', edition: 'wy' as TextbookEditionKey, grade: 5, vol: 'up' as 'up' | 'down', color: '#7EE0A8', count: 73 },
    { key: 'wy6', name: '外研版六年级上册', short: '外研六上', desc: '外研教材·一年级起点', edition: 'wy' as TextbookEditionKey, grade: 6, vol: 'up' as 'up' | 'down', color: '#7EE0A8', count: 74 },
    { key: 'wy1b', name: '外研版一年级下册', short: '外研一下', desc: '外研教材·一年级起点', edition: 'wy' as TextbookEditionKey, grade: 1, vol: 'down' as 'up' | 'down', color: '#7EE0A8', count: 81 },
    { key: 'wy2b', name: '外研版二年级下册', short: '外研二下', desc: '外研教材·一年级起点', edition: 'wy' as TextbookEditionKey, grade: 2, vol: 'down' as 'up' | 'down', color: '#7EE0A8', count: 67 },
    { key: 'wy3b', name: '外研版三年级下册', short: '外研三下', desc: '外研教材·一年级起点', edition: 'wy' as TextbookEditionKey, grade: 3, vol: 'down' as 'up' | 'down', color: '#7EE0A8', count: 68 },
    { key: 'wy4b', name: '外研版四年级下册', short: '外研四下', desc: '外研教材·一年级起点', edition: 'wy' as TextbookEditionKey, grade: 4, vol: 'down' as 'up' | 'down', color: '#7EE0A8', count: 73 },
    { key: 'wy5b', name: '外研版五年级下册', short: '外研五下', desc: '外研教材·一年级起点', edition: 'wy' as TextbookEditionKey, grade: 5, vol: 'down' as 'up' | 'down', color: '#7EE0A8', count: 78 },
    { key: 'wy6b', name: '外研版六年级下册', short: '外研六下', desc: '外研教材·一年级起点', edition: 'wy' as TextbookEditionKey, grade: 6, vol: 'down' as 'up' | 'down', color: '#7EE0A8', count: 79 },
    { key: 'pep1', name: '人教版PEP一年级上册', short: 'PEP一上', desc: '启蒙衔接词池', edition: 'pep' as TextbookEditionKey, grade: 1, vol: 'up' as 'up' | 'down', color: '#7CC8FA', count: 99 },
    { key: 'pep2', name: '人教版PEP二年级上册', short: 'PEP二上', desc: '启蒙衔接词池', edition: 'pep' as TextbookEditionKey, grade: 2, vol: 'up' as 'up' | 'down', color: '#7CC8FA', count: 82 },
    { key: 'pep3', name: '人教版PEP三年级上册', short: 'PEP三上', desc: 'PEP教材·三年级起点', edition: 'pep' as TextbookEditionKey, grade: 3, vol: 'up' as 'up' | 'down', color: '#7CC8FA', count: 83 },
    { key: 'pep4', name: '人教版PEP四年级上册', short: 'PEP四上', desc: 'PEP教材·三年级起点', edition: 'pep' as TextbookEditionKey, grade: 4, vol: 'up' as 'up' | 'down', color: '#7CC8FA', count: 72 },
    { key: 'pep5', name: '人教版PEP五年级上册', short: 'PEP五上', desc: 'PEP教材·三年级起点', edition: 'pep' as TextbookEditionKey, grade: 5, vol: 'up' as 'up' | 'down', color: '#7CC8FA', count: 84 },
    { key: 'pep6', name: '人教版PEP六年级上册', short: 'PEP六上', desc: 'PEP教材·三年级起点', edition: 'pep' as TextbookEditionKey, grade: 6, vol: 'up' as 'up' | 'down', color: '#7CC8FA', count: 94 },
    { key: 'pep1b', name: '人教版PEP一年级下册', short: 'PEP一下', desc: '启蒙衔接词池', edition: 'pep' as TextbookEditionKey, grade: 1, vol: 'down' as 'up' | 'down', color: '#7CC8FA', count: 93 },
    { key: 'pep2b', name: '人教版PEP二年级下册', short: 'PEP二下', desc: '启蒙衔接词池', edition: 'pep' as TextbookEditionKey, grade: 2, vol: 'down' as 'up' | 'down', color: '#7CC8FA', count: 79 },
    { key: 'pep3b', name: '人教版PEP三年级下册', short: 'PEP三下', desc: 'PEP教材·三年级起点', edition: 'pep' as TextbookEditionKey, grade: 3, vol: 'down' as 'up' | 'down', color: '#7CC8FA', count: 73 },
    { key: 'pep4b', name: '人教版PEP四年级下册', short: 'PEP四下', desc: 'PEP教材·三年级起点', edition: 'pep' as TextbookEditionKey, grade: 4, vol: 'down' as 'up' | 'down', color: '#7CC8FA', count: 81 },
    { key: 'pep5b', name: '人教版PEP五年级下册', short: 'PEP五下', desc: 'PEP教材·三年级起点', edition: 'pep' as TextbookEditionKey, grade: 5, vol: 'down' as 'up' | 'down', color: '#7CC8FA', count: 76 },
    { key: 'pep6b', name: '人教版PEP六年级下册', short: 'PEP六下', desc: 'PEP教材·三年级起点', edition: 'pep' as TextbookEditionKey, grade: 6, vol: 'down' as 'up' | 'down', color: '#7CC8FA', count: 63 },
    { key: 'sh1', name: '沪教版一年级上册', short: '沪教一上', desc: '2024新版·五四制·10单元', edition: 'sh' as TextbookEditionKey, grade: 1, vol: 'up' as 'up' | 'down', color: '#C79BF2', count: 59 },
    { key: 'sh2', name: '沪教版二年级上册', short: '沪教二上', desc: '2024新版·五四制·10单元', edition: 'sh' as TextbookEditionKey, grade: 2, vol: 'up' as 'up' | 'down', color: '#C79BF2', count: 41 },
    { key: 'sh3', name: '沪教版三年级上册', short: '沪教三上', desc: '2024新版·五四制·10单元', edition: 'sh' as TextbookEditionKey, grade: 3, vol: 'up' as 'up' | 'down', color: '#C79BF2', count: 129 },
    { key: 'sh4', name: '沪教版四年级上册', short: '沪教四上', desc: '2024新版·五四制·10单元', edition: 'sh' as TextbookEditionKey, grade: 4, vol: 'up' as 'up' | 'down', color: '#C79BF2', count: 99 },
    { key: 'sh5', name: '沪教版五年级上册', short: '沪教五上', desc: '2024新版·五四制·10单元', edition: 'sh' as TextbookEditionKey, grade: 5, vol: 'up' as 'up' | 'down', color: '#C79BF2', count: 102 },
    { key: 'sh1b', name: '沪教版一年级下册', short: '沪教一下', desc: '2024新版·五四制·10单元', edition: 'sh' as TextbookEditionKey, grade: 1, vol: 'down' as 'up' | 'down', color: '#C79BF2', count: 61 },
    { key: 'sh2b', name: '沪教版二年级下册', short: '沪教二下', desc: '2024新版·五四制·10单元', edition: 'sh' as TextbookEditionKey, grade: 2, vol: 'down' as 'up' | 'down', color: '#C79BF2', count: 40 },
    { key: 'sh3b', name: '沪教版三年级下册', short: '沪教三下', desc: '旧版保留·新版词表待出版核对', edition: 'sh' as TextbookEditionKey, grade: 3, vol: 'down' as 'up' | 'down', color: '#C79BF2', count: 64 },
    { key: 'sh4b', name: '沪教版四年级下册', short: '沪教四下', desc: '旧版保留·新版词表待出版核对', edition: 'sh' as TextbookEditionKey, grade: 4, vol: 'down' as 'up' | 'down', color: '#C79BF2', count: 108 },
    { key: 'sh5b', name: '沪教版五年级下册', short: '沪教五下', desc: '旧版保留·新版词表待出版核对', edition: 'sh' as TextbookEditionKey, grade: 5, vol: 'down' as 'up' | 'down', color: '#C79BF2', count: 164 },
]

export interface TextbookEdition {
  key: TextbookEditionKey
  name: string       // 版本名，如「外研版」
  desc: string       // 版本副注
  color: string
  maxGrade: number   // 版本年级上限（沪教 5 / PEP·外研 6）
  banks: Record<number, { up: TextbookKey; down: TextbookKey }>  // 年级 → 上/下册档位 key
}

// 三级筛选元数据（版本 → 年级 → 上下册），与小程序端「更多词库」弹窗同构
export const TEXTBOOK_EDITIONS: TextbookEdition[] = [
    {
      key: 'wy', name: '外研版', desc: '外研社一年级起点系列教材', color: '#7EE0A8', maxGrade: 6,
      banks: {
      1: { up: 'wy1', down: 'wy1b' },
      2: { up: 'wy2', down: 'wy2b' },
      3: { up: 'wy3', down: 'wy3b' },
      4: { up: 'wy4', down: 'wy4b' },
      5: { up: 'wy5', down: 'wy5b' },
      6: { up: 'wy6', down: 'wy6b' }
      },
    },
    {
      key: 'pep', name: '人教PEP', desc: '人民教育出版社·三年级起点', color: '#7CC8FA', maxGrade: 6,
      banks: {
      1: { up: 'pep1', down: 'pep1b' },
      2: { up: 'pep2', down: 'pep2b' },
      3: { up: 'pep3', down: 'pep3b' },
      4: { up: 'pep4', down: 'pep4b' },
      5: { up: 'pep5', down: 'pep5b' },
      6: { up: 'pep6', down: 'pep6b' }
      },
    },
    {
      key: 'sh', name: '沪教版', desc: '上海教育出版社·五四制', color: '#C79BF2', maxGrade: 5,
      banks: {
      1: { up: 'sh1', down: 'sh1b' },
      2: { up: 'sh2', down: 'sh2b' },
      3: { up: 'sh3', down: 'sh3b' },
      4: { up: 'sh4', down: 'sh4b' },
      5: { up: 'sh5', down: 'sh5b' }
      },
    },
]

/** 由档位 key 反查元信息（防御式: 未知 key 返回 null） */
export function findTextbookMeta(key: string): TextbookBankMeta | null {
  return TEXTBOOK_META.find((m) => m.key === key) || null
}

export const WORD_BANK_STATS = {
  basic: 1274,
  exam: 679,
  textbook: 2750,
  textbookBanks: 34,
  total: 4703,
}
