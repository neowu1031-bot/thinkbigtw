import * as T from 'three'
export const palette=[0xff2537,0x1769ff,0x00df83,0xffce16,0xff509b,0x9c55ff]
const shapes=[
 'M10 50H90Q80 90 50 90T10 50 M25 42Q14 30 28 14 M45 42Q34 30 48 14 M55 41L84 10 M67 41L94 15',
 'M50 25A33 33 0 1 1 49 25Z M19 46H81 M52 41L67 9H87 M30 33L13 12L44 19Z',
 'M12 25L35 12Q50 40 65 12L88 25L97 47L78 53L72 42V89H28V42L22 53L3 47Z',
 'M36 72A13 13 0 1 1 35 72L82 9 M64 72A13 13 0 1 0 65 72L18 9',
 'M15 34H85V82H15Z M37 33V15H63V33 M30 37V81 M70 37V81 M25 85V91 M75 85V91',
 'M9 26V81 M91 48V81 M10 50H90V69H10Z M19 43V32H44V43Z M52 43H84',
 'M14 36H67V57Q65 78 42 78T14 57Z M68 42Q95 35 84 56L68 61 M13 88H76 M35 26Q24 17 36 7 M52 26Q41 17 53 7',
 'M38 44Q49 26 65 40Q78 52 57 68Q48 98 30 87Q17 78 38 44 M37 28L36 23 M51 20L50 14 M66 20L66 11 M79 29L83 20',
 'M21 85Q5 37 48 25Q89 16 88 50Q85 85 21 85Z M49 21Q28 1 12 12Q24 29 49 21Z M51 21L62 9',
 'M50 26Q32 12 8 18V77Q32 72 50 86Q68 72 92 77V18Q68 12 50 26V85',
 'M10 27H90V42Q69 50 90 58V73H10V58Q31 50 10 42Z M62 34V41 M62 48V53 M62 60V66',
 'M50 7L64 36L95 40L72 62L78 93L50 78L22 93L28 62L5 40L36 36Z'
]
export function art(index,tube=index%3===0){
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=160
 const c=canvas.getContext('2d')
 c.fillStyle=tube?'#171324':'#ffffff'
 c.fillRect(0,0,160,160)
 c.strokeStyle=tube?'#fff':'#141417'
 c.lineWidth=4
 if(tube)c.strokeRect(5,5,150,150)
 else for(let i=0;i<320;i++){
   c.fillStyle='rgba(0,0,0,.12)'
   c.fillRect(i*73%160,i*i%160,2+i%7,1)
 }
 c.translate(20,20)
 c.scale(1.2,1.2)
 c.lineJoin=c.lineCap='round'
 c.lineWidth=6
 if(typeof Path2D!=='undefined')c.stroke(new Path2D(shapes[index]))
 const map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace
 return map
}
