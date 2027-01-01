// src/game/zombieSkin.ts - 整局造型每局自动随机（毛绒/玩具各 50%，植物+僵尸整局统一，无手动选择）
//   · rollGameSkin() 在每局开始时只掷一次（含重开）；植物种下与僵尸渲染都读 currentGameSkin()
//   · 文件名沿用 zombieSkin（快照推送无法删文件），语义已扩展为整局造型

export type GameSkin = 'plush' | 'toy'

let resolved: GameSkin | null = null

/** 每局开始掷造型：毛绒/玩具各 50%，本局所有角色统一 */
export function rollGameSkin(): GameSkin {
  resolved = Math.random() < 0.5 ? 'plush' : 'toy'
  return resolved
}

/** 本局造型（未掷过则先掷一次，保证整局稳定） */
export function currentGameSkin(): GameSkin {
  return resolved ?? rollGameSkin()
}
