import { $, each, game, range, shuffled, random, escapeText, icon } from './shared'
import { fx } from './sound'

function placeFleet(n: number) {
  const ships: number[][] = []
  for (const size of n === 8 ? [4, 3, 3, 2] : [5, 4, 3, 3, 2]) {
    let ship: number[]
    do {
      const vertical = random(2),
        x = random(vertical ? n : n - size + 1),
        y = random(vertical ? n - size + 1 : n)
      ship = range(size).map((i) => y * n + x + i * (vertical ? n : 1))
    } while (ships.some((other) => ship.some((i) => other.includes(i))))
    ships.push(ship)
  }
  return ships
}
const fleet = game({
  id: 'fleet',
  title: 'Sea Battle',
  category: 'Arcade',
  rules:
    'Both captains place ships in secret. Shuffle the fleet or tap a ship, then tap a new bow position. After setup, fire at one square per turn. Sink every enemy ship to win.',
  modes: ['8 × 8', '10 × 10'],
  init: (m) => {
    const n = m ? 10 : 8
    return {
      n,
      setup: 0,
      ships: [placeFleet(n), placeFleet(n)],
      shots: [[] as number[], [] as number[]],
    }
  },
  draw(g) {
    const { s, p, o } = g,
      { n } = s
    const setup = s.setup < 2
    let own = setup,
      selected = -1,
      busy = false
    const sinking = (player: number, ship: number[]) =>
      ship.every((i) => s.shots[1 - player].includes(i))
    function paint() {
      const player = own ? p : o,
        ships = s.ships[player],
        shots = s.shots[1 - player]
      g.info(
        setup
          ? selected < 0
            ? 'Arrange your fleet in secret'
            : 'Tap a new bow square or rotate'
          : own
            ? 'Your fleet'
            : 'Tap the enemy sea to fire',
      )
      g.label(
        ...([0, 1].map((j) => s.ships[j].filter((b) => !sinking(j, b)).length + ' ships') as [
          string,
          string,
        ]),
      )
      g.stage.innerHTML = `<div class="sea" style="--n:${n}">${range(n * n)
        .map((i) => {
          const j = ships.findIndex((b) => b.includes(i)),
            hit = shots.includes(i),
            sunk = j >= 0 && sinking(player, ships[j])
          const show = (own || sunk) && j >= 0
          const ship = ships[j]
          const ends =
            show && ship.length > 1
              ? (ship[1] - ship[0] === 1 ? 'across' : 'down') +
                (ship[0] === i ? ' bow' : ship[ship.length - 1] === i ? ' stern' : '')
              : ''
          return `<button aria-label="${String.fromCharCode(65 + (i % n))}${1 + Math.floor(i / n)}" class="${ends} ${hit ? (j < 0 ? 'miss' : sunk ? 'sunk' : 'hit') : own && j >= 0 ? (j === selected ? 'selected' : 'ship') : ''}">${hit ? (j < 0 ? '•' : '✹') : ''}</button>`
        })
        .join(
          '',
        )}</div><div class="row">${setup ? `<button id="mix">Shuffle</button><button id="rotate" ${selected < 0 ? 'disabled' : ''}>Rotate</button><button id="lock" class="primary">Ready ${icon('Check', 18)}</button>` : `<button id="toggle">${own ? 'Target enemy' : 'View my fleet'}</button>`}</div>`
      function move(i: number, rotate = false) {
        const ship = ships[selected],
          dir = (ship[1] - ship[0] === 1) !== rotate ? 1 : n
        const candidate = ship.map((_, k) => i + dir * k)
        if (
          candidate.some(
            (t) =>
              t >= n * n ||
              (dir === 1 && t % n < i % n) ||
              ships.some((other, j) => j !== selected && other.includes(t)),
          )
        ) {
          fx('error')
          g.info('Ship needs more space')
          return
        }
        ships[selected] = candidate
        fx('wood')
        g.save()
        paint()
      }
      if (setup) {
        $('#mix').onclick = () => {
          s.ships[p] = placeFleet(n)
          selected = -1
          g.redraw()
        }
        $('#rotate').onclick = () => move(ships[selected][0], true)
        $('#lock').onclick = () => {
          s.setup++
          g.pass(s.setup === 1 ? 'Arrange your fleet' : 'Fleets ready · Take the first shot')
        }
      } else
        $('#toggle').onclick = () => {
          if (!busy) {
            own = !own
            paint()
          }
        }
      each(
        '.sea button',
        (b, i) =>
          (b.onclick = () => {
            if (busy) return
            const j = ships.findIndex((ship) => ship.includes(i))
            if (setup) {
              if (j >= 0) {
                selected = j === selected ? -1 : j
                paint()
              } else if (selected >= 0) move(i)
              return
            }
            if (own || shots.includes(i)) return
            busy = true
            shots.push(i)
            paint()
            fx(j < 0 ? 'splash' : 'boom')
            const msg =
              b.getAttribute('aria-label') +
              ' · ' +
              (j < 0 ? 'Miss' : sinking(player, ships[j]) ? 'Ship sunk!' : 'Hit!')
            g.info(msg)
            g.after(950, () =>
              ships.every((ship) => sinking(player, ship))
                ? g.finish(p, 'Enemy fleet sunk in ' + shots.length + ' shots')
                : g.pass(msg),
            )
          }),
      )
    }
    paint()
  },
})
const suits = ['♣', '♦', '♠', '♥']
function card(c: number, disabled = false) {
  return `<button class="playingcard ${c % 2 ? 'red' : ''}" ${disabled ? 'disabled' : ''}>${['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'][Math.floor(c / 4)]}<span>${suits[c % 4]}&#xfe0e;</span></button>`
}
const eight = (c: number) => Math.floor(c / 4) === 7
const eights = game({
  id: 'eights',
  title: 'Crazy Eights',
  category: 'Board',
  rules:
    'Play a matching rank or suit, or play an eight to call any suit. If stuck, draw once. Play if possible, otherwise pass. The first empty hand wins.',
  init: () => {
    const deck = shuffled(range(52)),
      hands = [deck.splice(0, 7), deck.splice(0, 7)],
      top = deck.splice(
        deck.findIndex((c) => !eight(c)),
        1,
      )[0]
    return { hands, deck, discard: [top], suit: top % 4, drawn: false, stalls: 0 }
  },
  draw(g) {
    const { s, p } = g,
      { hands, discard } = s,
      h = hands[p],
      top = discard[discard.length - 1]
    const can = (c: number) => eight(c) || c % 4 === s.suit || Math.floor(c / 4) === Math.floor(top / 4)
    const playable = h.some(can)
    g.label(hands[0].length + ' left', hands[1].length + ' left')
    g.info(
      playable
        ? 'Match the rank or ' + suits[s.suit] + ' · Eights are wild'
        : s.drawn
          ? 'No playable cards · Pass the phone'
          : 'No match · Draw one card',
    )
    g.stage.innerHTML = `<div class="cardtable"><div class="row">${card(top)}<button class="playingcard back" id="draw" ${playable ? 'disabled' : ''}>${s.drawn ? 'Pass' : 'Draw'}</button></div><b>Active suit · ${suits[s.suit]}&#xfe0e;</b></div><div class="hand">${h.map((c) => card(c, !can(c))).join('')}</div>`
    $('#draw').onclick = () => {
      if (s.drawn) {
        s.drawn = false
        return g.pass()
      }
      if (!s.deck.length && discard.length > 1) s.deck = shuffled(discard.splice(0, discard.length - 1))
      if (s.deck.length) {
        h.push(s.deck.pop()!)
        s.stalls = 0
      } else if (++s.stalls === 2)
        return g.finish(
          hands[0].length === hands[1].length ? -1 : hands[0].length < hands[1].length ? 0 : 1,
          'Deck exhausted · Fewest cards wins',
        )
      s.drawn = true
      fx('wind')
      g.redraw()
    }
    each(
      '.hand button',
      (b, i) =>
        (b.onclick = () => {
          const c = h[i]
          const play = (suit: number) => {
            fx('wind')
            s.stalls = 0
            s.suit = suit
            discard.push(c)
            h.splice(i, 1)
            s.drawn = false
            if (!h.length) g.finish(p, 'All cards played!')
            else g.pass()
          }
          if (!eight(c) || h.length === 1) return play(c % 4)
          g.info('Choose the next suit')
          g.stage.innerHTML =
            '<div class="row">' +
            suits.map((v) => `<button style="font-size:32px">${v}&#xfe0e;</button>`).join('') +
            '</div>'
          each('.row button', (el, j) => (el.onclick = () => play(j)))
        }),
    )
  },
})
const questions = game({
  id: 'questions',
  title: '20 Questions',
  category: 'Words',
  rules:
    'The first player types a secret. The second asks up to 20 yes or no questions, including guesses. Mark the correct guess to end the game.',
  init: () => ({ secret: '', log: [] as { q: string; a: string }[] }),
  draw(g) {
    const { s, p } = g,
      last = s.log[s.log.length - 1]
    g.label('Secret', s.log.length + '/20')
    g.info(
      !s.secret
        ? 'Think of a person, place or thing'
        : p
          ? 'Ask a question or guess the secret'
          : 'Answer the question',
    )
    const log = s.log
      .filter((t) => t.a)
      .reverse()
      .map((t) => `<p>${escapeText(t.q)} <b>${t.a}</b></p>`)
      .join('')
    g.stage.innerHTML = `<div class="secret">${!s.secret || p ? `<form><input autocomplete="off" maxlength="100" required placeholder="${p ? 'Is it alive?' : 'Your secret'}"><button class="primary">${p ? 'Ask' : 'Save secret'} ${icon('ArrowRight')}</button></form>` : `<p>Secret · ${escapeText(s.secret)}</p><h2 style="overflow-wrap:anywhere">${escapeText(last.q)}</h2><div class="row"><button>Yes</button><button>No</button><button>Maybe</button><button>Guessed it!</button></div>`}<div class="log">${log}</div></div>`
    if (p || !s.secret)
      $('form').onsubmit = (e) => {
        e.preventDefault()
        const v = ($('input') as HTMLInputElement).value.trim()
        if (!v) return
        if (p) s.log.push({ q: v, a: '' })
        else s.secret = v
        g.pass()
      }
    else
      each(
        '.row button',
        (b, j) =>
          (b.onclick = () => {
            last.a = b.textContent!
            if (j === 3 || s.log.length >= 20)
              g.finish(j === 3 ? 1 : 0, 'The secret was “' + s.secret + '”')
            else g.pass()
          }),
      )
  },
})
export const privateGames = [fleet, eights, questions]
