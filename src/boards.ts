import { chessPiece } from './pieces'
import { Chess, type Square } from 'chess.js'
import { $, each, range, random, game, result, type Turn } from './shared'
import { fx } from './sound'

const blank = (n: number) => Array<number>(n).fill(-1)
const directions = [
  [-1, 1],
  [1, 1],
  [1, 0],
  [0, 1],
]
function grid(
  g: Turn<any>,
  w: number,
  n: number,
  html: (i: number) => string,
  tap: (i: number) => void,
  reverse = false,
) {
  const ids = range(n)
  if (reverse) ids.reverse()
  g.stage.innerHTML = `<div class="board" style="--n:${w}">${ids.map((i) => `<button aria-label="Row ${1 + Math.floor(i / w)}, column ${1 + (i % w)}" data-cell="${i}">${html(i)}</button>`).join('')}</div>`
  each('[data-cell]', (b, i) => (b.onclick = () => tap(ids[i])), g.stage)
}
function step(i: number, x: number, y: number, w = 8, h = w) {
  const a = (i % w) + x,
    b = Math.floor(i / w) + y
  return a < 0 || a >= w || b < 0 || b >= h ? -1 : b * w + a
}
function disc(p: number, last = false) {
  return p < 0 ? '' : `<span class="piece side${p} ${last ? 'last' : ''}"></span>`
}
function lineGame(drop: boolean) {
  return game({
    id: drop ? 'four' : 'gomoku',
    title: drop ? 'Four in a Row' : 'Gomoku',
    category: 'Board',
    rules: drop
      ? 'Tap a column to drop a disc. Connect four of your discs horizontally, vertically or diagonally to win.'
      : 'Place a stone on an empty spot. Make a line of five or more in any direction to win.',
    modes: drop ? ['7 × 6', '8 × 7'] : ['11 × 11', '15 × 15'],
    init: (m) => {
      const w = drop ? 7 + m : 11 + 4 * m,
        h = drop ? w - 1 : w
      return { w, h, b: blank(w * h), last: -1 }
    },
    draw(g) {
      const { s, p } = g,
        { b, w, h } = s,
        target = drop ? 4 : 5
      let busy = false
      g.label(...((drop ? ['Red', 'Gold'] : ['Black', 'White']) as [string, string]))
      g.info(drop ? 'Tap a column to drop your disc' : 'Tap an empty spot to place a stone')
      grid(
        g,
        w,
        b.length,
        (i) => disc(b[i], i === s.last),
        (i) => {
          if (busy) return
          if (drop) {
            i %= w
            while (i + w < b.length && b[i + w] === -1) i += w
          }
          if (b[i] !== -1) return
          busy = true
          b[i] = p
          s.last = i
          const cell = (j: number) => $('[data-cell="' + j + '"]')
          cell(i).innerHTML = disc(p, true)
          const line = [i]
          for (const [x, y] of directions) {
            line.length = 1
            for (const k of [1, -1]) {
              let j = i
              while ((j = step(j, x * k, y * k, w, h)) >= 0 && b[j] === p) line.push(j)
            }
            if (line.length >= target) break
          }
          if (drop) {
            const dy = (1 + Math.floor(i / w)) * cell(i).offsetHeight
            $('.piece', cell(i)).animate?.(
              [
                { transform: `translateY(-${dy}px)` },
                { transform: 'translateY(0)', offset: 0.78 },
                { transform: 'translateY(-12%)', offset: 0.9 },
                { transform: 'translateY(0)' },
              ],
              310,
            )
            g.after(235, () => fx('bounce'))
          } else fx('wood')
          const win = line.length >= target
          if (win) {
            line.forEach((j) => cell(j).classList.add('lit'))
            g.info(target + ' in a row!')
          }
          g.after(win ? 1250 : drop ? 620 : 430, () =>
            win
              ? g.finish(p, 'Connected ' + target + ' in a row')
              : !b.includes(-1)
                ? g.finish(-1, 'The board is full')
                : g.pass(),
          )
        },
      )
    },
  })
}
function flips(b: number[], i: number, p: number) {
  if (b[i] !== -1) return []
  const all: number[] = []
  for (const [dx, dy] of directions)
    for (const k of [1, -1]) {
      const line: number[] = []
      let j = i
      while ((j = step(j, dx * k, dy * k)) >= 0 && b[j] === 1 - p) line.push(j)
      if (b[j] === p) all.push(...line)
    }
  return all
}
const reversi = game({
  id: 'reversi',
  title: 'Reversi',
  category: 'Board',
  rules:
    'Trap a line of opposing discs between two of yours to flip them. If you have no move, your turn passes automatically. Most discs wins.',
  init: () => {
    const b = blank(64)
    b[28] = b[35] = 0
    b[27] = b[36] = 1
    return { b, last: -1 }
  },
  draw(g) {
    const {
      s: { b },
      p,
    } = g
    let busy = false
    const show = () => {
      ;[0, 1].forEach((j) => (g.score[j] = b.filter((v) => v === j).length))
      g.label('● ' + g.score[0], '○ ' + g.score[1])
    }
    show()
    g.info('Choose a marked spot · ' + (p ? 'White' : 'Black') + ' to play')
    grid(
      g,
      8,
      64,
      (i) => (flips(b, i, p).length ? '<em></em>' : disc(b[i], i === g.s.last)),
      (i) => {
        const f = flips(b, i, p)
        if (!f.length || busy) return
        busy = true
        fx('wood')
        g.s.last = i
        ;[i, ...f].forEach((j, k) => {
          b[j] = p
          const cell = $('[data-cell="' + j + '"]')
          cell.innerHTML = disc(p)
          cell.firstElementChild?.animate?.(
            [{ transform: 'rotateY(90deg)' }, { transform: 'rotateY(0deg)' }],
            { duration: 250, delay: k * 26 },
          )
        })
        show()
        g.after(580, () => {
          const can = (j: number) => b.some((_, n) => flips(b, n, j).length)
          if (can(g.o)) g.pass(f.length + ' flipped')
          else if (can(p)) {
            g.redraw()
            $('#info').textContent = 'No moves for your opponent · Go again'
          } else g.finish(result(g.score), g.score.join(' – '))
        })
      },
    )
  },
})
const boxes = game({
  id: 'boxes',
  title: 'Dots & Boxes',
  category: 'Board',
  rules:
    'Tap between dots to draw one edge. Complete a box to claim it and keep your turn. Most boxes wins.',
  modes: ['3 × 3', '5 × 5', '7 × 7'],
  init: (m) => {
    const n = 3 + 2 * m
    return { n, edges: blank(2 * n * (n + 1)), claims: blank(n * n), last: -1 }
  },
  draw(g) {
    const { s, p } = g,
      { n, edges, claims } = s,
      offset = n * (n + 1)
    const sides = (i: number) => {
      const j = i + Math.floor(i / n)
      return [i, i + n, j + offset, j + offset + 1]
    }
    g.info('Tap a gap between two dots')
    g.stage.innerHTML = `<div class="paper" style="--n:${n}">${range(n * n)
      .map(
        (i) =>
          `<i class="claim owner${claims[i]}" style="left:${((i % n) * 100) / n}%;top:${(Math.floor(i / n) * 100) / n}%"></i>`,
      )
      .join('')}${edges
      .map((e, j) => {
        const v = j >= offset,
          k = j % offset,
          w = v ? n + 1 : n
        return `<button aria-label="Edge ${j + 1}" class="edge ${v ? 'vertical' : ''} owner${e} ${j === s.last ? 'recent' : ''}" style="left:${((k % w) * 100) / n}%;top:${(Math.floor(k / w) * 100) / n}%"></button>`
      })
      .join('')}
 ${range((n + 1) ** 2)
   .map(
     (i) =>
       `<b style="left:${((i % (n + 1)) * 100) / n}%;top:${(Math.floor(i / (n + 1)) * 100) / n}%"></b>`,
   )
   .join('')}</div>`
    each(
      '.edge',
      (el, j) =>
        (el.onclick = () => {
          if (edges[j] !== -1 || g.stage.inert) return
          edges[j] = p
          s.last = j
          el.classList.add('owner' + p)
          let made = 0
          claims.forEach((v, i) => {
            if (v < 0 && sides(i).every((k) => edges[k] >= 0)) {
              claims[i] = p
              g.score[p]++
              made++
            }
          })
          if (made) {
            if (!claims.includes(-1)) return g.finish(result(g.score), g.score.join(' – ') + ' boxes')
            fx('score')
            g.redraw()
            $('#info').textContent = 'Box claimed · Go again'
          } else {
            g.stage.inert = true
            fx('place')
            g.after(300, () => g.pass())
          }
        }),
    )
  },
})
const palette = ['#a06cff', '#ffb73d', '#2aceaa', '#4695ff', '#ff5980', '#ffe975']
const flood = game({
  id: 'flood',
  title: 'Color Rush',
  category: 'Arcade',
  rules:
    'You start in opposite corners. Pick a color to absorb matching tiles touching your territory. Neither player’s current color can be chosen. Claim more than half to win.',
  modes: ['9 × 9', '13 × 13'],
  init: (m) => {
    const n = 9 + 4 * m,
      b = range(n * n).map(() => random(6)),
      own = blank(n * n)
    own[0] = 1
    own[n * n - 1] = 0
    b[0] = 1
    b[b.length - 1] = 0
    return { n, b, own, c: [0, 1] }
  },
  draw(g) {
    const {
      s: { n, b, c, own },
      p,
    } = g
    g.info('Grow from the ' + (p ? 'top left' : 'bottom right') + ' · Choose a color')
    g.label(...([0, 1].map((j) => '' + own.filter((o) => o === j).length) as [string, string]))
    g.stage.innerHTML = `<div class="board" style="--n:${n}">${b.map((v, i) => `<div style="background:${palette[v]}">${own[i] === -1 ? '' : own[i] + 1}</div>`).join('')}</div><div class="row">${palette.map((v, i) => `<button style="background:${v}" aria-label="Color ${i + 1}" ${c.includes(i) ? 'disabled' : ''}>${c.includes(i) ? '×' : ''}</button>`).join('')}</div>`
    each(
      '.row button',
      (el, i) =>
        (el.onclick = () => {
          if (g.stage.inert) return
          g.stage.inert = true
          c[p] = i
          const q = range(b.length).filter((j) => own[j] === p)
          for (const j of q) {
            b[j] = i
            for (const k of [step(j, 1, 0, n), step(j, -1, 0, n), step(j, 0, 1, n), step(j, 0, -1, n)])
              if (own[k] === -1 && b[k] === i) {
                q.push(k)
                own[k] = p
              }
          }
          each('.board div', (d, k) => {
            d.style.background = palette[b[k]]
            d.textContent = own[k] === -1 ? '' : '' + (own[k] + 1)
          })
          g.score[p] = q.length
          fx('score', 0.7)
          g.after(520, () =>
            q.length > b.length / 2 ? g.finish(p, q.length + ' tiles claimed') : g.pass(),
          )
        }),
    )
  },
})
const marble = (n: number) =>
  range(Math.min(n, 14))
    .map((i) => `<b style="--h:${[198, 32, 325, 165, 260][i % 5]};--i:${i}"></b>`)
    .join('')
const mancala = game({
  id: 'mancala',
  title: 'Mancala',
  category: 'Board',
  rules:
    'Pick a pit on your lower row. Sow stones counterclockwise, skipping the other store. Finish in your right store to go again. Land in an empty pit on your side to capture the occupied pit opposite. An empty row ends play. Each side collects its remaining stones.',
  modes: ['4 stones', '6 stones'],
  init: (m) => ({ b: range(14).map((i) => (i % 7 === 6 ? 0 : 4 + 2 * m)) }),
  draw(g) {
    const {
        s: { b },
        p,
      } = g,
      store = 6 + 7 * p,
      opp = 13 - 7 * p
    let busy = false
    const order = [
      opp,
      store,
      ...range(6).map((i) => opp - 1 - i),
      ...range(6).map((i) => store - 6 + i),
    ]
    g.info('Choose a pit in the bottom row')
    function show(current = -1) {
      g.stage.innerHTML = `<div class="wood">${order.map((i, k) => `<button class="pit ${i === current ? 'current' : ''}" ${busy || k < 8 || !b[i] ? 'disabled' : ''}><div>${marble(b[i])}</div><span>${b[i]}</span></button>`).join('')}</div><p>Your store is on the right</p>`
      each('.pit', (el, k) => (el.onclick = () => sow(order[k])))
    }
    function sow(j: number) {
      if (busy) return
      busy = true
      let left = b[j]
      b[j] = 0
      function next() {
        j = (j + 1) % 14
        if (j === opp) j = (j + 1) % 14
        b[j]++
        left--
        show(j)
        fx('wood')
        if (left) return g.after(Math.max(62, 170 - left * 6), next)
        const captured = j >= store - 6 && j < store && b[j] === 1 && b[12 - j] > 0
        if (captured) {
          b[store] += 1 + b[12 - j]
          b[12 - j] = b[j] = 0
          g.info('Captured the opposite stones!')
          fx('score')
        }
        const over = [0, 7].some((i) => b.slice(i, i + 6).every((v) => !v))
        if (over)
          for (let i = 0; i < 14; i++)
            if (i % 7 !== 6) {
              b[i < 6 ? 6 : 13] += b[i]
              b[i] = 0
            }
        g.score[0] = b[6]
        g.score[1] = b[13]
        g.after(450, () => {
          show()
          if (over) g.finish(result(g.score), g.score.join(' – ') + ' stones')
          else if (j === store) {
            g.redraw()
            $('#info').textContent = 'Landed in your store · Go again'
          } else g.pass(captured ? 'Opposite pit captured' : '')
        })
      }
      next()
    }
    show()
  },
})
function square(i: number) {
  return ('abcdefgh'[i % 8] + (8 - Math.floor(i / 8))) as Square
}
const chess = game({
  id: 'chess',
  title: 'Chess',
  category: 'Board',
  rules:
    'Tap a piece, then a highlighted destination. Checkmate the opposing king. Castling, en passant, promotion and automatic draws are supported. The board turns to face each player.',
  init: () => ({ moves: [] as string[] }),
  draw(g) {
    const { s, p } = g,
      c = new Chess()
    for (const move of s.moves) c.move(move)
    const last = c.history({ verbose: true }).pop()
    let from = -1,
      targets: string[] = [],
      busy = false
    g.label('White', 'Black')
    g.info(
      c.inCheck()
        ? 'Check! Protect your king'
        : (p ? 'Black' : 'White') + ' to move' + (last ? ' · ' + last.san : ''),
    )
    function paint() {
      grid(
        g,
        8,
        64,
        (i) => {
          const sq = square(i),
            pc = c.get(sq)
          return `<div class="sq ${(i + Math.floor(i / 8)) % 2 ? 'dark' : ''} ${last && (last.from === sq || last.to === sq) ? 'prior' : ''} ${from === i ? 'selected' : ''} ${targets.includes(sq) ? 'target' : ''}">${pc ? chessPiece(pc.type, pc.color) : ''}</div>`
        },
        choose,
        !!p,
      )
    }
    function choose(i: number) {
      if (busy) return
      const to = square(i)
      if (from !== -1 && targets.includes(to)) {
        const moves = c.moves({ square: square(from), verbose: true }).filter((m) => m.to === to)
        busy = true
        const make = (promotion?: string) => {
          const move = c.move({ from: square(from), to, promotion })
          s.moves.push(move.san)
          fx(move.captured ? 'cue' : 'wood')
          targets = []
          from = -1
          paint()
          g.after(460, () =>
            c.isCheckmate()
              ? g.finish(p, 'Checkmate · ' + move.san)
              : c.isDraw()
                ? g.finish(-1, c.isStalemate() ? 'Stalemate' : 'Draw after ' + s.moves.length + ' moves')
                : g.pass(move.san),
          )
        }
        if (moves.length === 1) make()
        else {
          g.info('Promote your pawn')
          g.stage.insertAdjacentHTML(
            'afterbegin',
            '<div class="row">' +
              ['Queen', 'Rook', 'Bishop', 'Knight'].map((v) => '<button>' + v + '</button>').join('') +
              '</div>',
          )
          each('.row button', (el, j) => (el.onclick = () => make('qrbn'[j])))
        }
        return
      }
      from = c.get(to)?.color === c.turn() && from !== i ? i : -1
      targets = from < 0 ? [] : c.moves({ square: to, verbose: true }).map((m) => m.to)
      fx()
      paint()
    }
    paint()
  },
})
function checkerMoves(b: number[], p: number, forced = -1) {
  const moves: { a: number; b: number; via: number }[] = []
  b.forEach((v, i) => {
    if (v < 0 || v % 2 !== p || (forced !== -1 && i !== forced)) return
    for (const y of v > 1 ? [-1, 1] : [p ? 1 : -1])
      for (const x of [-1, 1]) {
        const j = step(i, x, y),
          k = step(j, x, y)
        if (b[j] === -1 && forced === -1) moves.push({ a: i, b: j, via: -1 })
        else if (j >= 0 && b[j] >= 0 && b[j] % 2 !== p && b[k] === -1) moves.push({ a: i, b: k, via: j })
      }
  })
  return moves.some((m) => m.via >= 0) ? moves.filter((m) => m.via >= 0) : moves
}
const checkers = game({
  id: 'checkers',
  title: 'Checkers',
  category: 'Board',
  rules:
    'Move diagonally forward. Jumps are mandatory, including consecutive captures. Reach the far row to crown a king and move both ways. Leave your opponent without a legal move to win.',
  init: () => ({
    b: range(64).map((i): number =>
      (i + Math.floor(i / 8)) % 2 ? (i < 24 ? 1 : i >= 40 ? 0 : -1) : -1,
    ),
    quiet: 0,
    last: -1,
  }),
  draw(g) {
    const { s, p } = g,
      { b } = s
    let from = -1,
      moves = checkerMoves(b, p),
      busy = false,
      forced = false
    const show = () => {
      g.label(
        ...([0, 1].map((j) => (j ? 'Black ' : 'Red ') + b.filter((v) => v % 2 === j).length) as [
          string,
          string,
        ]),
      )
      g.info(
        forced
          ? 'Keep jumping with this piece'
          : moves[0]?.via >= 0
            ? 'A jump is required'
            : 'Choose a piece to move',
      )
      grid(
        g,
        8,
        64,
        (i) =>
          `<div class="sq ${(i + Math.floor(i / 8)) % 2 ? 'dark' : ''} ${i === s.last ? 'prior' : ''} ${i === from ? 'selected' : ''} ${moves.some((m) => m.a === from && m.b === i) ? 'target' : ''}">${b[i] >= 0 ? `<span class="piece side${b[i] % 2}">${b[i] > 1 ? '★' : ''}</span>` : ''}</div>`,
        choose,
        !!p,
      )
    }
    function choose(i: number) {
      if (busy) return
      const move = moves.find((m) => m.a === from && m.b === i)
      if (!move) {
        if (!forced) {
          from = moves.some((m) => m.a === i) ? i : -1
          fx()
          show()
        }
        return
      }
      const crown = b[from] < 2 && Math.floor(i / 8) === (p ? 7 : 0)
      b[i] = crown ? p + 2 : b[from]
      b[from] = -1
      s.last = i
      if (move.via >= 0) b[move.via] = -1
      s.quiet = crown || move.via >= 0 ? 0 : s.quiet + 1
      fx('wood')
      from = i
      moves = move.via >= 0 && !crown ? checkerMoves(b, p, i) : []
      forced = moves.length > 0
      show()
      if (forced) return
      busy = true
      g.after(480, () =>
        !checkerMoves(b, 1 - p).length
          ? g.finish(p, 'No legal moves left')
          : s.quiet >= 80
            ? g.finish(-1, '40 moves each without progress')
            : g.pass(crown ? 'King crowned' : ''),
      )
    }
    show()
  },
})
export const boards = [lineGame(true), lineGame(false), boxes, reversi, checkers, chess, mancala, flood]
