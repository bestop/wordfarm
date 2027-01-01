// src/game/zombieSkin.ts - 僵尸造型每局随机（毛绒/玩具各 50%，整局统一）
//   · 设置三档：random（默认，每局开局掷一次）/ plush / toy（手动锁定）
//   · rollZombieSkin() 在每局开始时调用（含重开）；渲染层只读 currentZombieSkin()
import { loadUserDataCached } from './storage'

export type ResolvedZombieSkin = 'plush' | 'toy'

let resolved: ResolvedZombieSkin | null = null

/** 每局开始掷造型：随机档 50/50，锁定档直接用锁定值 */
export function rollZombieSkin(): ResolvedZombieSkin {
  const setting = loadUserDataCached().zombieSkin
  resolved = setting === 'plush' || setting === 'toy'
    ? setting
    : Math.random() < 0.5 ? 'plush' : 'toy'
  return resolved
}

/** 本局造型（未掷过则先掷一次，保证整局稳定） */
export function currentZombieSkin(): ResolvedZombieSkin {
  return resolved ?? rollZombieSkin()
}
