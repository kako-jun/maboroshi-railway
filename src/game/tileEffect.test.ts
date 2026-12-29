import { describe, expect, it } from 'vitest'
import { applyLapBonus, applyTileEffect } from './tileEffect'
import { CARD_DEFS } from '../types/Card'
import { createInitialState, type GameState } from '../types/GameState'
import type { Property, Tile, TileKind } from '../types/Tile'

function makeState(kind: TileKind, value?: number, money = 1000): GameState {
  const tiles: Tile[] = [{ index: 0, kind, name: 'tile-0', x: 0, y: 0, value }]
  const state = createInitialState(tiles, {}, 0)
  state.player.money = money
  return state
}

describe('applyTileEffect', () => {
  it('plus マス: value の金額が加算される', () => {
    const state = makeState('plus', 250)
    const result = applyTileEffect(state)
    expect(state.player.money).toBe(1250)
    expect(result.reachedDestination).toBe(false)
  })

  it('plus マス: value が無いとき既定値 +100', () => {
    const state = makeState('plus', undefined)
    applyTileEffect(state)
    expect(state.player.money).toBe(1100)
  })

  it('minus マス: value（負数）が加算され所持金が減る', () => {
    const state = makeState('minus', -180)
    applyTileEffect(state)
    expect(state.player.money).toBe(820)
  })

  it('minus マス: value が無いとき既定値 -100', () => {
    const state = makeState('minus', undefined)
    applyTileEffect(state)
    expect(state.player.money).toBe(900)
  })

  it('station マス: 所持金は変わらない', () => {
    const state = makeState('station')
    const result = applyTileEffect(state)
    expect(state.player.money).toBe(1000)
    expect(result.reachedDestination).toBe(false)
  })

  it('destination マス: +3000 され reachedDestination=true', () => {
    const state = makeState('destination')
    const result = applyTileEffect(state)
    expect(state.player.money).toBe(4000)
    expect(result.reachedDestination).toBe(true)
  })

  it('card マス: 手札が 1 枚増え、定義済みカードのいずれかになる', () => {
    const state = makeState('card')
    applyTileEffect(state)
    expect(state.player.hand).toHaveLength(1)
    expect(Object.keys(CARD_DEFS)).toContain(state.player.hand[0])
    expect(state.player.money).toBe(1000)
  })
})

describe('applyLapBonus', () => {
  function makeLapState(owned: string[], yieldsById: Record<string, number>): GameState {
    const properties: Record<string, Property> = {}
    for (const [id, yieldPerLap] of Object.entries(yieldsById)) {
      properties[id] = { id, name: id, stationName: 's', tileIndex: 0, price: 0, yieldPerLap }
    }
    const tiles: Tile[] = [{ index: 0, kind: 'station', name: 'tile-0', x: 0, y: 0 }]
    const state = createInitialState(tiles, properties, 0)
    state.player.ownedPropertyIds = owned
    state.player.money = 1000
    return state
  }

  it('所有物件が無いとき null で所持金は変わらない', () => {
    const state = makeLapState([], { p1: 80 })
    expect(applyLapBonus(state)).toBeNull()
    expect(state.player.money).toBe(1000)
  })

  it('所有物件の yieldPerLap 合計が加算される', () => {
    const state = makeLapState(['p1', 'p2'], { p1: 80, p2: 120 })
    expect(applyLapBonus(state)).not.toBeNull()
    expect(state.player.money).toBe(1200)
  })

  it('合計が 0（yield 0 のみ）のとき null で加算されない', () => {
    const state = makeLapState(['p1'], { p1: 0 })
    expect(applyLapBonus(state)).toBeNull()
    expect(state.player.money).toBe(1000)
  })

  it('properties に無い所有 ID は無視される', () => {
    const onlyUnknown = makeLapState(['missing'], { p1: 80 })
    expect(applyLapBonus(onlyUnknown)).toBeNull()
    expect(onlyUnknown.player.money).toBe(1000)

    const mixed = makeLapState(['missing', 'p1'], { p1: 80 })
    expect(applyLapBonus(mixed)).not.toBeNull()
    expect(mixed.player.money).toBe(1080)
  })
})
