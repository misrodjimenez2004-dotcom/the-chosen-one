import { $, dialog, home, start } from './main'
import type { Frame, Effect } from './model'
import { fighters, type Side } from './fighters'
import { moves } from './abilities'
import { portrait } from './sprites'
import type { Lobby } from './protocol'

let socket: WebSocket | undefined,
  previous: Frame | null = null,
  current: Frame | null = null
let events: Effect[] = [],
  received = 0,
  phase = '',
  pick: Side | undefined,
  stake = '100'
const portraits = [portrait(0), portrait(1)]
const address =
  import.meta.env.VITE_ROOM_URL ||
  (location.protocol === 'https:' ? 'wss://' : 'ws://') +
    location.host +
    '/rooms'
function send(data: unknown) {
  if (socket?.readyState === 1) socket.send(JSON.stringify(data))
}
export function disconnect() {
  const ws = socket
  socket = undefined
  ws?.close()
  current = null
  previous = null
  events = []
  phase = ''
  pick = undefined
}
function fail(message: string) {
  home()
  dialog(
    '<h2>Multiplayer</h2><p>' +
      message +
      '</p><div class="row"><button id="back">Back</button><button id="retry" class="gold">Try again</button></div>',
    () => {
      $('back').onclick = home
      $('retry').onclick = openRooms
    },
  )
}
export function openRooms() {
  dialog(
    `<h2>Multiplayer</h2><input id="name" aria-label="Player name" placeholder="Your nickname" maxlength="14">
 <button class="gold" id="create">Create room</button>
 <div class="row"><input id="code" aria-label="Room code" placeholder="Room code" maxlength="5" autocapitalize="characters"><button id="join">Join room</button></div>
 <small id="error">Stake virtual coins or just watch. Winning bets return 2×.</small>
 <button id="back">Back</button>`,
    () => {
      const name = $('name') as HTMLInputElement,
        code = $('code') as HTMLInputElement
      name.value = localStorage.nick || ''
      $('back').onclick = home
      $('create').onclick = () => connect('', name.value)
      $('join').onclick = () => {
        if (!code.value.trim()) $('error').textContent = 'Enter a room code.'
        else connect(code.value.trim().toUpperCase(), name.value)
      }
      code.onkeydown = (e) => {
        if (e.key === 'Enter') $('join').click()
      }
    },
  )
}
function connect(code: string, name: string) {
  disconnect()
  localStorage.nick = name
  $('error').textContent = 'Connecting…'
  const ws = (socket = new WebSocket(address))
  const timeout = setTimeout(() => {
    if (ws === socket && !phase) fail('The room server did not respond.')
  }, 8000)
  ws.onopen = () =>
    send({ action: 'join', code, name, key: localStorage.guest })
  ws.onclose = () => {
    clearTimeout(timeout)
    if (ws === socket)
      fail(
        'Connection lost. Check the room server and try again. Quick Fight is available offline.',
      )
  }
  ws.onmessage = (e) => {
    if (ws !== socket) return
    const data = JSON.parse(e.data)
    if (data.key) localStorage.guest = data.key
    if (data.error) {
      clearTimeout(timeout)
      if ($('error')) $('error').textContent = data.error
      return
    }
    if (data.lobby) {
      clearTimeout(timeout)
      lobby(data.lobby)
    }
    if (data.frame) {
      previous = current
      current = data.frame
      received = performance.now()
      events.push(...data.frame.events)
      if (events.length > 80) events.splice(0, events.length - 80)
    }
  }
}
export function roomFrame(event: (e: Effect) => void): Frame | null {
  events.forEach(event)
  events = []
  if (!current || !previous) return current
  const k = Math.min(1, (performance.now() - received) / 50)
  const blend = (a: number, b: number) => a + (b - a) * k
  const before = previous
  return {
    ...current,
    actors: current.actors.map((a) => {
      const b = before.actors.find((v) => v.id === a.id)
      return b
        ? { ...a, x: blend(b.x, a.x), y: blend(b.y, a.y), z: blend(b.z, a.z) }
        : a
    }),
  }
}
function lobby(l: Lobby) {
  localStorage.coins = l.coins
  $('coins').textContent = l.coins.toLocaleString('en-US')
  const changed = phase !== l.phase
  phase = l.phase
  if (phase === 'fight') {
    if (changed) start(true)
    return
  }
  const bet = l.players.find((p) => p.me)?.bet
  const betting = phase === 'bets'
  if (changed && betting) {
    pick = undefined
    stake = String(Math.min(100, l.coins))
  }
  const summary = l.players
    .map(
      (p) =>
        p.name +
        (p.me ? ' (you)' : '') +
        (p.bet ? ' → ' + fighters[p.bet.side].name + ' · ' + p.bet.amount : ''),
    )
    .join('   /   ')
  if (betting && !changed && $('predictions') && (!bet || !$('submitBet'))) {
    $('left').textContent = String(l.remaining)
    $('predictions').textContent = summary
    return
  }
  const total = l.wins[0] + l.wins[1]
  const cards = fighters
    .map(
      (
        d,
        i,
      ) => `<button id="pick${i}" class="pick" ${!betting || bet ? 'disabled' : ''}><img src="${portraits[i]}" alt="">
 <strong style="color:${d.color}">${d.name}</strong><small>${d.style}<br>${l.wins[i]}W · ${l.wins[1 - i]}L · ${total ? Math.round((l.wins[i] / total) * 100) : 0}%</small>
 <small>${d.skills.map((s) => moves[s].name).join(' · ')}</small></button>`,
    )
    .join('')
  const title =
    l.winner !== null
      ? fighters[l.winner].name + ' wins!'
      : betting
        ? 'Place bets · <span id="left">' + l.remaining + '</span>s'
        : 'Room ' + l.code
  const outcome =
    l.winner !== null && bet
      ? bet.side === l.winner
        ? 'You won ' + bet.amount * 2 + ' coins!'
        : 'You lost ' + bet.amount + ' coins.'
      : ''
  dialog(
    `<h2>${title}</h2><small>${outcome} ${phase === 'waiting' ? 'Share the code to invite spectators' : 'Room ' + l.code} · ${l.coins.toLocaleString('en-US')} coins</small>
 <div class="row">${cards}</div>
 ${betting ? (bet ? '<p>Locked · ' + bet.amount + ' on ' + fighters[bet.side].name + '</p>' : '<div class="row"><input id="stake" aria-label="Stake" type="number" min="1" inputmode="numeric" value="' + stake + '"><button id="submitBet" class="gold">Place bet</button></div>') : ''}
 <small id="error">${betting ? 'Winning bets return 2×. Watching is free.' : '20 seconds of betting before each match.'}</small>
 <p id="predictions"></p><div class="row"><button id="exit">Leave room</button>
 ${betting ? '' : l.host ? '<button class="gold" id="begin">' + (phase === 'result' ? 'Rematch' : 'Start betting') + '</button>' : '<small>Waiting for host</small>'}</div>`,
    () => {
      $('predictions').textContent = summary
      $('exit').onclick = home
      if ($('begin')) $('begin').onclick = () => send({ action: 'start' })
      if ($('submitBet')) {
        const input = $('stake') as HTMLInputElement
        input.oninput = () => (stake = input.value)
        for (const side of [0, 1] as Side[])
          $('pick' + side).onclick = () => {
            pick = side
            $('pick' + side).classList.add('chosen')
            $('pick' + (1 - side)).classList.remove('chosen')
          }
        $('submitBet').onclick = () => {
          if (pick === undefined) {
            $('error').textContent = 'Choose a fighter first.'
            return
          }
          send({ action: 'bet', side: pick, amount: Number(stake) })
        }
      }
    },
  )
}
