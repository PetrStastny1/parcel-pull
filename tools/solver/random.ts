// Xorshift32. Every run of a seed has its own stream, so a single run can be repeated without the ones before it.
export function random(seed: number, run: number) {
  let state = Math.imul(seed + run, 0x9e3779b1)
  const next = () => {
    state ^= state << 13
    state ^= state >>> 17
    state ^= state << 5
    return state >>> 0
  }
  // The first values of neighbouring runs are still alike.
  for (let skipped = 0; skipped < 8; skipped++) next()
  return (size: number) => next() % size
}
