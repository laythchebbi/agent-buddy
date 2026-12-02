export type Mood =
  | 'idle'
  | 'sleeping'
  | 'thinking'
  | 'talking'
  | 'reading'
  | 'coding'
  | 'running'
  | 'searching'
  | 'delegating'
  | 'asking'
  | 'oops'
  | 'eureka'
  | 'happy'
  | 'sad'

export type Buddy = {
  mood: Mood
  /** What the buddy says under the drawing. */
  line: string
  /** Tool calls in the current or last turn. */
  tools: number
  /** Failed tool calls in the current or last turn. */
  errors: number
  /** Seconds the last finished turn took; 0 while one runs. */
  lastTurnSec: number
}

declare module 'claude-code' {
  interface PluginState {
    'agent-buddy': { buddy: Shaped<Buddy> }
  }
}
