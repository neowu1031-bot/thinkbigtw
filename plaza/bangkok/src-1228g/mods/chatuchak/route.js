export const tower = [-36.8,7.8]
export const width = s => s<274.6 ? 3.9 : s<345 ? 1.24 : s<426 ? 2.35 : 1.24
export const distance = (a,b) => Math.hypot(a[0]-b[0],a[1]-b[1])
export function route(walk) {
  let length=0
  const edges=walk.slice(1).map((b,i)=>{
    const a=walk[i], l=distance(a,b), s=length
    length+=l
    return {a,b,s,l,angle:Math.atan2(b[1]-a[1],b[0]-a[0])}
  })
  function at(s,side=0) {
    const e=edges.find(e=>s<=e.s+e.l) || edges.at(-1)
    const {a,angle}=e, c=Math.cos(angle), t=Math.sin(angle)
    return [a[0]+(s-e.s)*c-side*t,a[1]+(s-e.s)*t+side*c,angle]
  }
  function nearest(p) {
    let best={d:Infinity}
    for(const {a,b,s,l} of edges) {
      const u=Math.max(0,Math.min(l,((p[0]-a[0])*(b[0]-a[0])+(p[1]-a[1])*(b[1]-a[1]))/l))
      const d=distance(at(s+u),p)
      if(d<best.d)best={d,s:s+u}
    }
    return best
  }
  return {at,edges,length,nearest}
}

export function openings(data,path) {
  const gates=[]
  for(const {p} of data.lanes) for(const [i,a] of p.entries()) {
    if(path.nearest(a).d>.1)continue
    for(const b of [p[i-1],p[i+1]]) {
      if(!b || path.nearest(b).d<.5)continue
      const angle=Math.atan2(b[1]-a[1],b[0]-a[0])
      const c=Math.cos(angle),t=Math.sin(angle)
      const point=(d,v)=>[a[0]+c*d-t*v,a[1]+t*d+c*v]
      const d=width(path.nearest(a).s)+.55
      const center=point(d,0)
      if(path.nearest(center).d<1 || gates.some(g=>distance(g.center,center)<1.4))continue
      gates.push({center,angle,line:[...point(d,-1.65),...point(d,1.65)]})
    }
  }
  return gates
}

export function index(data) {
  const path=route(data.walk)
  const {edges}=path
  const ends=[[56.9,-243.68,edges[1].angle,-1],[...path.at(path.length+.45).slice(0,2),edges.at(-1).angle,1]]
  return {
    area:'chatuchak',origin:{lat:13.8,lon:100.55},kx:108100,kz:110774,
    box:[-145,-320,120,220],chunks:[],places:[],line:data.walk,
    ends,gates:openings(data,path).map(g=>g.line),mist:[22,13],
    walk:edges.map(e=>[width(e.s+.01)-.25,...e.a,...e.b]),
    stats:{height_source_buildings:{osm_height:0,levels:0,guess:data.buildings.length}},
    market:data
  }
}
