import type { ClientModule } from 'claude-code'

// The buddy as pixel art, for the spot on top of the prompt box, where the
// surface takes Box and Text but no Svg. One pixel is one column wide and half
// a row tall, which is close to square in a monospaced grid.

type Mood =
  | 'idle' | 'sleeping' | 'thinking' | 'talking' | 'reading' | 'coding' | 'running'
  | 'searching' | 'delegating' | 'asking' | 'oops' | 'eureka' | 'happy' | 'sad'

type Props = { mood: Mood }
type State = { tick: number }

const PX_H = 0.5
const COLORS: Record<string, string> = {
  E: '#5A49C8', // outline
  B: '#8B7CF6', // body
  V: '#1C1838', // visor
  C: '#FF8FB1', // cheek
}

const GLOW: Record<Mood, string> = {
  idle: '#7CF5E3', sleeping: '#6B7AA8', thinking: '#7CF5E3', talking: '#7CF5E3',
  reading: '#9AD8FF', coding: '#A6FFB5', running: '#FFC46B', searching: '#9AD8FF',
  delegating: '#D7A6FF', asking: '#FFE066', oops: '#FFB35C', eureka: '#FFE066',
  happy: '#A6FFB5', sad: '#8FB0FF',
}

// 16 x 13. A = antenna light (mood colour), V = visor, where the face is drawn.
const BASE = [
  '.......AA.......',
  '.......EE.......',
  '...EEEEEEEEEE...',
  '..EBBBBBBBBBBE..',
  '..EBVVVVVVVVBE..',
  '..EBVVVVVVVVBE..',
  '.BEBVVVVVVVVBEB.',
  '.BEBVVVVVVVVBEB.',
  '.BEBVVVVVVVVBEB.',
  '..EBBBBBBBBBBE..',
  '..EBBBBBBBBBBE..',
  '...EEEEEEEEEE...',
  '....EE....EE....',
]
const VISOR_X = 4
const VISOR_Y = 4
const WIDTH = 16
const SPRITE_ROWS = BASE.length * PX_H
const LIFT = 1 // rows the buddy may hop

type P = [number, number]
const eyesOpen = (dx = 0, dy = 0): P[] => [[1 + dx, 1 + dy], [1 + dx, 2 + dy], [6 + dx, 1 + dy], [6 + dx, 2 + dy]]
const eyesShut: P[] = [[1, 2], [2, 2], [5, 2], [6, 2]]

function face(mood: Mood, t: number): P[] {
  const blink = t % 18 === 0
  const open = blink ? eyesShut : eyesOpen()
  switch (mood) {
    case 'sleeping':
      return [...eyesShut, [3, 4], [4, 4]]
    case 'thinking':
      return [...(blink ? eyesShut : eyesOpen(1, -1)), [4, 4], [5, 4]]
    case 'talking':
      return [...open, ...(t % 2 === 0 ? ([[3, 3], [4, 3], [3, 4], [4, 4]] as P[]) : ([[3, 4], [4, 4]] as P[]))]
    case 'reading':
    case 'searching': {
      const dx = [-1, 0, 1, 0][Math.floor(t / 2) % 4] ?? 0
      return [...eyesOpen(dx), [3, 4], [4, 4]]
    }
    case 'coding':
      return [[1, 2], [2, 2], [5, 2], [6, 2], [3, 4], [4, 4]]
    case 'running':
      return [...open, [3, 4], [4, 4]]
    case 'asking':
      return [...eyesOpen(), [1, 0], [6, 0], [3, 3], [4, 3], [3, 4], [4, 4]]
    case 'oops':
      return [[1, 1], [2, 1], [1, 2], [2, 2], [5, 1], [6, 1], [5, 2], [6, 2], [3, 3], [4, 3], [3, 4], [4, 4]]
    case 'happy':
      return [[0, 2], [1, 1], [2, 2], [5, 2], [6, 1], [7, 2], [2, 3], [3, 3], [4, 3], [5, 3], [3, 4], [4, 4]]
    case 'eureka':
      return [[1, 0], [0, 1], [1, 1], [2, 1], [1, 2], [6, 0], [5, 1], [6, 1], [7, 1], [6, 2], [2, 3], [3, 3], [4, 3], [5, 3], [3, 4], [4, 4]]
    case 'sad':
      return [[2, 1], [1, 2], [2, 2], [5, 1], [5, 2], [6, 2], [3, 3], [4, 3], [2, 4], [5, 4]]
    default:
      return [...open, [2, 3], [5, 3], [3, 4], [4, 4]]
  }
}

const GLYPHS: Partial<Record<Mood, readonly string[]>> = {
  thinking: ['💭', '💭'],
  sleeping: ['z', 'zZ', 'zZz'],
  talking: ['💬', '💬'],
  reading: ['📄', '📄'],
  coding: ['⌨️', '⌨️'],
  running: ['⚙️', '⚙️'],
  searching: ['🔍', '🔍'],
  delegating: ['👥', '👥'],
  asking: ['❓', '❔'],
  oops: ['❗', '❕'],
  eureka: ['💡', '✨'],
  happy: ['✨', '🎉'],
  sad: ['💧', '💧'],
}

function motion(mood: Mood, t: number): { lift: number; dx: number } {
  switch (mood) {
    case 'happy':
    case 'eureka':
      return { lift: t % 4 === 1 || t % 4 === 2 ? 1 : 0, dx: 0 }
    case 'oops':
      return { lift: 0, dx: t % 2 }
    case 'sleeping':
    case 'sad':
      return { lift: 0, dx: 0 }
    case 'coding':
    case 'running':
      return { lift: t % 2 === 0 ? 0.5 : 0, dx: 0 }
    default:
      return { lift: Math.floor(t / 4) % 2 === 0 ? 0.5 : 0, dx: 0 }
  }
}

const Sprite: ClientModule<Props, State> = (props, surface) => {
  const { Box, Text } = surface.elements
  if (surface.state === undefined) {
    surface.every(250, () => {
      if (!surface.isWindowFocused) return
      surface.setState({ tick: (surface.state?.tick ?? 0) + 1 })
    })
    surface.setState({ tick: 1 })
  }
  const mood: Mood = props?.mood ?? 'idle'
  const t = surface.isMotionReduced ? 1 : surface.state?.tick ?? 1
  const glow = GLOW[mood]
  const cheeks = mood === 'happy' || mood === 'eureka'
  const lit = new Set(face(mood, t).map(([x, y]) => `${x + VISOR_X},${y + VISOR_Y}`))
  const tear = mood === 'sad' && t % 6 < 3 ? `5,${9 + (t % 3)}` : ''

  const colorAt = (x: number, y: number): string | undefined => {
    if (lit.has(`${x},${y}`)) return glow
    if (`${x},${y}` === tear) return '#7EC8FF'
    const c = BASE[y]?.[x] ?? '.'
    if (c === 'A') return mood === 'sleeping' ? COLORS.E : glow
    if (cheeks && y === 9 && (x === 4 || x === 11)) return COLORS.C
    return c === '.' ? undefined : COLORS[c]
  }

  const rows = BASE.map((_, y) => {
    const runs: { color: string | undefined; n: number }[] = []
    for (let x = 0; x < WIDTH; x++) {
      const color = colorAt(x, y)
      const last = runs[runs.length - 1]
      if (last && last.color === color) last.n += 1
      else runs.push({ color, n: 1 })
    }
    return (
      <Box flexDirection="row" height={PX_H} width={WIDTH}>
        {runs.map(r =>
          r.color ? <Box width={r.n} height={PX_H} backgroundColor={r.color} /> : <Box width={r.n} height={PX_H} />,
        )}
      </Box>
    )
  })

  const { lift, dx } = motion(mood, t)
  const glyphs = GLYPHS[mood]
  const glyph = glyphs ? glyphs[Math.floor(t / 3) % glyphs.length] ?? '' : ''

  return (
    <Box flexDirection="row" alignItems="flex-start">
      <Box width={4} height={SPRITE_ROWS + LIFT} justifyContent="flex-start">
        {glyph !== '' && <Text>{glyph}</Text>}
      </Box>
      <Box flexDirection="column" width={WIDTH + 1} height={SPRITE_ROWS + LIFT}>
        <Box height={LIFT - lift} />
        <Box flexDirection="column" marginLeft={dx}>
          {rows}
        </Box>
        <Box height={lift} />
      </Box>
    </Box>
  )
}

export default Sprite
