const beds = ['alley', 'street']
const buffers = new Map()

export function voices(ac, life) {
  const controller = new AbortController()
  const sources = []
  const mix = ac.createGain()
  mix.gain.value = 0
  mix.connect(ac.destination)
  let fired = false
  let last = -Infinity

  for (const name of [...beds, 'nye']) {
    if (buffers.has(name)) continue
    fetch(new URL('../../audio/' + name + '.m4a', import.meta.url), {signal: controller.signal})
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
      if (!sources.some(source => source.loop) && beds.every(name => buffers.has(name))) {
        for (const name of beds) play(name, true)
      }
      const near = (a, b) => Math.max(0, 1 - Math.hypot(x-a, z-b)/35)
      let level = 0
      for (const p of life.spots || []) level = Math.max(level, near(p.x, p.z))
      for (const [a,b] of life.TB || []) level = Math.max(level, near(a,b))
      for (const p of life.stopsB) level = Math.max(level, near(p.x, p.z))
      let crowd = 0
      for (const p of life.peds) if (p.f) crowd += near(p.x, p.z)
      level = Math.max(level, Math.min(1, crowd/12))
      const rise = seconds >= -10 && seconds < 0 ? 1 + seconds/10 : 0
      mix.gain.setTargetAtTime(.12 + .32*level + .4*rise, now, .15)
    },
    stop() {
      controller.abort()
      mix.disconnect()
      for (const source of sources) {
        source.disconnect()
        source.stop()
      }
    }
  }
}
