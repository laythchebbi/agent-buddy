import { expect, mock, test } from 'claude-code/testing'

const PANE = {
  plugin: 'agent-buddy',
  component: 'Pane',
  requestId: 'agent-buddy',
  props: {
    title: 'Buddy',
    isFocused: false,
    bodyColumns: 30,
    placement: 'dock',
    scroll: { offset: 0, bodyRows: 20 },
    view: {},
  },
} as const

function engine(on: any, failNext: { value: boolean }) {
  const clock = mock.clock(on)
  on('command.register', () => ({ value: { command: 'buddy' } }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('session.start', (_: unknown, e: any) => ({ cwd: e.cwd }))
  on('turn.start', (_: unknown, e: any) => ({ turnId: e.turnId ?? 't1' }))
  on('turn.complete', () => ({ text: 'ok' }))
  on('tool.call', () => {
    if (failNext.value) {
      failNext.value = false
      return { result: {}, text: 'boom', isError: true }
    }
    return { result: {}, text: 'fine' }
  })
  return clock
}

const line = async (ui: any) => (await ui.find({ type: 'Text' }))?.text

test('the buddy follows a turn: think, fail, fix, finish', async ($, on) => {
  const fail = { value: false }
  engine(on, fail)
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  expect(await ui.find({ type: 'Svg' })).toBeTruthy()

  await $.turn.start({ text: 'fix the bug', turnId: 't1' })
  expect(await line(ui)).toBe('Hmm, let me think…')

  await $.tool.call({ tool: 'Read', file_path: '/repo/src/app.ts' } as any)
  expect(await line(ui)).toBe('Reading app.ts')

  fail.value = true
  await $.tool.call({ tool: 'Bash', command: 'npm test', description: 'Run tests' } as any)
  expect(await line(ui)).toBe('Uh oh, that failed.')

  await $.tool.call({ tool: 'Edit', file_path: '/repo/src/app.ts' } as any)
  expect(await line(ui)).toBe('Got it working!')

  await $.turn.complete({ turnId: 't1', reason: 'answer', answer: 'fixed', durationMs: 42000, isAborted: false } as any)
  expect(await line(ui)).toBe('Solved it! All done.')
  const svg = await ui.find({ type: 'Svg' })
  expect(String((svg as any)?.props?.alt ?? '')).toContain('eureka')
  await ui.unmount()
})

test('the terminal gets a text face', async ($, on) => {
  engine(on, { value: false })
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  const ui = await $.ui.mount({ ...PANE, surface: 'terminal' })
  expect(await line(ui)).toBe('(•‿•)')
  await ui.unmount()
})

test('an interrupted turn makes it sad', async ($, on) => {
  engine(on, { value: false })
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  await $.turn.start({ text: 'go', turnId: 't2' })
  await $.turn.complete({ turnId: 't2', reason: 'aborted', answer: '', durationMs: 3000, isAborted: true } as any)
  expect(await line(ui)).toBe('Oh. Stopped.')
  await ui.unmount()
})

test('after a finished turn it goes idle, then falls asleep', async ($, on) => {
  const clock = engine(on, { value: false })
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  await $.turn.start({ text: 'hi', turnId: 't3' })
  await $.turn.complete({ turnId: 't3', reason: 'answer', answer: 'hello', durationMs: 5000, isAborted: false } as any)
  expect((await ui.find({ type: 'Svg' }) as any)?.props?.alt).toContain('happy')
  expect(await ui.find({ type: 'Text', text: /Took 5s/ })).toBeTruthy()
  await clock.advance(10_000)
  expect((await ui.find({ type: 'Svg' }) as any)?.props?.alt).toContain('idle')
  await clock.advance(3 * 60 * 1000 + 1000)
  expect(await line(ui)).toBe('Zzz… wake me with a prompt.')
  await ui.unmount()
})

const PERCH = {
  plugin: 'agent-buddy',
  component: 'BesidePrompt',
  requestId: 'beside',
  props: { maxColumns: 40, floatRows: 20, floatColumns: 120, isWorking: true, view: {} },
} as const

test('the buddy perches on the prompt box and animates', async ($, on) => {
  engine(on, { value: false })
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await $.turn.start({ text: 'go', turnId: 't4' })
  const ui = await $.ui.mount({ ...PERCH, surface: 'desktop' } as any)
  expect(await ui.find({ type: 'Client', key: 'buddy' })).toBeTruthy()
  const boxes = await ui.findAll({ type: 'Box', in: 'buddy' })
  expect(boxes.length).toBeGreaterThan(40)
  expect(await ui.find({ type: 'Text', text: '💭', in: 'buddy' })).toBeTruthy()
  await (ui as any).advance(3000)
  expect((await ui.findAll({ type: 'Box', in: 'buddy' })).length).toBeGreaterThan(40)
  await ui.unmount()
})
