import * as T from 'three'
import {rng,TAU,clamp} from './geometry.js'
import {habitats} from './ecology.js'
import {kindOf} from './species.js'
import {reservedDistrict,districtPlan} from './quarters.js'
import {denModel} from './denmarksModels.js'

const {sin,cos,hypot,min,max,abs}=Math
const glades={
  ruins:[-17.6,-2.55,4], quarry:[17.9,-6,4.8], orchard:[9.8,-3.6,5],
  streets:[2.62,9.64,5.7], river:[-7.9,9.5,5.8], forest:[-19.3,6.6,6.7]
}
const crops=[[11.44,2.97,2.12,1.52],[10.56,7.41,1.58,1.19],[14.37,7.49,1.69,1.29]]
const radii={castle:5.2,market:3.45,inn:2.5,mill:2.32,farm:2.38,chapel:2.52,smithy:2.15,ruins:2.5,wizard:2.27}
const cache=new WeakMap()
// Pick the view as well as the footprint. In town the closest roof can
// otherwise hide the entire lair, even if there is ample room at ground level.
function sightLine(p,roofs){
  let best=Infinity
  for(const pitch of [.55,.68,.81,.94])for(let i=-6;i<=6;i++){
    const yaw=.16+i*.125,u=sin(yaw),v=cos(yaw)
    let score=abs(yaw-.16)+(pitch-.55)*1.62
    for(const [x,y,z,r] of roofs){
      const dx=x-p.x,dz=z-p.z,d=dx*u+dz*v
      if(d<0)continue
      const cover=r+.89*p.size-abs(dx*v-dz*u)
      const above=y-p.y-(d-r*.37)*Math.tan(pitch)-p.size*.226
      if(cover>0&&above>0)score+=min(cover,above)*2.8
    }
    if(score<best){
      best=score
      Object.assign(p,{yaw,pitch,u,v})
    }
  }
}
// All six clearings are surveyed together. A cottage claimed sixty days from
// now, or a new guild terrace, already has a right of way across this ground.
export function denSites(map){
  if(cache.has(map))return cache.get(map)
  const plots=Object.entries(map.slots).map(([id,[x,z]])=>[x,z,radii[id]??2.03])
  const result={}
  for(const [habitat,[ax,az,search]] of Object.entries(glades)){
    const rand=rng(map.seed+'|lair|'+habitat)
    const [hx,hz]=habitats[habitat],phase=rand()*TAU
    let best=-Infinity
    const settled=Object.values(result)
    for(let n=0;n<420;n++){
      const a=phase+n*2.39996,r=search*Math.sqrt(n/419)
      const x=ax+r*sin(a),z=az+r*cos(a),y=map.height(x,z)
      if(y<-.08||x>21.9||z>13.78||z<-11.4)continue
      let clearance=min(map.distance(x,z)-.27,map.track(x,z)-.53)
      for(const [u,v,w,d] of crops)clearance=min(clearance,hypot(max(0,abs(x-u)-w),max(0,abs(z-v)-d)))
      for(const [u,v,k] of plots)clearance=min(clearance,hypot(x-u,z-v)-k)
      for(const p of settled)clearance=min(clearance,hypot(x-p.x,z-p.z)-p.size*1.75)
      if(clearance<.12||reservedDistrict(map,x,z,min(1.56,clearance)))continue
      const size=clamp(clearance/1.63,.39,1.08)
      let grade=0
      for(let i=0;i<9;i++)grade=max(grade,abs(map.height(x+1.24*size*sin(TAU*i/9),z+1.24*size*cos(TAU*i/9))-y))
      const rank=min(1.8,clearance)*4.7-grade*2.2-.29*r-.26*hypot(hx-x,hz-z)+.08*rand()
      if(rank>best){
        best=rank
        result[habitat]={x,y,z,size,clearance}
      }
    }
  }
  const roofs=plots.map(([x,z,r])=>[x,map.height(x,z)+r*2.15,z,r*.78])
  for(const q of districtPlan(map))for(const l of q.lots)roofs.push([l.x,l.y+(l.landmark?6:4),l.z,l.radius])
  for(const site of Object.values(result))sightLine(site,roofs)
  cache.set(map,result)
  return result
}
const titles={
  spider:'silk loom',wraith:'ghost shrine',wolf:'bone den',
  golem:'stone cairn',slime:'amber comb',dragon:'ember nest'
}
const traces={
  spider:'A silvery web hangs between two dead boughs. Dew beads along the silk.',
  wraith:'Cold flames hover over a broken arch. The grasses turn pale where its shadow falls.',
  wolf:'Moss clings to the ribs of an old beast. A narrow passage leads into the bank.',
  golem:'Shattered stone climbs above a ring of ancient pillars. Ore shows through the cracks.',
  slime:'Hexagonal cells have filled with warm sap. Iridescent bubbles rise out of their throats.',
  dragon:'Scorched trunks and splinters of obsidian surround a nest of hot coals.'
}
// Creature histories outlive both the short event feed and the ecological scar
// queue. A second arrival in the same habitat takes over the original clearing.
export function denRecords(town){
  const latest=new Map()
  for(const c of Object.values(town.lore?.creatures??{})){
    const kind=kindOf(town,c.kind||c.species)
    if(!kind)continue
    const id=kind.habitat
    if((latest.get(id)?.c.lastSeen??-1)>c.lastSeen)continue
    const current=town.monster?.name===c.name
    const creature=kind.members.find(m=>m.name===c.name)||kind
    const recent=Math.max(c.lastSeen,c.history?.[0]?.time??0)
    const age=current?0:Math.max(0,town.time-recent)
    const gift=!!c.friendId&&c.trust>0
    const state=current?'active':gift?'friendly':c.raids>0?'raided':'quiet'
    const rest=gift?2.2:state==='raided'?5:3
    const recovery=rest+5+Math.min(4,c.raids*.5)
    const stage=current?0:age<rest?1:age<recovery?2:3
    const phase=stage===0?'Occupied':stage===2?'Wildflowers return':stage===3?'An enchanted clearing':
      gift?'A peace offering':state==='raided'?'Watch posts':'An empty lair'
    const title=c.name+'’s '+titles[kind.species]
    const detail=stage===3?'A few fragments remain among the wildflowers. Another visitor may claim this ground.':
      stage===2?'Flowers reach through the crumbling remains. The clearing will carry a trace of its former occupant.':
      stage===0?traces[kind.species]:gift?'An offering of food marks a truce. The folk of the valley have left the shelter standing.':
        state==='raided'?'A row of sharpened stakes guards the damaged ground. Wildflowers take longer to return after a raid.':'The shelter stands empty. The first shoots are breaking through.'
    latest.set(id,{id,c,creature,current,state,stage,phase,title,detail,recent,age,rest,recovery})
  }
  return [...latest.values()].sort((a,b)=>b.c.lastSeen-a.c.lastSeen)
}
function removeContents(root){
  for(const child of root.children){
    child.geometry?.dispose()
    child.material?.dispose()
  }
  root.clear()
}
export class Denmarks{
  constructor(world){
    this.world=world
    this.entries=new Map()
    this.records=[]
  }
  sync(town){
    const records=denRecords(town)
    if(!records.length&&!this.entries.size)return false
    const sites=denSites(this.world.map)
    this.records=records
    let changed=false
    for(const row of records){
      const {id,c,stage,state}=row
      const site=sites[id]
      if(!site)continue
      let root=this.entries.get(id)
      if(!root){
        root=new T.Group()
        root.position.set(site.x,site.y,site.z)
        root.userData={id,key:'den:'+id,kind:'den',site}
        this.entries.set(id,root)
        this.world.scene.add(root)
      }
      root.name=row.title
      root.userData.record=row
      const key=[c.name,c.lastSeen,c.raids,c.visits,stage,state].join('|')
      if(root.userData.signature===key)continue
      removeContents(root)
      root.userData.signature=key
      root.userData.animate=denModel(root,row,this.world)
      changed=true
    }
    for(const [id,root] of this.entries)if(!records.some(d=>d.id===id)){
      root.removeFromParent();removeContents(root)
      this.entries.delete(id);changed=true
    }
    return changed
  }
  cleared(x,z,m=0){
    for(const root of this.entries.values()){
      const {site}=root.userData
      const dx=x-site.x,dz=z-site.z,r=site.size
      if(dx*dx+dz*dz<(r*1.64+m)**2)return true
      // Fell only tall vegetation in the narrow approach to the clearing.
      const depth=dx*site.u+dz*site.v
      if(m>.4&&depth>0&&depth<5.2&&abs(dx*site.v-dz*site.u)<max(.79,1.48*r-.13*depth)+m*.75)return true
    }
    return false
  }
  update(time,town,night){
    for(const root of this.entries.values())root.userData.animate(time,night||0,town)
  }
  dispose(){
    for(const root of this.entries.values()){root.removeFromParent();removeContents(root)}
    this.entries.clear()
  }
}
