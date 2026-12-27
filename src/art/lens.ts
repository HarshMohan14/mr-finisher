// All lighting stays linear until the composite. The DOM scoreboard never
// enters these buffers. Depth is the opaque scene's resolved hardware depth.
export const fullscreen=`
varying vec2 st;
void main(){ st=uv; gl_Position=vec4(position.xy,0.,1.); }`;

export const gaussian=`
uniform sampler2D inputMap;
uniform vec2 stepUV;
uniform bool extract;
varying vec2 st;
vec3 bright(vec2 q){
  vec3 c=texture2D(inputMap,q).rgb;
  float peak=max(c.r,max(c.g,c.b));
  return extract?c*smoothstep(2.15,3.3,peak):c;
}
void main(){
  vec3 sum=bright(st)*.227027;
  for(int j=1;j<=2;j++){
    vec2 ofs=stepUV*(j==1?1.384615:3.230769);
    sum+=(bright(st-ofs)+bright(st+ofs))*(j==1?.316216:.070270);
  }
  gl_FragColor=vec4(sum,1.);
}`;

export const composite=`
#include <packing>
uniform sampler2D screenTex, zTex, glowTex, sunDepth;
uniform vec2 pixel;
uniform vec3 eye, sun, sunColour, fogColour;
uniform float night, shutter, cameraNear, cameraFar, projectionScale;
uniform mat4 previousVP, inverseVP, sunVP;
uniform vec4 objectCenter[11], objectTravel[11];
varying vec2 st;
vec3 worldAt(vec2 uv,float z){
  vec4 q=inverseVP*vec4(vec3(uv,z)*2.-1.,1.);
  return q.xyz/q.w;
}
float viewZ(float z){return -perspectiveDepthToViewZ(z,cameraNear,cameraFar);}
float scramble(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711,.005837))));}

// Horizon occlusion from short, depth-limited taps. Use the nearer
// one-sided derivative at silhouettes, so the bat doesn't shadow the sky.
vec3 delta(vec2 d,vec3 p){
  vec3 a=worldAt(st+d,texture2D(zTex,st+d).x)-p;
  vec3 b=p-worldAt(st-d,texture2D(zTex,st-d).x);
  return dot(a,a)<dot(b,b)?a:b;
}
float occlusion(vec3 p,float z){
  if(z>118.)return 1.;
  vec3 n=normalize(cross(delta(vec2(pixel.x,0.),p),delta(vec2(0.,pixel.y),p)));
  float span=clamp(z*.045,.145,1.8);
  float pxRadius=clamp(span*projectionScale/z,3.,36.);
  float angle=scramble(gl_FragCoord.xy)*6.283;
  vec2 dir=vec2(cos(angle),sin(angle));
  float block=0.;
  for(int i=0;i<10;i++){
    dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
    vec2 uv=st+dir*pixel*(1.3+pxRadius*pow((float(i)+.4)/10.,1.7));
    vec3 r=worldAt(uv,texture2D(zTex,uv).x)-p;
    float l=length(r);
    block+=max(dot(r,n)/max(l,.0001)-.075,0.)*(1.-smoothstep(.12,1.,l/span));
  }
  return clamp(1.-.184*block,.51,1.);
}

vec3 action(vec3 p,float z,vec3 c){
  if(shutter==0.||z>120.)return c;
  vec3 drift=vec3(0.);
  // Use separate rigid trackers for the players and bat. Protect the ball
  // and the batter. A depth rejection test keeps background taps off them.
  for(int i=0;i<11;i++){
    vec4 item=objectCenter[i];
    if(item.w<=0.)continue;
    vec3 r=p-item.xyz;
    if(i>1)r.y*=.41;
    if(dot(r,r)<item.w*item.w){
      if(i<3)return c;
      drift=objectTravel[i].xyz; break;
    }
  }
  vec4 old=previousVP*vec4(p-drift,1.);
  if(old.w<.1)return c;
  vec2 v=(old.xy/old.w*.5+.5-st)*shutter;
  float l=length(v/pixel);
  if(l<.65)return c;
  v*=min(1.,13./l);
  vec3 sum=c;float count=1.;
  for(int j=1;j<6;j++){
    vec2 uv=st+v*float(j)*.2;
    float other=viewZ(texture2D(zTex,uv).r);
    float k=1.-smoothstep(.03,.14,abs(other-z)/z);
    sum+=texture2D(screenTex,uv).rgb*k;count+=k;
  }
  return sum/count;
}

// Integrate exponential ground fog. Shadow-map visibility controls the
// in-scattered light along each ray, including rays between the pillars.
vec3 air(vec3 p,vec3 c,float z){
  vec3 ray=normalize(p-eye);
  float len=min(length(p-eye),115.);
  float g=pow(max(dot(ray,sun),0.),5.);
  float jitter=scramble(gl_FragCoord.xy+2.);
  float density=0.,lit=0.;
  for(int i=0;i<9;i++){
    float t=(float(i)+jitter)/9.;
    vec3 w=eye+ray*len*t;
    float fog=.12+.88*exp(-max(w.y,0.)*.21);
    vec3 uv=(sunVP*vec4(w,1.)).xyz;
    float vis=1.;
    if(all(greaterThan(uv,vec3(0.)))&&all(lessThan(uv,vec3(1.))))
      vis=step(uv.z-.0009,unpackRGBAToDepth(texture2D(sunDepth,uv.xy)));
    lit+=vis*fog;density+=fog;
  }
  float haze=(1.-exp(-density*len*.000286))*smoothstep(1.,12.,len);
  float shaft=lit/max(density,.00001);
  vec3 daylight=mix(fogColour*.67,sunColour,shaft*(.39+.6*g));
  vec3 fog=mix(daylight,fogColour*.49,night);
  return mix(c,fog,haze)+sunColour*(1.-night)*shaft*haze*(.11+1.18*g);
}

// Three's ACES input/output colour transforms and filmic response.
// The final sRGB encoding and HUD follow the scene transform.
#include <tonemapping_pars_fragment>
void main(){
  float depth=texture2D(zTex,st).x,z=viewZ(depth);
  vec3 p=worldAt(st,depth);
  vec3 c=texture2D(screenTex,st).rgb;
  #if LOOK >= 10
    c=action(p,z,c);
  #endif
  float ao=occlusion(p,z);
  c*=mix(vec3(.92,.84,.74),vec3(1.),ao)*ao;
  #if LOOK >= 9
    c=air(p,c,z);
  #endif
  #if LOOK >= 11
    c+=texture2D(glowTex,st).rgb*.31;
  #endif
  #if LOOK >= 12
    float edge=dot(st-.5,st-.5);
    c*=1.-.34*edge;
    c=ACESFilmicToneMapping(max(vec3(0.),c));
  #endif
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
}`;
