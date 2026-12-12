import test from 'node:test'
import assert from 'node:assert/strict'
import {Raycaster,Vector3} from 'three'
import {GuildHall} from './guildHall.js'
import {RoomPeople} from './roomPeople.js'
import {replay} from './memories.js'
import {guildIds,guildRoster} from './guildLife.js'

function geometry(room){
  const meshes=[]
  room.root.traverse(o=>{
    if(o.isMesh){
      assert(o.geometry.attributes.position.array.every(Number.isFinite))
      meshes.push(o)
    }
  })
  return meshes
}

test('District workshops rebuild on delivered commissions without resetting the crew',()=>{
  const town=replay('1234','Mossmere','v4~108.125')
  for(const id of guildIds){
    const initial=JSON.stringify(town)
    const room=new GuildHall(town,'guild-'+id)
    const crew=new RoomPeople(room,town)
    const guild=town.guilds[id],roster=guildRoster(town,id)
    assert.equal(room.guildId,id)
    assert.equal(room.building.name,guild.name)
    assert.equal(room.era.stage,guild.rank)
    assert.equal(room.era.exhibits.length,guild.exhibits.length)
    assert(roster.length>=1)
    assert.equal(crew.entries.size,roster.length)
    const member=roster[0],first=crew.entries.get(member.id)
    assert.equal(first.userData.activity,member.activity)
    const old=room.root
    const moving=room.root.getObjectByName({west:'Flying shuttle',ridge:'The transit telescope',east:'Balance beam'}[id])
    moving.updateMatrix()
    const before=moving.matrix.clone()
    assert.equal(room.update(2.36,.62,town),false)
    moving.updateMatrix()
    assert(!moving.matrix.equals(before))
    assert.equal(JSON.stringify(town),initial)
    const next=structuredClone(town)
    next.guilds[id].exhibits[0].color^=0x0000ff
    assert.equal(room.update(2.47,.11,next),true)
    crew.update(2.47,.11,next)
    assert(!old.parent)
    assert.equal(crew.entries.get(member.id),first)
    crew.dispose()
    room.dispose()
    assert.equal(room.scene.children.length,0)
  }
})

test('Rank progression changes all three silhouettes and preserves clear walking routes',()=>{
  const t=replay('1234','Mossmere','v4~108.125')
  for(const id of guildIds){
    const room=new GuildHall(t,'guild-'+id),sizes=new Set()
    for(let rank=0;rank<=3;rank++){
      t.guilds[id].rank=rank;t.tick++
      room.update(2.1,1,t)
      sizes.add(geometry(room).reduce((n,m)=>n+m.geometry.index.count,0))
    }
    assert.equal(sizes.size,4,id)
    room.root.updateMatrixWorld(true)
    const targets=geometry(room)
    for(const s of room.stops){
      const path=[[0,0],...s.via?[s.via]:[],[s.x,s.z]]
      for(let j=1;j<path.length;j++){
        const [x,z]=path[j-1],[u,v]=path[j]
        const dir=new Vector3(u-x,0,v-z),len=dir.length()
        dir.normalize()
        for(const height of [.121,.583,1.065])for(const edge of [-.139,.139]){
          const ray=new Raycaster(new Vector3(x+dir.z*edge,height,z-dir.x*edge),dir,0,len+.135)
          assert(!ray.intersectObjects(targets,false).length,id+' · '+s.role+' · '+s.activity)
        }
      }
    }
    room.dispose()
  }
})
