import './style.css'
import { Battle, dt } from './battle'
import { Arena } from './arena'
import { fighters, type Side } from './fighters'
import { portrait } from './sprites'
import { icon } from './icons'
import { muted, unlock, toggle, tone, win } from './sound'
import { type Actor, type Frame, type Effect } from './model'
import { openRooms, disconnect, roomFrame } from './network'
export const $ = (id: string) => document.getElementById(id)!
const buttons = (selector: string) =>
  Array.from(document.querySelectorAll<HTMLButtonElement>(selector))
const canvas = document.querySelector('canvas')!
const ctx = canvas.getContext('2d')!
const shade = document.querySelector<HTMLElement>('.shade')!
let arena = new Arena(ctx),
  battle: Battle | null = null,
  online = false
let speed = 1,
  paused = false,
  accum = 0,
  time = 0,
  ended = 0,
  count = -4
const images = fighters.map((_, i) => portrait(i as Side))
for (const el of document.querySelectorAll<HTMLElement>('[data-icon]'))
  el.innerHTML = icon(el.dataset.icon!)
fighters.forEach((d, i) => {
  $('timer').insertAdjacentHTML(
    i ? 'afterend' : 'beforebegin',
    '<div class="fighter"><img style="--accent:' +
      d.color +
      '" src="' +
      images[i] +
      '"><div><span></span>' +
      d.name.toUpperCase() +
      '<em><b></b></em><em><b></b></em></div></div>',
  )
})
const bars = Array.from(document.querySelectorAll('.fighter'))
function hud(f: Frame) {
  const secs = Math.max(0, Math.floor(f.time))
  const timer = $('timer').lastElementChild!
  const display =
    String(Math.floor(secs / 60)).padStart(2, '0') +
    ':' +
    String(secs % 60).padStart(2, '0')
  if (timer.textContent !== display) timer.textContent = display
  bars.forEach((el, i) => {
    const a = f.actors[i],
      b = el.querySelectorAll('b')
    const hp = el.querySelector('span')!
    if (hp.textContent !== a.hp + ' HP') hp.textContent = a.hp + ' HP'
    b[0].style.width = (100 * a.hp) / fighters[i].hp + '%'
    b[1].style.width = a.energy + '%'
  })
  const next = Math.max(-2, Math.ceil(f.time))
  if (f.time < 1 && count !== next) {
    count = next
    tone(count > 0 ? 760 : 370, count > 0 ? 1210 : 330, 0.25)
  }
}
function event(e: Effect) {
  if (e.kind === 'special') {
    arena.banner = e.label
    arena.life = 1.16
    arena.color = e.side ? '#86edff' : '#ffdb62'
    tone(130, 780, 0.4, 'triangle', 0.15)
  } else if (e.kind === 'hit') {
    tone(
      e.force === 2 ? 150 : 230,
      32,
      e.force === 2 ? 0.32 : 0.14,
      'sawtooth',
      0.09,
    )
  } else if (e.kind === 'smoke') tone(320, 80, 0.19, 'triangle')
  arena.fx.add(e)
}
function audioUI() {
  $('audio').innerHTML = icon(muted ? 'mute' : 'sound')
  $('audio').setAttribute('aria-label', muted ? 'Enable sound' : 'Mute sound')
}
audioUI()
document.addEventListener(
  'click',
  (e) => {
    unlock()
    if ((e.target as Element)?.closest('button')) tone(550, 840, 0.11)
  },
  true,
)
$('audio').onclick = () => {
  toggle()
  audioUI()
}
$('full').onclick = async () => {
  if (document.fullscreenElement) await document.exitFullscreen()
  else if (document.fullscreenEnabled)
    await document.documentElement.requestFullscreen()
  else
    dialog(
      '<h2>Fullscreen</h2><p>For fullscreen play, use Share → Add to Home Screen in Safari and open the game from its icon.</p><button id="ok">Got it</button>',
      () => {
        $('ok').onclick = closeDialog
      },
    )
}
export function dialog(html: string, bind: () => void) {
  $('panel').innerHTML = html
  shade.hidden = false
  bind()
}
export function closeDialog() {
  shade.hidden = true
}
function setPause(p: boolean) {
  paused = p
  $('pause').innerHTML = icon(p ? 'play' : 'pause')
  $('pause').setAttribute('aria-label', p ? 'Resume battle' : 'Pause battle')
}
function mode(play: boolean) {
  $('home').hidden = play
  $('battle').hidden = !play
  $('game').classList.toggle('playing', play)
  for (const id of ['restart', 'pause', 'speeds']) $(id).hidden = online
  prior = []
  arena = new Arena(ctx)
  accum = 0
  ended = 0
  count = -4
  setPause(false)
  closeDialog()
}
export function start(net = false) {
  online = net
  battle = net ? null : new Battle()
  mode(true)
}
export function home() {
  disconnect()
  online = false
  battle = null
  mode(false)
}
$('leave').onclick = home
$('quick').onclick = $('restart').onclick = () => start()
$('pause').onclick = () => setPause(!paused)
$('multi').onclick = openRooms
const rates = buttons('#speeds button')
rates.forEach(
  (b, i) =>
    (b.onclick = () => {
      speed = [0.5, 1, 2][i]
      rates.forEach((el) => el.classList.toggle('selected', el === b))
    }),
)
// Keep the render cadence independent of fixed simulation ticks, including slow motion.
let prior: Actor[] = []
function interpolate(f: Battle): Frame {
  const alpha = accum / dt
  return {
    ...f,
    actors: f.actors.map((a, i) => {
      const old = prior[i]
      if (!old || a.id !== old.id || old.pose !== a.pose) return a
      return {
        ...a,
        x: old.x + (a.x - old.x) * alpha,
        y: old.y + (a.y - old.y) * alpha,
        z: old.z + (a.z - old.z) * alpha,
        t: old.t + (a.t - old.t) * alpha,
      }
    }),
  }
}
let last = performance.now()
function loop(now: number) {
  const delta =
    Math.min(0.1, (now - last) / 1000) *
    (online || !battle ? 1 : paused ? 0 : speed)
  last = now
  time += delta
  if (battle) {
    accum += delta
    while (accum >= dt) {
      prior = battle.actors.map((a) => ({ ...a }))
      battle.step()
      battle.events.forEach(event)
      accum -= dt
    }
  }
  const f = online ? roomFrame(event) : battle ? interpolate(battle) : null
  if (f) {
    hud(f)
    if (f.winner !== null) {
      if (!ended && delta) win()
      ended += delta
      if (!online && ended > 1.7 && shade.hidden) {
        const who = f.winner

        dialog(
          '<img alt="" src="' +
            images[who] +
            '"><h2>' +
            fighters[who].name +
            ' wins!</h2><p>' +
            Math.floor(f.time) +
            ' seconds · ' +
            f.actors[who].hp +
            ' HP left</p><div class="row"><button id="menu">Main menu</button><button id="again" class="gold">Rematch</button></div>',
          () => {
            $('menu').onclick = home
            $('again').onclick = () => start()
          },
        )
      }
    }
  }
  arena.render(f, time, delta, !online && !battle)
  requestAnimationFrame(loop)
}
requestAnimationFrame(loop)
$('coins').textContent = Number(localStorage.coins || 1000).toLocaleString(
  'en-US',
)
if ('serviceWorker' in navigator && import.meta.env.PROD)
  navigator.serviceWorker.register('/sw.js')
