// Runs beside the microphone. Brings the sound down to 16,000 samples a second, ten times a second.
// The filter matters: with a plain average the speech model heard "you are country" for "your country".
/* global AudioWorkletProcessor, registerProcessor, sampleRate */
const RATE = 16_000
const STEP = sampleRate / RATE
const REACH = 8 * STEP
const CUT = Math.min(1, 0.92 / STEP)

function weight(distance) {
  const x = Math.PI * CUT * distance
  return (0.5 + 0.5 * Math.cos((Math.PI * distance) / REACH)) * CUT * (x === 0 ? 1 : Math.sin(x) / x)
}
class Recorder extends AudioWorkletProcessor {
  past = new Float32Array(Math.ceil(2 * REACH) + 1)
  next = this.past.length
  out = new Float32Array(RATE / 10)
  filled = 0
  process([input]) {
    const block = input?.[0]
    if (!block) return true
    const sound = new Float32Array(this.past.length + block.length)
    sound.set(this.past)
    sound.set(block, this.past.length)
    for (; this.next + REACH < sound.length; this.next += STEP) {
      let value = 0
      for (let i = Math.ceil(this.next - REACH); i <= this.next + REACH; i++) value += sound[i] * weight(i - this.next)
      this.out[this.filled++] = value
      if (this.filled < this.out.length) continue
      this.port.postMessage(this.out.slice())
      this.filled = 0
    }
    this.next -= block.length
    this.past = sound.slice(block.length)
    return true
  }
}
registerProcessor('recorder', Recorder)
