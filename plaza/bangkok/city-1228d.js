import chitlom from './cities-1228d/chitlom.js'
import riverside from './cities-1228d/riverside.js'
import khaosan from './cities-1228d/khaosan.js'
import chatuchak from './cities-1228d/chatuchak.js'

export const stations=[chitlom,riverside,khaosan,chatuchak]
const station=new URLSearchParams(globalThis.location?.search).get('station')
export default stations.find(city=>city.id===station)??chitlom
