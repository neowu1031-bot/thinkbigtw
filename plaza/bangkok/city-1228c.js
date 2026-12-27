import chitlom from './cities-1228c/chitlom.js'
const station=new URLSearchParams(globalThis.location?.search).get('station')
export default station==='riverside' ? (await import('./cities-1228c/riverside.js')).default : chitlom
