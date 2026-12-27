import numpy as np, json
def ln(a): return np.sqrt((a*a).sum(-1))
def catmull(v,quads,A,n=1):
    """Catmull-Clark on quads. A = any per-vertex values carried along."""
    for _ in range(n):
        q=np.asarray(quads); X=np.concatenate([v,A],1); N=len(X); fc=X[q].mean(1); e=np.stack([q,np.roll(q,-1,1)],-1).reshape(-1,2); es=np.sort(e,1); u,inv,ct=np.unique(es,axis=0,return_inverse=True,return_counts=True); inv=inv.reshape(-1); fi=np.repeat(np.arange(len(q)),4)
        sf=np.zeros((len(u),X.shape[1])); np.add.at(sf,inv,fc[fi]); mid=X[u].mean(1); ep=np.where((ct==2)[:,None],(X[u].sum(1)+sf)/4,mid)
        val=np.zeros(N); np.add.at(val,u.ravel(),1); R=np.zeros_like(X); np.add.at(R,u[:,0],mid); np.add.at(R,u[:,1],mid); R/=np.maximum(val,1)[:,None]; Fq=np.zeros_like(X); cf=np.zeros(N); np.add.at(Fq,q.ravel(),np.repeat(fc,4,0)); np.add.at(cf,q.ravel(),1); Fq/=np.maximum(cf,1)[:,None]
        vp=(Fq+2*R+(val[:,None]-3)*X)/np.maximum(val,1)[:,None]; bd=u[ct==1]; isb=np.zeros(N,bool); isb[bd.ravel()]=1; S=np.zeros_like(X); np.add.at(S,bd[:,0],X[bd[:,1]]); np.add.at(S,bd[:,1],X[bd[:,0]]); vp[isb]=X[isb]*.75+S[isb]*.125
        E=inv.reshape(-1,4)+N; Fc=np.arange(len(q))+N+len(u); quads=np.concatenate([np.stack([q[:,k],E[:,k],Fc,E[:,(k-1)%4]],1) for k in range(4)]); X=np.concatenate([vp,ep,fc]); v,A=X[:,:3],X[:,3:]
    return v,np.asarray(quads),A
tri=lambda q:np.concatenate([np.asarray(q)[:,[0,1,2]],np.asarray(q)[:,[0,2,3]]])
def normals(v,t):
    n=np.zeros_like(v); f=np.cross(v[t[:,1]]-v[t[:,0]],v[t[:,2]]-v[t[:,0]]); [np.add.at(n,t[:,k],f) for k in range(3)]; return n/np.maximum(ln(n),1e-12)[:,None]
class Out:
    """Gathers parts and writes one skinned model. aux = (thinness, light reaching it, oil, extra)."""
    def __init__(s,names): s.P=[]; s.names=names
    def add(s,mat,v,t,w,n=None,uv=None,aux=None,line=1,ao=1): v=np.asarray(v,float); s.P.append(dict(mat=mat,v=v,t=np.asarray(t),w=w,n=normals(v,np.asarray(t)) if n is None else n,uv=np.zeros((len(v),2)) if uv is None else uv,aux=np.tile([0,1,0,0.],(len(v),1)) if aux is None else np.asarray(aux,float),line=line,ao=ao))
    def one(s,b,n): w=np.zeros((n,len(s.names))); w[:,s.names.index(b)]=1; return w
    def bake(s,rays=56,far=.22,cap=9000):
        """Soft contact shadow for every vertex, by shooting rays at the whole character."""
        import bpy; from mathutils.bvhtree import BVHTree; from mathutils import Vector
        off=0; V=[];T=[]
        for p in s.P: V.append(p['v']); T.append(p['t']+off); off+=len(p['v'])
        bv=BVHTree.FromPolygons(np.concatenate(V).tolist(),np.concatenate(T).tolist()); r=np.random.default_rng(1); d=r.normal(size=(rays,3)); d/=ln(d)[:,None]
        for p in s.P:
            if not p['ao']: continue
            v,n=p['v'],p['n']; k=max(1,len(v)//cap); ix=np.arange(0,len(v),k); a=np.zeros(len(ix))
            for i,j in enumerate(ix):
                o=Vector(v[j]+n[j]*.0035); h=0; c=0
                for q in d:
                    e=q if q@n[j]>0 else -q; w=e@n[j]; c+=w; z=bv.ray_cast(o,Vector(e),far)
                    if z[0] is not None: h+=w*(1-(z[3]/far)**.7)
                a[i]=1-h/c if c>0 else 1
            if k>1:
                from scipy.spatial import cKDTree; dd,jj=cKDTree(v[ix]).query(v,6); ww=1/(dd+1e-5); p['aux'][:,1]*=(a[jj]*ww).sum(1)/ww.sum(1)
            else: p['aux'][:,1]*=a
            if p['mat'] in('skin','face'): p['aux'][:,1]=np.maximum(p['aux'][:,1],np.where(p['aux'][:,1]<.05,0,.45))
    def write(s,name,J,extra={}):
        s.P.sort(key=lambda p:p['mat']); off=0; T=[]; G=[]; st=0
        for p in s.P:
            T.append(p['t']+off); off+=len(p['v']); c=len(p['t'])*3
            if G and G[-1][0]==p['mat']: G[-1][2]+=c
            else: G.append([p['mat'],st,c,p['line']])
            st+=c
        c=lambda k:np.concatenate([p[k] for p in s.P]); w=c('w'); ix=np.argsort(-w,1)[:,:4]; wx=np.take_along_axis(w,ix,1); wx/=wx.sum(1,keepdims=True)
        A=[c('v').astype('<f4'),(c('n')*32767).astype('<i2'),c('uv').astype('<f4'),(np.clip(c('aux'),0,1)*255).astype('u1'),ix.astype('u1'),(wx*255).round().astype('u1'),np.concatenate(T).astype('<u4')]; A[1]=np.pad(A[1],((0,0),(0,1))); b=b''; o=[]
        for a in A: o.append(len(b)); b+=a.tobytes()
        open(f'public/models/{name}.bin','wb').write(b); json.dump(dict(v=2,n=len(w),tri=len(np.concatenate(T)),offs=o,groups=G,bones=s.names,joints={k:[round(float(x),5) for x in q] for k,q in J.items()},**extra),open(f'public/models/{name}.json','w')); print(name,len(w),'verts',len(np.concatenate(T)),'tris',round(len(b)/1e6,1),'MB')
