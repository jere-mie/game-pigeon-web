import { $, clamp, range, game, result, random } from './shared'
import { circle, dist, field, line, rounded, shade, text, type Point } from './canvas'
import { fx } from './sound'

const xAt = (p: number) => (p ? 308 : 52)
const tank = game({
  id: 'tanks',
  title: 'Tanks',
  category: 'Arcade',
  rules:
    'Drag on the landscape to aim. Set power and fire across the hill. Wind bends the shell. Blasts damage both tanks and dig craters. Knock out the other tank or have more health after ten volleys.',
  modes: ['Canyon', 'Dunes'],
  init: (m) => ({
    hp: [100, 100],
    a: [0.88, 0.88],
    power: [77, 77],
    turn: 0,
    wind: random(7) - 3,
    ground: range(361).map((x) =>
      m
        ? 332 + Math.cos(x / 35) * 26 + Math.sin(x / 15) * 11
        : 362 + Math.sin(x / 49) * 24 - 84 * Math.exp(-((x - 175) ** 2) / 2600),
    ),
  }),
  draw(g) {
    const { s, p } = g
    const { c, pointer } = field(
      g,
      475,
      `<div class="shot"><label>Power<input type="range" min="25" max="100" aria-label="Power" value="${s.power[p]}"></label><button class="primary" id="fire">Fire</button></div>`,
      240,
    )
    const d = p ? -1 : 1,
      slider = $('input', g.stage) as HTMLInputElement
    const tankPos = (j: number) => ({ x: xAt(j), y: s.ground[xAt(j)] - 14 })
    const from = tankPos(p)
    let busy = false,
      t = 0,
      impact: Point | undefined,
      age = 0,
      dragging = false,
      bullet: Point | undefined
    const projectile = (time: number) => {
      const speed = 3.85 * s.power[p],
        travel = 25 + speed * time
      return {
        x: from.x + d * Math.cos(s.a[p]) * travel + s.wind * time * time * 5,
        y: from.y - 7 - Math.sin(s.a[p]) * travel + 169 * time * time,
      }
    }
    const labels = () => g.label(s.hp[0] + ' HP', s.hp[1] + ' HP')
    labels()
    g.info('Drag to aim · Volley ' + (1 + Math.floor(s.turn / 2)) + ' of 10')
    function draw() {
      c.fillStyle = shade(c, 0, 435, '#278cdc', '#8edcfb', '#fff2ce', '#e8763d')
      c.fillRect(0, 0, 360, 475)
      circle(c, 263, 113, 56, '#ffffff38')
      circle(c, 263, 113, 39, '#fff8ce')
      for (const [x, y, w] of [
        [-15, 242, 82],
        [51, 211, 40],
        [81, 249, 34],
        [250, 244, 90],
        [305, 195, 73],
      ]) {
        rounded(c, x, y, w, 200, 15, '#be7358')
        rounded(c, x, y, w, 16, 7, '#ed9968')
      }
      c.beginPath()
      c.moveTo(0, 475)
      s.ground.forEach((y, x) => c.lineTo(x, y))
      c.lineTo(360, 475)
      c.closePath()
      c.fillStyle = shade(c, 256, 219, '#ffb445', '#bc4c2b', '#612837')
      c.fill()
      c.strokeStyle = '#ffdb88'
      c.lineWidth = 5
      c.stroke()
      for (let i = 0; i < 165; i++) {
        const x = (i * 91) % 360,
          y = s.ground[x] + 13 + ((i * i) % 124)
        circle(c, x, y, (i % 3) + 1, i % 2 ? '#72342655' : '#ffca7255')
      }
      for (const j of [0, 1]) {
        const { x, y } = tankPos(j),
          dir = j ? -1 : 1,
          color = j ? '#ffb535' : '#895fff'
        rounded(c, x - 24, y, 48, 16, 8, '#302640')
        for (let i = -2; i <= 2; i++) circle(c, x + i * 8, y + 8, 3.5, '#55546e', '#171326')
        line(c, x, y - 6, x + Math.cos(s.a[j]) * dir * 29, y - 6 - Math.sin(s.a[j]) * 29, '#262642', 8)
        rounded(c, x - 14, y - 15, 28, 13, 6, color)
        rounded(c, x - 23, y - 7, 46, 12, 5, color)
        rounded(c, x - 20, y + 26, 40, 6, 3, '#402131')
        rounded(c, x - 20, y + 26, (40 * s.hp[j]) / 100, 6, 3, '#80ff8b')
      }
      if (!busy)
        for (let i = 1; i < 10; i++) {
          const b = projectile(i * 0.045)
          circle(c, b.x, b.y, 2.4, '#fff', '#222a5066')
        }
      if (bullet) {
        for (let i = 0; i < 12; i++) {
          const b = projectile(Math.max(0, t - i * 0.011))
          circle(c, b.x, b.y, 3, '#ffffff4d')
        }
        circle(c, bullet.x, bullet.y, 5, '#311c38', '#ffa636', 2)
      }
      if (impact) {
        for (let i = 0; i < 26; i++) {
          const l = age * 0.12 * (0.5 + (i % 4) * 0.17)
          circle(
            c,
            impact.x + Math.cos(i * 9) * l,
            impact.y + Math.sin(i * 9) * l,
            Math.max(1, 19 - age * 0.032),
            i % 2 ? '#ffda4b' : '#ff6323',
          )
        }
      }
      rounded(c, 93, 15, 174, 53, 18, '#102956a8')
      text(
        c,
        180,
        32,
        'Wind  ' + (s.wind > 0 ? '→ ' : s.wind < 0 ? '← ' : '') + Math.abs(s.wind) + ' m/s',
        16,
      )
      text(
        c,
        180,
        53,
        Math.round((s.a[p] * 180) / Math.PI) + '°  ·  ' + s.power[p] + '% power',
        13,
        '#fff6cb',
      )
    }
    draw()
    function aim(pt: Point) {
      if (busy || !dragging) return
      s.a[p] = clamp(Math.atan2(from.y - 7 - pt.y, Math.max(1, d * (pt.x - from.x))), 0.04, 1.52)
      draw()
    }
    pointer.down = (pt) => {
      dragging = true
      aim(pt)
    }
    pointer.move = aim
    pointer.cancel = () => {
      dragging = false
    }
    pointer.up = (pt) => {
      aim(pt)
      dragging = false
    }
    slider.oninput = () => {
      s.power[p] = +slider.value
      draw()
    }
    $('#fire').onclick = () => {
      if (busy) return
      busy = true
      slider.disabled = true
      fx('boom', 0.55)
      g.animate((dt) => {
        if (impact) {
          age += dt
          draw()
          if (age > 510) {
            impact = undefined
            draw()
            end()
            return false
          }
          return
        }
        const steps = Math.ceil(dt / 5)
        for (let i = 0; i < steps; i++) {
          t += (dt / steps) * 0.0014
          bullet = projectile(t)
          const { x, y } = bullet
          if (x < 0 || x > 360 || t > 3.2) {
            g.info('Out of range')
            end()
            return false
          }
          if (y >= s.ground[Math.round(x)] || dist(bullet, tankPos(1 - p)) <= 22) {
            impact = bullet
            bullet = undefined
            fx('boom')
            for (let j = 0; j < 2; j++)
              s.hp[j] = Math.max(
                0,
                s.hp[j] - Math.round(70 * Math.max(0, 1 - dist(tankPos(j), impact) / 89)),
              )
            for (let k = 0; k <= 360; k++)
              if (Math.abs(x - k) < 33)
                s.ground[k] = Math.min(416, Math.max(s.ground[k], y + Math.sqrt(33 ** 2 - (x - k) ** 2)))
            labels()
            break
          }
        }
        draw()
      })
    }
    function end() {
      s.turn++
      g.after(450, () => {
        if (s.hp.includes(0) || s.turn >= 20)
          return g.finish(result(s.hp), s.hp.join(' – ') + ' health left')
        if (s.turn % 2 === 0) s.wind = random(7) - 3
        g.pass()
      })
    }
  },
})
export default tank
