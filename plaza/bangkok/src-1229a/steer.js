const tuning = {
  radius: 56, // px
  dead: .15, curve: 1.4, // normalized axis, exponent
  walk: 85, market: 70, bike: [45, 40, 28], // degrees/s
  speeds: [2, 4, 5.9], // m/s
  transition: .1, // m/s on each side of the low-speed threshold
  ramp: .18, // seconds to full walking turn
  enter: 3.5, release: 10, lean: 6, follow: 18, recenter: 2.2, // 1/s
  wheelbase: 1.1, gravity: 9.8, // m, m/s²
  maxLean: .42, // radians
  yaw: .006, pitch: .003, map: .004, // radians/px
  pinYaw: .2, pinPitch: .15, // degrees/px
  portrait: .7, // drag multiplier
}

const clamp = (v, limit) => Math.max(-limit, Math.min(limit, v))
const rad = Math.PI / 180
export const blend = (rate, dt) => -Math.expm1(-rate * dt)
export const follow = dt => blend(tuning.follow, dt)
export const recenter = dt => 1 - blend(tuning.recenter, dt)
export function dragUnits(portrait) {
  const scale = portrait ? tuning.portrait : 1
  return {
    yaw: tuning.yaw * scale, pitch: tuning.pitch * scale, map: tuning.map * scale,
    pinYaw: tuning.pinYaw * scale, pinPitch: tuning.pinPitch * scale
  }
}

export function axis(px) {
  const u = (Math.min(1, Math.abs(px) / tuning.radius) - tuning.dead) / (1 - tuning.dead)
  return Math.sign(px) * Math.max(0, u) ** tuning.curve || 0
}

function bikeRate(speed) {
  const [slow, mid, fast] = tuning.bike
  const [low, high, top] = tuning.speeds
  if (speed < low + tuning.transition) {
    const progress = Math.max(0, (speed - low + tuning.transition) / (2 * tuning.transition))
    return slow + (mid - slow) * progress
  }
  return mid + (fast - mid) * Math.min(1, Math.max(0, (speed - high) / (top - high)))
}

export function turn(pl, mode, input, dt) {
  const target = clamp(input, 1)
  const start = pl.turn || 0
  const delta = target - start
  if (mode !== 'ride') {
    // Integrate the ramp and any remaining time at the target.
    const duration = Math.min(dt, Math.abs(delta) * tuning.ramp)
    pl.turn = start + Math.sign(delta) * duration / tuning.ramp
    pl.a += tuning[mode] * rad * ((start + pl.turn) * duration / 2 + target * (dt - duration))
    return
  }
  const rate = target ? tuning.enter : tuning.release
  const k = blend(rate, dt)
  pl.turn = start + delta * k
  const speed = Math.abs(pl.v)
  const limit = bikeRate(speed) * rad * Math.sign(pl.v)
  pl.a += limit * (target * dt - delta * k / rate)
  const yaw = limit * pl.turn
  pl.st = speed ? Math.atan(yaw * tuning.wheelbase / pl.v) : 0
  const lean = clamp(Math.atan(pl.v * yaw / tuning.gravity), tuning.maxLean)
  pl.lean += (lean - pl.lean) * blend(tuning.lean, dt)
}
