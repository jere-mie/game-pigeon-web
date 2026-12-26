import { clamp } from './shared'
import { dist, type Point } from './canvas'

export type Ball = Point & { vx: number; vy: number; id: number; dead: boolean }
export const ball = (id: number, x: number, y: number): Ball => ({ x, y, id, vx: 0, vy: 0, dead: false })
export type Wall = [number, number, number, number]
export type Physics = {
  r: number
  friction: number
  bounce: number
  bounds: Wall
  walls: Wall[]
  sinks: Point[]
  capture: number
  open: boolean
}
export type Contact = (kind: 'sink' | 'rail' | 'ball', a: Ball, b: Ball | null, speed: number) => void
export function step(balls: Ball[], env: Physics, dt: number, on: Contact) {
  const {
    r,
    friction,
    bounce,
    bounds: [l, t, right, bottom],
    sinks,
    capture,
    open,
    walls,
  } = env
  for (const a of balls) {
    if (a.dead) continue
    a.x += a.vx * dt
    a.y += a.vy * dt
    const speed = Math.hypot(a.vx, a.vy)
    const factor = speed > friction * dt + 1 ? 1 - (friction * dt) / speed : 0
    a.vx *= factor
    a.vy *= factor
    if (
      sinks.some((h) => dist(a, h) < capture) ||
      (open && (a.x < l || a.x > right || a.y < t || a.y > bottom))
    ) {
      a.dead = true
      a.vx = a.vy = 0
      on('sink', a, null, speed)
      continue
    }
    if (!open) {
      if (a.x < l + r || a.x > right - r) {
        a.x = clamp(a.x, l + r, right - r)
        on('rail', a, null, Math.abs(a.vx))
        a.vx = (a.x === l + r ? 1 : -1) * Math.abs(a.vx) * bounce
      }
      if (a.y < t + r || a.y > bottom - r) {
        a.y = clamp(a.y, t + r, bottom - r)
        on('rail', a, null, Math.abs(a.vy))
        a.vy = (a.y === t + r ? 1 : -1) * Math.abs(a.vy) * bounce
      }
    }
    for (const [x, y, w, h] of walls) {
      const dx = a.x - clamp(a.x, x, x + w),
        dy = a.y - clamp(a.y, y, y + h),
        d = Math.hypot(dx, dy)
      if (d >= r || !d) continue
      const nx = dx / d,
        ny = dy / d,
        v = a.vx * nx + a.vy * ny
      a.x += nx * (r - d)
      a.y += ny * (r - d)
      if (v < 0) {
        a.vx -= (1 + bounce) * nx * v
        a.vy -= (1 + bounce) * ny * v
        on('rail', a, null, -v)
      }
    }
  }
  for (let i = 0; i < balls.length; i++)
    for (let j = i + 1; j < balls.length; j++) {
      const a = balls[i],
        b = balls[j]
      if (a.dead || b.dead) continue
      const dx = b.x - a.x,
        dy = b.y - a.y,
        dd = dx * dx + dy * dy
      if (dd >= 4 * r * r || !dd) continue
      const d = Math.sqrt(dd),
        nx = dx / d,
        ny = dy / d,
        overlap = (2 * r - d) * 0.502
      a.x -= overlap * nx
      a.y -= overlap * ny
      b.x += overlap * nx
      b.y += overlap * ny
      const v = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny
      if (v <= 0) continue
      const impulse = v * 0.974
      a.vx -= impulse * nx
      a.vy -= impulse * ny
      b.vx += impulse * nx
      b.vy += impulse * ny
      on('ball', a, b, v)
    }
  return balls.some((a) => !a.dead && (a.vx || a.vy))
}
