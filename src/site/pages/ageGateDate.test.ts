import { describe, expect, it } from 'vitest'
import { calculateAge, createBirthDate, getDayOptions } from './ageGateDate.ts'

describe('age gate date helpers', () => {
  it('creates day options for the selected month and leap year', () => {
    expect(getDayOptions(2024, 2)).toHaveLength(29)
    expect(getDayOptions(2023, 2)).toHaveLength(28)
    expect(getDayOptions(2026, 4)).toHaveLength(30)
    expect(getDayOptions(2026, 1)).toHaveLength(31)
  })

  it('rejects impossible birth dates instead of letting Date roll them forward', () => {
    expect(createBirthDate(2026, 2, 31)).toBeNull()
    expect(createBirthDate(2026, 4, 31)).toBeNull()
    expect(createBirthDate(2024, 2, 29)).toEqual(new Date(2024, 1, 29))
  })

  it('calculates age around the birthday boundary', () => {
    const birthday = createBirthDate(2008, 6, 12)
    expect(birthday).not.toBeNull()
    expect(calculateAge(birthday!, new Date(2026, 5, 11))).toBe(17)
    expect(calculateAge(birthday!, new Date(2026, 5, 12))).toBe(18)
  })
})
