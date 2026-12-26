import '@fontsource/fredoka/latin-600.css'
import '@fontsource/fredoka/latin-700.css'
import './style.css'
import './games.css'
import { $, each, icon, button, avatar, range, escapeText, random, type Game, type Turn } from './shared'
import { audioOn, unlock, fx } from './sound'
import { boards } from './boards'
import { privateGames } from './private'
import { words } from './words'
import { sports } from './sports'
import { tables } from './tables'

const order =
  'pool pong hoops golf darts four trail tanks chess fleet archery eights nine checkers mancala scramble shuffle reversi flood questions gomoku ice tiles boxes'.split(
    ' ',
  )
const games: Game[] = [...boards, ...privateGames, ...words, ...sports, ...tables].sort(
  (a, b) => order.indexOf(a.id) - order.indexOf(b.id),
)
const find = (id: string) => games.find((g) => g.id === id)!
const app = $('#app'),
  modal = $('dialog') as HTMLDialogElement
interface Match {
  id: string
  mode: number
  p: number
  score: number[]
  state: any
  turn: number
  msg: string
}
interface RecordEntry {
  id: string
  winner: number
  when: number
  names: string[]
  msg: string
}
function read<T>(key: string, def: T): T {
  try {
    return JSON.parse(localStorage.getItem('passplay.' + key)!) ?? def
  } catch {
    return def
  }
}
function write(key: string, v: unknown) {
  try {
    localStorage.setItem('passplay.' + key, JSON.stringify(v))
  } catch {}
}
const prefs = read('profile', {
  names: ['Player 1', 'Player 2'],
  faces: [0, 1],
  favorites: [] as string[],
  sound: true,
  history: [] as RecordEntry[],
})
const saves = read<Record<string, Match>>('matches3', {})
function remember() {
  write('profile', prefs)
}
audioOn(prefs.sound)
let filter = 'All games',
  query = '',
  top = 0,
  session: Match | undefined,
  version = 0
const names = () => prefs.names.map(escapeText)
const face = (i: number) => avatar(prefs.faces[i])
const categories: Record<string, string> = {
  'All games': 'LayoutGrid',
  Sports: 'Volleyball',
  Board: 'Dices',
  Arcade: 'Gamepad2',
  Words: 'WholeWord',
  Favorites: 'Heart',
}
document.addEventListener('pointerdown', unlock, { passive: true })
document.addEventListener('keydown', unlock)
document.addEventListener(
  'click',
  (e) => {
    if ((e.target as Element).closest('button') && !session) fx()
  },
  true,
)
function soundButton() {
  const el = $('#sound')
  el.title = prefs.sound ? 'Mute sound' : 'Enable sound'
  el.setAttribute('aria-label', el.title)
  el.innerHTML = icon(prefs.sound ? 'Volume2' : 'VolumeX')
  el.onclick = () => {
    prefs.sound = !prefs.sound
    audioOn(prefs.sound)
    unlock()
    if (prefs.sound) fx()
    remember()
    soundButton()
  }
}
function popup(title: string, body: string) {
  modal.innerHTML = `<section class="sheet">${button('close', 'Close', 'X')}<h2 id="modalTitle">${title}</h2>${body}</section>`
  $('#close').onclick = () => modal.close()
  if (!modal.open) modal.showModal()
  modal.scrollTop = 0
}
modal.onclick = (e) => {
  if (e.target === modal) modal.close()
}
function players() {
  const faces = [...prefs.faces]
  popup(
    'Players',
    `<form>${[0, 1]
      .map(
        (i) =>
          `<label for="name${i}">Player ${i + 1}</label><input id="name${i}" type="text" maxlength="14" autocomplete="off" value="${names()[i]}"><div class="faces">${range(
            6,
          )
            .map(
              (f) =>
                `<button type="button" aria-label="Avatar ${f + 1}" aria-pressed="${faces[i] === f}">${avatar(f)}</button>`,
            )
            .join('')}</div>`,
      )
      .join('')}<button class="primary">Save players ${icon('Check')}</button></form>`,
  )
  each('.faces', (row, i) =>
    each(
      'button',
      (b, j) =>
        (b.onclick = () => {
          if (faces[1 - i] === j) faces[1 - i] = faces[i]
          faces[i] = j
          each('.faces', (r, k) =>
            each('button', (el, l) => el.setAttribute('aria-pressed', String(l === faces[k])), r),
          )
        }),
      row,
    ),
  )
  $('form').onsubmit = (e) => {
    e.preventDefault()
    prefs.names = [0, 1].map(
      (i) => ($('#name' + i) as HTMLInputElement).value.trim() || 'Player ' + (i + 1),
    )
    prefs.faces = faces
    remember()
    modal.close()
    home()
  }
}
function records() {
  const h = prefs.history
  popup(
    'Scoreboard',
    `<div class="stats">${[0, 1].map((i) => `<div>${face(i)}<strong>${names()[i]}</strong>${h.filter((r) => r.winner === i).length} wins</div>`).join('')}</div><h3>Recent games</h3>${h.map((r) => `<div class="record"><img src="./art/${r.id}.webp" alt=""><div><b>${find(r.id).title}</b><small>${r.winner === -1 ? 'Draw' : escapeText(r.names[r.winner]) + ' won'}</small></div><small>${new Date(r.when).toLocaleDateString()}</small></div>`).join('') || '<p>Finish your first game to see the result here.</p>'}`,
  )
}
function home() {
  session = undefined
  version++
  document.title = 'Passplay • Two-player arcade'
  app.innerHTML = `<header><div class="wrap bar"><div class="brand"><img src="./pad.svg" alt="">Passplay</div><div class="actions"><button id="players" aria-label="Edit players" title="Edit players">${face(0)}<span>${names()[0]}</span><i>vs</i>${face(1)}<span>${names()[1]}</span>${icon('Pencil', 15)}</button><div class="divider"></div>${button('history', 'Scoreboard', 'Trophy')}${button('sound', 'Sound', 'Volume2')}</div></div></header>
 <main class="wrap lobby"><div class="heading"><h1>Pick a game<svg width="38" height="40" viewBox="0 0 38 40" aria-hidden="true"><path d="M6 15L9 4M14 21L27 11M17 30L29 32" stroke="#ffce51" stroke-linecap="round" stroke-width="5"/></svg></h1>
 <div class="tools"><label class="search">${icon('Search', 20)}<input type="search" placeholder="Search games" aria-label="Search games" value="${escapeText(query)}"></label><button id="random">${icon('Shuffle', 20)}<span>Random</span></button></div></div>
 <nav aria-label="Categories">${Object.entries(categories)
   .map(([c, i]) => `<button aria-pressed="${filter === c}">${icon(i, 18)}${c}</button>`)
   .join('')}</nav>
 <div id="grid"></div></main>`
  $('#players').onclick = players
  $('#history').onclick = records
  soundButton()
  each(
    'nav button',
    (btn, i) =>
      (btn.onclick = () => {
        filter = Object.keys(categories)[i]
        each('nav button', (b, j) => b.setAttribute('aria-pressed', String(i === j)))
        btn.scrollIntoView({ block: 'nearest', inline: 'nearest' })
        cards()
      }),
  )
  $('.search input').oninput = (e) => {
    query = (e.target as HTMLInputElement).value
    cards()
  }
  $('#random').onclick = () => {
    const list = visible()
    if (list.length) preview(list[random(list.length)])
  }
  cards()
}
function visible() {
  return games.filter(
    (g) =>
      (filter === 'All games' ||
        filter === g.category ||
        (filter === 'Favorites' && prefs.favorites.includes(g.id))) &&
      g.title.toLowerCase().replace(/[- ]/g, '').includes(query.toLowerCase().replace(/[- ]/g, '')),
  )
}
function cards() {
  const list = visible()
  ;($('#random') as HTMLButtonElement).disabled = !list.length
  $('#grid').innerHTML =
    list
      .map(
        (
          g,
        ) => `<article data-game="${g.id}"><button class="cover"><img src="./art/${g.id}.webp" alt=""><span>${g.title}</span>${saves[g.id] ? `<small>${icon('Play', 12)} Resume</small>` : ''}</button>
 <button class="fav" aria-pressed="${prefs.favorites.includes(g.id)}" aria-label="Favorite ${g.title}">${icon('Heart', 19)}</button></article>`,
      )
      .join('') ||
    `<div class="empty">${icon(query ? 'Search' : 'Heart', 36)}<h2>${query ? 'No matching games' : 'No favorites yet'}</h2><p>${query ? 'Try another title or category.' : 'Tap the heart on a game to save it here.'}</p><button class="soft" id="reset">Show all games</button></div>`
  if (!list.length)
    $('#reset').onclick = () => {
      query = ''
      filter = 'All games'
      home()
    }
  each('article', (a, i) => {
    const g = list[i]
    $('.cover', a).onclick = () => preview(g)
    $('.fav', a).onclick = (e) => {
      const f = prefs.favorites
      if (f.includes(g.id)) f.splice(f.indexOf(g.id), 1)
      else {
        f.push(g.id)
        fx('score', 0.45)
      }
      remember()
      ;(e.currentTarget as HTMLElement).setAttribute('aria-pressed', String(f.includes(g.id)))
      if (filter === 'Favorites') cards()
    }
  })
}
function preview(game: Game) {
  const prev = saves[game.id]
  let mode = prev?.mode ?? 0
  popup(
    game.title,
    `<img class="hero" alt="" src="./art/${game.id}.webp"><p>${game.rules}</p><div class="duo">${face(0)}${names()[0]}<i>vs</i>${face(1)}${names()[1]}</div>
 ${prev ? `<button id="resume" class="primary">Resume · Turn ${prev.turn}${icon('Play', 18)}</button>` : ''}
 ${game.modes ? `<div class="modes">${game.modes.map((m, i) => `<button aria-pressed="${mode === i}">${m}</button>`).join('')}</div>` : ''}
 <button id="start" class="${prev ? 'soft' : 'primary'}">${prev ? 'New game' : 'Play now'} ${icon('ArrowRight', 20)}</button>`,
  )
  each(
    '.modes button',
    (b, i) =>
      (b.onclick = () => {
        mode = i
        each('.modes button', (c, j) => c.setAttribute('aria-pressed', String(j === mode)))
      }),
  )
  if (prev) $('#resume').onclick = () => launch(prev, true)
  $('#start').onclick = () => {
    if (!prev) return start(game, mode)
    popup(
      'Start over?',
      `<p>This will replace your saved game of ${game.title}.</p><button id="yes" class="primary">New game</button>`,
    )
    $('#yes').onclick = () => start(game, mode)
  }
}
function start(game: Game, mode: number) {
  launch({ id: game.id, p: 0, turn: 1, mode, score: [0, 0], state: game.init(mode), msg: '' }, false)
}
function launch(m: Match, resume: boolean) {
  modal.close()
  if (!session) {
    top = scrollY
    history.pushState({ game: true }, '', '#play')
  }
  session = m
  scrollTo(0, 0)
  document.title = find(m.id).title + ' • Passplay'
  save(m)
  if (resume) handoff(m, true)
  else render(m)
}
function save(m: Match) {
  saves[m.id] = JSON.parse(JSON.stringify(m))
  write('matches3', saves)
}
function leave() {
  if (history.state?.game) history.back()
  else back()
}
function back() {
  modal.close()
  home()
  scrollTo(0, top)
}
window.onpopstate = () => {
  if (session) back()
  if (location.hash) history.replaceState(null, '', location.pathname)
}
if (location.hash) history.replaceState(null, '', location.pathname)
function frame(m: Match) {
  version++
  app.innerHTML = `<main class="game"><div class="gamebar">${button('back', 'Back to games', 'ArrowLeft')}<h2>${find(m.id).title}</h2>${button('sound', 'Sound', 'Volume2')}${button('help', 'How to play', 'CircleHelp')}</div><section id="content"></section></main>`
  $('#back').onclick = leave
  soundButton()
  $('#help').onclick = () => {
    popup(
      'How to play',
      `<p>${find(m.id).rules}</p><p>Take turns on the same device. When the pass screen appears, give the phone to the other player. You can return to the game picker and resume later.</p><button class="primary" id="ok">Got it</button>`,
    )
    $('#ok').onclick = () => modal.close()
  }
  scrollTo(0, 0)
}
function handoff(m: Match, resume = false) {
  frame(m)
  $('#content').innerHTML =
    `<div class="handoff"><div class="halo p${m.p}">${face(m.p)}</div><p>${resume ? 'Ready to resume?' : 'Pass the phone to'}</p><h1>${names()[m.p]}</h1><div class="note">${escapeText(m.msg) || 'Turn ' + m.turn}</div><button class="primary" id="ready">I'm ready ${icon('ArrowRight')}</button></div>`
  $('#ready').onclick = () => {
    fx('pass')
    render(m)
  }
}
function finish(m: Match, winner: number, msg: string) {
  frame(m)
  fx('win')
  const g = find(m.id)
  delete saves[m.id]
  write('matches3', saves)
  prefs.history.unshift({ id: m.id, winner, msg, when: Date.now(), names: prefs.names })
  prefs.history = prefs.history.slice(0, 100)
  remember()
  $('#content').innerHTML = `<div class="celebrate" aria-hidden="true">${range(35)
    .map(
      (i) =>
        `<i style="left:${(i * 37) % 100}%;--spin:${i * 139}deg;--delay:${(i * 179) % 720}ms;--drift:${((i * 13) % 94) - 47}px"></i>`,
    )
    .join(
      '',
    )}</div><div class="handoff result"><div class="halo">${winner === -1 ? icon('Trophy', 76) : face(winner)}</div><h1>${winner === -1 ? "It's a draw!" : names()[winner] + ' wins!'}</h1><p>${escapeText(msg)}</p>${g.recap?.(m.state) ?? ''}<button id="again" class="primary">${icon('RotateCcw')} Rematch</button><button id="home" class="soft">All games</button></div>`
  $('#again').onclick = () => start(g, m.mode)
  $('#home').onclick = leave
}
function render(m: Match) {
  frame(m)
  const ver = version,
    game = find(m.id),
    p = m.p
  $('#content').innerHTML =
    `<div class="scorebar">${[0, 1].map((i) => `<div class="p${i} ${i === p ? 'turn' : ''}">${face(i)}<b>${names()[i]}</b><strong>${m.score[i]}</strong></div>`).join('')}</div><div id="info" role="status"></div><div id="stage" class="${m.id}"></div>`
  const active = () => version === ver
  function animate(fn: (dt: number) => boolean | void) {
    let last = performance.now()
    function run(now: number) {
      if (!active()) return
      const dt = Math.max(0, Math.min(100, now - last))
      last = now
      if (!modal.open && !document.hidden && fn(dt) === false) return
      requestAnimationFrame(run)
    }
    requestAnimationFrame(run)
  }
  const ctx: Turn<any> = {
    s: m.state,
    p,
    o: 1 - p,
    score: m.score,
    mode: m.mode,
    names: prefs.names,
    stage: $('#stage'),
    active,
    animate,
    after: (ms, fn) =>
      animate((dt) => {
        ms -= dt
        if (ms <= 0) {
          fn()
          return false
        }
      }),
    info: (msg) => {
      if (active() && $('#info').textContent !== msg) $('#info').textContent = msg
    },
    label: (a, b) => {
      if (active())
        each('.scorebar strong', (e, i) => {
          const next = i ? b : a
          if (e.textContent !== next) e.textContent = next
        })
    },
    save: () => {
      if (active()) save(m)
    },
    redraw: () => {
      if (active()) {
        save(m)
        render(m)
      }
    },
    pass: (msg = '') => {
      if (!active()) return
      m.p = 1 - p
      m.turn++
      m.msg = msg
      save(m)
      handoff(m)
    },
    finish: (winner, msg) => {
      if (active()) finish(m, winner, msg)
    },
  }
  game.draw(ctx)
}
home()
