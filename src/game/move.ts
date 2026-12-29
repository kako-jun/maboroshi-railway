import type { GameState } from '../types/GameState'

export function plannedPath(state: GameState, steps: number): number[] {
  const path: number[] = []
  let idx = state.player.tileIndex
  let dir = state.player.direction
  const last = state.tiles.length - 1
  for (let i = 0; i < steps; i++) {
    if (idx + dir < 0 || idx + dir > last) {
      dir = (-dir) as 1 | -1
    }
    idx += dir
    path.push(idx)
  }
  return path
}

export interface MoveResult {
  lapped: boolean
}

/**
 * lap = 「端駅 (0 か last) を踏んで反射した」回数。
 * 周回ボーナスはこの瞬間にのみ加算する (毎ターン加算ではない)。
 * 端駅スタートで即反射した場合も lap として数える。
 * 端駅スタートで direction が既に内向きの場合は反射していないので lap しない。
 */
export function applyMoveResult(state: GameState, path: number[]): MoveResult {
  if (path.length === 0) return { lapped: false }
  const last = state.tiles.length - 1
  const startIdx = state.player.tileIndex
  const startDir: 1 | -1 = state.player.direction
  let dir: 1 | -1 = startDir
  let lapped = false

  if (path[0] > startIdx) dir = 1
  else if (path[0] < startIdx) dir = -1

  // 端駅スタートの lap は「外向きで即反射した場合」のみ。
  // direction が既に内向きなら反射していないので lap しない。
  if (startIdx === last && path[0] < startIdx && startDir === 1) lapped = true
  if (startIdx === 0 && path[0] > startIdx && startDir === -1) lapped = true

  for (let i = 0; i + 1 < path.length; i++) {
    if (path[i + 1] < path[i]) {
      if (path[i] === last) lapped = true
      dir = -1
    } else if (path[i + 1] > path[i]) {
      if (path[i] === 0) lapped = true
      dir = 1
    }
  }
  const end = path[path.length - 1]
  if (lapped) state.player.lapsCompleted += 1
  state.player.tileIndex = end
  state.player.direction = dir
  return { lapped }
}
