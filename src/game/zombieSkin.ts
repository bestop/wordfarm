// src/game/zombieSkin.ts - 僵尸造型每局自动随机（毛绒/玩具各 50%，整局统一，无手动选择）
//   · rollZombieSkin() 在每局开始时调用（含重开）；渲染层只读 currentZombieSkin()
//   · 植物造型另行每株种下时随机（engine._placePlant），与僵尸整局统一不同

export type ResolvedZombieSkin = 'plush' | 'toy'

let resolved: ResolvedZombieSkin | null = null

/** 每局开始掷造型：毛绒/玩具各 50% */
export function rollZombieSkin(): ResolvedZombieSkin {
  resolved = Math.random() < 0.5 ? 'plush' : 'toy'
  return resolved
}

/** 本局造型（未掷过则先掷一次，保证整局稳定） */
export function currentZombieSkin(): ResolvedZombieSkin {
  return resolved ?? rollZombieSkin()
}
