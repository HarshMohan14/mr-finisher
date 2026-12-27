"""Fine cloth detail (sculpted folds, seams, stitches) baked into small textures, like a film or console character."""
import bpy, numpy as np, cv2
from meshlib import *
from parts import unit, bez, Surf
from scipy.spatial import cKDTree
def unwrap(v,q,ang=62):
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    m=bpy.data.meshes.new('u'); m.from_pydata(v.tolist(),[],q.tolist()); ob=bpy.data.objects.new('u',m); bpy.context.scene.collection.objects.link(ob); bpy.context.view_layer.objects.active=ob; ob.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=np.radians(ang),island_margin=.012,area_weight=.6); bpy.ops.object.mode_set(mode='OBJECT')
    u=np.zeros(len(m.loops)*2); m.uv_layers.active.data.foreach_get('uv',u); return u.reshape(-1,4,2)
def subuv(U,n=1):
    for _ in range(n):
        e=(U+np.roll(U,-1,1))/2; f=U.mean(1); U=np.concatenate([np.stack([U[:,k],e[:,k],f,e[:,(k-1)%4]],1) for k in range(4)])
    return U
def folds(v,n,strokes):
    """Raised creases along drawn strokes. Each: (points, height, width, lean)."""
    h=np.zeros(len(v)); cav=np.zeros(len(v)); T=cKDTree(v)
    for P,A,w,lean in strokes:
        C=bez(P,36); T_=unit(np.gradient(C,axis=0)); u=np.linspace(0,1,36); tp=np.sin(np.clip(u*.94+.06,0,1)*np.pi)**.6; idx=np.unique(np.concatenate([np.array(x,int) for x in T.query_ball_point(C,w*3.4)])) if len(C) else []
        if len(idx)==0: continue
        d,j=cKDTree(C).query(v[idx]); r=v[idx]-C[j]; sd=np.einsum('ij,ij->i',np.cross(T_[j],n[idx]),r); s=np.where(np.abs(sd)>1e-9,np.sign(sd),1)*lean; q=np.hypot(sd,.35*(d-np.abs(sd)))/w; t=tp[j]
        # steep on one side, long on the other, with a pinched valley in front
        steep=np.where(s>0,1.75,.72); pr=np.exp(-(q*steep)**1.35); val=np.where(s>0,-.55*np.exp(-((q-1.05)/.42)**2),0); h[idx]+=A*t*(pr+val); cav[idx]=np.maximum(cav[idx],t*np.where(s>0,np.exp(-((q-.85)/.42)**2),0)*min(1,A/.004))
    return h,cav
def raster(U,attrs,size,s=4):
    """Paint per-corner values of small quads into a texture."""
    k=(np.arange(s)+.5)/s; a,b=np.meshgrid(k,k); W=np.stack([(1-a)*(1-b),a*(1-b),a*b,(1-a)*b],-1).reshape(-1,4); acc=np.zeros((size*size,attrs.shape[-1]),np.float32); cnt=np.zeros(size*size,np.float32)
    for w in W:
        uv=np.einsum('k,fkc->fc',w,U); at=np.einsum('k,fkc->fc',w,attrs); x=np.clip((uv[:,0]*size).astype(int),0,size-1); y=np.clip(((1-uv[:,1])*size).astype(int),0,size-1); i=y*size+x; cnt+=np.bincount(i,minlength=size*size)
        for c in range(at.shape[1]): acc[:,c]+=np.bincount(i,at[:,c],minlength=size*size)
    img=(acc/np.maximum(cnt,1)[:,None]).reshape(size,size,-1); m=(cnt>0).reshape(size,size).astype(np.uint8)
    # fill pinholes and pad the borders so no seams show
    for _ in range(9):
        k_=np.ones((3,3),np.float32); num=np.stack([cv2.filter2D(img[...,c]*m,-1,k_,borderType=cv2.BORDER_CONSTANT) for c in range(img.shape[-1])],-1); den=cv2.filter2D(m.astype(np.float32),-1,k_,borderType=cv2.BORDER_CONSTANT); new=(m==0)&(den>0); img[new]=num[new]/den[new][:,None]; m[new]=1
    return img,m
def garment(O,mat,name,P,Q,W,rest,strokes,draw=None,size=2048,up=2,low=0,hem=.004,disp=1.,det=1.):
    """P,Q,W: draped mesh. rest: its flat pattern position (used to place seams)."""
    import cloth
    if det<.8: F0=len(Q)//4; U=subuv(unwrap(P,np.stack([Q[k*F0:(k+1)*F0,0] for k in range(4)],1)),1) # light models: chart borders must follow the coarse faces
    else: U=unwrap(P,Q)
    A=np.concatenate([rest],1); fv,fq,fa=catmull(P,Q,A,up); fU=subuv(U,up); N0=normals(fv,tri(fq)); sf=[ (np.array(p),a*disp,w,l) for p,a,w,l in strokes]; h,cav=folds(fv,N0,sf)
    # small random crumple between the big folds
    r=np.random.default_rng(8); f=np.zeros(len(fv)); 
    for _ in range(26): k=r.normal(size=3); k=k/ln(k)*r.uniform(28,75); f+=np.sin(fv@k+r.uniform(0,6))*22/np.linalg.norm(k)
    f/=5.; h+=.0009*np.sign(f)*np.abs(f)**.8; fv2=fv+N0*h[:,None]; FN=normals(fv2,tri(fq)); X,m=raster(fU,np.concatenate([FN,cav[:,None],fa],1)[fq],size)
    nn=X[...,:3]; rs=X[...,4:7]; ink=np.zeros(m.shape,np.float32); tone=np.ones(m.shape,np.float32)
    if draw: ink,tone=draw(rs,m)
    nn=nn/np.maximum(np.linalg.norm(nn,axis=-1,keepdims=True),1e-6); cv2.imwrite(f'public/models/{name}_n.jpg',((nn[...,::-1]*.5+.5)*255).round().astype(np.uint8),[cv2.IMWRITE_JPEG_QUALITY,93,cv2.IMWRITE_JPEG_SAMPLING_FACTOR,cv2.IMWRITE_JPEG_SAMPLING_FACTOR_444])
    d=np.stack([1-np.clip(X[...,3],0,1)*.85,1-np.clip(ink,0,1),np.clip(tone,0,1)],-1); cv2.imwrite(f'public/models/{name}_d.jpg',(d[...,::-1]*255).astype(np.uint8),[cv2.IMWRITE_JPEG_QUALITY,90,cv2.IMWRITE_JPEG_SAMPLING_FACTOR,cv2.IMWRITE_JPEG_SAMPLING_FACTOR_444])
    # game mesh follows the big shapes of the folds
    lv=P+normals(P,tri(Q))*(h[:len(P)]*.9)[:,None]
    lvN=normals(lv,tri(Q)); Pfull,Qfull=lv,Q
    if det<.8:
        F0=len(Q)//4; Q=np.stack([Q[k*F0:(k+1)*F0,0] for k in range(4)],1); U=np.stack([U[k*F0:(k+1)*F0,0] for k in range(4)],1)
    key={}; ix=[]; uvs=[]; q2=np.zeros_like(Q)
    ku=(U*8192).round().astype(int)
    for fi in range(len(Q)):
        for k in range(4):
            t=(Q[fi,k],ku[fi,k,0],ku[fi,k,1]); j=key.get(t)
            if j is None: j=key[t]=len(ix); ix.append(Q[fi,k]); uvs.append(U[fi,k])
            q2[fi,k]=j
    adj=np.sort(np.stack([Qfull,np.roll(Qfull,-1,1)],-1).reshape(-1,2),1); adj=np.unique(adj,axis=0); dg=np.bincount(adj.ravel(),minlength=len(W))[:,None]
    for _ in range(14): s_=np.zeros_like(W); np.add.at(s_,adj[:,0],W[adj[:,1]]); np.add.at(s_,adj[:,1],W[adj[:,0]]); W=W*.5+.5*s_/np.maximum(dg,1)
    ix=np.array(ix); nl=lvN; uv=np.array(uvs); aux=np.tile([0,1,0,0.],(len(ix),1)); O.add(mat,lv[ix],tri(q2),W[ix],n=nl[ix],uv=uv,aux=aux)
    # folded hems, plain inside
    for l in cloth.loops(Q):
        if len(l)<8: continue
        L=np.array(l); b=lv[L]-nl[L]*hem; k=len(L); i=np.arange(k); V=np.concatenate([lv[L],b,b]); e={(int(x),int(y)) for f_ in Q for x,y in zip(f_,np.roll(f_,-1))} if False else None
        t=np.concatenate([np.stack([i,(i+1)%k,k+i],1),np.stack([(i+1)%k,k+(i+1)%k,k+i],1)]); f0=np.where((Q==L[0]).any(1)&(Q==L[1]).any(1))[0][0]; p0=list(Q[f0]).index(L[0]); 
        if Q[f0][(p0+1)%4]==L[1]: t=t[:,::-1]
        O.add(mat+'In',V[:2*k],t,W[np.concatenate([L,L])])
    return Surf(Pfull,tri(Qfull)),uv
