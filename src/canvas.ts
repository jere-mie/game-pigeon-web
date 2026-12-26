import { $, clamp, type Turn } from './shared'
export type Point = { x: number; y: number }
export type Brush = CanvasRenderingContext2D
export const TAU = 2 * Math.PI
export const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)
export function circle(
  c: Brush,
  x: number,
  y: number,
  r: number,
  fill: string | CanvasGradient,
  line = '',
  w = 1,
) {
  c.beginPath()
  c.arc(x, y, Math.max(0.01, r), 0, TAU)
  c.fillStyle = fill
  c.fill()
  if (line) {
    c.lineWidth = w
    c.strokeStyle = line
    c.stroke()
  }
}
export function line(c: Brush, x: number, y: number, a: number, b: number, color: string, w = 1) {
  c.beginPath()
  c.moveTo(x, y)
  c.lineTo(a, b)
  c.strokeStyle = color
  c.lineWidth = w
  c.stroke()
}
export function shade(c: Brush, y: number, h: number, ...colors: string[]) {
  const l = c.createLinearGradient(0, y, 0, y + h)
  colors.forEach((color, i) => l.addColorStop(i / (colors.length - 1), color))
  return l
}
export function sphere(c: Brush, x: number, y: number, r: number, color: string) {
  circle(c, x + 1.4, y + 2, r, '#0004')
  const d = c.createRadialGradient(x - r * 0.36, y - r * 0.45, 0, x, y, r)
  d.addColorStop(0, '#fff')
  d.addColorStop(0.23, color)
  d.addColorStop(1, color)
  circle(c, x, y, r, d)
  circle(c, x, y, r, shade(c, y - r, r * 2, '#fff3', '#fff0', '#0007'))
}
export function text(c: Brush, x: number, y: number, str: string, size = 16, color = '#fff') {
  c.font = `900 ${size}px Nunito, sans-serif`
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.fillStyle = color
  c.fillText(str, x, y)
}
export function rounded(
  c: Brush,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  color: string | CanvasGradient,
) {
  c.beginPath()
  if (c.roundRect) c.roundRect(x, y, w, h, r)
  else c.rect(x, y, w, h)
  c.fillStyle = color
  c.fill()
}
export function field(g: Turn<any>, height: number, extra = '', space = 200) {
  g.stage.innerHTML = `<canvas width="720" height="${height * 2}" style="--ratio:${360 / height};--space:${space}px" aria-label="Game field"></canvas>${extra}`
  const canvas = $('canvas', g.stage) as HTMLCanvasElement,
    c = canvas.getContext('2d')!
  c.scale(2, 2)
  c.lineCap = 'round'
  c.lineJoin = 'round'
  let id: number | undefined
  const pointer = {
    down: (_point: Point) => {},
    move: (_point: Point) => {},
    up: (_point: Point) => {},
    cancel: () => {},
  }
  const pt = (e: PointerEvent) => {
    const box = canvas.getBoundingClientRect()
    return {
      x: ((e.clientX - box.left) * 360) / box.width,
      y: ((e.clientY - box.top) * height) / box.height,
    }
  }
  canvas.onpointerdown = (e) => {
    if (id !== undefined || e.button !== 0) return
    e.preventDefault()
    canvas.setPointerCapture(e.pointerId)
    id = e.pointerId
    pointer.down(pt(e))
  }
  canvas.onpointermove = (e) => {
    if (e.pointerId === id) pointer.move(pt(e))
  }
  canvas.onpointerup = (e) => {
    if (e.pointerId === id) {
      id = undefined
      pointer.up(pt(e))
    }
  }
  canvas.onpointercancel = (e) => {
    if (e.pointerId === id) {
      id = undefined
      pointer.cancel()
    }
  }
  canvas.oncontextmenu = (e) => e.preventDefault()
  return { c, pointer, canvas }
}
export function aiming(c: Brush, x: number, y: number, a: number, power: number, length = 100) {
  c.save()
  c.translate(x, y)
  c.rotate(a)
  const len = length * power
  for (let i = 8; i < len; i += 9) circle(c, i, 0, 2.1, '#fffa')
  line(c, len - 6, -4, len, 0, '#fff', 2)
  line(c, len - 6, 4, len, 0, '#fff', 2)
  c.restore()
}
export const limit = (v: number) => clamp(v, 0, 1)
