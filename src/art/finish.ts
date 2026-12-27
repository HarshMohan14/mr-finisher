import * as T from 'three';

// The offline review harness can turn on the twelve passes in order.
const params=new URLSearchParams(location.search);
export const finish=params.has('still')&&params.has('pass')?Number(params.get('pass')):12;
export const wetGlass={
  uReflection:{value:null as T.Texture|null},
  uMirror:{value:new T.Matrix4()},
  uReflectOn:{value:0},
};
// Band-limit the speckles as the camera pulls away. Use world positions, never
// screen coordinates, so dirt stays fixed during the chase camera's quick pans.
export const grain=`
float fleck(vec2 p){
  vec3 q=fract(p.xyx*vec3(.1031,.11369,.13787));
  q+=dot(q,q.yzx+19.19);
  return fract((q.x+q.y)*q.z);
}
float valueField(vec2 p){
  vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(fleck(i),fleck(i+vec2(1,0)),f.x),mix(fleck(i+vec2(0,1)),fleck(i+1.),f.x),f.y);
}
float broken(vec2 p){
  return .56*valueField(p)+.29*valueField(mat2(1.41,1.69,-1.69,1.41)*p+8.1)+.15*valueField(5.13*p-3.92);
}
float speckle(vec2 p){
  return (valueField(p)-.5)*(1.-smoothstep(.38,1.6,length(fwidth(p))));
}`;

// The dry-surface normals and roughness are baked once from the same painted
// cracks and scuffs as the albedo. Data is linear, separate from sRGB paint.
function relief(paint:T.Texture) {
  const canvas=paint.image as HTMLCanvasElement, w=canvas.width,h=canvas.height;
  const rgb=canvas.getContext('2d')!.getImageData(0,0,w,h).data;
  const data=new Uint8Array(w*h*4);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const k=(y*w+x)*4;
    const dx=(rgb[k+(x? -4:0)]-rgb[k+(x<w-1?4:0)])*.009;
    const dz=(rgb[k+(y? -w*4:0)]-rgb[k+(y<h-1?w*4:0)])*.009;
    const norm=127/Math.sqrt(1+dx*dx+dz*dz);
    data[k]=128+dx*norm;data[k+1]=128+dz*norm;data[k+2]=128+norm;
    data[k+3]=Math.min(255,217+.44*(218-rgb[k]));
  }
  const t=new T.DataTexture(data,w,h);
  t.flipY=true;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.anisotropy=4;t.needsUpdate=true;
  return t;
}
export function fieldMaterial(m:T.ShaderMaterial,clay:boolean){
  const rough=finish>=3, normal=finish>=2, reflect=finish>=8;
  m.defines={...m.defines, ...(clay?{CLAY:1}:{TURF:1})};
  Object.assign(m.uniforms,wetGlass,{uRelief:{value:clay&&normal?relief(m.uniforms.uMap2.value):null}});
  m.fragmentShader=m.fragmentShader.replace('void main(){',`
    uniform sampler2D uRelief, uReflection;
    uniform float uReflectOn; uniform mat4 uMirror;
    void main(){`).replace('float nl = dot(N,uSun)',`
    vec2 q=vW2.xz;
    float broad=broken(q*.155+12.13), tufts=broken(q*1.47+2.18);
    float grit=speckle(q*57.)+.48*speckle(q*135.);
    float roughness=.85, water=0., wet=0.;
    #ifdef CLAY
      ${normal?`vec4 nm=texture2D(uRelief,vU2);
      N=normalize(vec3((nm.r-.502)*1.58+grit*.068,nm.b,(nm.g-.502)*1.58+grit*.05));
      roughness=nm.a;`:''}
    #else
      ${normal?`N=normalize(vec3(.058*grit,1.,.045*(tufts-.5)));`:''}
      // Water sits in the worn earth just outside the strip, and in the
      // drainage apron by the boundary. Keep the playable strip dry.
      ${rough?`float margin=abs(q.x)-1.65;
      float strip=(1.-smoothstep(.25,1.18,margin))*(1.-smoothstep(10.,12.,abs(q.y)));
      float apron=smoothstep(46.,47.,length(q))*(1.-smoothstep(50.,53.,length(q)));
      float mask=max(strip,apron)*smoothstep(-.03,.06,margin);
      float dips=mask*(.37*broad+.50*tufts+.13*valueField(q*7.3)+.06*grit);
      wet=smoothstep(.27,.46,dips);
      water=smoothstep(.525,.568,dips);
      roughness=mix(mix(.85,.20,wet),.018,water);`:''}
    #endif
    float nl = dot(N,uSun)`)
    .replace('vec4 t2 = texture2D(uMap2,vU2);',`
    #ifdef CLAY
      vec4 t2=texture2D(uMap2,vU2);
      float scuff=valueField(q*vec2(16.,1.6)+broad);
      t2.rgb*=vec3(1.,.88,.82)*(.77+.26*broad+.16*tufts+.12*grit+.09*scuff);
    #else
      vec2 uvA=mat2(.056,.034,-.034,.056)*q+.047*broad;
      vec2 uvB=mat2(.033,-.012,.012,.033)*q+.023*tufts;
      vec4 t2=mix(texture2D(uMap2,uvA),texture2D(uMap2,uvB),smoothstep(.22,.83,broad));
      float cut=sin(.69*q.y+.19*q.x+.0018*q.x*q.x+tufts*.31);
      float stripe=smoothstep(-.17,.17,cut);
      vec3 blades=mix(vec3(.025,.19,.096),vec3(.30,.54,.093),smoothstep(.19,.87,broad*.65+tufts*.35));
      blades*=mix(.88,1.09,stripe)*(.72+.51*t2.g+.11*grit);
      float edge=max(abs(q.x)-1.65,abs(q.y)-11.8);
      float wear=1.-smoothstep(-.17,.98,edge+(tufts-.5)*1.12);
      t2.rgb=mix(blades,vec3(.51,.32,.13)*(.49+.87*tufts+grit*.12),wear);
      t2.rgb*=1.-.51*wet;
    #endif
    `)
    .replace('c *= uTint;',`
    float sunlit=clamp(dot(N,uSun),0.,1.);
    c*=.86+.33*sunlit;
    c+=b*sh*max(0.,sunlit-uSun.y)*.72;
    ${rough?`float a2=pow(roughness,4.);
      float nh=max(dot(N,normalize(uSun+V)),0.);
      float den=nh*nh*(a2-1.)+1.;
      float spec=a2/max(3.14159*den*den,.00004);
      c+=uRimC*min(.7,spec*.042)*sh*(.27+.73*wet);`:''}
    ${reflect&&!clay?`if(wet>.01 && uReflectOn>.5){
        vec4 uv=uMirror*vec4(vW2,1.);
        vec2 ref=uv.xy/uv.w*.5+.5;
        ref+=(vec2(tufts,broad)-.5)*.014*(1.-.72*water);
        float fresnel=pow(1.-max(0.,dot(N,V)),4.);
        vec3 mirror=textureLod(uReflection,ref,roughness*10.+.3).rgb;
        c=mix(c,mirror,(.13+.64*water)*wet*(.55+.45*fresnel));
    }`:''}
    c *= uTint;`);
  return m;
}
