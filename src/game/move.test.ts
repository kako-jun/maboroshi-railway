import { describe, expect, it } from 'vitest'
import { applyMoveResult, plannedPath } from './move'
import { createInitialState, type GameState } from '../types/GameState'
import type { Tile } from '../types/Tile'

function makeState(
  tileCount = 5,
  tileIndex = 0,
  direction: 1 | -1 = 1,
  lapsCompleted = 0,
): GameState {
  const tiles: Tile[] = Array.from({ length: tileCount }, (_, i) => ({
    index: i,
    kind: 'station',
    name: `tile-${i}`,
    x: 0,
    y: 0,
  }))
  const state = createInitialState(tiles, {}, tileCount - 1)
  state.player.tileIndex = tileIndex
  state.player.direction = direction
  state.player.lapsCompleted = lapsCompleted
  return state
}

describe('plannedPath', () => {
  it('steps=0 では空配列を返し、state を変更しない', () => {
    const state = makeState(5, 2, -1)
    expect(plannedPath(state, 0)).toEqual([])
    expect(state.player.tileIndex).toBe(2)
    expect(state.player.direction).toBe(-1)
  })

  it('端に届かない通常移動では方向そのままに進む', () => {
    expect(plannedPath(makeState(5, 1, 1), 2)).toEqual([2, 3])
    expect(plannedPath(makeState(5, 3, -1), 2)).toEqual([2, 1])
  })

  it('端にちょうど到着する移動では反射しない（到着のみ）', () => {
    expect(plannedPath(makeState(5, 2, 1), 2)).toEqual([3, 4])
    expect(plannedPath(makeState(5, 2, -1), 2)).toEqual([1, 0])
  })

  it('末尾 (last) を踏むと反射して戻る', () => {
    expect(plannedPath(makeState(5, 3, 1), 3)).toEqual([4, 3, 2])
  })

  it('先頭 (0) を踏むと反射して戻る', () => {
    expect(plannedPath(makeState(5, 1, -1), 3)).toEqual([0, 1, 2])
  })

  it('端駅スタートで外向きの場合は即反射する', () => {
    expect(plannedPath(makeState(5, 4, 1), 2)).toEqual([3, 2])
    expect(plannedPath(makeState(5, 0, -1), 2)).toEqual([1, 2])
  })

  it('端駅スタートで内向きの場合はそのまま進む', () => {
    expect(plannedPath(makeState(5, 4, -1), 2)).toEqual([3, 2])
    expect(plannedPath(makeState(5, 0, 1), 2)).toEqual([1, 2])
  })

  it('1 歩だけの境界: 端の 1 つ手前から端へ / 端から内側へ', () => {
    expect(plannedPath(makeState(5, 3, 1), 1)).toEqual([4])
    expect(plannedPath(makeState(5, 1, -1), 1)).toEqual([0])
    expect(plannedPath(makeState(5, 4, 1), 1)).toEqual([3])
    expect(plannedPath(makeState(5, 0, -1), 1)).toEqual([1])
  })

  it('長い移動では両端で複数回反射し、全マスが範囲内に収まる', () => {
    const path = plannedPath(makeState(5, 0, 1), 9)
    expect(path).toEqual([1, 2, 3, 4, 3, 2, 1, 0, 1])
    expect(path.every((idx) => idx >= 0 && idx <= 4)).toBe(true)
  })

  it('最小の 2 マス路線でも反射を繰り返す', () => {
    expect(plannedPath(makeState(2, 0, 1), 4)).toEqual([1, 0, 1, 0])
    expect(plannedPath(makeState(2, 1, 1), 3)).toEqual([0, 1, 0])
    expect(plannedPath(makeState(2, 0, -1), 3)).toEqual([1, 0, 1])
  })

  it('任意の開始位置・歩数でも長さは steps と一致し範囲外に出ない', () => {
    for (const tileCount of [2, 3, 5, 17]) {
      for (let start = 0; start < tileCount; start++) {
        for (const direction of [1, -1] as const) {
          for (const steps of [1, 2, 7, 20]) {
            const path = plannedPath(makeState(tileCount, start, direction), steps)
            expect(path).toHaveLength(steps)
            expect(path.every((idx) => idx >= 0 && idx < tileCount)).toBe(true)
          }
        }
      }
    }
  })
})

describe('applyMoveResult', () => {
  it('空の path では何も変更せず lapped=false', () => {
    const state = makeState(5, 2, -1, 3)
    expect(applyMoveResult(state, [])).toEqual({ lapped: false })
    expect(state.player.tileIndex).toBe(2)
    expect(state.player.direction).toBe(-1)
    expect(state.player.lapsCompleted).toBe(3)
  })

  it('内部の移動では lap せず、終端と最終方向を反映する', () => {
    const state = makeState(5, 1, 1, 2)
    expect(applyMoveResult(state, [2, 3])).toEqual({ lapped: false })
    expect(state.player.tileIndex).toBe(3)
    expect(state.player.direction).toBe(1)
    expect(state.player.lapsCompleted).toBe(2)
  })

  it('逆向きの移動では path の初手で direction が上書きされる', () => {
    const state = makeState(5, 3, 1)
    expect(applyMoveResult(state, [2, 1])).toEqual({ lapped: false })
    expect(state.player.tileIndex).toBe(1)
    expect(state.player.direction).toBe(-1)
  })

  it('端にちょうど到着しただけでは lap しない（踏んで反射が条件）', () => {
    const atLast = makeState(5, 3, 1, 1)
    expect(applyMoveResult(atLast, [4])).toEqual({ lapped: false })
    expect(atLast.player.tileIndex).toBe(4)
    expect(atLast.player.direction).toBe(1)
    expect(atLast.player.lapsCompleted).toBe(1)

    const atFirst = makeState(5, 1, -1, 1)
    expect(applyMoveResult(atFirst, [0])).toEqual({ lapped: false })
    expect(atFirst.player.tileIndex).toBe(0)
    expect(atFirst.player.direction).toBe(-1)
    expect(atFirst.player.lapsCompleted).toBe(1)
  })

  it('末尾を踏んで反射すると lap し、lapsCompleted が 1 増える', () => {
    const state = makeState(5, 3, 1, 0)
    expect(applyMoveResult(state, [4, 3])).toEqual({ lapped: true })
    expect(state.player.tileIndex).toBe(3)
    expect(state.player.direction).toBe(-1)
    expect(state.player.lapsCompleted).toBe(1)
  })

  it('先頭を踏んで反射すると lap する', () => {
    const state = makeState(5, 1, -1, 0)
    expect(applyMoveResult(state, [0, 1])).toEqual({ lapped: true })
    expect(state.player.tileIndex).toBe(1)
    expect(state.player.direction).toBe(1)
    expect(state.player.lapsCompleted).toBe(1)
  })

  it('端駅スタートで内側へ 1 歩出る場合も lap として数える（即反射）', () => {
    const fromLast = makeState(5, 4, 1, 5)
    expect(applyMoveResult(fromLast, [3])).toEqual({ lapped: true })
    expect(fromLast.player.direction).toBe(-1)
    expect(fromLast.player.lapsCompleted).toBe(6)

    const fromFirst = makeState(5, 0, -1, 5)
    expect(applyMoveResult(fromFirst, [1])).toEqual({ lapped: true })
    expect(fromFirst.player.direction).toBe(1)
    expect(fromFirst.player.lapsCompleted).toBe(6)
  })

  it('端駅スタートで direction が既に内向きの場合は反射していないので lap しない', () => {
    const fromLast = makeState(5, 4, -1, 5)
    expect(applyMoveResult(fromLast, [3])).toEqual({ lapped: false })
    expect(fromLast.player.direction).toBe(-1)
    expect(fromLast.player.lapsCompleted).toBe(5)

    const fromLastMulti = makeState(5, 4, -1, 5)
    expect(applyMoveResult(fromLastMulti, [3, 2])).toEqual({ lapped: false })
    expect(fromLastMulti.player.direction).toBe(-1)
    expect(fromLastMulti.player.lapsCompleted).toBe(5)

    const fromFirst = makeState(5, 0, 1, 5)
    expect(applyMoveResult(fromFirst, [1])).toEqual({ lapped: false })
    expect(fromFirst.player.direction).toBe(1)
    expect(fromFirst.player.lapsCompleted).toBe(5)

    const fromFirstMulti = makeState(5, 0, 1, 5)
    expect(applyMoveResult(fromFirstMulti, [1, 2])).toEqual({ lapped: false })
    expect(fromFirstMulti.player.direction).toBe(1)
    expect(fromFirstMulti.player.lapsCompleted).toBe(5)
  })

  it('plannedPath と組み合わせ: 端駅スタート内向きは lap なし / 外向き即反射は lap あり', () => {
    const inwardFromLast = makeState(5, 4, -1, 0)
    expect(applyMoveResult(inwardFromLast, plannedPath(inwardFromLast, 2))).toEqual({
      lapped: false,
    })
    expect(inwardFromLast.player.tileIndex).toBe(2)
    expect(inwardFromLast.player.direction).toBe(-1)
    expect(inwardFromLast.player.lapsCompleted).toBe(0)

    const inwardFromFirst = makeState(5, 0, 1, 0)
    expect(applyMoveResult(inwardFromFirst, plannedPath(inwardFromFirst, 2))).toEqual({
      lapped: false,
    })
    expect(inwardFromFirst.player.tileIndex).toBe(2)
    expect(inwardFromFirst.player.direction).toBe(1)
    expect(inwardFromFirst.player.lapsCompleted).toBe(0)

    const outwardFromFirst = makeState(5, 0, -1, 0)
    expect(applyMoveResult(outwardFromFirst, plannedPath(outwardFromFirst, 1))).toEqual({
      lapped: true,
    })
    expect(outwardFromFirst.player.tileIndex).toBe(1)
    expect(outwardFromFirst.player.direction).toBe(1)
  })

  it('端駅に留まる path（長さ 1・同マス）では lap せず direction も保つ', () => {
    const atLast = makeState(5, 4, -1, 2)
    expect(applyMoveResult(atLast, [4])).toEqual({ lapped: false })
    expect(atLast.player.direction).toBe(-1)
    expect(atLast.player.lapsCompleted).toBe(2)

    const atFirst = makeState(5, 0, 1, 2)
    expect(applyMoveResult(atFirst, [0])).toEqual({ lapped: false })
    expect(atFirst.player.direction).toBe(1)
    expect(atFirst.player.lapsCompleted).toBe(2)
  })

  it('内部マスに留まる path（長さ 1・同マス）では direction を保つ', () => {
    const state = makeState(5, 2, -1)
    expect(applyMoveResult(state, [2])).toEqual({ lapped: false })
    expect(state.player.tileIndex).toBe(2)
    expect(state.player.direction).toBe(-1)
  })

  it('1 回の移動で両端を反射しても lapsCompleted は 1 だけ増える', () => {
    const state = makeState(5, 1, -1, 2)
    expect(applyMoveResult(state, [0, 1, 2, 3, 4, 3])).toEqual({ lapped: true })
    expect(state.player.lapsCompleted).toBe(3)
    expect(state.player.tileIndex).toBe(3)
    expect(state.player.direction).toBe(-1)
  })

  it('全区間往復の path でも lap 加算は 1 回まで', () => {
    const state = makeState(5, 0, -1, 0)
    const path = plannedPath(state, 9)
    expect(applyMoveResult(state, path)).toEqual({ lapped: true })
    expect(state.player.lapsCompleted).toBe(1)
    expect(state.player.tileIndex).toBe(1)
    expect(state.player.direction).toBe(1)
  })

  it('同マス区間（増減なし）では direction が反転しない', () => {
    const state = makeState(5, 1, 1)
    expect(applyMoveResult(state, [2, 2, 3])).toEqual({ lapped: false })
    expect(state.player.direction).toBe(1)
    expect(state.player.tileIndex).toBe(3)
  })

  it('plannedPath と組み合わせ: 端到着のみは lap なし / 端スタート即反射は lap あり', () => {
    const arriving = makeState(5, 2, 1, 0)
    expect(applyMoveResult(arriving, plannedPath(arriving, 2))).toEqual({ lapped: false })
    expect(arriving.player.tileIndex).toBe(4)

    const departing = makeState(5, 4, 1, 0)
    expect(applyMoveResult(departing, plannedPath(departing, 1))).toEqual({ lapped: true })
    expect(departing.player.tileIndex).toBe(3)
    expect(departing.player.direction).toBe(-1)
  })

  it('2 マス路線: 毎歩反射しても lap 加算は 1 回', () => {
    const state = makeState(2, 0, 1, 0)
    expect(applyMoveResult(state, [1, 0, 1])).toEqual({ lapped: true })
    expect(state.player.lapsCompleted).toBe(1)
    expect(state.player.tileIndex).toBe(1)
    expect(state.player.direction).toBe(1)
  })
})
