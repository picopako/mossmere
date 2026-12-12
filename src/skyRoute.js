import * as T from 'three'
import {clamp,rng,smooth,TAU,vec} from './geometry.js'
const {sin,cos,PI}=Math

// The altitude and bearings in the ferry ledger are shared by the town,
// camera and replays. Only breathing and the small swells use visual time.
export function flightPlan(seed){
  const random=rng(seed+'-migration')
  return {left:-13.5+random()*2.4, z:-4.8+random()*1.8, x:20.86+random()*1.57,
    shelter:-4.1+random()*1.2,wind:random()*TAU, curl:random()-.5}
}
export function positions(plan,status,t,clock){
  const {left,z,x,shelter,wind,curl}=plan
  const {active,progress:p,arrived,calf}=status
  const a=TAU*(1.19*p+.03*Math.sin(3*arrived+wind))
  const day=t*TAU
  const entering=arrived>.01?1-smooth(0,.023,p):0
  const leaving=smooth(.98,1,p)
  const high=leaving+entering
  const whale=vec(
    left+2.61*sin(a)-high*31,
    12.07+1.31*sin(a-1.28)+.223*sin(1.066*clock)+high*5,
    z+1.75*sin(a*2-.12)-high*20)
  const yaw=-1.055+.319*sin(day*.491+wind)+.11*cos(a)-.45*leaving
  const side=vec(cos(yaw),0,-sin(yaw)),forward=vec(sin(yaw),0,cos(yaw))
  const baby=whale.clone().addScaledVector(side,4.71+.47*sin(day)).addScaledVector(forward,.61+1.72*cos(day*.47))
  baby.y+=-1.58+.65*sin(2*day)+.27*cos(clock*1.62)
  const port=vec(x,11.64+.31*cos(day*.53+wind)+.12*sin(clock*.54),shelter)
  const bearing=-2.72+curl*.32
  const quay=vec(3.79,.47,.29).applyAxisAngle(vec(0,1,0),bearing).add(port)
  const jetty=whale.clone().addScaledVector(side,2.88).addScaledVector(forward,.41)
  jetty.y+=1.59
  const phase=active&&status.sailing?clamp(status.crossing):0
  const f=smooth(0,.4,phase)-smooth(.6,1,phase)
  const span=sin(f*PI)
  const ferry=quay.clone().lerp(jetty,f)
  ferry.z+=span*(6.95+curl*2.53)+(phase>.5?1.1:-1.1)*span
  ferry.y+=span*2.08+.068*sin(clock*2.31)
  // Airships lie alongside at each berth. Finish turning before casting off.
  const travel=-1.45+.73*cos(f*PI)
  const departure=bearing+PI
  // The airship moors parallel to the jetty and reverses thrust on
  // departure. A yaw at the berth would sweep the stern through the stairs.
  const outward=departure+(travel-departure)*smooth(.008,.27,f)
  const homeward=departure+(travel+PI-departure)*smooth(.008,.27,f)
  const leg=phase<=.5?outward:homeward
  const heading=leg+(yaw-leg)*smooth(.79,.993,f)+.042*sin(clock*.89)
  return {whale,yaw,port,bearing,ferry,heading,baby,calf:active&&calf,f}
}

export const flightViews=[
 ['whalesong','The wandering city',45],['skygarden','Gardens above the clouds',42],
 ['firstflight','A calf on the wing',47],['cloudwake','The parcel run',45],
 ['mooring','The high mooring',42],['cloudwatch','The crossing',43]
].map(([id,name,fov])=>({id,name,fov,from:[0,10,9],at:[0,11,0],sky:true}))

