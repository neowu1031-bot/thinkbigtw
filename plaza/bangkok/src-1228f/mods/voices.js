const beds = ['alley', 'street']
const buffers = new Map()

export function voices(ac, life, festive=true) {
  const controller = new AbortController()
  const sources = []
  const mix = ac.createGain()
  mix.gain.value = 0
  const limiter = ac.createDynamicsCompressor()
  limiter.threshold.value = -14
  limiter.knee.value = 6
  limiter.ratio.value = 16
  limiter.attack.value = .003
  limiter.release.value = .18
  const out = ac.createGain()
  out.gain.value = .55
  mix.connect(limiter).connect(out).connect(ac.destination)
  const playing = new Set()
  // A quiet, shifting traffic bed covers slow loads and unsupported codecs.
  const fallback = ac.createBufferSource()
  const noise = ac.createBuffer(1, ac.sampleRate * 4, ac.sampleRate)
  const data = noise.getChannelData(0)
  let low = 0
  for (let i = 0; i < data.length; i++) {
    const t = i / ac.sampleRate
    low += .08 * (Math.random()*2 - 1 - low)
    data[i] = low * (.22 + .1*Math.cos(t*Math.PI)) +
      .024 * Math.sin(2*Math.PI*(110*t + 17*Math.sin(t*Math.PI/2)))
  }
  const base = ac.createGain()
  fallback.buffer = noise
  fallback.loop = true
  fallback.connect(base).connect(limiter)
  fallback.start()
  let fired = false
  let last = -Infinity

  for (const name of festive?[...beds, 'nye']:beds) {
    if (buffers.has(name)) continue
    Promise.resolve().then(() => fetch(new URL('../../audio/' + name + '.m4a', import.meta.url), {signal: controller.signal}))
      .then(response => {
        if (!response.ok) throw Error(response.status)
        return response.arrayBuffer()
      })
      .then(bytes => ac.decodeAudioData(bytes))
      .then(buffer => buffers.set(name, buffer))
      .catch(error => {
        if (!controller.signal.aborted) console.warn(name, error)
      })
  }

  function play(name, loop) {
    const source = ac.createBufferSource()
    source.buffer = buffers.get(name)
    source.loop = loop
    source.connect(loop ? mix : ac.destination)
    source.start()
    if (loop) playing.add(name)
    sources.push(source)
    source.onended = () => sources.splice(sources.indexOf(source), 1)
  }

  return {
    update(x, z, seconds) {
      const now = ac.currentTime
      if (seconds < 0) fired = false
      if (!fired && seconds >= 0 && seconds < 9 && buffers.has('nye')) {
        fired = true
        play('nye', false)
      }
      if (now - last < .1) return
      last = now
      for (const name of beds) {
        if (buffers.has(name) && !playing.has(name)) play(name, true)
      }
      base.gain.setTargetAtTime(playing.size ? 0 : 1, now, .25)
      const near = (a, b) => Math.max(0, 1 - Math.hypot(x-a, z-b)/35)
      let level = 0
      for (const p of life.spots || []) level = Math.max(level, near(p.x, p.z))
      for (const [a,b] of life.TB || []) level = Math.max(level, near(a,b))
      for (const p of life.stopsB || []) level = Math.max(level, near(p.x, p.z))
      let crowd = 0
      for (const p of life.peds || []) if (p.f) crowd += near(p.x, p.z)
      level = Math.max(level, Math.min(1, crowd/12))
      const rise = seconds >= -10 && seconds < 0 ? 1 + seconds/10 : 0
      mix.gain.setTargetAtTime((1.5 + .55*level + .4*rise) / Math.sqrt(Math.max(1, playing.size)), now, .15)
    },
    stop() {
      controller.abort()
      mix.disconnect()
      fallback.stop()
      fallback.disconnect()
      base.disconnect()
      limiter.disconnect()
      out.disconnect()
      for (const source of sources) {
        source.disconnect()
        source.stop()
      }
    }
  }
}
