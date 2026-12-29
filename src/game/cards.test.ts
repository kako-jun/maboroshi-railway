import { afterEach, describe, expect, it, vi } from 'vitest'
import { useCard } from './cards'
import type { CardId } from '../types/Card'
import { createInitialState, type GameState } from '../types/GameState'
import type { Tile } from '../types/Tile'

function makeState(hand: CardId[] = [], tileCount = 5): GameState {
  const kinds: Tile['kind'][] = ['station', 'plus', 'station', 'plus', 'station']
  const tiles: Tile[] = Array.from({ length: tileCount }, (_, i) => ({
    index: i,
    kind: kinds[i] ?? 'station',
    name: `tile-${i}`,
    x: 0,
    y: 0,
  }))
  const state = createInitialState(tiles, {}, tileCount - 1)
  state.player.hand = [...hand]
  return state
}

describe('useCard', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('持っていないカードは使えず、手札もフラグも変わらない', () => {
    const state = makeState([])
    useCard(state, 'express')
    expect(state.player.hand).toEqual([])
    expect(state.player.pendingExpress).toBe(false)
  })

  it('急行: 手札を 1 枚だけ消費し pendingExpress が立つ（同種 2 枚持ちの境界）', () => {
    const state = makeState(['express', 'express'])
    useCard(state, 'express')
    expect(state.player.hand).toEqual(['express'])
    expect(state.player.pendingExpress).toBe(true)
    expect(state.player.pendingReverse).toBe(false)
  })

  it('逆走: 手札を消費し pendingReverse が立つ', () => {
    const state = makeState(['reverse'])
    useCard(state, 'reverse')
    expect(state.player.hand).toEqual([])
    expect(state.player.pendingReverse).toBe(true)
    expect(state.player.pendingExpress).toBe(false)
  })

  it('徳政令: 所持金がマイナスのとき 0 ちょうどに戻る', () => {
    const state = makeState(['tokuseirei'])
    state.player.money = -500
    useCard(state, 'tokuseirei')
    expect(state.player.money).toBe(0)
    expect(state.player.hand).toEqual([])
  })

  it('徳政令: 所持金が 0 / プラスのとき金額は変わらないがカードは消費される', () => {
    const zero = makeState(['tokuseirei'])
    zero.player.money = 0
    useCard(zero, 'tokuseirei')
    expect(zero.player.money).toBe(0)
    expect(zero.player.hand).toEqual([])

    const positive = makeState(['tokuseirei'])
    positive.player.money = 100
    useCard(positive, 'tokuseirei')
    expect(positive.player.money).toBe(100)
    expect(positive.player.hand).toEqual([])
  })

  it('ワープ: 先頭の駅へ飛ぶと direction は内向き (1) に矯正される', () => {
    const state = makeState(['warp'])
    state.player.direction = -1
    state.player.tileIndex = 2
    vi.spyOn(Math, 'random').mockReturnValue(0)
    useCard(state, 'warp')
    expect(state.player.tileIndex).toBe(0)
    expect(state.player.direction).toBe(1)
    expect(state.player.hand).toEqual([])
  })

  it('ワープ: 末尾の駅へ飛ぶと direction は内向き (-1) に矯正される', () => {
    const state = makeState(['warp'])
    state.player.direction = 1
    state.player.tileIndex = 0
    vi.spyOn(Math, 'random').mockReturnValue(0.999999999)
    useCard(state, 'warp')
    expect(state.player.tileIndex).toBe(4)
    expect(state.player.direction).toBe(-1)
  })

  it('ワープ: 中間の駅へ飛ぶと direction は変わらない', () => {
    const state = makeState(['warp'])
    state.player.direction = -1
    state.player.tileIndex = 0
    // 駅は index 0 / 2 / 4 の 3 件。0.5 * 3 = 1.5 → 2 件目 (index 2)
    vi.spyOn(Math, 'random').mockReturnValue(0.5)
    useCard(state, 'warp')
    expect(state.player.tileIndex).toBe(2)
    expect(state.player.direction).toBe(-1)
  })
})
