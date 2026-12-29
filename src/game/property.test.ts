import { describe, expect, it } from 'vitest'
import { canPurchaseHere, purchaseHere } from './property'
import { createInitialState, type GameState } from '../types/GameState'
import type { Property, Tile } from '../types/Tile'

const PRICE = 800

function makeState(money: number, tileIndex = 1, totalDebt = 50000): GameState {
  const tiles: Tile[] = [
    { index: 0, kind: 'station', name: 'no-property', x: 0, y: 0 },
    { index: 1, kind: 'station', name: 'with-property', x: 0, y: 0, propertyId: 'p1' },
  ]
  const properties: Record<string, Property> = {
    p1: { id: 'p1', name: 'prop-1', stationName: 'with-property', tileIndex: 1, price: PRICE, yieldPerLap: 80 },
  }
  const state = createInitialState(tiles, properties, 1)
  state.player.tileIndex = tileIndex
  state.player.money = money
  state.totalDebt = totalDebt
  return state
}

describe('canPurchaseHere', () => {
  it('所持金が価格ちょうどのとき購入できる（境界値）', () => {
    expect(canPurchaseHere(makeState(PRICE))).toBe(true)
  })

  it('所持金が価格より 1 少ないとき購入できない（境界値）', () => {
    expect(canPurchaseHere(makeState(PRICE - 1))).toBe(false)
  })

  it('物件のないマスでは購入できない', () => {
    expect(canPurchaseHere(makeState(PRICE * 10, 0))).toBe(false)
  })

  it('所有済みの物件は再購入できない', () => {
    const state = makeState(PRICE * 10)
    state.player.ownedPropertyIds.push('p1')
    expect(canPurchaseHere(state)).toBe(false)
  })
})

describe('purchaseHere', () => {
  it('価格ちょうどの所持金で購入でき、所持金は 0 になる', () => {
    const state = makeState(PRICE)
    const result = purchaseHere(state)
    expect(result.ok).toBe(true)
    expect(state.player.money).toBe(0)
    expect(state.player.contribution).toBe(PRICE)
    expect(state.player.ownedPropertyIds).toEqual(['p1'])
    expect(state.totalDebt).toBe(50000 - PRICE)
  })

  it('所持金が 1 不足すると失敗し、何も変わらない', () => {
    const state = makeState(PRICE - 1)
    const result = purchaseHere(state)
    expect(result.ok).toBe(false)
    expect(state.player.money).toBe(PRICE - 1)
    expect(state.player.contribution).toBe(0)
    expect(state.player.ownedPropertyIds).toEqual([])
    expect(state.totalDebt).toBe(50000)
  })

  it('物件のないマスでは失敗する', () => {
    const state = makeState(PRICE * 10, 0)
    expect(purchaseHere(state).ok).toBe(false)
    expect(state.player.money).toBe(PRICE * 10)
  })

  it('所有済みの物件は二重に購入できず、二重に課金されない', () => {
    const state = makeState(PRICE * 10)
    state.player.ownedPropertyIds.push('p1')
    expect(purchaseHere(state).ok).toBe(false)
    expect(state.player.money).toBe(PRICE * 10)
    expect(state.player.ownedPropertyIds).toEqual(['p1'])
  })

  it('価格が赤字残を超えても totalDebt は 0 で止まる（負にならない）', () => {
    const state = makeState(PRICE, 1, 300)
    const result = purchaseHere(state)
    expect(result.ok).toBe(true)
    expect(state.totalDebt).toBe(0)
  })
})
