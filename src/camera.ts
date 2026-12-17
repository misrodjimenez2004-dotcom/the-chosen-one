import { clamp, type Frame } from './model'
export class Camera {
  x = 320
  y = 180
  zoom = 1
  update(f: Frame, dt: number) {
    const all = [
      ...f.actors,
      ...f.shots.filter((p) => p.x > 55 && p.x < 585 && p.y > 104 && p.y < 303),
    ]
    const xs = all.map((a) => a.x),
      ys = all.map((a) => a.y)
    const min = Math.min(...xs),
      max = Math.max(...xs),
      top = Math.min(...ys) - 28,
      bottom = Math.max(...ys)
    const z =
      f.time <= 0
        ? 1
        : clamp(
            Math.min(570 / (max - min + 110), 260 / (bottom - top + 108)),
            1,
            f.winner !== null ? 1.64 : 1.36,
          )
    const l = 1 - Math.exp(-dt * 3.7)
    this.zoom += (z - this.zoom) * l
    this.x += ((min + max) / 2 - this.x) * l
    this.y += ((top + bottom) / 2 - 19 - this.y) * l
    this.x = clamp(this.x, 320 / this.zoom, 640 - 320 / this.zoom)
    this.y = clamp(this.y, 180 / this.zoom, 360 - 180 / this.zoom)
  }
}
