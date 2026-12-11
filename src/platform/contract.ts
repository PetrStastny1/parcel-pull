export type AdKind = 'interstitial' | 'rewarded'
export type AdOutcome = 'completed' | 'cancelled' | 'unavailable' | 'error'

type LevelEvent = { level: number; moves: number }

export type GameEvent = LevelEvent & (
  | { type: 'level_start' | 'level_blocked' | 'level_exit' }
  | { type: 'level_win'; durationMs: number }
  | { type: 'hint_use'; source: 'free' | 'rewarded' | 'coins' }
  | { type: 'ad_request'; placement: AdKind }
  | { type: 'ad_outcome'; placement: AdKind; outcome: AdOutcome }
)

// A synchronous key-value store with the shape of localStorage, such as a portal's save module.
export interface SaveStore {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem(key: string): void
}

export interface Platform {
  supportsAd(kind: AdKind): boolean
  // `onStarted` is called when an ad really begins to play; a request without one never calls it.
  requestAd(kind: AdKind, onStarted: () => void): Promise<AdOutcome>
  loadingStart(): void
  loadingStop(): void
  gameplayStart(): void
  gameplayStop(): void
  record(event: GameEvent): void
  recordCompletion?(percentage: number): void
  watchMuted?(listener: (muted: boolean) => void): void
  // Where the profile and preferences live when the portal keeps them instead of localStorage.
  readonly store?: SaveStore
}

declare global {
  interface Window {
    __parcelTestPlatform?: Platform
    __parcelNoDailyReward?: boolean
  }
}
