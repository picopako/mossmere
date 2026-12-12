// District landmarks are working miniature rooms. The ledger keeps the
// commissions and exhibits, the room holds only geometry and animated parts.
import {Interior} from './inside.js'
import {observatory} from './guildHallRidge.js'
import {dyeworks} from './guildHallWest.js'
import {exchange} from './guildHallEast.js'
import {clamp} from './geometry.js'

const halls={
  ridge:['The observatory',observatory,0x22477a],
  west:['The weavers’ hall',dyeworks,0x9d2438],
  east:['The counting house',exchange,0x1d685e]
}
export class GuildHall extends Interior {
  get guildId(){return this.id.slice(6)}
  place(town){
    const id=this.guildId,state=town.guilds?.[id]
    return {id:this.id,type:'guild',name:state?.name||halls[id][0],level:1+(state?.rank||0)}
  }
  evolution(town){
    const guild=town.guilds?.[this.guildId],stage=guild?.rank||0
    const exhibits=(guild?.exhibits||[]).slice(0,6)
    const key=[stage,...exhibits.map(o=>o.color+'-'+o.grade)].join('/')
    const thread=guild?.work?.color||exhibits[0]?.color||0xab2542
    return {stage,exhibits,key:key+'-'+thread,thread,name:this.building.name}
  }
  layout(m,era){
    this.trim=halls[this.guildId][2]
    this.stop(0,2.539,'door',Math.PI)
    halls[this.guildId][1](m,era)
  }
  update(time,dt,town){
    const guild=town.guilds?.[this.guildId],work=guild?.work
    const ridge=this.guildId==='ridge'
    this.working=!!work&&guild.present?.length>0
    this.progress=work?clamp(work.progress/Math.max(1,work.goal)):0
    this.motion=(this.motion||0)+dt*(this.working?1:.22)
    const changed=super.update(time,dt,town)
    if(ridge){
      this.flame.color.set(0x44dcff)
      this.flame.position.set(-.75,2.43,-1.58)
      this.flame.intensity=2.24-this.day.value*.88
      this.luminous.color.set(0xf3f6ff).multiplyScalar(1.31)
      this.key.intensity*=.81
      this.hemi.intensity*=1.17
    }
    return changed
  }
}
