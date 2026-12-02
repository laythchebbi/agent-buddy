import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { Buddy, Mood } from '../types'
import { FACE, buddySvg } from './art'

const PANE = 'agent-buddy'
const TITLE = 'Buddy'

const INITIAL: Buddy = { mood: 'idle', line: 'Hi! I will keep you company.', tools: 0, errors: 0, lastTurnSec: 0 }
const buddy = atom({ plugin: 'agent-buddy', key: 'buddy' } as const, INITIAL, { shape: 'buddy-1' })

// How long a feeling stays on screen before work moods may replace it.
const HOLD_MS = { oops: 2500, eureka: 3500, flash: 1800, ended: 9000 } as const
// After a turn ends: back to idle, then asleep.
const IDLE_AFTER_MS = 9000
const SLEEP_AFTER_MS = 3 * 60 * 1000

type Show = { mood: Mood; line: string; tools?: number; errors?: number; lastTurnSec?: number }
type ShowOptions = { force?: boolean; holdMs?: number; then?: 'idle' | 'sleep' }

// Module variables: what a reload may lose without harm.
let epoch = 0
let holdUntil = 0
let pending: Show | undefined
let inTurn = false
let turnStartedAt = 0
let tools = 0
let errors = 0
let needsFix = false

const short = (s: string, n = 38) => (s.length > n ? `${s.slice(0, n - 1)}…` : s)
const base = (p: unknown) => (typeof p === 'string' ? p.split(/[\\/]/).pop() || p : '')
const str = (v: unknown) => (typeof v === 'string' ? v : '')

const IDLE_LINES = ['Ready when you are.', 'What are we building next?', 'Standing by.', 'All quiet here.']
const DONE_LINES = ['All done!', 'Done. Your turn!', 'Finished!', 'There you go!']
const pick = (list: readonly string[]): string => list[Math.floor(Math.random() * list.length)] ?? list[0] ?? ''

/** What a tool call looks like on the buddy. */
function forTool(tool: string, input: Record<string, unknown>): Show {
  switch (tool) {
    case 'Read':
      return { mood: 'reading', line: `Reading ${short(base(input.file_path))}` }
    case 'NotebookRead':
      return { mood: 'reading', line: `Reading ${short(base(input.notebook_path))}` }
    case 'Grep':
      return { mood: 'searching', line: `Looking for "${short(str(input.pattern), 28)}"` }
    case 'Glob':
      return { mood: 'searching', line: 'Looking for files' }
    case 'Edit':
    case 'MultiEdit':
    case 'Write':
      return { mood: 'coding', line: `Writing ${short(base(input.file_path))}` }
    case 'NotebookEdit':
      return { mood: 'coding', line: `Editing ${short(base(input.notebook_path))}` }
    case 'Bash': {
      const what = str(input.description) || str(input.command)
      return { mood: 'running', line: `Running: ${short(what, 34)}` }
    }
    case 'WebSearch':
      return { mood: 'searching', line: 'Searching the web' }
    case 'WebFetch':
      return { mood: 'reading', line: 'Reading a web page' }
    case 'Agent':
    case 'Task':
    case 'Workflow':
      return { mood: 'delegating', line: 'Sending a helper' }
    case 'AskUserQuestion':
      return { mood: 'asking', line: 'I need your input!' }
    case 'Skill':
      return { mood: 'reading', line: 'Reading the playbook' }
    case 'ToolSearch':
      return { mood: 'searching', line: 'Finding the right tool' }
    default:
      if (tool.startsWith('mcp__')) {
        const parts = tool.split('__')
        const name = (parts[parts.length - 1] ?? tool).replace(/[_-]/g, ' ')
        return { mood: 'running', line: `Using ${short(name, 30)}` }
      }
      if (/plan|todo|task/i.test(tool)) return { mood: 'thinking', line: 'Making a plan' }
      return { mood: 'running', line: `Using ${short(tool, 30)}` }
  }
}

const TESTISH = /\b(test|tests|pytest|jest|vitest|mocha|cargo test|go test|dotnet test|Invoke-Pester|tsc|build|lint)\b/i

function stats(): Pick<Show, 'tools' | 'errors'> {
  return { tools, errors }
}

async function show($: EngineInterface, next: Show, opts: ShowOptions = {}): Promise<void> {
  const now = Date.now()
  if (!opts.force && now < holdUntil) {
    pending = next
    return
  }
  epoch += 1
  const mine = epoch
  holdUntil = opts.holdMs ? now + opts.holdMs : 0
  pending = undefined
  await update($, buddy, s => ({ ...(s ?? INITIAL), ...next }))

  if (opts.holdMs) {
    $.clock.after(opts.holdMs, () => {
      if (epoch !== mine) return
      holdUntil = 0
      const resume: Show = pending ?? (inTurn ? { mood: 'thinking', line: 'Back to it…' } : { mood: 'idle', line: pick(IDLE_LINES) })
      void show($, resume, inTurn ? {} : { then: 'sleep' })
    })
  }
  if (opts.then === 'idle') {
    $.clock.after(IDLE_AFTER_MS, () => {
      if (epoch === mine && !inTurn) void show($, { mood: 'idle', line: pick(IDLE_LINES) }, { then: 'sleep' })
    })
  }
  if (opts.then === 'sleep') {
    $.clock.after(SLEEP_AFTER_MS, () => {
      if (epoch === mine && !inTurn) void show($, { mood: 'sleeping', line: 'Zzz… wake me with a prompt.' })
    })
  }
}

async function openPane($: EngineInterface) {
  return $.ui.open({ id: PANE, title: TITLE, placement: 'widget' })
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const out = await next(e)
    await $.command.register({ name: 'buddy', description: 'Open the agent buddy in a larger pane' })
    void show($, { mood: 'idle', line: INITIAL.line, tools: 0, errors: 0 }, { force: true, then: 'sleep' })
    return out
  })

  on('command.run', { command: 'buddy' }, async $ => {
    const opened = await openPane($)
    return { text: opened.isPlaced ? 'Buddy is here.' : 'This surface cannot show the buddy pane.' }
  })

  on('turn.start', async ($, e, next) => {
    if (e.agentId !== undefined) return next(e)
    inTurn = true
    turnStartedAt = Date.now()
    tools = 0
    errors = 0
    needsFix = false
    void show($, { mood: 'thinking', line: 'Hmm, let me think…', tools: 0, errors: 0, lastTurnSec: 0 }, { force: true })
    return next(e)
  })

  on('turn.step', async function* ($, e, next) {
    if (e.agentId !== undefined) return yield* next(e)
    if (e.index > 0) void show($, { mood: 'thinking', line: 'Looking at the results…', ...stats() })
    let saidThinking = e.index > 0
    let saidTalking = false
    for await (const chunk of next(e)) {
      if (chunk.kind === 'thinking' && !saidThinking) {
        saidThinking = true
        void show($, { mood: 'thinking', line: 'Thinking it through…', ...stats() })
      } else if (chunk.kind === 'text' && !saidTalking && chunk.text.trim()) {
        saidTalking = true
        void show($, { mood: 'talking', line: 'Writing the answer…', ...stats() })
      }
      yield chunk
    }
  })

  on('tool.call', async ($, e, next) => {
    // A helper's own tool calls stay with the helper.
    if (e.agentId !== undefined) return next(e)
    const input = e as unknown as Record<string, unknown>
    const look = forTool(String(e.tool), input)
    tools += 1
    void show($, { ...look, ...stats() }, { force: look.mood === 'asking' })

    const ran = await next(e)

    if ('deny' in ran && ran.deny !== undefined) {
      void show($, { mood: 'sad', line: 'Okay, not that one.', ...stats() }, { holdMs: HOLD_MS.flash })
    } else if (ran.isError) {
      errors += 1
      needsFix = true
      void show($, { mood: 'oops', line: errors > 1 ? 'Uh oh, again…' : 'Uh oh, that failed.', ...stats() }, { force: true, holdMs: HOLD_MS.oops })
    } else if (needsFix && look.mood !== 'reading' && look.mood !== 'searching') {
      needsFix = false
      void show($, { mood: 'eureka', line: 'Got it working!', ...stats() }, { force: true, holdMs: HOLD_MS.eureka })
    } else if (e.tool === 'Bash' && TESTISH.test(str(input.command))) {
      void show($, { mood: 'happy', line: 'That passed!', ...stats() }, { holdMs: HOLD_MS.flash })
    } else if (look.mood === 'asking') {
      void show($, { mood: 'happy', line: 'Thanks!', ...stats() }, { force: true, holdMs: HOLD_MS.flash })
    }
    return ran
  }).catch(($, e, next) => next(e))

  on('turn.complete', async ($, e, next) => {
    if (e.agentId !== undefined) return next(e)
    inTurn = false
    const lastTurnSec = Math.max(1, Math.round((e.durationMs || (turnStartedAt ? Date.now() - turnStartedAt : 0)) / 1000))
    const end = { ...stats(), lastTurnSec }
    if (e.reason === 'answer') {
      const solved = errors > 0 && !needsFix
      void show(
        $,
        solved ? { mood: 'eureka', line: 'Solved it! All done.', ...end } : { mood: 'happy', line: pick(DONE_LINES), ...end },
        { force: true, holdMs: HOLD_MS.ended },
      )
    } else if (e.reason === 'aborted') {
      void show($, { mood: 'sad', line: 'Oh. Stopped.', ...end }, { force: true, holdMs: HOLD_MS.ended })
    } else if (e.reason === 'refusal') {
      void show($, { mood: 'sad', line: 'I can’t help with that one.', ...end }, { force: true, holdMs: HOLD_MS.ended })
    } else {
      void show($, { mood: 'sad', line: 'Something broke on the way.', ...end }, { force: true, holdMs: HOLD_MS.ended })
    }
    return next(e)
  })

  // The buddy perched on the top edge of the prompt box, at its right end.
  on('ui.render', { component: 'BesidePrompt' }, async ($, e, next) => {
    const b = await read($, buddy)
    if (e.surface === 'terminal') {
      const { Text } = $.ui.resolve(e)
      return e.props.maxColumns < 12 ? next(e) : <Text>{FACE[b.mood]}</Text>
    }
    if (e.surface !== 'desktop') return next(e)
    const { Box, Client } = $.ui.resolve(e)
    return (
      <Box width={0}>
        <Box position="absolute" anchor="above" right={1} bottom={0}>
          <Client key="buddy" module="./sprite.tsx" props={{ mood: b.mood }} width={13} height={4} />
        </Box>
      </Box>
    )
  })

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const b = await read($, buddy)
    const meta =
      b.lastTurnSec > 0
        ? `Took ${b.lastTurnSec}s · ${b.tools} tool${b.tools === 1 ? '' : 's'}${b.errors ? ` · ${b.errors} bump${b.errors === 1 ? '' : 's'}` : ''}`
        : b.tools > 0
          ? `${b.tools} tool${b.tools === 1 ? '' : 's'}${b.errors ? ` · ${b.errors} bump${b.errors === 1 ? '' : 's'}` : ''}`
          : ''

    if (e.surface === 'terminal') {
      const { Box, Text } = $.ui.resolve(e)
      return (
        <Box flexDirection="column">
          <Text bold>{FACE[b.mood]}</Text>
          <Text>{b.line}</Text>
          {meta !== '' && <Text dimColor>{meta}</Text>}
        </Box>
      )
    }

    const { Box, Text, Svg } = $.ui.resolve(e)
    const cols = e.props.bodyColumns ?? 30
    const size = Math.max(90, Math.min(190, cols * 6))
    return (
      <Box flexDirection="column" alignItems="center">
        <Svg source={buddySvg(b.mood)} alt={`Buddy is ${b.mood}: ${b.line}`} width={size} height={Math.round(size * 0.95)} isInteractive />
        <Text bold>{b.line}</Text>
        {meta !== '' && <Text dimColor>{meta}</Text>}
      </Box>
    )
  })
}
