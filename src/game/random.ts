// All simulation draws go through a serializable, independent xorshift32 stream.
export interface Stream { rng: number }
export const clamp = (n: number, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, n))
export function random(r: Stream): number {
  let n = r.rng
  n ^= n << 13
  n ^= n >>> 17
  n ^= n << 5
  r.rng = n >>> 0
  return r.rng / 4294967296
}
export const pick = <T>(r: Stream, xs: readonly T[]) => xs[Math.floor(random(r) * xs.length)]
export const money = (n: number) => '¥' + Math.round(n).toLocaleString('zh-CN')
export const signed = (n:number, digits=1) => (n>0?'+':'') + n.toFixed(digits)
export const pct = (n:number, digits=1) => signed(n*100,digits) + '%'
export function newSeed() {
  return crypto.getRandomValues(new Uint32Array(1))[0] || 7
}
