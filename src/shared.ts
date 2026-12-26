import {
  Heart,
  Volume2,
  VolumeX,
  Trophy,
  X,
  Search,
  Shuffle,
  Pencil,
  LayoutGrid,
  Dices,
  Gamepad2,
  WholeWord,
  Volleyball,
  ArrowLeft,
  CircleHelp,
  RotateCcw,
  ArrowRight,
  Check,
  Play,
  Delete,
  type IconNode,
} from 'lucide'
export const icons: Record<string, IconNode> = {
  Heart,
  Volume2,
  VolumeX,
  Trophy,
  X,
  Search,
  Shuffle,
  Pencil,
  LayoutGrid,
  Dices,
  Gamepad2,
  WholeWord,
  Volleyball,
  ArrowLeft,
  CircleHelp,
  RotateCcw,
  ArrowRight,
  Check,
  Play,
  Delete,
}
export const icon = (name: string, size = 22) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[
    name
  ]
    .map(
      ([tag, attr]) =>
        `<${tag} ${Object.entries(attr)
          .map(([k, v]) => k + '="' + v + '"')
          .join(' ')}/>`,
    )
    .join('')}</svg>`
export const button = (id: string, label: string, ico: string) =>
  `<button class="round" id="${id}" aria-label="${label}" title="${label}">${icon(ico)}</button>`
export function $(selector: string, el: ParentNode = document) {
  return el.querySelector<HTMLElement>(selector)!
}
export function each(
  selector: string,
  fn: (el: HTMLElement, i: number) => void,
  root: ParentNode = document,
) {
  root.querySelectorAll<HTMLElement>(selector).forEach(fn)
}
export function escapeText(value: string) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}
export const range = (n: number) => Array.from({ length: n }, (_, i) => i)
export const random = (n: number) => Math.floor(Math.random() * n)
export function shuffled<T>(list: T[]) {
  const a = [...list]
  for (let i = a.length - 1; i > 0; i--) {
    let j = random(i + 1)
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}
export const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v))
export const result = (s: number[]) => (s[0] === s[1] ? -1 : s[0] > s[1] ? 0 : 1)
export const colors = ['#9970ff', '#ffb940']
export type Category = 'Sports' | 'Board' | 'Arcade' | 'Words'
export type Game<S = any> = {
  id: string
  title: string
  category: Category
  rules: string
  modes?: string[]
  init: (mode: number) => S
  draw: (g: Turn<S>) => void
  recap?: (s: S) => string
}
export function game<S>(definition: Game<S>) {
  return definition
}
export interface Turn<S> {
  s: S
  p: number
  o: number
  score: number[]
  names: string[]
  mode: number
  stage: HTMLElement
  info: (msg: string) => void
  label: (a: string, b: string) => void
  pass: (msg?: string) => void
  finish: (winner: number, msg: string) => void
  save: () => void
  redraw: () => void
  animate: (frame: (dt: number) => boolean | void) => void
  after: (ms: number, fn: () => void) => void
  active: () => boolean
}
export function avatar(id: number) {
  const bg = ['#8c67ff', '#ffae36', '#1abdaa', '#fe6283', '#4899f7', '#89ce48'][id]
  const ears = [
    'M10 20L11 4Q12 1 25 13M39 14Q54 1 54 6L54 22',
    'M16 18Q-4 -5 29 12M35 12Q68 -5 48 18',
    'M15 20Q0 0 22 9M42 9Q64 0 49 20',
    'M22 17Q6 -9 22 4L29 14M35 14L42 4Q58 -9 42 17',
    'M30 14Q17 0 28 4L32 9Q49 -4 38 14',
    'M14 18Q17 -5 28 14M36 14Q47 -5 50 18',
  ]
  return `<svg class="avatar" viewBox="0 0 64 64" aria-hidden="true"><path d="${ears[id]}" fill="${bg}"/><rect x="5" y="9" width="54" height="53" rx="24" fill="${bg}"/><path fill="white" opacity=".24" d="M13 20Q24 6 44 14Q23 13 13 25Z"/><g fill="#211733"><ellipse cx="22" cy="33" rx="3.35" ry="5.4"/><ellipse cx="42" cy="33" rx="3.35" ry="5.4"/></g><path d="M27 40Q32 47 37 40" stroke="#241435" stroke-width="2.7" stroke-linecap="round" fill="none"/><g fill="#ff688e" opacity=".85"><ellipse cx="15" cy="41" rx="4.5" ry="2.6"/><ellipse cx="49" cy="41" rx="4.5" ry="2.6"/></g></svg>`
}
