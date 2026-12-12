import * as T from 'three'
import {rng,clamp} from './geometry.js'
function weathering(seed) {
  const size=512, bytes=new Uint8Array(size*size*4), r=rng('pigment-'+seed)
  let total=new Float32Array(size*size)
  for(let s=4;s<=size;s*=2){
    const grid=Float32Array.from({length:s*s},()=>r()-.5)
    for(let y=0;y<size;y++)for(let x=0;x<size;x++){
      const a=x*s/size,b=y*s/size,j=(a|0),k=(b|0)*s,l=(j+1)%s,m=(k+s)%(s*s),u=a-j,v=b-(b|0)
      total[y*size+x]+=((1-u)*grid[j+k]+u*grid[l+k])*(1-v)+((1-u)*grid[j+m]+u*grid[l+m])*v
    }
  }
  for(let i=0;i<total.length;i++){
    const v=total[i]
    bytes[i*4]=clamp(125+v*77,0,255);bytes[i*4+1]=r()*255;bytes[i*4+2]=clamp(140+v*46+80*(r()-.5),0,255);bytes[i*4+3]=255
  }
  const tex=new T.DataTexture(bytes,size,size)
  tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.generateMipmaps=true;tex.needsUpdate=true
  return tex
}
export function surfaces(seed){
  const pigment=weathering(seed), snow={value:0}, wet={value:0}, fall={value:0}
  function apply(material,mode='walls'){
    if(!material.isMeshLambertMaterial || material.transparent || material.userData.worn)return
    material.userData.worn=true
    const ex=material.onBeforeCompile
    material.customProgramCacheKey=()=>mode+'-patina'
    material.onBeforeCompile=function(s,r){
      ex.call(this,s,r)
      Object.assign(s.uniforms,{pigment:{value:pigment},snow,wet,fall})
      s.vertexShader='varying vec3 localStone; varying float exposure;\n'+s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n localStone=(modelMatrix*vec4(position,1.)).xyz; exposure=(mat3(modelMatrix)*normal).y;')
      s.fragmentShader='varying vec3 localStone; varying float exposure;uniform sampler2D pigment;uniform float snow,wet,fall;\n'+s.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        vec3 rock=localStone;
        vec2 face=vec2(rock.x+rock.z*.37,rock.y+rock.z*.72-rock.x*.23);
        vec3 patina=texture2D(pigment,face*.219).rgb;
        vec3 fine=texture2D(pigment,face*.54).rgb;
        float grain=dot(patina-.5,vec3(.46,.22,.29))+(fine.r-.5)*.37;
        diffuseColor.rgb*=1.+grain*${mode==='grass'?'1.12':mode==='leaf'?'.46':'.79'};
        float moss=smoothstep(.07,.18, diffuseColor.g-max(diffuseColor.r,diffuseColor.b)*.73);
        float yellow=clamp(1.45*fall*moss,0.,1.);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(diffuseColor.g*1.49,diffuseColor.g*(.47+.32*patina.r),diffuseColor.b*.72),yellow);
        float up=smoothstep(.38,.95,exposure);
        float damp=wet*(.27+up*.66)*smoothstep(.21,.66,patina.r+.33*fine.g);
        diffuseColor.rgb*=vec3(1.)-vec3(.37,.29,.21)*damp;
        diffuseColor.rgb+=vec3(.082,.097,.11)*damp*up*pow(max(0.,fine.b),3.);
        float dusting=smoothstep(.39,.84,exposure+grain*.4)*smoothstep(.08,.89,snow+.34*(patina.b-.5));
        ${mode==='leaf'?'dusting *= .28 + .66 * smoothstep(.35,.73,patina.z + grain*.3);':''}
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.815,.914,.99)*(.74+patina.z*.37),dusting);
      `)
    }
  }
  return {apply,season(name,climate){
    const coating=clamp((climate?.snow||0)/7.2+(name==='Winter'?.23:0))
    const previous=snow.value+wet.value*10+fall.value*100
    snow.value=Math.round(coating*8)/8
    wet.value=Math.round((climate?.wetness||0)*5)/5
    fall.value=name==='Autumn'?1:0
    return previous!==snow.value+wet.value*10+fall.value*100
  },dispose:()=>pigment.dispose()}
}
