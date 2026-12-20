import { describe, expect, it } from 'vitest'
import { EXPANDED_BASE, expandDaily, isExpandedId, reminderIdOf } from './schedule'

describe('expandDaily', () => {
  const now = new Date(2026, 11, 20, 12, 0)
  const daily = [
    { id: 1000, hour: 7, minute: 0 },
    { id: 1001, hour: 18, minute: 30 },
  ]

  it('skips times already past today and fills the following days', () => {
    const out = expandDaily(daily, now, 3)
    expect(out.map((n) => [n.id, n.at.getDate(), n.at.getHours()])).toEqual([
      [1001, 20, 18],
      [1000, 21, 7],
      [1001, 21, 18],
      [1000, 22, 7],
      [1001, 22, 18],
    ])
  })

  it('gives every occurrence its own id that maps back to the reminder', () => {
    const out = expandDaily(daily, now, 7)
    const ids = out.map((n) => n.nativeId)
    expect(new Set(ids).size).toBe(ids.length)
    for (const n of out) {
      expect(isExpandedId(n.nativeId)).toBe(true)
      expect(reminderIdOf(n.nativeId)).toBe(n.id)
    }
  })

  it('crosses month ends', () => {
    const out = expandDaily([{ id: 7000, hour: 6, minute: 0 }], new Date(2026, 0, 31, 8, 0), 2)
    expect(out[0]?.at.getMonth()).toBe(1)
    expect(out[0]?.at.getDate()).toBe(1)
  })

  it('leaves ids outside the expanded range alone', () => {
    expect(reminderIdOf(20_003)).toBe(20_003)
    expect(isExpandedId(EXPANDED_BASE - 1)).toBe(false)
  })
})
