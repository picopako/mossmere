import {solarEclipse} from './horizonAlmanac.js'
import {auroraReadout} from './horizonAurora.js'

export function eclipseReadout(t,calendar,eclipse=solarEclipse(t)){
  const alignment=calendar(t,eclipse.peak)
  const nextYear=alignment.year!==calendar(t).year?' · Year '+alignment.year:''
  const status=eclipse.total?'Totality':eclipse.active?Math.floor(eclipse.coverage*100)+'% obscured':'Total solar eclipse'
  const clock=[alignment.hour,alignment.minute].map(n=>String(n).padStart(2,'0')).join(':')
  const label=alignment.season+' '+alignment.day+nextYear+' · '+clock
  return {status,label,description:'View the sky over Highkeep · '+status+' · '+label}
}

// The weather ledger refreshes in two-hour simulation ticks. The brief
// interval between second and third contact needs a finer clock.
export function updateEclipseWatch(t,calendar,root=document){
  const lights=root.querySelector('.aurora-watch')
  if(lights){
    const a=auroraReadout(t,calendar)
    if(lights.getAttribute('aria-label')!==a.description){
      lights.setAttribute('aria-label',a.description)
      lights.setAttribute('data-visible',String(a.visible))
      lights.querySelector('small').textContent=a.detail
    }
  }
  const watch=root.querySelector('.eclipse-watch')
  if(!watch)return
  const {status,label,description}=eclipseReadout(t,calendar)
  if(watch.getAttribute('aria-label')===description)return
  watch.setAttribute('aria-label',description)
  watch.querySelector('b').textContent=status
  watch.querySelector('small').textContent=label
}
