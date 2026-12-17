import { WebSocketServer, WebSocket } from 'ws'
import { randomInt } from 'node:crypto'
import { performance } from 'node:perf_hooks'
import { Battle, dt } from '../src/battle'
import type { Lobby } from '../src/protocol'
import type { Effect } from '../src/model'
import { Ledger, type Bet } from './wallet'

const ledger = new Ledger(process.env.DB_PATH || 'game.sqlite')
type Player = { id: string; name: string; room: Room; socket: WebSocket }
class Room {
  players = new Set<Player>()
  bets = new Map<string, Bet>()
  phase: Lobby['phase'] = 'waiting'
  end = 0
  game?: Battle
  effects: Effect[] = []
  last = 0
  accum = 0
  sent = 0
  seconds = -1
  constructor(public code: string) {}
  info() {
    for (const p of this.players) {
      const lobby: Lobby = {
        code: this.code,
        host: this.players.values().next().value === p,
        phase: this.phase,
        remaining: this.seconds,
        coins: ledger.coins(p.id),
        wins: ledger.stats(),
        winner: this.game?.winner ?? null,
        players: [...this.players].map((q) => ({
          name: q.name,
          me: q === p,
          bet: this.bets.get(q.id),
        })),
      }
      send(p.socket, { lobby })
    }
  }
  start() {
    this.bets.clear()
    this.game = undefined
    this.phase = 'bets'
    this.end = performance.now() + 20000
    this.seconds = 20
    this.info()
  }
  update(now: number) {
    if (this.phase === 'bets') {
      const sec = Math.ceil((this.end - now) / 1000)
      if (sec <= 0) {
        this.phase = 'fight'
        this.game = new Battle()
        this.end = 0
        this.last = now
        this.accum = 0
        this.info()
      } else if (this.seconds !== sec) {
        this.seconds = sec
        this.info()
      }
    }
    if (this.phase === 'fight' && this.game) {
      const g = this.game
      this.accum += Math.min(0.25, (now - this.last) / 1000)
      this.last = now
      while (this.accum >= dt) {
        g.step()
        this.accum -= dt
        this.effects.push(...g.events)
        if (g.winner !== null && !this.end) {
          ledger.settle(this.code, g.winner)
          this.end = now + 1900
        }
      }

      if (now - this.sent >= 45) {
        const frame = {
          time: g.time,
          winner: g.winner,
          actors: g.actors,
          shots: g.shots,
          events: this.effects,
        }
        const text = JSON.stringify({ frame })
        for (const p of this.players)
          if (p.socket.bufferedAmount < 128000) p.socket.send(text)
        this.sent = now
        this.effects = []
      }
      if (g.winner !== null && now >= this.end) {
        this.phase = 'result'
        this.info()
      }
    }
    if (
      !this.players.size &&
      (this.phase === 'waiting' || this.phase === 'result')
    )
      rooms.delete(this.code)
  }
}
const rooms = new Map<string, Room>()
const sessions = new Map<string, Player>()
const server = new WebSocketServer({
  port: Number(process.env.PORT || 8787),
  path: '/rooms',
  maxPayload: 2048,
})
function send(socket: WebSocket, data: unknown) {
  if (socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify(data))
}
function leave(p: Player) {
  p.room.players.delete(p)
  p.room.info()
  if (sessions.get(p.id) === p) sessions.delete(p.id)
}
const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
server.on('connection', (ws, req) => {
  if (
    process.env.ALLOWED_ORIGIN &&
    req.headers.origin !== process.env.ALLOWED_ORIGIN
  ) {
    ws.close()
    return
  }
  let player: Player | undefined
  let count = 0,
    windowStart = Date.now(),
    alive = true
  const ping = setInterval(() => {
    if (!alive) return ws.terminate()
    alive = false
    ws.ping()
  }, 20000)
  ws.on('pong', () => (alive = true))
  ws.on('close', () => {
    clearInterval(ping)
    if (player) leave(player)
  })
  ws.on('error', () => ws.terminate())
  const error = (message: string) => send(ws, { error: message })
  ws.on('message', (raw) => {
    if (Date.now() - windowStart > 1000) {
      count = 0
      windowStart = Date.now()
    }
    if (++count > 12) {
      ws.close()
      return
    }
    let data
    try {
      data = JSON.parse(raw.toString())
    } catch {
      return
    }
    if (!data || typeof data !== 'object') return
    if (!player) {
      if (data.action !== 'join') return
      let code = data.code
      if (code === '') {
        do {
          code = Array.from(
            { length: 5 },
            () => alphabet[randomInt(alphabet.length)],
          ).join('')
        } while (rooms.has(code))
        rooms.set(code, new Room(code))
      }
      const room = rooms.get(code)
      if (!room) return error('Room not found. Check the code.')
      if (room.players.size >= 16) return error('Room full.')
      const { id, key } = ledger.login(data.key)
      if (sessions.has(id)) return error('This player is already in a room.')
      const name =
        String(data.name || '')
          .replace(/[^A-Za-z0-9 _-]/g, '')
          .trim()
          .slice(0, 14) || 'Guest ' + randomInt(100, 1000)
      player = { id, name, room, socket: ws }
      sessions.set(id, player)
      room.players.add(player)
      send(ws, { key })
      room.info()
      return
    }
    const { room, id } = player
    if (
      data.action === 'start' &&
      room.players.values().next().value === player &&
      ['waiting', 'result'].includes(room.phase)
    )
      room.start()
    if (data.action === 'bet') {
      if (room.phase !== 'bets' || performance.now() >= room.end)
        return error('Betting is closed.')
      const bet = { side: data.side, amount: data.amount }
      if (!ledger.place(room.code, id, bet))
        return error('Invalid stake or bet already placed.')
      room.bets.set(id, bet)
      room.info()
    }
  })
})
setInterval(() => {
  const now = performance.now()
  for (const room of rooms.values()) room.update(now)
}, 1000 / 60)
console.log('Room server listening on ' + server.options.port)
