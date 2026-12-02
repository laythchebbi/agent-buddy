import type { Mood } from '../types'

// The buddy: a small robot with a dark visor whose eyes and mouth glow in a
// colour that follows the mood. Every pose is one SVG string animated with
// CSS, drawn by the desktop in a sandboxed frame (no script).

const BODY = '#8B7CF6'
const EDGE = '#5A49C8'
const VISOR = '#1C1838'
const CHEEK = '#FF8FB1'

const GLOW: Record<Mood, string> = {
  idle: '#7CF5E3',
  sleeping: '#6B7AA8',
  thinking: '#7CF5E3',
  talking: '#7CF5E3',
  reading: '#9AD8FF',
  coding: '#A6FFB5',
  running: '#FFC46B',
  searching: '#9AD8FF',
  delegating: '#D7A6FF',
  asking: '#FFE066',
  oops: '#FFB35C',
  eureka: '#FFE066',
  happy: '#A6FFB5',
  sad: '#8FB0FF',
}

const MOTION: Record<Mood, string> = {
  idle: 'bob',
  sleeping: 'breathe',
  thinking: 'bob slow',
  talking: 'bob',
  reading: 'bob slow',
  coding: 'bob fast',
  running: 'bob fast',
  searching: 'bob',
  delegating: 'bob',
  asking: 'hop small',
  oops: 'shake',
  eureka: 'hop',
  happy: 'hop',
  sad: 'droop',
}

const CSS = `
g,path,rect,circle,ellipse,text{transform-box:fill-box;transform-origin:center}
.bob{animation:bob 3s ease-in-out infinite}
.bob.slow{animation-duration:4.5s}
.bob.fast{animation-duration:1.4s}
@keyframes bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-4px)}}
.hop{animation:hop .8s ease-in-out infinite}
.hop.small{animation-duration:1.4s}
@keyframes hop{0%,100%{transform:translateY(0)}35%{transform:translateY(-12px)}60%{transform:translateY(0)}}
.shake{animation:shake .32s linear infinite}
@keyframes shake{0%,100%{transform:translateX(0)}25%{transform:translateX(-4px) rotate(-2deg)}75%{transform:translateX(4px) rotate(2deg)}}
.droop{animation:droop 4s ease-in-out infinite}
@keyframes droop{0%,100%{transform:translateY(5px)}50%{transform:translateY(7px)}}
.breathe{animation:breathe 4s ease-in-out infinite;transform-origin:bottom}
@keyframes breathe{0%,100%{transform:scaleY(1)}50%{transform:scaleY(.96)}}
.blink{animation:blink 4.5s infinite}
@keyframes blink{0%,92%,100%{transform:scaleY(1)}95%{transform:scaleY(.1)}}
.scan{animation:scan 1.6s ease-in-out infinite}
@keyframes scan{0%,100%{transform:translateX(-5px)}50%{transform:translateX(5px)}}
.glow{animation:glow 1.8s ease-in-out infinite}
@keyframes glow{0%,100%{opacity:.55}50%{opacity:1}}
.dot{animation:dot 1.2s ease-in-out infinite}
.d2{animation-delay:.2s}.d3{animation-delay:.4s}
@keyframes dot{0%,100%{opacity:.25;transform:translateY(0)}40%{opacity:1;transform:translateY(-3px)}}
.z{animation:z 3s ease-in infinite;opacity:0}
.z2{animation-delay:1s}.z3{animation-delay:2s}
@keyframes z{0%{opacity:0;transform:translate(0,0)}30%{opacity:1}100%{opacity:0;transform:translate(14px,-26px)}}
.spin{animation:spin 1.6s linear infinite}
@keyframes spin{to{transform:rotate(360deg)}}
.sweep{animation:sweep 2.2s ease-in-out infinite}
@keyframes sweep{0%,100%{transform:translate(-6px,4px)}50%{transform:translate(6px,-4px)}}
.talk{animation:talk .26s ease-in-out infinite alternate}
@keyframes talk{from{transform:scaleY(.3)}to{transform:scaleY(1)}}
.type{animation:type .2s ease-in-out infinite alternate}
.type.r{animation-delay:.1s}
@keyframes type{from{transform:translateY(0)}to{transform:translateY(-5px)}}
.wave{animation:waveL .5s ease-in-out infinite alternate;transform-origin:top center}
.wave.r{animation-name:waveR}
@keyframes waveL{from{transform:rotate(60deg)}to{transform:rotate(120deg)}}
@keyframes waveR{from{transform:rotate(-60deg)}to{transform:rotate(-120deg)}}
.pop{animation:pop 1.3s ease-in-out infinite;transform:scale(0)}
.p2{animation-delay:.35s}.p3{animation-delay:.7s}.p4{animation-delay:1s}
@keyframes pop{0%,100%{transform:scale(0)}40%{transform:scale(1)}70%{transform:scale(.6)}}
.fall{animation:fall 1.5s ease-in infinite}
@keyframes fall{0%{opacity:1;transform:translateY(0)}100%{opacity:0;transform:translateY(16px)}}
.bounce{animation:bounce 1s ease-in-out infinite}
@keyframes bounce{0%,100%{transform:translateY(0)}50%{transform:translateY(-8px)}}
.rays{animation:rays 1s ease-in-out infinite}
@keyframes rays{0%,100%{opacity:.4;transform:scale(.9)}50%{opacity:1;transform:scale(1.1)}}
.mini{animation:hop .9s ease-in-out infinite}
.m2{animation-delay:.3s}.m3{animation-delay:.6s}
.shadow{animation:shadow 3s ease-in-out infinite}
@keyframes shadow{0%,100%{transform:scaleX(1)}50%{transform:scaleX(.88)}}
@media (prefers-reduced-motion: reduce){*{animation:none!important}.z,.pop{opacity:1;transform:none}}
`

const stroke = (g: string, w = 5) =>
  `stroke="${g}" stroke-width="${w}" fill="none" stroke-linecap="round" stroke-linejoin="round"`

function star(cx: number, cy: number, r: number): string {
  const pts: string[] = []
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? r : r * 0.45
    const a = (Math.PI / 5) * i - Math.PI / 2
    pts.push(`${(cx + rad * Math.cos(a)).toFixed(1)},${(cy + rad * Math.sin(a)).toFixed(1)}`)
  }
  return pts.join(' ')
}

function sparkle(cx: number, cy: number, r: number, cls: string, fill: string): string {
  const d = `M${cx} ${cy - r} Q${cx} ${cy} ${cx + r} ${cy} Q${cx} ${cy} ${cx} ${cy + r} Q${cx} ${cy} ${cx - r} ${cy} Q${cx} ${cy} ${cx} ${cy - r}Z`
  return `<path class="pop ${cls}" d="${d}" fill="${fill}"/>`
}

function openEyes(g: string, h = 16): string {
  const y = 94 - h / 2
  return `<g class="blink"><rect x="79" y="${y}" width="10" height="${h}" rx="5" fill="${g}"/><rect x="111" y="${y}" width="10" height="${h}" rx="5" fill="${g}"/></g>`
}

function eyes(mood: Mood, g: string): string {
  switch (mood) {
    case 'thinking':
      return `<g transform="translate(5 -5)">${openEyes(g, 13)}</g>`
    case 'reading':
    case 'searching':
      return `<g class="scan">${openEyes(g, 14)}</g>`
    case 'coding':
      return `<rect x="78" y="91" width="12" height="7" rx="3.5" fill="${g}"/><rect x="110" y="91" width="12" height="7" rx="3.5" fill="${g}"/>`
    case 'asking':
      return openEyes(g, 19)
    case 'happy':
      return `<path d="M77 98 Q84 86 91 98" ${stroke(g)}/><path d="M109 98 Q116 86 123 98" ${stroke(g)}/>`
    case 'eureka':
      return `<g class="spin" style="animation-duration:3s"><polygon points="${star(84, 94, 10)}" fill="${g}"/></g><g class="spin" style="animation-duration:3s"><polygon points="${star(116, 94, 10)}" fill="${g}"/></g>`
    case 'oops':
      return `<circle cx="84" cy="94" r="9" ${stroke(g, 3)}/><circle cx="84" cy="94" r="3.5" fill="${g}"/><circle cx="116" cy="94" r="9" ${stroke(g, 3)}/><circle cx="116" cy="94" r="3.5" fill="${g}"/>`
    case 'sad':
      return `<path d="M78 95 L90 89 L90 101 Q84 104 78 101 Z" fill="${g}"/><path d="M122 95 L110 89 L110 101 Q116 104 122 101 Z" fill="${g}"/>`
    case 'sleeping':
      return `<path d="M77 94 Q84 100 91 94" ${stroke(g, 4)}/><path d="M109 94 Q116 100 123 94" ${stroke(g, 4)}/>`
    default:
      return openEyes(g)
  }
}

function mouth(mood: Mood, g: string): string {
  switch (mood) {
    case 'idle':
    case 'delegating':
      return `<path d="M90 112 Q100 120 110 112" ${stroke(g, 4)}/>`
    case 'happy':
    case 'eureka':
      return `<path d="M88 110 Q100 127 112 110 Z" fill="${g}"/>`
    case 'thinking':
    case 'searching':
      return `<path d="M95 116 Q102 112 109 114" ${stroke(g, 4)}/>`
    case 'talking':
      return `<ellipse class="talk" cx="100" cy="114" rx="6" ry="5" fill="${g}"/>`
    case 'asking':
    case 'oops':
      return `<circle cx="100" cy="116" r="5" ${stroke(g, 3)}/>`
    case 'sad':
      return `<path d="M90 119 Q100 110 110 119" ${stroke(g, 4)}/>`
    case 'sleeping':
      return `<circle cx="100" cy="115" r="3" fill="${g}" opacity=".7"/>`
    default:
      return `<path d="M93 115 L107 115" ${stroke(g, 4)}/>`
  }
}

function arms(mood: Mood): string {
  const arm = (cx: number, cy: number, cls = '') =>
    `<ellipse class="${cls}" cx="${cx}" cy="${cy}" rx="9" ry="15" fill="${BODY}" stroke="${EDGE}" stroke-width="3"/>`
  switch (mood) {
    case 'happy':
    case 'eureka':
      return arm(42, 104, 'wave') + arm(158, 104, 'wave r')
    case 'coding':
      return arm(42, 116, 'type') + arm(158, 116, 'type r')
    case 'sad':
    case 'sleeping':
      return arm(44, 122) + arm(156, 122)
    default:
      return arm(41, 114) + arm(159, 114)
  }
}

function antenna(mood: Mood, g: string): string {
  const stem = `<line x1="100" y1="50" x2="100" y2="30" stroke="${EDGE}" stroke-width="4" stroke-linecap="round"/>`
  if (mood === 'eureka') {
    const rays = [0, 45, 90, 135, 180, 225, 270, 315]
      .map(a => {
        const r = (a * Math.PI) / 180
        const x1 = 100 + 16 * Math.cos(r), y1 = 22 + 16 * Math.sin(r)
        const x2 = 100 + 23 * Math.cos(r), y2 = 22 + 23 * Math.sin(r)
        return `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" ${stroke('#F2B705', 3)}/>`
      })
      .join('')
    return `${stem}<g class="rays">${rays}</g><circle cx="100" cy="22" r="11" fill="#FFE066" stroke="#F2B705" stroke-width="2"/>`
  }
  const cls = mood === 'sleeping' ? '' : 'glow'
  return `${stem}<circle class="${cls}" cx="100" cy="25" r="8" fill="${g}" stroke="${EDGE}" stroke-width="2"/>`
}

/** Things around the robot that say what it is doing. */
function props(mood: Mood, g: string): string {
  switch (mood) {
    case 'thinking':
      return `<g><circle cx="146" cy="54" r="4" fill="#fff" stroke="#C9C3F5" stroke-width="2"/><circle cx="155" cy="42" r="6" fill="#fff" stroke="#C9C3F5" stroke-width="2"/><ellipse cx="173" cy="24" rx="24" ry="15" fill="#fff" stroke="#C9C3F5" stroke-width="2"/><circle class="dot" cx="163" cy="24" r="3" fill="${EDGE}"/><circle class="dot d2" cx="173" cy="24" r="3" fill="${EDGE}"/><circle class="dot d3" cx="183" cy="24" r="3" fill="${EDGE}"/></g>`
    case 'sleeping':
      return `<g font-family="ui-rounded,system-ui,sans-serif" font-weight="800" fill="#8B9CD9"><text class="z" x="148" y="56" font-size="14">z</text><text class="z z2" x="152" y="48" font-size="18">z</text><text class="z z3" x="156" y="40" font-size="22">Z</text></g>`
    case 'reading':
      return `<g class="bounce" style="animation-duration:2.4s"><rect x="160" y="78" width="30" height="38" rx="4" fill="#fff" stroke="#C9C3F5" stroke-width="2"/><line x1="166" y1="88" x2="184" y2="88" ${stroke('#9AA3C7', 2.5)}/><line x1="166" y1="96" x2="184" y2="96" ${stroke('#9AA3C7', 2.5)}/><line x1="166" y1="104" x2="178" y2="104" ${stroke('#9AA3C7', 2.5)}/></g>`
    case 'coding':
      return `<text class="bounce" x="152" y="46" font-family="ui-monospace,Menlo,monospace" font-size="22" font-weight="800" fill="#3FB27F">{ }</text>`
    case 'running':
      return `<g class="spin"><circle cx="170" cy="36" r="13" fill="none" stroke="#F2A541" stroke-width="8" stroke-dasharray="6 4.2"/><circle cx="170" cy="36" r="9" fill="#F2A541"/><circle cx="170" cy="36" r="4" fill="${VISOR}"/></g>`
    case 'searching':
      return `<g class="sweep"><circle cx="166" cy="40" r="12" fill="rgba(154,216,255,.3)" stroke="#5B8DEF" stroke-width="5"/><line x1="175" y1="49" x2="186" y2="60" ${stroke('#5B8DEF', 6)}/></g>`
    case 'delegating':
      return [0, 1, 2]
        .map(i => {
          const x = 150 + i * 16
          return `<g class="mini m${i + 1}"><rect x="${x}" y="22" width="13" height="13" rx="5" fill="#D7A6FF" stroke="${EDGE}" stroke-width="1.5"/><circle cx="${x + 4.5}" cy="28" r="1.4" fill="${VISOR}"/><circle cx="${x + 8.5}" cy="28" r="1.4" fill="${VISOR}"/></g>`
        })
        .join('')
    case 'asking':
      return `<text class="bounce" x="156" y="58" font-family="ui-rounded,system-ui,sans-serif" font-size="40" font-weight="900" fill="#F2B705">?</text>`
    case 'oops':
      return `<path class="fall" d="M150 52 Q157 63 150 70 Q143 63 150 52 Z" fill="#7EC8FF"/><text x="22" y="46" font-family="ui-rounded,system-ui,sans-serif" font-size="28" font-weight="900" fill="#F28C28">!</text>`
    case 'eureka':
      return (
        sparkle(30, 40, 9, '', '#FFD23F') +
        sparkle(172, 60, 8, 'p2', '#FFD23F') +
        sparkle(24, 120, 7, 'p3', '#A6FFB5') +
        sparkle(178, 128, 9, 'p4', '#D7A6FF')
      )
    case 'happy':
      return sparkle(28, 50, 8, '', '#A6FFB5') + sparkle(174, 56, 7, 'p2', '#FFD23F') + sparkle(178, 124, 6, 'p3', '#D7A6FF')
    default:
      return ''
  }
}

export function buddySvg(mood: Mood): string {
  const g = GLOW[mood]
  const cheeks =
    mood === 'happy' || mood === 'eureka' || mood === 'idle'
      ? `<circle cx="62" cy="140" r="7" fill="${CHEEK}" opacity="${mood === 'idle' ? 0.35 : 0.75}"/><circle cx="138" cy="140" r="7" fill="${CHEEK}" opacity="${mood === 'idle' ? 0.35 : 0.75}"/>`
      : ''
  const tear = mood === 'sad' ? `<path class="fall" d="M85 104 Q89 112 85 116 Q81 112 85 104 Z" fill="#7EC8FF"/>` : ''

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 190" width="200" height="190">
<style>${CSS}</style>
<ellipse class="shadow" cx="100" cy="178" rx="44" ry="7" fill="rgba(0,0,0,.18)"/>
<rect x="68" y="152" width="22" height="16" rx="7" fill="${EDGE}"/>
<rect x="110" y="152" width="22" height="16" rx="7" fill="${EDGE}"/>
<g class="${MOTION[mood]}">
${antenna(mood, g)}
${arms(mood)}
<rect x="44" y="48" width="112" height="112" rx="46" fill="${BODY}" stroke="${EDGE}" stroke-width="4"/>
<rect x="56" y="64" width="88" height="66" rx="28" fill="${VISOR}"/>
<path d="M68 76 Q73 70 82 69" ${stroke('rgba(255,255,255,.22)', 4)}/>
${eyes(mood, g)}
${mouth(mood, g)}
${tear}
${cheeks}
</g>
${props(mood, g)}
</svg>`
}

/** The terminal has no Svg: a face in text instead. */
export const FACE: Record<Mood, string> = {
  idle: '(•‿•)',
  sleeping: '(-‿-) zZ',
  thinking: '(•_•) . o O',
  talking: '(•o•)',
  reading: '(o_o) [=]',
  coding: '(•_•) </>',
  running: '(•_•) *',
  searching: '(o_O) ?',
  delegating: '(•‿•)/ ~ ~',
  asking: '(•_•) ?',
  oops: '(°o°;)',
  eureka: '\\(★‿★)/',
  happy: '\\(^‿^)/',
  sad: '(T_T)',
}
