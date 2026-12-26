import { $, range, clamp, random, result, game } from './shared'
import {
  circle,
  dist,
  line,
  rounded,
  shade,
  sphere,
  text,
  field,
  TAU,
  type Brush,
  type Point,
} from './canvas'
import { fx } from './sound'

function oval(c: Brush, x: number, y: number, w: number, h: number, col: string, stroke = '', size = 2) {
  c.beginPath()
  c.ellipse(x, y, w, h, 0, 0, TAU)
  c.fillStyle = col
  c.fill()
  if (stroke) {
    c.strokeStyle = stroke
    c.lineWidth = size
    c.stroke()
  }
}
function sky(c: Brush, sunset: boolean) {
  c.fillStyle = sunset
    ? shade(c, 0, 340, '#61309a', '#eb668c', '#ffba77', '#ffe299')
    : shade(c, 0, 320, '#338fe6', '#80d7ff', '#ffedbb')
  c.fillRect(0, 0, 360, 540)
  circle(c, 270, 121, 48, '#fff3')
  circle(c, 270, 121, 36, '#fffbd3')
  for (const [x, y] of [
    [50, 50],
    [203, 120],
    [22, 199],
    [330, 59],
  ]) {
    for (let j = 0; j < 5; j++)
      circle(c, x + j * 15, y - Math.sin(j) * 4, 11 + Math.sin(j) * 5, '#ffffff4a')
  }
  if (sunset) {
    for (let i = 0; i < 25; i++) {
      const x = i * 15,
        y = 248 - 57 * Math.sin(i * 8) - 24 * Math.cos(i * 5)
      c.fillStyle = '#44305b'
      c.fillRect(x, y, 15, 320 - y)
      for (let k = 0; k < 6; k++)
        if ((i * k) % 3) {
          c.fillStyle = '#ffb87b88'
          c.fillRect(x + 5, y + 7 + 12 * k, 4, 7)
        }
    }
    for (const x of [25, 330]) {
      line(c, x - 10, 332, x, 159, '#2b2049', 9)
      for (let j = 0; j < 9; j++) {
        const a = (j / 9) * TAU
        c.beginPath()
        c.moveTo(x, 159)
        c.quadraticCurveTo(
          x + Math.sin(a) * 43,
          112 + Math.cos(a) * 42,
          x + Math.sin(a) * 72,
          160 + Math.cos(a) * 41,
        )
        c.quadraticCurveTo(x + Math.sin(a) * 31, 133 + Math.cos(a) * 24, x, 159)
        c.fillStyle = '#2b2049'
        c.fill()
      }
    }
  } else {
    for (let i = 0; i < 10; i++) {
      c.beginPath()
      c.moveTo(i * 45 - 130, 400)
      c.lineTo(i * 45, 142 + 45 * Math.cos(i))
      c.lineTo(i * 45 + 130, 400)
      c.fillStyle = i % 2 ? '#679aa4' : '#78abb8'
      c.fill()
    }
  }
}
function basketball(c: Brush, x: number, y: number, r: number, t: number) {
  c.save()
  c.translate(x, y)
  c.rotate(-t * 6)
  sphere(c, 0, 0, r, '#ff8028')
  c.beginPath()
  c.arc(0, 0, r, 0, TAU)
  c.clip()
  const w = r * 0.072
  line(c, 0, -r, 0, r, '#57211d', w)
  line(c, -r, 0, r, 0, '#57211d', w)
  for (const dx of [-1, 1]) oval(c, r * 1.36 * dx, 0, r * 0.86, r * 0.96, 'transparent', '#57211d', w)
  c.restore()
}
function hoop(c: Brush, x: number, y: number, front = false) {
  if (!front) {
    rounded(c, x - 83, y - 109, 166, 110, 11, '#35275f')
    rounded(c, x - 79, y - 105, 158, 102, 8, '#e3cbe3')
    rounded(c, x - 74, y - 100, 148, 92, 6, shade(c, y - 98, 98, '#ae93c6', '#ffcaa1'))
    c.strokeStyle = '#fff4ef'
    c.lineWidth = 4
    c.strokeRect(x - 34, y - 60, 68, 48)
    for (let i = -4; i <= 4; i++) {
      line(c, x + i * 10, y, x + i * 6 + 9, y + 52, '#fff6efc9', 1.8)
      line(c, x + i * 10, y, x + i * 6 - 9, y + 52, '#fff6efc9', 1.8)
    }
    oval(c, x, y + 52, 33, 5, 'transparent', '#fff6efc9')
    oval(c, x, y, 47, 10, '#24163777', '#a62322', 7)
  }
  c.beginPath()
  c.ellipse(x, y, 47, 10, 0, 0, Math.PI)
  c.strokeStyle = '#ff5629'
  c.lineWidth = 6
  c.stroke()
}
function cup(c: Brush, x: number, y: number) {
  c.beginPath()
  c.moveTo(x - 29, y)
  c.lineTo(x - 21, y + 55)
  c.quadraticCurveTo(x, y + 66, x + 21, y + 55)
  c.lineTo(x + 29, y)
  c.closePath()
  const l = c.createLinearGradient(x - 29, 0, x + 29, 0)
  for (const [j, col] of ['#a01739', '#ff6472', '#ff2b41', '#b50724', '#e71437'].entries())
    l.addColorStop(j / 4, col)
  c.fillStyle = l
  c.fill()
  oval(c, x, y, 29, 18, '#8a132e', '#fff3eb', 4)
  oval(c, x, y + 5, 24, 10, '#e65751')
}
function court(c: Brush, hoops: boolean) {
  if (hoops) {
    sky(c, true)
    c.fillStyle = shade(c, 300, 240, '#b35c57', '#52204f')
    c.fillRect(0, 300, 360, 240)
    for (let i = -5; i <= 5; i++) line(c, 180 + 32 * i, 300, 180 + 110 * i, 540, '#3414393b', 2)
    oval(c, 180, 316, 107, 23, 'transparent', '#ffcbb07a', 3)
  } else {
    c.fillStyle = shade(c, 0, 540, '#19124e', '#4a39a2', '#0f1840')
    c.fillRect(0, 0, 360, 540)
    for (let i = 0; i < 40; i++) circle(c, (i * 83) % 360, (i * i) % 220, 2 + (i % 4), '#ffffff19')
    line(c, 0, 72, 360, 72, '#d052ff', 4)
    c.beginPath()
    c.moveTo(57, 90)
    c.lineTo(303, 90)
    c.lineTo(395, 540)
    c.lineTo(-35, 540)
    c.closePath()
    c.fillStyle = shade(c, 90, 450, '#689afb', '#264deb', '#08269d')
    c.fill()
    c.lineWidth = 6
    c.strokeStyle = '#d1f1ff'
    c.stroke()
    line(c, 180, 90, 180, 540, '#ffffff99', 2)
    line(c, 6, 345, 354, 345, '#fff', 5)
  }
}
function throwing(hoops: boolean) {
  return game({
    id: hoops ? 'hoops' : 'pong',
    title: hoops ? 'Basketball' : 'Cup Pong',
    category: 'Sports',
    rules:
      'Swipe up and release. The length and direction of your swipe set the landing ring. ' +
      (hoops
        ? 'Make as many baskets as you can before time runs out. The hoop changes position after each hit.'
        : 'You get two throws per turn. Clear your opponent’s cups first. Aim at the rim, including cups in the back row.'),
    modes: hoops ? ['30 seconds', '45 seconds'] : ['6 cups', '10 cups'],
    init: (m) => {
      const rows = m ? 4 : 3,
        targets = range(rows).flatMap((j) =>
          range(rows - j).map((i) => ({ x: 180 + 62 * (i - (rows - j - 1) / 2), y: 128 + j * 45 })),
        )
      return { targets, hit: [[] as number[], [] as number[]], shots: 0, ms: 0, starts: false }
    },
    draw(g) {
      const { s, p } = g,
        time = g.mode ? 45 : 30
      const { c, pointer } = field(
        g,
        540,
        hoops ? '<button class="primary" id="tipoff">Start round</button>' : '',
        hoops ? 240 : 189,
      )
      const ball = { x: 180, y: 449 }
      let origin: Point | undefined,
        aim: Point | undefined,
        t = 0,
        flight = false,
        scored = false,
        idx = -1,
        running = !hoops,
        last = 0,
        flash = 0,
        feedback = '',
        busy = false
      const basket = () => ({
        x: 180 + [0, 63, -52, 78, -77, 20, -34][g.score[p] % 7],
        y: 173 + [0, 22, -19, 7, -20, 24][g.score[p] % 6],
      })
      const available = () =>
        s.targets.map((pt, i) => ({ ...pt, i })).filter((a) => !s.hit[p].includes(a.i))
      const hint = () =>
        g.info(
          hoops
            ? running
              ? 'Swipe up to shoot · ' + Math.ceil(s.ms / 1000) + 's'
              : 'Make the most baskets in ' + time + ' seconds'
            : 'Throw ' + (s.shots + 1) + ' of 2 · Swipe up and release',
        )
      if (hoops)
        $('#tipoff').onclick = () => {
          if (!s.starts) {
            s.starts = true
            s.ms = time * 1000
            g.save()
          }
          running = true
          $('#tipoff').remove()
          hint()
          fx('pass')
        }
      hint()
      const screen = document.createElement('canvas')
      screen.width = 720
      screen.height = 1080
      const bg = screen.getContext('2d')!
      bg.scale(2, 2)
      court(bg, hoops)
      function arc(q: number) {
        const b = aim!
        return { x: ball.x + (b.x - ball.x) * q, y: ball.y + (b.y - ball.y) * q - 4 * q * (1 - q) * 145 }
      }
      function paint() {
        c.drawImage(screen, 0, 0, 360, 540)
        const h = basket()
        if (hoops) hoop(c, h.x, h.y)
        else for (const pt of available()) cup(c, pt.x, pt.y)
        if (aim && !flight) {
          for (let i = 1; i < 20; i++) {
            const pt = arc(i / 20)
            circle(c, pt.x, pt.y, 2.6, '#ffffffad')
          }
          oval(c, aim.x, aim.y, hoops ? 23 : 18, 12, '#fff3', '#fff', 2.5)
        }
        if (flight) {
          const q = Math.min(1, t),
            b = arc(q),
            f = Math.max(0, t - 1)
          const x = b.x + (scored ? 0 : f * 68),
            y = b.y + f * (scored ? 190 : -87 + 370 * f)
          if (!scored || f < (hoops ? 0.27 : 0.05)) {
            if (hoops) basketball(c, x, y, 40 - q * 18, t)
            else sphere(c, x, y, 21 - q * 10, '#fff')
          }
          if (hoops && t > 0.84) hoop(c, h.x, h.y, true)
        } else {
          oval(c, 180, 486, 44, 9, '#1e102e66')
          if (hoops) basketball(c, 180, 449, 40, 0)
          else sphere(c, 180, 449, 24, '#fff')
          if (!aim) {
            line(c, 180, 392, 180, 356, '#ffffffac', 3)
            line(c, 169, 367, 180, 356, '#ffffffac', 3)
            line(c, 191, 367, 180, 356, '#ffffffac', 3)
          }
        }
        if (flash > 0) {
          rounded(c, 116, 288, 128, 36, 16, '#17182fd9')
          text(c, 180, 306, feedback, 18)
        }
        if (hoops && running) {
          rounded(c, 119, 12, 122, 31, 13, '#17182fca')
          text(c, 180, 28, Math.ceil(s.ms / 1000) + 's  ·  ' + g.score[p] + ' pts', 15)
        }
      }
      pointer.down = (pt) => {
        if (running && !busy && !flight) origin = pt
      }
      pointer.move = (pt) => {
        if (!origin) return
        aim = {
          x: clamp(180 + (pt.x - origin.x) * 1.35, 12, 348),
          y: clamp(449 + (pt.y - origin.y) * 1.45, 60, 490),
        }
        paint()
      }
      pointer.cancel = () => {
        origin = aim = undefined
        paint()
      }
      pointer.up = (pt) => {
        if (!origin) return
        pointer.move(pt)
        origin = undefined
        if (!aim || aim.y > 375) {
          aim = undefined
          paint()
          return
        }
        if (hoops) {
          const h = basket()
          scored = Math.abs(aim.x - h.x) < 27 && Math.abs(aim.y - h.y) < 31
        } else {
          idx =
            available().find((q) => Math.hypot((q.x - aim!.x) / 27, (q.y - aim!.y) / 21) < 1)?.i ?? -1
          scored = idx !== -1
        }
        t = 0
        flight = true
        fx('wind')
      }
      function endRound() {
        busy = true
        running = false
        s.starts = false
        if (p) g.finish(result(g.score), g.score.join(' – ') + ' baskets')
        else g.pass('Your round is next')
      }
      paint()
      g.animate((dt) => {
        if (!running || busy) return
        if (hoops) {
          s.ms = Math.max(0, s.ms - dt)
          if (Math.ceil(s.ms / 1000) !== last) {
            last = Math.ceil(s.ms / 1000)
            hint()
            g.save()
          }
          if (!s.ms && !flight) {
            endRound()
            return false
          }
        }
        flash -= dt
        if (flight) {
          const prev = t
          t += dt / (hoops ? 555 : 670)
          if (prev < 1 && t >= 1) {
            if (scored) {
              fx(hoops ? 'swish' : 'splash')
              g.after(80, () => fx('score', 0.6))
            } else fx('bounce')
          }
          if (t >= 1.38) {
            flight = false
            aim = undefined
            flash = 430
            feedback = scored ? (hoops ? 'Swish!' : '+1 cup') : 'Miss'
            if (scored) {
              g.score[p]++
              if (!hoops) s.hit[p].push(idx)
            }
            g.label(String(g.score[0]), String(g.score[1]))
            if (!hoops) {
              s.shots++
              if (!available().length || s.shots === 2) {
                busy = true
                g.after(480, () => {
                  s.shots = 0
                  if (!available().length) g.finish(p, 'Cleared every cup!')
                  else g.pass(g.score[p] + ' cups cleared')
                })
                return paint()
              }
              hint()
            }
            g.save()
          }
        }
        if (hoops || flight || flash > -100) paint()
      })
    },
  })
}

const sequence = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5]
function dartScore(pt: Point) {
  const x = pt.x - 180,
    y = pt.y - 193,
    r = Math.hypot(x, y)
  if (r > 139) return 0
  if (r < 7) return 50
  if (r < 16) return 25
  const index = Math.floor(((Math.atan2(x, -y) / TAU) * 20 + 20.5) % 20)
  return sequence[index] * (r >= 130 ? 2 : r >= 77 && r <= 86 ? 3 : 1)
}
function dartBoard(c: Brush) {
  circle(c, 180, 193, 167, '#1e1d29', '#5c607a', 6)
  for (let i = 0; i < 20; i++) {
    const a = (i * TAU) / 20 - Math.PI / 2
    for (const r of [139, 130, 86, 77]) {
      c.beginPath()
      c.moveTo(180, 193)
      c.arc(180, 193, r, a - Math.PI / 20, a + Math.PI / 20)
      c.closePath()
      c.fillStyle =
        r === 139 || r === 86 ? (i % 2 ? '#13955e' : '#e1414b') : i % 2 ? '#ffe7bd' : '#211d28'
      c.fill()
      c.lineWidth = 1
      c.strokeStyle = '#babcc2'
      c.stroke()
    }
    text(c, 180 + 151 * Math.cos(a), 193 + 151 * Math.sin(a), String(sequence[i]), 14)
  }
  circle(c, 180, 193, 16, '#209358', '#fff')
  circle(c, 180, 193, 7, '#e1414b', '#fff')
}
function target(arch: boolean) {
  return game({
    id: arch ? 'archery' : 'darts',
    title: arch ? 'Archery' : 'Darts',
    category: 'Sports',
    rules:
      'Hold anywhere and drag to guide the moving sight. Release to shoot. ' +
      (arch
        ? 'Allow for crosswind. Each player shoots three arrows per round. Highest total wins.'
        : 'Throw three darts per turn. Outer and inner narrow rings double and triple a sector. Reach exactly zero. If you go below zero, the turn is erased.'),
    modes: arch ? ['1 round', '3 rounds'] : ['101', '301'],
    init: (m) => ({
      hits: [] as Point[],
      round: 0,
      wind: random(9) - 4,
      totals: [m ? 301 : 101, m ? 301 : 101],
      before: m ? 301 : 101,
    }),
    draw(g) {
      const { s, p } = g,
        { c, pointer } = field(g, 472)
      let hold = false,
        busy = false,
        elapsed = 0,
        origin: Point = { x: 0, y: 0 },
        shot: Point | undefined,
        feedback = ''
      const cross = () => ({
        x: clamp(180 + origin.x + Math.sin(elapsed * 3.4) * 13, 8, 352),
        y: clamp(193 + origin.y + Math.cos(elapsed * 4.8) * 10, 7, 361),
      })
      const labels = () => g.label(...((arch ? g.score : s.totals).map(String) as [string, string]))
      function hint() {
        g.info((arch ? 'Arrow ' : 'Dart ') + (s.hits.length + 1) + '/3 · Hold, drag and release')
      }
      labels()
      hint()
      function draw() {
        if (arch) {
          sky(c, false)
          c.fillStyle = shade(c, 286, 190, '#a6cb4e', '#38824a')
          c.fillRect(0, 286, 360, 200)
          for (const j of [-1, 1]) line(c, 180 + j * 76, 243, 180 + j * 115, 430, '#8f5a31', 16)
          circle(c, 180, 193, 149, '#b8693e', '#6d402d', 6)
          for (let i = 10; i > 0; i--)
            circle(
              c,
              180,
              193,
              i * 14,
              ['#ffc52e', '#ff4446', '#48a9f7', '#302b3e', '#fff9ec'][Math.floor((i - 1) / 2)],
              '#14152688',
            )
          text(c, 180, 193, '+', 13, '#232038')
          rounded(c, 97, 8, 166, 30, 15, '#162646a6')
          text(
            c,
            180,
            23,
            'Wind  ' + (s.wind < 0 ? '←  ' : s.wind > 0 ? '→  ' : '') + Math.abs(s.wind) + ' m/s',
            15,
          )
        } else {
          c.fillStyle = shade(c, 0, 472, '#482469', '#141028')
          c.fillRect(0, 0, 360, 472)
          dartBoard(c)
        }
        for (const b of s.hits) {
          const l = arch ? 63 : 34
          circle(c, b.x, b.y, 4, '#321c37', '#fff')
          line(c, b.x, b.y, b.x + l, b.y - l, '#402b36', 4)
          line(c, b.x, b.y - 1, b.x + l, b.y - l - 1, '#ffd592', 2)
          line(c, b.x + l - 8, b.y - l + 7, b.x + l + 6, b.y - l - 7, p ? '#ec445e' : '#6757ff', 8)
        }
        if (hold || shot) {
          const { x, y } = shot ?? cross()
          circle(c, x, y, 13, '#fff1', '#fff', 2)
          circle(c, x, y, 2, '#272234', '#fff')
          for (const dx of [1, -1]) {
            line(c, x + dx * 9, y, x + dx * 20, y, '#151427', 2)
            line(c, x, y + dx * 9, x, y + dx * 20, '#151427', 2)
          }
        }
        rounded(c, 27, 381, 306, 68, 22, '#17162eca')
        text(c, 180, 403, feedback || 'Drag here to aim', 18)
        text(
          c,
          180,
          428,
          arch ? 'Round ' + (s.round + 1) + '  ·  ' + g.score[p] + ' points' : s.totals[p] + ' to go',
          14,
          '#d0c0ff',
        )
      }
      let start: Point
      pointer.down = (pt) => {
        if (!busy) {
          start = pt
          origin = { x: 0, y: 0 }
          hold = true
          feedback = ''
        }
      }
      pointer.move = (pt) => {
        if (hold) origin = { x: (pt.x - start.x) * 1.24, y: (pt.y - start.y) * 1.24 }
      }
      pointer.cancel = () => {
        hold = false
        draw()
      }
      pointer.up = (pt) => {
        if (!hold) return
        pointer.move(pt)
        hold = false
        busy = true
        shot = cross()
        fx('wind')
        const hit = { x: shot.x + (arch ? s.wind * 6 : 0), y: shot.y }
        g.after(155, () => {
          shot = undefined
          s.hits.push(hit)
          const points = arch
            ? Math.max(0, 10 - Math.floor(dist(hit, { x: 180, y: 193 }) / 14))
            : dartScore(hit)
          if (arch) g.score[p] += points
          else s.totals[p] -= points
          const bust = !arch && s.totals[p] < 0
          if (bust) s.totals[p] = s.before
          feedback = bust
            ? 'Bust!'
            : points === 0
              ? 'Miss'
              : points === 50
                ? 'Bullseye!'
                : points + ' points'
          fx(bust ? 'error' : points >= (arch ? 9 : 25) ? 'score' : 'wood')
          draw()
          labels()
          g.after(710, () => {
            if (!arch && !s.totals[p]) return g.finish(p, 'Checked out with ' + points)
            if (!bust && s.hits.length < 3) {
              busy = false
              hint()
              g.save()
              return
            }
            if (p) {
              s.round++
              s.wind = random(9) - 4
            }
            if (arch && s.round >= (g.mode ? 3 : 1))
              return g.finish(result(g.score), g.score.join(' – ') + ' points')
            s.before = s.totals[g.o]
            s.hits = []
            g.pass(bust ? 'Bust!' : '')
          })
        })
      }
      draw()
      g.animate((dt) => {
        elapsed += dt / 1000
        if (hold || shot) draw()
      })
    },
  })
}
import tank from './tanks'
export const sports = [tank, throwing(false), throwing(true), target(false), target(true)]
