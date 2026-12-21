// All three layers are synthesized locally. Their different loop periods let
// the shore, the distant birds and the strings move in and out of sync.
export const rate = 24000
const tau = 2 * Math.PI

function strings(ctx: AudioContext) {
  const beat = .55
  const buffer = ctx.createBuffer(1, Math.round(64 * beat * rate), rate)
  const audio = buffer.getChannelData(0)
  // Original krar-inspired phrases. Each event is [beat, semitones above D3, velocity].
  const notes = [
    [0, 0, .85], [1.5, 7, .68], [2, 12, .75], [3.5, 14, .50], [4, 16, .64],
    [7, 14, .55], [8, 12, .70], [9.5, 9, .48], [11, 7, .54],
    [17, 4, .62], [18, 9, .58], [18.5, 12, .67], [20, 16, .60],
    [23, 19, .52], [24.5, 16, .62], [25, 12, .42], [27, 14, .64],
    [33, 0, .81], [34, 7, .57], [35, 9, .62], [36.5, 12, .74],
    [39, 16, .56], [40, 19, .68], [41.5, 16, .41], [42, 14, .47],
    [48, 9, .62], [49.5, 7, .57], [51, 4, .52], [54, 7, .52],
    [55.5, 14, .51], [56, 12, .68], [56.25, 0, .71],
  ]
  // Cache one pluck per pitch. A short attack and faster damping of upper
  // partials make the string ring after the sound of the initial stroke.
  const samples = new Map<number, Float32Array>()
  for (const [when, pitch, velocity] of notes) {
    let sample = samples.get(pitch)
    if (!sample) {
      const hz = 146.832 * 2 ** (pitch / 12)
      sample = new Float32Array(rate * 2)
      for (let i = 0; i < sample.length; i++) {
        const t = i / rate
        const phase = tau * hz * (t + .00027 * (1 - Math.exp(-40 * t)))
        const ring = Math.exp(-3.3 * t)
        const tone = Math.sin(phase) + ring * (.43 * Math.sin(2.001 * phase)
          + .26 * Math.sin(3.005 * phase) + ring * .16 * Math.sin(5.012 * phase))
        sample[i] = Math.min(1, t * 230, (2 - t) * 10) * ring * tone
      }
      samples.set(pitch, sample)
    }
    const start = Math.round((when * beat + .4) * rate)
    for (let i = 0; i < sample.length; i++) {
      const amp = sample[i] * velocity * .085
      audio[start + i] += amp
      audio[start + i + 4100] += amp * .13
      audio[start + i + 7600] += amp * .06
    }
  }
  return buffer
}

function birds(ctx: AudioContext) {
  const buffer = ctx.createBuffer(2, 23 * rate, rate)
  for (const [at, hz, slide, seconds, side] of [
    [3.1, 1790, 710, .19, 0], [3.36, 2010, -480, .24, 0],
    [10.8, 1620, 520, .28, 1], [11.21, 1770, 230, .14, 1],
    [18.64, 1870, 560, .17, 0], [18.85, 1820, 450, .16, 0], [19.09, 2010, -690, .29, 0],
  ]) {
    const near = buffer.getChannelData(side), far = buffer.getChannelData(1 - side)
    let phase = 0
    for (let i = 0; i < seconds * rate; i++) {
      const u = i / (seconds * rate)
      phase += tau / rate * (hz + slide * u + 64 * Math.sin(5 * Math.PI * u))
      const voice = .011 * Math.sin(phase) * Math.sin(Math.PI * u) ** 2
      near[Math.round(at * rate) + i] = voice
      far[Math.round(at * rate) + i + 8] = voice * .54
    }
  }
  return buffer
}

function shore(ctx: AudioContext) {
  const buffer = ctx.createBuffer(2, rate * 13, rate)
  for (let side = 0; side < 2; side++) {
    const channel = buffer.getChannelData(side)
    let wash = 0, swell = 0
    for (let i = 0; i < channel.length; i++) {
      const t = i / channel.length
      const tide = .5 + .32 * Math.sin(3 * tau * t + side * .6) + .18 * Math.sin(5 * tau * t)
      const noise = Math.random() * 2 - 1
      wash += (.12 + tide * .22) * (noise - wash)
      swell += .05 * (wash - swell)
      const fade = Math.min(1, t * 100, (1 - t) * 100)
      channel[i] = fade * (.085 * swell + (.02 + .05 * tide) * (wash - swell))
    }
  }
  return buffer
}

type Session = { ctx: AudioContext; master: GainNode; sources: AudioBufferSourceNode[] }

export function soundLayers(ctx: AudioContext) {
  return [shore(ctx), strings(ctx), birds(ctx)]
}

export class Soundscape {
  private active?: Session

  /** Call directly from a user gesture. No audio resources exist before play. */
  async play(): Promise<void> {
    if (this.active) return this.active.ctx.resume()
    const ctx = new AudioContext()
    const master = ctx.createGain()
    const session: Session = { ctx, master, sources: [] }
    this.active = session
    try {
      await ctx.resume()
      if (this.active !== session) return
      master.connect(ctx.destination)
      master.gain.value = 0
      for (const buffer of soundLayers(ctx)) {
        const source = ctx.createBufferSource()
        source.buffer = buffer
        source.loop = true
        source.connect(master)
        source.start()
        session.sources.push(source)
      }
      master.gain.setValueAtTime(0, ctx.currentTime)
      master.gain.linearRampToValueAtTime(.83, ctx.currentTime + .65)
    } catch (error) {
      if (this.active !== session) return
      this.dispose()
      throw error
    }
  }

  stop(): void {
    const session = this.active
    if (!session) return
    const { ctx, master, sources } = session
    if (!sources.length || ctx.state !== 'running') return this.dispose()
    this.active = undefined
    const t = ctx.currentTime
    const volume = master.gain.value
    master.gain.cancelScheduledValues(t)
    master.gain.setValueAtTime(volume, t)
    master.gain.linearRampToValueAtTime(0, t + .085)
    sources[0].onended = () => { if (ctx.state !== 'closed') void ctx.close() }
    for (const source of sources) source.stop(t + .09)
  }

  dispose(): void {
    const session = this.active
    this.active = undefined
    if (session && session.ctx.state !== 'closed') void session.ctx.close()
  }
}
