import chitlom from './cities-1228f/chitlom.js'
import riverside from './cities-1228f/riverside.js'
import khaosan from './cities-1228f/khaosan.js'
import chatuchak from './cities-1228f/chatuchak.js'

export const stations=[chitlom,riverside,khaosan,chatuchak]
const station=new URLSearchParams(globalThis.location?.search).get('station')
export default stations.find(city=>city.id===station)??chitlom
