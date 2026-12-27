import * as T from 'three';
import { useEffect, useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import type {Game} from '../game/game';
import {env} from '../lib/env';
import {finish,wetGlass} from '../art/finish';
import {fullscreen,gaussian,composite} from '../art/lens';

const vec=()=>new T.Vector3();
const mat=()=>new T.Matrix4();
const buffer=(depth=false)=>new T.WebGLRenderTarget(1,1,{
  type:T.HalfFloatType,depthBuffer:depth,stencilBuffer:false,
  minFilter:T.LinearFilter,magFilter:T.LinearFilter,
});
const quad=(fragmentShader:string,uniforms:T.ShaderMaterialParameters['uniforms'])=>
  new T.ShaderMaterial({vertexShader:fullscreen,fragmentShader,defines:{LOOK:finish},uniforms,
    depthTest:false,depthWrite:false,toneMapped:false});
function makePass(gl:T.WebGLRenderer,scene:T.Scene){
  const hdr=gl.extensions.has('EXT_color_buffer_float');
  const frame=buffer(true),horizontal=buffer(),vertical=buffer(),mirror=buffer(true);
  if(!hdr)for(const rt of [frame,horizontal,vertical,mirror])rt.texture.type=T.UnsignedByteType;
  frame.depthTexture=new T.DepthTexture(1,1,T.UnsignedIntType);
  // Avoid resolving a multisampled float target at high device densities.
  const gpu=gl.getContext() as WebGL2RenderingContext;
  const samples=gpu.getInternalformatParameter(gpu.RENDERBUFFER,hdr?gpu.RGBA16F:gpu.RGBA8,gpu.SAMPLES);
  frame.samples=samples?.[0]>=2 && window.innerWidth>=780 && gl.getPixelRatio()<=1.45 ? 2 : 0;
  mirror.texture.generateMipmaps=true;
  mirror.texture.minFilter=T.LinearMipmapLinearFilter;
  const skyLight=vec();
  const reflected=new T.PerspectiveCamera(),cam=new T.OrthographicCamera(-1,1,1,-1,0,1);
  const centers=Array.from({length:11},()=>new T.Vector4(0,0,0,0));
  const travel=centers.map(()=>new T.Vector4()),last=centers.map(vec);
  const uniforms={
    screenTex:{value:frame.texture},zTex:{value:frame.depthTexture},glowTex:{value:vertical.texture},
    sunDepth:{value:null as T.Texture|null},pixel:{value:new T.Vector2()},night:{value:0},
    toneMappingExposure:{value:1.03},eye:{value:vec()},sun:{value:env.sun},sunColour:{value:env.sunC},fogColour:{value:env.fog},
    cameraNear:{value:.1},cameraFar:{value:3200},projectionScale:{value:1},shutter:{value:0},
    inverseVP:{value:mat()},previousVP:{value:mat()},sunVP:{value:mat()},
    objectCenter:{value:centers},objectTravel:{value:travel}
  };
  const blur=quad(gaussian,{inputMap:{value:frame.texture},stepUV:{value:new T.Vector2()},extract:{value:true}});
  const out=quad(composite,uniforms);
  const screen=new T.Mesh(new T.PlaneGeometry(2,2),out);
  screen.frustumCulled=false;
  const size=new T.Vector2(), vp=mat(), cached=vec(), dir=vec(), look=vec(), at=vec();
  const handles=new Map<string,T.Object3D>();
  let sun:T.DirectionalLight|undefined,first=true,hadMirror=false,lastFrame=-1;
  const names=['Live ball','Willow','Batter','',...Array.from({length:7},(_,i)=>'Fielder '+(i+1))];
  function track(g:Game){
    names[3]='Bowler '+g.bowler;
    for(let i=0;i<names.length;i++){
      const name=names[i],ob=handles.get(name)||scene.getObjectByName(name);
      if(!ob||!ob.visible){centers[i].w=0;continue}
      handles.set(name,ob);
      if(i===1)at.set(0,-.43,0).applyMatrix4(ob.matrixWorld);
      else ob.getWorldPosition(at);
      if(i>=2) at.y+=.96;
      centers[i].set(at.x,at.y,at.z,i===0?.19*ob.scale.x:i===1?.49:i===2?.72:.49);
      travel[i].set(at.x-last[i].x,at.y-last[i].y,at.z-last[i].z,0);
      last[i].copy(at);
    }
  }
  function reflection(camera:T.PerspectiveCamera,g:Game){
    // Only the static skyline and structures are mirrored. Cache the view
    // while the batter is steady. Wet areas are small, so 384px is enough.
    const active=finish>=8&&camera.position.y<7&&g.phase!=='flight';
    wetGlass.uReflectOn.value=active?1:0;
    if(!active)return;
    if(hadMirror&&skyLight.distanceToSquared(env.sun)<.003&&cached.distanceToSquared(camera.position)<.036&&Math.abs(camera.fov-reflected.fov)<1.3)return;
    const ground=scene.getObjectByName('Patang Public School');
    if(!ground)return;
    if(!hadMirror){
      ground.traverse(o=>{if(o.name!=='Clay'&&o.name!=='Outfield'&&o.name!=='Blades')o.layers.enable(4)});
      mirror.setSize(384,Math.max(128,Math.round(384/camera.aspect)));
    }
    cached.copy(camera.position);skyLight.copy(env.sun);hadMirror=true;
    reflected.copy(camera,false);
    reflected.layers.set(4);
    reflected.position.y*=-1;
    camera.getWorldDirection(dir);dir.y*=-1;
    reflected.up.set(0,-1,0);
    reflected.lookAt(look.addVectors(reflected.position,dir));reflected.updateMatrixWorld();
    wetGlass.uMirror.value.multiplyMatrices(reflected.projectionMatrix,reflected.matrixWorldInverse);
    const auto=gl.shadowMap.autoUpdate,need=gl.shadowMap.needsUpdate;
    gl.shadowMap.autoUpdate=false;gl.shadowMap.needsUpdate=false;
    wetGlass.uReflection.value=null;
    gl.setRenderTarget(mirror);gl.render(scene,reflected);
    gl.shadowMap.autoUpdate=auto;gl.shadowMap.needsUpdate=need;
    wetGlass.uReflection.value=mirror.texture;
  }

  return {dispose(){
    screen.geometry.dispose();out.dispose();blur.dispose();
    for(const rt of [frame,mirror,horizontal,vertical])rt.dispose();
    wetGlass.uReflection.value=null;wetGlass.uReflectOn.value=0;
  },render(camera:T.PerspectiveCamera,g:Game,calm:boolean){
    if(finish<4){gl.render(scene,camera);return}
    if((window as any).__skipDraw)return;
    gl.getDrawingBufferSize(size);
    const w=size.x,h=size.y;
    if(frame.width!==w||frame.height!==h){
      frame.setSize(w,h);hadMirror=false;
      for(const rt of [horizontal,vertical])rt.setSize(Math.ceil(w/4),Math.ceil(h/4));
      uniforms.pixel.value.set(1/w,1/h);
    }
    camera.updateMatrixWorld();
    reflection(camera,g);
    gl.setRenderTarget(frame);
    gl.render(scene,camera);
    sun??=scene.getObjectByName('School sun') as T.DirectionalLight;
    if(sun?.shadow.map){
      uniforms.sunDepth.value=sun.shadow.map.texture;uniforms.sunVP.value.copy(sun.shadow.matrix);
    }
    if(finish>=11&&hdr){
      screen.material=blur;
      blur.uniforms.extract.value=true;
      blur.uniforms.inputMap.value=frame.texture;
      blur.uniforms.stepUV.value.set(4/w,0);
      gl.setRenderTarget(horizontal);gl.render(screen,cam);
      blur.uniforms.extract.value=false;
      blur.uniforms.inputMap.value=horizontal.texture;
      blur.uniforms.stepUV.value.set(0,4/h);
      gl.setRenderTarget(vertical);gl.render(screen,cam);
    }
    uniforms.night.value=env.night;
    uniforms.eye.value.copy(camera.position);
    uniforms.projectionScale.value=camera.projectionMatrix.elements[5]*h*.5;
    uniforms.cameraNear.value=camera.near;uniforms.cameraFar.value=camera.far;
    vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    uniforms.inverseVP.value.copy(vp).invert();
    track(g);
    const dt=g.now-lastFrame;
    uniforms.shutter.value=calm||first||dt<=0||dt>100||g.phase!=='flight'?0:Math.min(.67,10/dt);
    screen.material=out;gl.setRenderTarget(null);gl.render(screen,cam);
    uniforms.previousVP.value.copy(vp);first=false;lastFrame=g.now;
  }};
}
export function Finish({g,calm}:{g:Game;calm:boolean}){
  const {scene,gl}=useThree();
  const pass=useMemo(()=>makePass(gl,scene),[gl,scene]);
  useEffect(()=>()=>pass.dispose(),[pass]);
  useFrame(({camera})=>pass.render(camera as T.PerspectiveCamera,g,calm),1);
  return null;
}
