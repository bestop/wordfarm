// tests/customPack.test.ts - 自定义词库宽容解析
import { describe, expect, test } from 'bun:test'
import { parsePack } from '../src/game/customPack'

const words = (n: number) =>
  Array.from({ length: n }, (_, i) => ({ en: `word${i}`, zh: `词${i}` }))

describe('parsePack', () => {
  test('标准格式 {name, words}', () => {
    const r = parsePack(JSON.stringify({ name: '我的词库', words: words(10) }))
    expect(r.ok).toBe(true)
    expect(r.name).toBe('我的词库')
    expect(r.words).toHaveLength(10)
    expect(r.words![0]).toMatchObject({ en: 'word0', zh: '词0', phonetic: '', difficulty: 1 })
  })

  test('极简格式：顶层数组', () => {
    const r = parsePack(JSON.stringify(words(8)))
    expect(r.ok).toBe(true)
    expect(r.words).toHaveLength(8)
  })

  test('空内容 / 非 JSON / 格式不对', () => {
    expect(parsePack('').ok).toBe(false)
    expect(parsePack('not json').ok).toBe(false)
    expect(parsePack(JSON.stringify({ foo: 1 })).ok).toBe(false)
    expect(parsePack(JSON.stringify([])).ok).toBe(false)
  })

  test('有效词不足 8 个拒绝', () => {
    expect(parsePack(JSON.stringify(words(7))).ok).toBe(false)
  })

  test('缺字段丢弃、en 去重、difficulty 归一', () => {
    const list = [
      ...words(8),
      { en: 'WORD0', zh: '重复' }, // 大小写去重
      { en: '', zh: '空' },
      { en: 'nozh' },
      { en: 'hard', zh: '难', difficulty: 3 },
      { en: 'weird', zh: '怪', difficulty: 99 },
    ]
    const r = parsePack(JSON.stringify(list))
    expect(r.ok).toBe(true)
    expect(r.words).toHaveLength(10)
    expect(r.words!.find((w) => w.en === 'hard')!.difficulty).toBe(3)
    expect(r.words!.find((w) => w.en === 'weird')!.difficulty).toBe(1)
  })
})
