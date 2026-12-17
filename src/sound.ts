let context: AudioContext | undefined
export let muted = localStorage.sound === 'off'
export function unlock() {
  if (!muted) {
    context ??= new AudioContext()
    void context.resume()
  }
}
export function toggle() {
  muted = !muted
  localStorage.sound = muted ? 'off' : 'on'
  unlock()
}
export function tone(
  f: number,
  end = f,
  time = 0.12,
  type: OscillatorType = 'square',
  volume = 0.042,
) {
  if (!context || muted) return
  const osc = context.createOscillator(),
    g = context.createGain(),
    t = context.currentTime
  osc.type = type
  osc.frequency.value = f
  osc.frequency.exponentialRampToValueAtTime(end, t + time)
  g.gain.value = volume
  g.gain.exponentialRampToValueAtTime(0.0001, t + time)
  osc.connect(g)
  g.connect(context.destination)
  osc.start()
  osc.stop(t + time)
}
export function win() {
  ;[330, 415, 494, 660, 830].forEach((f, i) =>
    setTimeout(() => tone(f, f, 0.47), i * 112),
  )
}
