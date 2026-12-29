import { afterEach, describe, expect, it, vi } from 'vitest'
import { rollDice } from './dice'

describe('rollDice', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('Math.random()=0 のとき最小値 1 を返す', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0)
    expect(rollDice()).toBe(1)
  })

  it('Math.random() が 1 未満の最大値のとき最大値 6 を返す', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.999999999)
    expect(rollDice()).toBe(6)
  })

  it('区間境界: 1/6 の直前は 1、ちょうど 1/6 は 2', () => {
    const random = vi.spyOn(Math, 'random')
    random.mockReturnValue(1 / 6 - Number.EPSILON)
    expect(rollDice()).toBe(1)
    random.mockReturnValue(1 / 6)
    expect(rollDice()).toBe(2)
  })

  it('区間境界: 5/6 の直前は 5、ちょうど 5/6 は 6', () => {
    const random = vi.spyOn(Math, 'random')
    random.mockReturnValue(5 / 6 - Number.EPSILON)
    expect(rollDice()).toBe(5)
    random.mockReturnValue(5 / 6)
    expect(rollDice()).toBe(6)
  })

  it('実乱数でも常に 1〜6 の整数に収まる', () => {
    for (let i = 0; i < 200; i++) {
      const value = rollDice()
      expect(Number.isInteger(value)).toBe(true)
      expect(value).toBeGreaterThanOrEqual(1)
      expect(value).toBeLessThanOrEqual(6)
    }
  })
})
