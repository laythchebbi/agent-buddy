import type { ClientModule } from 'claude-code'

// The buddy on top of the prompt box. That spot takes Box and Text only, so
// the robot is built from a few rounded boxes (body, visor, arms, antenna
// light) with its face as text in the visor. Boxes and text are drawn by the
// app itself, so the edges stay crisp at any size.

type Mood =
  | 'idle' | 'sleeping' | 'thinking' | 'talking' | 'reading' | 'coding' | 'running'
  | 'searching' | 'delegating' | 'asking' | 'oops' | 'eureka' | 'happy' | 'sad'

type Props = { mood: Mood }
type State = { tick: number }

const EDGE = '#5A49C8'
const BODY = '#8B7CF6'
const VISOR = '#1C1838'

const GLOW: Record<Mood, string> = {
  idle: '#7CF5E3', sleeping: '#6B7AA8', thinking: '#7CF5E3', talking: '#7CF5E3',
  reading: '#9AD8FF', coding: '#A6FFB5', running: '#FFC46B', searching: '#9AD8FF',
  delegating: '#D7A6FF', asking: '#FFE066', oops: '#FFB35C', eureka: '#FFE066',
  happy: '#A6FFB5', sad: '#8FB0FF',
}

// Each face is three characters: left eye, mouth, right eye.
function face(mood: Mood, t: number): string {
  const blink = t % 18 === 0
  switch (mood) {
    case 'sleeping': return '-.-'
    case 'talking': return t % 2 === 0 ? '•o•' : '•-•'
    case 'reading': return '•_•'
    case 'searching': return 'o_o'
    case 'coding': return '-_-'
    case 'asking': return '•o•'
    case 'oops': return '°□°'
    case 'eureka': return '★‿★'
    case 'happy': return '^‿^'
    case 'sad': return 'T_T'
    case 'thinking': return blink ? '-_-' : '•_•'
    case 'running': return blink ? '-_-' : '•_•'
    default: return blink ? '-‿-' : '•‿•'
  }
}

const GLYPHS: Partial<Record<Mood, readonly string[]>> = {
  thinking: ['💭'],
  sleeping: ['z', 'zZ', 'zZz'],
  talking: ['💬'],
  reading: ['📄'],
  coding: ['⌨️'],
  running: ['⚙️'],
  searching: ['🔍'],
  delegating: ['👥'],
  asking: ['❓', '❔'],
  oops: ['❗', '❕'],
  eureka: ['💡', '✨'],
  happy: ['✨', '🎉'],
  sad: ['💧'],
}

const LIFT = 0.5 // rows the buddy may hop

function motion(mood: Mood, t: number): { lift: number; dx: number } {
  switch (mood) {
    case 'happy':
    case 'eureka':
      return { lift: t % 4 === 1 || t % 4 === 2 ? 0.5 : 0, dx: 0 }
    case 'oops':
      return { lift: 0, dx: t % 2 === 0 ? 0 : 0.5 }
    case 'sleeping':
    case 'sad':
      return { lift: 0, dx: 0 }
    case 'coding':
    case 'running':
      return { lift: t % 2 === 0 ? 0.25 : 0, dx: 0 }
    default:
      return { lift: Math.floor(t / 4) % 2 === 0 ? 0.25 : 0, dx: 0 }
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
  const { lift, dx } = motion(mood, t)
  // Eyes that scan move the face inside the visor.
  const scan = mood === 'reading' || mood === 'searching' ? ([0, 1, 2, 1][Math.floor(t / 2) % 4] ?? 1) : 1
  const glyphs = GLYPHS[mood]
  const glyph = glyphs ? glyphs[Math.floor(t / 3) % glyphs.length] ?? '' : ''
  const armsUp = mood === 'happy' || mood === 'eureka'
  const arm = (
    <Box width={1} height={0.75} backgroundColor={BODY} borderStyle="round" borderColor={EDGE} marginTop={armsUp ? 0 : 0.5} />
  )

  return (
    <Box flexDirection="row" alignItems="flex-start">
      <Box width={3} height={3}>
        {glyph !== '' && <Text>{glyph}</Text>}
      </Box>
      <Box flexDirection="column" height={2.75 + LIFT} width={10} marginLeft={dx}>
        <Box height={LIFT - lift} />
        <Box flexDirection="column" alignItems="center" width={10}>
          <Box width={1} height={0.5} backgroundColor={mood === 'sleeping' ? EDGE : glow} borderStyle="round" borderColor={EDGE} />
          <Box flexDirection="row" alignItems="flex-start">
            {arm}
            <Box backgroundColor={BODY} borderStyle="round" borderColor={EDGE} paddingX={0.5} paddingY={0.25}>
              <Box backgroundColor={VISOR} borderStyle="round" borderColor={VISOR} width={5} height={1} paddingLeft={scan}>
                <Text color={glow} bold>{face(mood, t)}</Text>
              </Box>
            </Box>
            {arm}
          </Box>
        </Box>
        <Box height={lift} />
      </Box>
    </Box>
  )
}

export default Sprite
