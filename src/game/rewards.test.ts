import assert from 'node:assert/strict'
import { test } from 'node:test'
import { buyItem, canWatchHintVideo, catalog, defaultWardrobe, equipItem, hintVideoPauseMs, nextReward, starCoins } from './rewards.ts'

test('the catalog has two slots, a free item in each and seven paid items at the planned prices', () => {
  assert.deepEqual([...new Set(catalog.map(({ slot }) => slot))], ['parcel', 'board'])
  for (const slot of ['parcel', 'board']) assert.equal(catalog.filter((item) => item.slot === slot && item.price === 0).length, 1)
  assert.deepEqual(catalog.filter(({ price }) => price > 0).map(({ price }) => price).sort((a, b) => a - b), [50, 100, 150, 200, 300, 400, 500])
  assert.equal(new Set(catalog.map(({ id }) => id)).size, catalog.length)
})

test('the next reward is the cheapest item the player does not own, across both slots', () => {
  assert.equal(nextReward([])?.price, 50)
  assert.equal(nextReward(['parcel-2'])?.price, 100)
  assert.equal(nextReward(['board-2'])?.id, 'parcel-2')
  assert.equal(nextReward(catalog.map(({ id }) => id)), undefined)
})

test('a purchase needs enough coins, is made once and leaves a balance of zero at the least', () => {
  assert.equal(buyItem(49, [], 'parcel-2'), undefined)
  assert.deepEqual(buyItem(50, [], 'parcel-2'), { coins: 0, owned: ['parcel-2'] })
  assert.equal(buyItem(500, ['parcel-2'], 'parcel-2'), undefined)
  assert.equal(buyItem(500, [], 'parcel-1'), undefined)
  assert.equal(buyItem(500, [], 'missing'), undefined)
})

test('only an owned item can be used', () => {
  assert.equal(equipItem(defaultWardrobe, 'parcel-3'), undefined)
  assert.equal(equipItem({ ...defaultWardrobe, owned: ['parcel-3'] }, 'parcel-3')?.equipped.parcel, 'parcel-3')
  assert.equal(equipItem({ ...defaultWardrobe, owned: ['parcel-3'] }, 'board-1')?.equipped.board, 'board-1')
})

test('stars pay 5 coins each, only for the ones not paid before', () => {
  assert.equal(starCoins(0, 3), 15)
  assert.equal(starCoins(2, 3), 5)
  assert.equal(starCoins(3, 1), 0)
})

test('the hint video waits a minute after the last one, with the time given from outside', () => {
  assert.equal(canWatchHintVideo(undefined, 0), true)
  assert.equal(canWatchHintVideo(1000, 1000 + hintVideoPauseMs - 1), false)
  assert.equal(canWatchHintVideo(1000, 1000 + hintVideoPauseMs), true)
})
