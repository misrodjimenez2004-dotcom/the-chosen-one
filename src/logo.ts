const glyph: Record<string, number[]> = {
  C: [31, 63, 112, 96, 96, 96, 112, 63, 31],
  H: [99, 99, 99, 127, 127, 99, 99, 99, 99],
  O: [62, 127, 99, 99, 99, 99, 99, 127, 62],
  S: [63, 127, 96, 126, 63, 3, 3, 127, 126],
  E: [127, 127, 96, 126, 126, 96, 96, 127, 127],
  N: [99, 115, 115, 123, 127, 111, 103, 103, 99],
  T: [127, 127, 28, 28, 28, 28, 28, 28, 28],
}
export function logo() {
  const canvas = document.createElement('canvas')
  canvas.width = 458
  canvas.height = 116
  const c = canvas.getContext('2d')!
  function word(str: string, Y: number, s: number, small = false) {
    const rows: number[][] = []
    let X = Math.round(
      (canvas.width - (str.length * 8 - 1 - (small ? 0 : 4)) * s) / 2,
    )
    for (const ch of str) {
      if (ch === ' ') {
        X += s * 4
        continue
      }
      glyph[ch].forEach((row, y) => {
        for (let k = 0; k < 7; k++)
          if (row & (64 >> k)) rows.push([X + k * s, Y + y * s])
      })
      X += s * 8
    }
    function paint(w: number, offset: number, color: string) {
      c.fillStyle = color
      for (const [x, y] of rows)
        c.fillRect(x - w, y + offset - w, s + w * 2, s + w * 2)
    }
    const d = small ? 2 : 4
    for (let i = d * 3; i >= 0; i--) paint(d + 2, i, '#21152a')
    for (let i = d * 2; i >= 0; i--) paint(1, i, small ? '#955039' : '#8d2922')
    paint(0, 2, '#ff7021')
    for (const [x, y] of rows) {
      const v = (y - Y) / s
      c.fillStyle = small
        ? v < 6
          ? '#fffde5'
          : '#ffd88e'
        : [
            '#fffcd1',
            '#fff58d',
            '#ffe857',
            '#ffdc39',
            '#ffca23',
            '#ffb415',
            '#ffa319',
            '#ff9821',
            '#ff801e',
          ][v]
      c.fillRect(x, y, s, s)
      if (!rows.some(([u, v]) => u === x && v === y - s)) {
        c.fillStyle = '#ffffd7'
        c.fillRect(x, y, s, small ? 1 : 2)
      }
    }
  }
  for (const dir of [-1, 1]) {
    c.save()
    c.translate(229, 21)
    c.scale(dir, 1)
    for (let i = 0; i < 3; i++) {
      c.fillStyle = '#2a1723'
      c.fillRect(42, 7 * i - 11, 54 - 11 * i, 10)
      c.fillStyle = ['#fff493', '#ffca29', '#ff8d22'][i]
      c.fillRect(44, 7 * i - 9, 49 - 11 * i, 5)
    }
    c.restore()
  }
  word('THE', 7, 3, true)
  word('CHOSEN ONE', 43, 6)
  return canvas
}
