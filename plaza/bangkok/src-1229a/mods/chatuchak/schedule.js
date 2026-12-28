export function schedule(date){
  const day=date.getUTCDay(),h=date.getUTCHours()
  const weekend=day===0||day===6
  const plants=day===3||day===4||day===2
  const full=weekend&&h>=9&&h<18
  const closing=weekend&&h===18
  const trade=day===5&&h>=18
  const prep=weekend&&h>=7&&h<9
  const open={
    plant:full||prep||plants&&h>=7&&h<18,
    orchid:full||prep||plants&&h>=(day===2?12:7)&&h<18,
    trade:full||trade||prep,
    day:full,
    late:full
  }
  const density=full?(h>=11&&h<16?1:.78):trade?.35:open.plant?.24:.035
  return {open,closing,density:closing?.55:density,quiet:!closing&&!full&&!trade&&!open.plant,perform:full&&h>=14&&h<18}
}
