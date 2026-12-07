import assert from 'node:assert/strict'
import { test } from 'node:test'
import { dailyOffer, isLocalDate, localDate } from './daily.ts'

test('names the local calendar day, also just before and after midnight', () => {
  assert.equal(localDate(new Date(2026, 11, 31, 23, 59, 59)), '2026-12-31')
  assert.equal(localDate(new Date(2027, 0, 1, 0, 0, 1)), '2027-01-01')
  assert.equal(isLocalDate('2028-02-29'), true)
  assert.equal(isLocalDate('2027-02-29'), false)
})

test('offers day 1 to a new player and nothing more on the same day', () => {
  assert.deepEqual(dailyOffer(undefined, '2026-12-07'), { day: 1, claimable: true })
  assert.deepEqual(dailyOffer({ date: '2026-12-07', day: 1 }, '2026-12-07'), { day: 1, claimable: false })
})

test('moves to the next day after midnight, across months and years', () => {
  assert.deepEqual(dailyOffer({ date: '2026-12-07', day: 1 }, '2026-12-08'), { day: 2, claimable: true })
  assert.deepEqual(dailyOffer({ date: '2026-11-30', day: 3 }, '2026-12-01'), { day: 4, claimable: true })
  assert.deepEqual(dailyOffer({ date: '2026-12-31', day: 6 }, '2027-01-01'), { day: 7, claimable: true })
})

test('starts the row again after day 7 and after a missed day', () => {
  assert.deepEqual(dailyOffer({ date: '2026-12-07', day: 7 }, '2026-12-08'), { day: 1, claimable: true })
  assert.deepEqual(dailyOffer({ date: '2026-12-05', day: 5 }, '2026-12-07'), { day: 1, claimable: true })
})

test('treats a claim dated after today, from a clock turned back, as already claimed', () => {
  assert.deepEqual(dailyOffer({ date: '2026-12-09', day: 4 }, '2026-12-07'), { day: 4, claimable: false })
})
