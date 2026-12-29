import { describe, expect, it } from 'vitest'
import {
  guessGoalEmoji,
  guessItemEmoji,
  guessListEmoji,
  toneFor,
} from '../../src/lib/emoji'

describe('guessItemEmoji', () => {
  it('guesses common Thai grocery words', () => {
    expect(guessItemEmoji('นมสด')).toBe('🥛')
    expect(guessItemEmoji('ไข่ไก่')).toBe('🥚')
    expect(guessItemEmoji('ข้าวสาร')).toBe('🍚')
    expect(guessItemEmoji('ทิชชู่')).toBe('🧻')
  })

  it('falls back to a shopping bag', () => {
    expect(guessItemEmoji('ของแปลก')).toBe('🛍️')
    expect(guessItemEmoji('')).toBe('🛍️')
  })
})

describe('guessListEmoji / guessGoalEmoji', () => {
  it('guesses list and goal emoji', () => {
    expect(guessListEmoji('ของกิน')).toBe('🛒')
    expect(guessListEmoji('ของใช้ในบ้าน')).toBe('🧺')
    expect(guessListEmoji('อะไรก็ไม่รู้')).toBe('📝')
    expect(guessGoalEmoji('ออกกำลังกาย')).toBe('🏃')
    expect(guessGoalEmoji('อ่านหนังสือ')).toBe('📚')
    expect(guessGoalEmoji('อะไรก็ไม่รู้')).toBe('🎯')
  })
})

describe('toneFor', () => {
  it('is deterministic and always returns a known tone', () => {
    const tones = ['sage', 'peach', 'butter', 'sky', 'lilac', 'rose']
    const first = toneFor('ของกิน')
    expect(first).toBe(toneFor('ของกิน'))
    expect(tones).toContain(first)
    expect(toneFor('')).toBe('sage')
  })
})
