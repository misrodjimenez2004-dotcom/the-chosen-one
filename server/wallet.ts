import { DatabaseSync } from 'node:sqlite'
import { randomBytes, createHash } from 'node:crypto'
import type { Side } from '../src/fighters'
export interface Bet {
  side: Side
  amount: number
}
export function validBet(side: unknown, amount: unknown, balance: number) {
  return (
    (side === 0 || side === 1) &&
    typeof amount === 'number' &&
    Number.isSafeInteger(amount) &&
    amount >= 1 &&
    amount <= balance &&
    amount <= 1000000
  )
}
const hash = (key: string) => createHash('sha256').update(key).digest('hex')
export class Ledger {
  db: DatabaseSync
  constructor(file: string) {
    this.db = new DatabaseSync(file)
    this.db
      .exec(`CREATE TABLE IF NOT EXISTS players(id TEXT PRIMARY KEY, coins INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS bets(room TEXT,id TEXT,side INTEGER,amount INTEGER,PRIMARY KEY(room,id));
 CREATE TABLE IF NOT EXISTS wins(side INTEGER PRIMARY KEY,n INTEGER);
 INSERT OR IGNORE INTO wins VALUES(0,0),(1,0);
 BEGIN IMMEDIATE;
 UPDATE players SET coins=coins+(SELECT SUM(amount) FROM bets WHERE bets.id=players.id) WHERE id IN(SELECT id FROM bets);
 DELETE FROM bets;
 COMMIT;`)
  }
  login(key: unknown) {
    if (
      typeof key === 'string' &&
      key.length === 64 &&
      this.db.prepare('SELECT id FROM players WHERE id=?').get(hash(key))
    )
      return { key, id: hash(key) }
    const secret = randomBytes(32).toString('hex')
    this.db.prepare('INSERT INTO players VALUES (?,1000)').run(hash(secret))
    return { key: secret, id: hash(secret) }
  }
  coins(id: string) {
    return Number(
      this.db.prepare('SELECT coins FROM players WHERE id=?').get(id)!.coins,
    )
  }
  stats() {
    return this.db
      .prepare('SELECT n FROM wins ORDER BY side')
      .all()
      .map((row) => Number(row.n))
  }
  place(room: string, id: string, bet: Bet) {
    if (!validBet(bet.side, bet.amount, this.coins(id))) return false
    this.db.exec('BEGIN IMMEDIATE')
    const inserted = this.db
      .prepare('INSERT OR IGNORE INTO bets VALUES(?,?,?,?)')
      .run(room, id, bet.side, bet.amount)
    if (inserted.changes)
      this.db
        .prepare('UPDATE players SET coins=coins-? WHERE id=?')
        .run(bet.amount, id)
    this.db.exec('COMMIT')
    return !!inserted.changes
  }
  settle(room: string, side: Side) {
    this.db.exec('BEGIN IMMEDIATE')
    this.db
      .prepare(
        'UPDATE players SET coins=coins+2*(SELECT amount FROM bets WHERE bets.id=players.id AND room=?) WHERE id IN (SELECT id FROM bets WHERE room=? AND side=?)',
      )
      .run(room, room, side)
    this.db.prepare('DELETE FROM bets WHERE room=?').run(room)
    this.db.prepare('UPDATE wins SET n=n+1 WHERE side=?').run(side)
    this.db.exec('COMMIT')
  }
}
