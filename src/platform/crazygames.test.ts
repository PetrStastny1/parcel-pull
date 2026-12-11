import { deepStrictEqual, equal, throws } from 'node:assert/strict'
import { test } from 'node:test'
import { setImmediate } from 'node:timers/promises'
import { createCrazyGamesPlatform } from './crazygames.ts'
import type { CrazyGamesSdk } from './crazygames.ts'

const ignoreStart = () => undefined

function fakeSdk(requestAd: CrazyGamesSdk['ad']['requestAd'], signals: string[] = []): CrazyGamesSdk {
  return {
    init: async () => undefined,
    environment: 'local',
    ad: { requestAd },
    data: { getItem: () => null, setItem: () => undefined, removeItem: () => undefined },
    game: {
      loadingStart: () => { signals.push('loadingStart') },
      loadingStop: () => { signals.push('loadingStop') },
      gameplayStart: () => { signals.push('gameplayStart') },
      gameplayStop: () => { signals.push('gameplayStop') },
      settings: { muteAudio: false },
      addSettingsChangeListener: () => undefined,
    },
  }
}

test('CrazyGames forwards lifecycle signals but never requests ads in Basic Launch', async () => {
  const signals: string[] = []
  const platform = createCrazyGamesPlatform(fakeSdk(async () => { signals.push('ad') }, signals), true)

  platform.loadingStart()
  platform.loadingStop()
  platform.gameplayStart()
  platform.gameplayStop()
  for (const kind of ['interstitial', 'rewarded'] as const) {
    equal(platform.supportsAd(kind), false)
    equal(await platform.requestAd(kind, ignoreStart), 'unavailable')
  }
  deepStrictEqual(signals, ['loadingStart', 'loadingStop', 'gameplayStart', 'gameplayStop'])
})

test('CrazyGames reports the first terminal callback for each mapped ad placement', async () => {
  const placements: string[] = []
  const platform = createCrazyGamesPlatform(fakeSdk(async (kind, callbacks) => {
    placements.push(kind)
    if (kind === 'midgame') {
      callbacks.adStarted()
      callbacks.adFinished()
      callbacks.adError({ code: 'other' })
    } else {
      callbacks.adError({ code: 'cancelled' })
      callbacks.adFinished()
    }
  }), false)

  equal(platform.supportsAd('interstitial'), true)
  equal(platform.supportsAd('rewarded'), true)
  equal(await platform.requestAd('interstitial', ignoreStart), 'completed')
  equal(await platform.requestAd('rewarded', ignoreStart), 'cancelled')
  deepStrictEqual(placements, ['midgame', 'rewarded'])
})

test('CrazyGames waits for ad completion after the rewarded request is accepted', async () => {
  const finishedCallbacks: (() => void)[] = []
  const platform = createCrazyGamesPlatform(fakeSdk(async (_kind, { adStarted, adFinished }) => {
    adStarted()
    finishedCallbacks.push(adFinished)
  }), false)
  const outcomes: string[] = []
  const result = platform.requestAd('rewarded', ignoreStart).then((outcome) => { outcomes.push(outcome) })

  await setImmediate()
  deepStrictEqual(outcomes, [])
  finishedCallbacks[0]()
  await result
  deepStrictEqual(outcomes, ['completed'])
})

test('CrazyGames distinguishes SDK unavailability, cancellation, and technical failures', async () => {
  const errors = [
    [{ code: 'adsDisabled' }, 'unavailable'],
    [{ code: 'unfilled' }, 'unavailable'],
    [{ code: 'adblock' }, 'unavailable'],
    [{ code: 'adCooldown' }, 'unavailable'],
    [{ code: 'other' }, 'error'],
    [new DOMException('Aborted', 'AbortError'), 'cancelled'],
    [new Error('SDK request failed'), 'error'],
  ] as const

  for (const [cause, result] of errors) {
    const callback = createCrazyGamesPlatform(fakeSdk(async (_kind, { adError }) => adError(cause)), false)
    const rejected = createCrazyGamesPlatform(fakeSdk(async () => { throw cause }), false)
    const thrown = createCrazyGamesPlatform(fakeSdk(() => { throw cause }), false)
    equal(await callback.requestAd('rewarded', ignoreStart), result)
    equal(await rejected.requestAd('rewarded', ignoreStart), result)
    equal(await thrown.requestAd('rewarded', ignoreStart), result)
  }
})

test('CrazyGames reports the initial portal mute setting and subsequent changes', () => {
  const sdk = fakeSdk(async () => undefined)
  const listeners: ((settings: { muteAudio: boolean }) => void)[] = []
  const platform = createCrazyGamesPlatform({
    ...sdk,
    game: {
      ...sdk.game,
      settings: { muteAudio: true },
      addSettingsChangeListener: (listener) => { listeners.push(listener) },
    },
  }, false)
  const muted: boolean[] = []

  platform.watchMuted?.((value) => { muted.push(value) })
  equal(listeners.length, 1)
  listeners[0]({ muteAudio: false })
  listeners[0]({ muteAudio: true })
  deepStrictEqual(muted, [true, false, true])
})

test('CrazyGames reports whole campaign percentages when supported by the SDK', () => {
  const sdk = fakeSdk(async () => undefined)
  const percentages: number[] = []
  const platform = createCrazyGamesPlatform({
    ...sdk,
    game: {
      ...sdk.game,
      reportGameCompletedPercentage: (percentage) => {
        if (!Number.isInteger(percentage)) throw new TypeError('Expected an integer completion percentage')
        percentages.push(percentage)
      },
    },
  }, false)

  platform.recordCompletion?.(2.5)
  platform.recordCompletion?.(97.5)
  platform.recordCompletion?.(100)
  createCrazyGamesPlatform(sdk, false).recordCompletion?.(100)
  deepStrictEqual(percentages, [2, 97, 100])
})

test('CrazyGames keeps saves in the data module, or leaves them to localStorage while the module is disabled', () => {
  const sdk = fakeSdk(async () => undefined)
  equal(createCrazyGamesPlatform(sdk, false).store, sdk.data)

  const disabled = { code: 'dataModuleDisabled' }
  const withoutModule = { ...sdk, data: { ...sdk.data, getItem: () => { throw disabled } } }
  equal(createCrazyGamesPlatform(withoutModule, false).store, undefined)

  const broken = { ...sdk, data: { ...sdk.data, getItem: () => { throw new Error('other') } } }
  throws(() => createCrazyGamesPlatform(broken, false), /other/)
})

test('CrazyGames says when an ad begins and stays quiet about one that never does', async () => {
  const signals: string[] = []
  const begin = () => { signals.push('started') }
  const playing = createCrazyGamesPlatform(fakeSdk(async (_kind, { adStarted, adFinished }) => {
    signals.push('requested')
    adStarted()
    adFinished()
  }), false)
  for (const kind of ['interstitial', 'rewarded'] as const) await playing.requestAd(kind, begin)
  deepStrictEqual(signals, ['requested', 'started', 'requested', 'started'])

  const unfilled = createCrazyGamesPlatform(fakeSdk(async (_kind, { adError }) => adError({ code: 'unfilled' })), false)
  equal(await unfilled.requestAd('interstitial', begin), 'unavailable')
  equal(signals.length, 4)
})
