// Orthogonal coordinates on the solar tangent plane. During contact the
// photosphere and the lunar silhouette are masked separately, exposing the
// inner corona and the rose-red hydrogen layer as the last crescent vanishes.
export const coronaGLSL=`
uniform vec3 transit;
uniform float coverage;
vec3 eclipseLight(vec3 d, vec3 sky, vec3 glow, float alignment){
  vec3 east=normalize(cross(solar,vec3(0.,1.,0.)));
  vec2 p=vec2(dot(d,east),dot(d,cross(east,solar)))/(.02847*alignment);
  vec2 q=p-transit.xy;
  float radius=length(p),limb=length(q)-transit.z;
  vec2 radial=p/max(radius,.0001);
  float penumbra=smoothstep(.79,.999,coverage);
  float w=max(.003,fwidth(limb)*.6);
  float terrain=val(q*49.)*.012+val(q*14.)*.009-.01;
  float visible=smoothstep(-w,w,limb+terrain);
  float disc=1.-smoothstep(1.-w,1.+w,radius);
  // The foreground of the moon is only visible against the sun, then
  // against the luminous atmosphere itself as the sky darkens.
  vec3 black=vec3(.00058,.0011,.003);
  vec3 foreground=.86*mix(rim,zenith,1.-exp(-max(0.,d.y)*4.35));
  sky=mix(sky,mix(foreground,black,penumbra),(1.-visible)*smoothstep(.03,.32,coverage));
  sky+=glow*disc*visible*(2.66-.66*pow(min(1.,radius),4.));
  if(radius<7.&&coverage>.36){
    float h=max(0.,radius-1.);
    float twist=.082*log(1.+h)*sin(radial.y*5.+radial.x);
    vec2 thread=radial+vec2(-radial.y,radial.x)*twist;
    float petals=val(thread*3.1+27.);
    float grain=val(thread*21.4+3.4);
    float braid=val(thread*62.9);
    float flare=pow(clamp(.63*petals+.27*grain+.1*braid,0.,1.),2.);
    float streamer=(.035+.33*flare)*exp(-h/(.31+1.46*flare));
    float rays=(.53+.23*grain+.24*braid)*streamer*(1.-smoothstep(3.,6.,h));
    float pearly=exp(-3.6*h)*(.28+.67*flare+.27*grain);
    float edge=exp(-15.*abs(limb));
    vec3 halo=vec3(.49,.76,1.16)*rays+pearly*vec3(.88,.96,1.14);
    halo+=vec3(1.,.83,.63)*edge*(1.41+2.52*grain);
    float loops=smoothstep(.68,.88,val(radial*13.5));
    float blush=loops*exp(-29.*abs(limb-.049*grain));
    halo+=vec3(2.7,.091,.037)*blush;
    float distanceToContact=length(transit.xy)-(transit.z-1.);
    vec2 jewel=-transit.xy/max(.0001,length(transit.xy));
    float contact=exp(-26.*abs(distanceToContact));
    float bead=length(p-jewel);
    halo+=vec3(1.96,1.59,.98)*contact*(exp(-bead*6.)+6.*exp(-bead*24.));
    sky+=halo*visible*smoothstep(.36,1.,coverage)*(.1+.9*penumbra);
  }
  return sky;
}
`
