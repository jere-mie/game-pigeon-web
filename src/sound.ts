let ctx: AudioContext | undefined
let victory: AudioBuffer | undefined
let enabled = true
export function audioOn(value: boolean) {
  enabled = value
}
export function unlock() {
  if (!enabled) return
  try {
    if (!ctx) {
      const AC = window.AudioContext || (window as any).webkitAudioContext
      ctx = new AC()
      const ac = ctx!
      fetch(import.meta.env.BASE_URL + 'victory.wav')
        .then((r) => r.arrayBuffer())
        .then((bytes) => ac.decodeAudioData(bytes))
        .then((b) => (victory = b))
        .catch(() => {})
    }
    if (ctx!.state !== 'running') void ctx!.resume()
  } catch {}
}
type Effect =
  | 'tap'
  | 'place'
  | 'wood'
  | 'cue'
  | 'rail'
  | 'pocket'
  | 'win'
  | 'swish'
  | 'wind'
  | 'boom'
  | 'splash'
  | 'error'
  | 'score'
  | 'pass'
  | 'bounce'
  | 'tick'
export function fx(kind: Effect = 'tap', intensity = 1) {
  if (!ctx || !enabled) return
  const a = ctx,
    t = a.currentTime
  const play = (s: AudioScheduledSourceNode, d: number, g: number, delay = 0, filter?: AudioNode) => {
    const env = a.createGain(),
      start = t + delay
    s.connect(filter ?? env)
    filter?.connect(env)
    env.connect(a.destination)
    env.gain.setValueAtTime(0.0001, start)
    env.gain.exponentialRampToValueAtTime(Math.max(0.0002, g * intensity), start + 0.003)
    env.gain.exponentialRampToValueAtTime(0.0001, start + d)
    s.start(start)
    s.stop(start + d + 0.01)
  }
  const tone = (
    f: number,
    to: number,
    d: number,
    g = 0.12,
    delay = 0,
    type: OscillatorType = 'sine',
  ) => {
    const s = a.createOscillator()
    s.type = type
    s.frequency.setValueAtTime(f, t + delay)
    s.frequency.exponentialRampToValueAtTime(to, t + delay + d)
    play(s, d, g, delay)
  }
  const noise = (freq: number, d: number, g: number) => {
    const b = a.createBuffer(1, Math.ceil(a.sampleRate * d), a.sampleRate),
      data = b.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    const s = a.createBufferSource(),
      filter = a.createBiquadFilter()
    s.buffer = b
    filter.frequency.value = freq
    filter.type = 'bandpass'
    s.loop = true
    play(s, d, g, 0, filter)
  }
  switch (kind) {
    case 'win':
      if (victory) {
        const s = a.createBufferSource()
        s.buffer = victory
        s.connect(a.destination)
        s.start()
      } else tone(450, 980, 0.45)
      break
    case 'boom':
      noise(350, 1, 0.8)
      tone(132, 30, 0.65, 0.25)
      break
    case 'swish':
      noise(5100, 0.13, 0.29)
      noise(1800, 0.31, 0.15)
      tone(225, 100, 0.13, 0.05, 0.04)
      break
    case 'wind':
      noise(1200, 0.42, 0.16)
      break
    case 'splash':
      noise(3500, 0.46, 0.25)
      tone(420, 100, 0.21)
      break
    case 'cue':
      tone(1250, 470, 0.07, 0.15)
      tone(2400, 1960, 0.045, 0.06)
      noise(4500, 0.039, 0.32)
      break
    case 'pocket':
      tone(325, 98, 0.21)
      tone(160, 78, 0.23, 0.1, 0.065)
      noise(640, 0.25, 0.33)
      break
    case 'rail':
      tone(280, 100, 0.12)
      noise(1200, 0.09, 0.16)
      break
    case 'wood':
      tone(560, 275, 0.104)
      tone(900, 855, 0.047, 0.055)
      noise(2000, 0.05, 0.22)
      break
    case 'bounce':
      tone(188, 54, 0.24, 0.18)
      noise(870, 0.175, 0.21)
      break
    case 'tick':
      tone(900, 750, 0.06, 0.07)
      break
    case 'error':
      tone(200, 87, 0.24, 0.1, 0, 'triangle')
      break
    case 'pass':
      tone(300, 730, 0.23, 0.09)
      noise(900, 0.28, 0.06)
      break
    case 'score':
      tone(612, 830, 0.19)
      tone(1020, 1310, 0.27, 0.09, 0.072)
      break
    case 'place':
      tone(350, 180, 0.135)
      tone(650, 300, 0.08, 0.044)
      break
    default:
      tone(610, 390, 0.077, 0.072)
  }
}
