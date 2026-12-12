// Fit furnishings to the mine shaft. Each relic hall has a single bridge
// landing. The fountain and library keep their broad aisle on its side.
// The orchard keeps its crooked elder tree on the opposite side.
import {vec} from './geometry.js'
const {sin,cos}=Math
const stations={gate:[0,1.89],font:[1.655,.44],archive:[1.351,.245],orrery:[0,2.53],vault:[-.651,1.294],garden:[-1.665,.262],heart:[0,2.026]}
export function entry(id,plan){
 const a=plan.exits?.[id]?.[0]??0
 const side=sin(a)<0?-1:1
 const flip=id==='garden'?-side:['font','archive','vault'].includes(id)?side:1
 return {side,north:cos(a)<0,flip}
}
function worldPoint(id,plan,u,v,h=.069){
 const [x,y,z]=plan.sites[id]
 return vec(x+u*entry(id,plan).flip,y+h,z+v)
}
export function anchor(id,plan){
 return worldPoint(id,plan,...stations[id])
}
// Leave the station, pass around the main object and meet the first tread.
// Heights include the raised sundial faces in the gate and the hearth.
export function approach(id,plan){
 const {side:s,north:n}=entry(id,plan)
 let p
 switch(id){
  case 'gate':p=[[0,.96,.154],[0,-.816,.135],[.775*s,-1.835],[.93*s,-2.261],[1.483*s,-2.393]];break
  case 'font':p=n?[[1.48,-.667],[1.641,-1.723]]:[[1.55,1.43]];break
  case 'archive':p=n?[[1.53,-.94],[1.79,-1.79]]:[[1.87,.773],[2.237,1.556]];break
  case 'vault':p=n?[[.156,.446],[1.175,-.416],[1.679,-1.374]]:[[-.102,1.873],[.871,2.231],[1.458,2.273]];break
  case 'orrery':p=n?[[1.162*s,2.465],[2.17*s,1.939],[2.661*s,1.216],[2.945*s,-.411],[2.628*s,-1.584]]:[[1.346*s,2.367]];break
  case 'garden':p=n?[[-1.711,-.85],[-1.825,-1.73]]:[[-1.762,1.16],[-1.914,1.79]];break
  case 'heart':p=n?[[1.227*s,1.45,.161],[1.677*s,.701,.161],[1.668*s,-.74,.161],[1.849*s,-1.465,.131]]:[[1.163*s,1.942,.16]];break
 }
 return p.map(point=>worldPoint(id,plan,...point))
}
export function treasuryDoor(world){
 return entry('vault',world).north?[-1.259,-1.529,.694]:[.746,-1.826,-.389]
}
