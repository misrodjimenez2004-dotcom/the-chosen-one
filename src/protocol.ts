import type { Side } from './fighters'
export interface Lobby {
  code: string
  host: boolean
  phase: 'waiting' | 'bets' | 'fight' | 'result'
  remaining: number
  coins: number
  wins: number[]
  winner: Side | null
  players: { name: string; me: boolean; bet?: { side: Side; amount: number } }[]
}
