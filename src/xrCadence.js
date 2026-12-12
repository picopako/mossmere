// Local-only XR callback intervals. Feed once after the stereo render.
export function createCadence(){
  const histogram=new Uint32Array(50001)
  let previous,n=0,duration=0,long=0,overflow=0
  return {
    interrupt(){previous=undefined},
    record(t){
      if(!Number.isFinite(t))return
      if(previous===undefined||t<=previous){previous=t;return}
      const ms=t-previous;previous=t;n++;duration+=ms
      if(ms>=50)long++
      const bucket=Math.round(ms*10)
      if(bucket<histogram.length) histogram[bucket]++
      else overflow++
    },
    report(){
      let rank=Math.ceil(.95*n), p95=null
      if(rank>0)for(let i=0;i<histogram.length;i++){
        rank-=histogram[i]
        if(rank<=0){p95=i/10;break}
      }
      return {n,fps:n&&duration>0?1000*n/duration:null,p95,long,overflow}
    },
  }
}
