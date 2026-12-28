import chitlom from './cities-1229a/chitlom.js'
import riverside from './cities-1229a/riverside.js'
import khaosan from './cities-1229a/khaosan.js'
import chatuchak from './cities-1229a/chatuchak.js'

import siam from './cities-1229a/siam.js'
import saladaeng from './cities-1229a/saladaeng.js'
import songwat from './cities-1229a/songwat.js'

export const stations=[chitlom,riverside,khaosan,chatuchak,siam,saladaeng,songwat]
const station=new URLSearchParams(globalThis.location?.search).get('station')
export default stations.find(city=>city.id===station)??chitlom
