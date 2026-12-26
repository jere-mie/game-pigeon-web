import { $, each, icon, escapeText, random, range, result, shuffled, game, type Turn } from './shared'
import { fx } from './sound'

let lexicon: Set<string> | undefined
async function dictionary() {
  if (!lexicon) {
    const res = await fetch(import.meta.env.BASE_URL + 'words.txt')
    if (!res.ok) throw new Error()
    lexicon = new Set((await res.text()).trim().split(/\s+/))
  }
  return lexicon
}
const banks = [
  'action artist basket bottle bridge bright bubble bucket button camera candle carpet carton castle change cherry circle copper create danger desert doctor dragon easter eleven escape flower forest friend frozen garden gravel hammer hiding hungry hunter island kettle kitten ladder listen market master mirror monkey nature number orange palace parent pencil pickle pillow pirate planet player pocket poster puzzle racing random reader record repeat riding rocket rubber sailor school scream screen search season shaped silver simple singer smiles spiral spirit sports spring square stable stared stolen stones stream stride stripe summer tennis thread ticket trains travel tunnel violin winter wonder yellow',
  'agent apple beach black board bread break chair clean clock cloud coast dance dream field fight fruit glass grass green heart hello honey horse house lemon light month mouse music ocean paint panel peach piano pilot plane point river rough share sheep snail sound stone sugar table tower trail watch water world',
  'air and arm art bad bag bat bee bug bus car cat cow cup day dig dog dug ear eat egg fin fox fun hat hay hit hot ill jet key lip log low mug oil one pen pie pig pot red run sea sit sky sun tea tin toy try two web win',
].map((line) => line.toUpperCase().split(' '))
function nearby(i: number, j: number) {
  return Math.abs((i % 4) - (j % 4)) <= 1 && Math.abs(Math.floor(i / 4) - Math.floor(j / 4)) <= 1
}
function possible(tiles: string[], adjacent: boolean) {
  const starts: Record<string, number[]> = {}
  const lower = tiles.map((t) => t.toLowerCase())
  lower.forEach((t, i) => (starts[t[0]] ??= []).push(i))
  function fits(w: string, offset: number, used: number, last: number): boolean {
    if (offset === w.length) return true
    const options = starts[w[offset]]
    if (!options) return false
    for (const i of options) {
      if (
        used & (1 << i) ||
        (adjacent && last !== -1 && !nearby(i, last)) ||
        !w.startsWith(lower[i], offset)
      )
        continue
      if (fits(w, offset + lower[i].length, used | (1 << i), i)) return true
    }
    return false
  }
  const valid: string[] = []
  for (const w of lexicon ?? []) if (fits(w, 0, 0, -1)) valid.push(w.toUpperCase())
  return valid.sort((a, b) => b.length - a.length)
}
const points = (word: string) => 50 * (word.length - 2) * (word.length - 1)
function puzzle(id: string) {
  const parts = banks.map((bank) => bank[random(bank.length)])
  let tiles: string[]
  if (id === 'trail') {
    // Seed a winding path to guarantee full words, then rotate or mirror it.
    const paths = [0, 1, 5, 4, 8, 12, 13, 9, 10, 14, 15, 11, 7, 6, 2, 3]
    const letters = [...shuffled(parts).join('')]
    while (letters.length < paths.length) letters.push('EAIONRST'[random(8)])
    tiles = range(16).map((i) => letters[paths.indexOf(i)])
    for (let i = random(4); i > 0; i--)
      tiles = tiles.map((_, j) => tiles[12 - 4 * (j % 4) + Math.floor(j / 4)])
    if (random(2)) tiles.reverse()
  } else if (id === 'tiles') {
    const [a, b, c] = parts
    tiles = shuffled([
      a.slice(0, 2),
      a.slice(2, 4),
      ...a.slice(4),
      b.slice(0, 2),
      ...b.slice(2),
      ...c,
      'EAIOU'[random(5)],
    ])
  } else tiles = shuffled([...parts[0]])
  return { tiles, found: [[] as string[], [] as string[]], ms: 0, started: false }
}
type State = ReturnType<typeof puzzle>
function wordGame(id: string, title: string, rules: string) {
  return game({
    id,
    title,
    category: 'Words',
    modes: ['60 seconds', '90 seconds'],
    init: () => puzzle(id),
    rules:
      rules +
      ' Find unique words of at least three letters. Longer words score more. Both players get the same letters and time.',
    recap: (s) => {
      const found = new Set(s.found.flat())
      const missed = possible(s.tiles, id === 'trail').filter((w) => !found.has(w))
      return `<details><summary>Words found</summary>${s.found.map((a, i) => `<p>Player ${i + 1} · ${escapeText(a.join(', ')) || 'None'}</p>`).join('')}</details><details><summary>Missed words (${missed.length})</summary><p class="missed">${missed.join(' · ') || 'Found them all!'}</p></details>`
    },
    draw(g: Turn<State>) {
      const { p, s } = g,
        trail = id === 'trail',
        duration = 60 + g.mode * 30
      g.label('—', '—')
      g.info('Get ready · ' + duration + ' seconds')
      g.stage.innerHTML = `<div class="wordStart"><img src="./art/${id}.webp" alt=""><button class="primary" disabled>Loading words…</button></div>`
      dictionary()
        .then((words) => {
          if (!g.active()) return
          const start = $('.wordStart button') as HTMLButtonElement
          start.disabled = false
          start.textContent = s.started ? 'Continue round' : 'Start timer'
          start.onclick = () => play(words)
        })
        .catch(() => {
          if (!g.active()) return
          g.info('Couldn’t load the dictionary')
          const b = $('.wordStart button') as HTMLButtonElement
          b.disabled = false
          b.textContent = 'Try again'
          b.onclick = g.redraw
        })
      function play(words: Set<string>) {
        if (!s.started) {
          s.ms = duration * 1000
          s.started = true
          g.save()
        }
        let last = 0,
          path: number[] = [],
          pointer: number | undefined,
          drag = false,
          feedback = 0
        const word = () => path.map((i) => s.tiles[i]).join('')
        const found = s.found[p]
        g.info(trail ? 'Drag through neighboring letters' : 'Tap tiles in order, then submit')
        g.stage.innerHTML = `<div class="timer"><div></div></div><div class="spelling"></div><div class="letters"></div><div class="row"><button id="del" aria-label="Delete letter">${icon('Delete')}</button>${trail ? '' : '<button id="mix" aria-label="Shuffle">' + icon('Shuffle') + '</button>'}<button id="send" class="primary">Submit ${icon('Check', 17)}</button></div><div class="found"></div>`
        function update() {
          $('.spelling').textContent = word() || '· · ·'
          each('.letters button', (b, i) => {
            b.classList.toggle('chosen', path.includes(i))
            b.classList.toggle('tail', i === path[path.length - 1])
          })
          if (trail) {
            const pad = $('.letters')
            pad.querySelector('svg')?.remove()
            // Connect the edges, keeping each letter legible under the swipe.
            if (path.length > 1) {
              const links = path.slice(1).map((to, k) => {
                const from = path[k]
                const x = (from % 4) * 100 + 50
                const y = Math.floor(from / 4) * 100 + 50
                const dx = (to % 4) - (from % 4)
                const dy = Math.floor(to / 4) - Math.floor(from / 4)
                return `M${x + 30 * dx},${y + 30 * dy}l${40 * dx},${40 * dy}`
              })
              pad.insertAdjacentHTML(
                'beforeend',
                `<svg class="trace" aria-hidden="true" viewBox="0 0 400 400"><path d="${links.join(' ')}" stroke="#e3d6ff" stroke-width="9" fill="none" stroke-linecap="round"/></svg>`,
              )
            }
          }
          $('.found').textContent = found.slice(-8).reverse().join('  ·  ')
        }
        function add(i: number) {
          const j = path[path.length - 1]
          if (i === undefined || i < 0 || i === j) return
          if (trail && path[path.length - 2] === i) {
            path.pop()
            update()
            return
          }
          if (path.includes(i)) return
          if (trail && path.length && !nearby(i, j)) return
          path.push(i)
          fx('tick')
          update()
        }
        function send() {
          const w = word()
          if (!w) return
          const valid = words.has(w.toLowerCase()) && !found.includes(w)
          if (valid) {
            found.push(w)
            g.score[p] += points(w)
            g.save()
            fx('score')
          } else fx('error')
          feedback = 720
          g.info(
            valid
              ? w + '   +' + points(w)
              : found.includes(w)
                ? 'Already found'
                : w.length < 3
                  ? 'Use at least three letters'
                  : 'Word not found',
          )
          path = []
          update()
        }
        const pad = $('.letters')
        function paint() {
          pad.innerHTML = s.tiles.map((t) => `<button><span>${escapeText(t)}</span></button>`).join('')
          each('.letters button', (b, i) => {
            b.onclick = (e) => {
              if (!trail || e.detail === 0) add(i)
            }
            if (trail)
              b.onpointerdown = (e) => {
                if (pointer !== undefined) return
                e.preventDefault()
                pointer = e.pointerId
                drag = false
                pad.setPointerCapture(pointer)
                add(i)
              }
          })
          update()
        }
        if (trail) {
          pad.onpointermove = (e) => {
            if (pointer !== e.pointerId) return
            const b = document.elementFromPoint(e.clientX, e.clientY)?.closest('button')
            if (!b || b.parentElement !== pad) return
            const i = Array.from(pad.children).indexOf(b)
            if (i !== path[path.length - 1]) {
              drag = true
              add(i)
            }
          }
          pad.onpointerup = pad.onpointercancel = (e) => {
            if (pointer === e.pointerId) {
              pointer = undefined
              if (drag) send()
            }
          }
        } else
          $('#mix').onclick = () => {
            s.tiles = shuffled(s.tiles)
            path = []
            fx('wind')
            paint()
          }
        $('#del').onclick = () => {
          path.pop()
          update()
        }
        $('#send').onclick = send
        paint()
        g.animate((dt) => {
          s.ms = Math.max(0, s.ms - dt)
          const secs = Math.ceil(s.ms / 1000)
          if (secs !== last) {
            last = secs
            g.save()
            if (secs <= 5) fx('tick')
          }
          $('.timer div').style.width = s.ms / (duration * 10) + '%'
          g.label(...([0, 1].map((j) => (j === p ? String(g.score[p]) : '—')) as [string, string]))
          if (feedback <= 0) g.info(secs + 's left · ' + found.length + ' words')
          else feedback -= dt
          if (s.ms <= 0) {
            s.started = false
            if (p) g.finish(result(g.score), g.score.join(' – ') + ' points')
            else g.pass('Your timed round is next')
            return false
          }
        })
      }
    },
  })
}
export const words = [
  wordGame(
    'trail',
    'Word Trail',
    'Drag across adjoining tiles, including diagonals, and release to submit. You can also tap letters and submit.',
  ),
  wordGame('scramble', 'Anagrams', 'Rearrange six letters into words. Shuffle to see new patterns.'),
  wordGame(
    'tiles',
    'Word Links',
    'Build words with single letters and pairs. Paired letters always stay together.',
  ),
]
