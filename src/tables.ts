import { $, clamp, game, range, result } from './shared'
import {
  aiming,
  circle,
  dist,
  field,
  limit,
  line,
  rounded,
  shade,
  sphere,
  text,
  type Brush,
  type Point,
} from './canvas'
import { fx } from './sound'
import { ball, step, type Ball, type Contact, type Wall, type Physics } from './simulation'

const pockets = [42, 318].flatMap((x) => [26, 270, 514].map((y) => ({ x, y })))
const colors = [
  '#fff',
  '#ffca15',
  '#2654f2',
  '#ec1d3d',
  '#ac44e9',
  '#ff831f',
  '#00a975',
  '#a82430',
  '#191825',
]
type Course = { hole: Point; walls: Wall[] }
const courses: Course[] = [
  { hole: { x: 233, y: 94 }, walls: [[28, 274, 175, 21]] },
  {
    hole: { x: 96, y: 98 },
    walls: [
      [105, 304, 227, 20],
      [28, 191, 175, 20],
    ],
  },
  {
    hole: { x: 180, y: 73 },
    walls: [
      [28, 343, 120, 22],
      [212, 343, 120, 22],
      [138, 184, 84, 64],
    ],
  },
  {
    hole: { x: 272, y: 254 },
    walls: [
      [163, 116, 25, 255],
      [217, 345, 115, 24],
    ],
  },
  {
    hole: { x: 63, y: 75 },
    walls: [
      [28, 330, 212, 20],
      [134, 211, 198, 22],
      [124, 65, 20, 146],
    ],
  },
  {
    hole: { x: 180, y: 270 },
    walls: [
      [28, 390, 130, 22],
      [202, 390, 130, 22],
      [110, 155, 20, 185],
      [230, 155, 20, 185],
      [110, 135, 140, 20],
    ],
  },
]
function rack(nine: boolean) {
  const rows = nine ? [1, 2, 3, 2, 1] : [1, 2, 3, 4, 5],
    ids = nine ? [1, 4, 7, 6, 9, 3, 5, 8, 2] : [1, 9, 3, 10, 8, 5, 4, 14, 6, 12, 7, 11, 2, 13, 15]
  const balls = [ball(0, 180, 402)]
  rows.forEach((n, j) =>
    range(n).forEach((i) =>
      balls.push(ball(ids.shift()!, 180 + 20.2 * (i - (n - 1) / 2), 174 - j * 17.55)),
    ),
  )
  return balls
}
function drawPool(c: Brush) {
  rounded(c, 14, 0, 332, 540, 29, shade(c, 0, 540, '#bf7741', '#703b29', '#ad623b', '#673524'))
  rounded(c, 23, 7, 314, 526, 24, '#201c26')
  rounded(c, 29, 12, 302, 516, 20, '#14786d')
  const felt = c.createRadialGradient(160, 200, 15, 175, 255, 320)
  felt.addColorStop(0, '#24ac90')
  felt.addColorStop(1, '#077069')
  rounded(c, 42, 26, 276, 488, 9, felt)
  line(c, 44, 398, 316, 398, '#ffffff40')
  for (const x of [30, 330]) for (const y of [88, 148, 209, 331, 392, 452]) circle(c, x, y, 2, '#ffe2b1')
  for (const { x, y } of pockets) {
    circle(c, x, y, 19, '#302120', '#c59462', 2)
    circle(c, x, y, 15, '#050811', '#101513', 2)
  }
}
function drawBall(c: Brush, b: Ball, r: number, pool: boolean, golf: boolean) {
  const { x, y, id } = b
  if (pool) {
    sphere(c, x, y, r, id > 8 ? '#fff' : colors[id])
    if (id > 8) {
      c.save()
      c.beginPath()
      c.arc(x, y, r, 0, 7)
      c.clip()
      c.fillStyle = colors[id - 8]
      c.fillRect(x - r, y - r * 0.62, 2 * r, r * 1.24)
      c.restore()
    }
    if (id) {
      circle(c, x, y, 5.6, '#fff')
      text(c, x, y + 0.5, '' + id, 8, '#161423')
    }
  } else if (golf) sphere(c, x, y, r, '#fff')
  else {
    circle(c, x, y + 2, r + 1, '#18385f99')
    circle(c, x, y, r, '#414261', '#eee', 1.3)
    const color = id % 2 ? '#ff4355' : '#3167f4'
    circle(c, x, y, r * 0.79, shade(c, y - r, 2 * r, '#fff', color, color, '#151324'))
    circle(c, x, y, r * 0.55, color, '#ffffff92', 1.5)
  }
}
function drawCourse(c: Brush, course: Course, index: number) {
  rounded(c, 14, 0, 332, 540, 30, '#142e35')
  rounded(c, 19, 6, 322, 526, 26, '#e6b671')
  rounded(c, 28, 18, 304, 504, 19, '#3ba968')
  c.save()
  c.clip()
  for (let i = -4; i < 18; i++) line(c, 0, 44 * i, 360, 44 * i + 95, '#b2e15926', 23)
  c.restore()
  for (const [x, y, w, h] of course.walls) {
    rounded(c, x, y + 5, w, h, 6, '#16442880')
    rounded(c, x, y, w, h, 5, '#905a44')
    rounded(c, x, y, w, h - 5, 5, shade(c, y, h, '#ffda98', '#df9850'))
  }
  const { x, y } = course.hole
  circle(c, x, y, 14, '#13302a', '#bde675', 2)
  line(c, x, y, x, y - 58, '#fff', 2.5)
  c.beginPath()
  c.moveTo(x, y - 62)
  c.lineTo(x + 34, y - 52)
  c.lineTo(x, y - 41)
  c.fillStyle = '#f94443'
  c.fill()
  text(c, x + 10, y - 51, String(index + 1), 12)
}
const zone = (y: number) => (y <= 78 ? 3 : y <= 135 ? 2 : y <= 208 ? 1 : 0)
function drawLane(c: Brush, ice: boolean) {
  rounded(c, 12, 0, 336, 540, 18, ice ? '#418ab7' : '#683727')
  rounded(c, 24, 0, 312, 540, 10, ice ? '#d3efff' : '#f0bc7b')
  for (let i = 0; i < 12; i++)
    line(c, 37 + i * 26, 0, 37 + i * 26, 540, i % 2 ? '#fff2' : '#9e644215', 25)
  if (ice) {
    for (const [r, col] of [
      [122, '#3074de'],
      [92, '#fff'],
      [63, '#f4414b'],
      [31, '#fff'],
    ] as const)
      circle(c, 180, 170, r, col)
    line(c, 180, 0, 180, 540, '#24357177')
    line(c, 24, 170, 336, 170, '#24357177')
  } else {
    for (const y of [78, 135, 208]) {
      line(c, 24, y, 336, y, '#9d3b2a', 3)
      text(c, 180, y - 31, String(zone(y)), 31, '#793d2d')
    }
  }
  line(c, 24, 404, 336, 404, '#2a346b', 3)
  text(c, 180, 364, ice ? 'KNOCKOUT' : 'SHUFFLE', 20, '#0f254c55')
}
function guide(c: Brush, cue: Ball, balls: Ball[], a: number, r: number, power: number) {
  const x = Math.cos(a),
    y = Math.sin(a)
  let d = 540,
    target: Ball | undefined
  for (const b of balls)
    if (!b.dead && b !== cue) {
      const dx = b.x - cue.x,
        dy = b.y - cue.y,
        along = dx * x + dy * y,
        lat = dx * y - dy * x
      if (along > 0 && Math.abs(lat) < r * 2) {
        const hit = along - Math.sqrt(4 * r * r - lat * lat)
        if (hit < d) {
          d = hit
          target = b
        }
      }
    }
  const wall = Math.min(
    x === 0 ? Infinity : ((x > 0 ? 318 - r : 42 + r) - cue.x) / x,
    y === 0 ? Infinity : ((y > 0 ? 514 - r : 26 + r) - cue.y) / y,
  )
  if (wall < d) {
    d = wall
    target = undefined
  }
  const X = cue.x + x * d,
    Y = cue.y + y * d
  c.setLineDash([5, 6])
  line(c, cue.x, cue.y, X, Y, '#ffffffb5', 1.6)
  c.setLineDash([])
  circle(c, X, Y, r, '#fff2', '#fff', 1.2)
  if (target)
    line(
      c,
      target.x,
      target.y,
      target.x + (target.x - X) * 2.6,
      target.y + (target.y - Y) * 2.6,
      '#ffea7b',
      2,
    )
  c.save()
  c.translate(cue.x, cue.y)
  c.rotate(a)
  const end = -r - 2 - power * 27
  line(c, end - 240, 0, end, 0, '#4e2b18', 7)
  line(c, end - 220, 0, end, 0, '#fcd89e', 4.5)
  line(c, end - 4, 0, end, 0, '#7bc8ff', 5)
  c.restore()
}
const group = (id: number) => (id > 8 ? 1 : 0)
function table(id: string, title: string, rules: string) {
  const nine = id === 'nine',
    pool = nine || id === 'pool',
    golf = id === 'golf',
    ice = id === 'ice'
  return game({
    id,
    title,
    category: ice ? 'Arcade' : 'Sports',
    rules:
      rules +
      ' Tap the field to aim, adjust power, then shoot. Or drag back from your ball and release.',
    modes: golf ? ['3 holes', '6 holes'] : undefined,
    init: () => ({
      balls: pool ? rack(nine) : golf ? [ball(0, 180, 459)] : ([] as Ball[]),
      groups: [-1, -1],
      hand: false,
      played: 0,
      hole: 0,
      shots: 0,
      done: [false, false],
      golfers: [ball(0, 180, 459), ball(0, 180, 459)],
    }),
    draw(g) {
      const { s, p, o } = g,
        course = courses[s.hole]
      const isLane = !pool && !golf
      if (isLane) {
        const spawn =
          range(9)
            .map((i) => ball(p, 180 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 32, 468))
            .find((b) => s.balls.every((t) => t.dead || dist(t, b) > 33)) ?? ball(p, 180, 510)
        s.balls.push(spawn)
      }
      const balls = golf ? [s.golfers[p]] : s.balls,
        cue = isLane ? balls[balls.length - 1] : balls[0]
      const env: Physics = {
        r: pool ? 10 : golf ? 9 : 16,
        friction: pool ? 245 : golf ? 290 : 210,
        bounce: pool ? 0.81 : 0.72,
        bounds: pool ? [42, 26, 318, 514] : golf ? [28, 18, 332, 522] : [24, 5, 336, 540],
        walls: golf ? course.walls : [],
        sinks: pool ? pockets : golf ? [course.hole] : [],
        capture: pool ? 18 : 14,
        open: isLane,
      }
      const { c, pointer } = field(
        g,
        540,
        `<div class="shot"><label>Power<input type="range" min="4" max="100" value="${pool ? 82 : golf ? 60 : 73}" aria-label="Shot power"></label><button class="primary" id="shoot">Shoot</button></div>`,
        236,
      )
      const power = $('.shot input') as HTMLInputElement,
        shoot = $('#shoot') as HTMLButtonElement
      const falling: { b: Ball; hole: Point; time: number }[] = []
      let strike = 0,
        moving = false,
        aim = -Math.PI / 2,
        placing = s.hand,
        origin: Point | undefined,
        pull = false,
        first = -1,
        rail = false,
        acc = 0,
        lastSound = -100
      const sunk: number[] = [],
        low = Math.min(...balls.filter((b) => !b.dead && b.id).map((b) => b.id))
      const remains = (j: number) =>
        balls.filter((b) => b.id && b.id !== 8 && !b.dead && group(b.id) === j).length
      const open = !pool || s.groups[p] === -1,
        black = !open && !remains(s.groups[p])
      const label = (j: number) =>
        open ? 'Open' : (s.groups[j] ? 'Stripes' : 'Solids') + ' ' + remains(s.groups[j])
      const hint = () =>
        g.info(
          placing
            ? 'Ball in hand · Tap to place the cue ball'
            : nine
              ? 'Hit the ' + low + ' first · Tap to aim'
              : pool
                ? black
                  ? 'Go for the 8 ball'
                  : 'Tap to aim or pull back from the cue ball'
                : golf
                  ? 'Hole ' + (s.hole + 1) + ' · Aim for the flag'
                  : 'Puck ' + (Math.floor(s.played / 2) + 1) + ' of 4 · Tap to aim',
        )
      if (pool && !nine) g.label(label(0), label(1))
      if (placing) shoot.disabled = true
      hint()
      function draw() {
        c.clearRect(0, 0, 360, 540)
        if (pool) drawPool(c)
        else if (golf) drawCourse(c, course, s.hole)
        else drawLane(c, ice)
        if ((!moving || strike > 0) && !placing) {
          if (pool)
            guide(
              c,
              cue,
              balls,
              aim,
              env.r,
              strike > 0 ? (+power.value * 0.01 * strike) / 90 : +power.value * 0.01,
            )
          else aiming(c, cue.x, cue.y, aim, +power.value * 0.01, 197)
        }
        for (const { b, hole, time } of falling) {
          const q = limit(time / 165)
          if (q === 1) continue
          c.save()
          c.globalAlpha = 1 - q * q
          drawBall(
            c,
            { ...b, x: b.x + (hole.x - b.x) * q, y: b.y + (hole.y - b.y) * q },
            env.r * (1 - q * 0.75),
            pool,
            golf,
          )
          c.restore()
        }
        for (const b of balls) if (!b.dead) drawBall(c, b, env.r, pool, golf)
        if (placing) circle(c, cue.x, cue.y, 18, '#fff2', '#fff', 2)
      }
      const free = (pt: Point) =>
        balls.every((b) => b === cue || b.dead || dist(pt, b) > 20.15) &&
        pockets.every((h) => dist(pt, h) > 19)
      function setAim(pt: Point) {
        if (!origin || moving || placing) return
        if (pull) {
          const d = dist(origin, pt)
          aim = Math.atan2(origin.y - pt.y, origin.x - pt.x)
          power.value = String(clamp(d * 0.94, 4, 100))
        } else aim = Math.atan2(pt.y - cue.y, pt.x - cue.x)
        draw()
      }
      pointer.down = (pt) => {
        if (moving) return
        if (placing) {
          if (!free(pt) || pt.x < 52 || pt.x > 308 || pt.y < 36 || pt.y > 504) {
            fx('error')
            return
          }
          cue.x = pt.x
          cue.y = pt.y
          placing = s.hand = false
          shoot.disabled = false
          hint()
          draw()
          g.save()
          return
        }
        origin = pt
        pull = dist(cue, pt) < 32
        if (!pull) setAim(pt)
      }
      pointer.move = setAim
      pointer.up = (pt) => {
        if (origin && pull && dist(origin, pt) > 12) {
          setAim(pt)
          fire()
        }
        origin = undefined
      }
      pointer.cancel = () => {
        origin = undefined
      }
      power.oninput = () => {
        draw()
        g.info('Power · ' + power.value + '%')
      }
      power.onchange = hint
      const contact: Contact = (type, a, b, v) => {
        if (type === 'sink') {
          sunk.push(a.id)
          fx(isLane ? 'wind' : 'pocket')
          const hole = env.sinks.find((h) => dist(h, a) < env.capture)
          if (hole) falling.push({ b: { ...a }, hole, time: 0 })
        }
        if (type === 'ball' && b && first === -1 && (a === cue || b === cue))
          first = (a === cue ? b : a).id
        if (type === 'rail' && first !== -1) rail = true
        if (v > 25 && type !== 'sink' && performance.now() - lastSound > 34) {
          fx(type === 'ball' ? 'cue' : 'rail', limit(v / 300) * 0.86)
          lastSound = performance.now()
        }
      }
      function finishPool() {
        const badFirst =
          first < 0 ||
          (nine
            ? first !== low
            : black
              ? first !== 8
              : first === 8 || (!open && group(first) !== s.groups[p]))
        const foul = cue.dead || badFirst || (!rail && !sunk.length)
        const msg = cue.dead ? 'Scratch' : badFirst ? 'Wrong first contact' : 'No rail after contact'
        if (!nine && sunk.includes(8))
          return g.finish(black && !foul ? p : o, black && !foul ? '8 ball pocketed!' : 'Illegal 8 ball')
        if (nine && sunk.includes(9) && !foul) return g.finish(p, '9 ball pocketed!')
        function spot(b: Ball, y: number) {
          for (let i = 0; i < 500; i++) {
            const pos = {
              x: i ? 64 + (i % 11) * 23 : 180,
              y: i ? 55 + (Math.floor(i / 11) % 19) * 23 : y,
            }
            if (free(pos) && balls.every((t) => t === b || t.dead || dist(t, pos) > 20.1)) {
              Object.assign(b, pos, { dead: false, vx: 0, vy: 0 })
              return
            }
          }
        }
        if (foul) {
          if (nine && sunk.includes(9))
            spot(
              balls.find((b) => b.id === 9)!,
              160,
            )
          if (cue.dead) spot(cue, 402)
          s.hand = true
          return g.pass(msg + ' · Ball in hand')
        }
        if (nine) g.score[p] += sunk.length
        else if (open && sunk.length) {
          s.groups[p] = group(sunk[0])
          s.groups[o] = 1 - s.groups[p]
        }
        if (sunk.some((n) => nine || group(n) === s.groups[p])) {
          fx('score')
          g.redraw()
        } else g.pass()
      }
      function finishGolf() {
        s.shots++
        g.score[p]++
        if (!cue.dead && s.shots < 7) return g.redraw()
        const msg = cue.dead
          ? s.shots === 1
            ? 'Hole in one!'
            : s.shots + ' strokes'
          : 'Stroke limit reached'
        if (cue.dead) fx('score')
        s.shots = 0
        s.done[p] = true
        if (s.done[o]) {
          if (++s.hole === (g.mode ? 6 : 3))
            return g.finish(result([...g.score].reverse()), g.score.join(' – ') + ' strokes')
          s.golfers = [ball(0, 180, 459), ball(0, 180, 459)]
          s.done = [false, false]
        }
        g.pass(msg)
      }
      function finishLane() {
        s.played++
        s.balls = balls.filter((b) => !b.dead && b.y < 404)
        const metric = (b: Ball) => (ice ? dist(b, { x: 180, y: 170 }) : b.y)
        const sorted = [...s.balls].sort((a, b) => metric(a) - metric(b))
        g.score.fill(0)
        for (const b of sorted) {
          if (b.id !== sorted[0].id) break
          g.score[b.id] += ice ? Number(metric(b) <= 138) : zone(b.y)
        }
        if (s.played >= 8) g.finish(result(g.score), g.score.join(' – ') + ' points')
        else g.pass(cue.dead ? 'Puck out of play' : cue.y >= 404 ? 'Short of the line' : '')
      }
      function fire() {
        if (moving || placing) return
        moving = true
        power.disabled = shoot.disabled = true
        const speed = +power.value * 0.01 * (pool ? 1420 : golf ? 740 : 529)
        cue.vx = Math.cos(aim) * speed
        cue.vy = Math.sin(aim) * speed
        strike = pool ? 90 : 0
        if (!pool) fx(golf ? 'wood' : 'wind')
        g.animate((dt) => {
          if (strike > 0) {
            strike = Math.max(0, strike - dt)
            draw()
            if (!strike) fx('cue')
            return
          }
          falling.forEach((f) => (f.time += dt))
          acc += dt * 0.001
          let active = true
          while (acc >= 1 / 240 && active) {
            active = step(balls, env, 1 / 240, contact)
            acc -= 1 / 240
          }
          draw()
          if (!active && falling.every((f) => f.time >= 165)) {
            g.after(290, pool ? finishPool : golf ? finishGolf : finishLane)
            return false
          }
        })
      }
      shoot.onclick = fire
      draw()
    },
  })
}
export const tables = [
  table(
    'pool',
    '8 Ball',
    'Pocket a solid or stripe to claim that group. Clear it, then sink the 8. Hit your group first and send a ball to a rail or pocket. A foul gives ball in hand.',
  ),
  table(
    'nine',
    '9 Ball',
    'Hit the lowest number first. Pocket a ball to keep shooting. Legally sink the 9 to win. A scratch, wrong first hit or no rail or pocket gives ball in hand.',
  ),
  table(
    'golf',
    'Mini Golf',
    'Finish each hole before passing the phone. Bank off walls and aim for the flag. Seven strokes maximum per hole. Lowest total wins.',
  ),
  table(
    'shuffle',
    'Shuffleboard',
    'Slide four pucks each, alternating turns. Stay on the lane past the first line. Only pucks ahead of the best opposing puck score their zone value.',
  ),
  table(
    'ice',
    'Ice Knockout',
    'Slide four stones each, alternating turns. Knock rivals out of the rings. Only stones touching the target and closer to center than the best opponent score.',
  ),
]
