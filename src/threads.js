import * as T from 'three'
import {schoolOf,magicSchool} from './magicSchool.js'
import {makeCraft} from './spellcraft.js'

export function castSeed(town,e){
 return [town.seed,e.time,e.personId,e.otherId,e.title].join('/')
}

export class Enchantment{
 constructor(scene){this.scene=scene;this.live=[]}
 event(e,world){
  const school=magicSchool(e)
  if(!school||e.lesson&&world.vistas?.id==='lesson')return null
  const named=world.residents.streets.named
  const monster=e.species&&world.get('monster')
  const site=monster?monster.getWorldPosition(new T.Vector3()):e.lesson?named.wizard:e.landscape?named.river:named.rune
  if(!site)return null
  const {x,z}=site
  return this.place(school,castSeed(world.town,e),new T.Vector3(x,world.map.walkY(x,z)+.03,z))
 }
 cast(fromObj,toObj,colorHex){
  if(!fromObj||!toObj)return null
  const school=colorHex==null?fromObj.userData.person?.lore?.school:schoolOf(colorHex)
  return this.place(school,fromObj.userData.key||fromObj.name,toObj.getWorldPosition(new T.Vector3()))
 }
 place(school,seed,point){
  const fx=makeCraft(school,seed)
  if(!fx)return null
  // An enchantment remains where it was performed even when people leave.
  // A fresh spell at that spot replaces its remains.
  for(let i=this.live.length-1;i>=0;i--){
   if(this.live[i].root.position.distanceToSquared(point)<.81)this.release(i)
  }
  if(this.live.length>=5)this.release(0)
  fx.root.position.copy(point)
  this.scene.add(fx.root)
  this.live.push(fx)
  return fx
 }
 update(dt){
  if(!(dt>0))return
  for(let i=this.live.length-1;i>=0;i--){
   const fx=this.live[i]
   if(fx.age+dt>=fx.duration)this.release(i)
   else fx.update(fx.age+dt)
  }
 }
 release(index){this.live.splice(index,1)[0].dispose()}
 dispose(){while(this.live.length)this.release(this.live.length-1)}
}
