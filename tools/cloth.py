"""Shirts and trousers: cut from the body suit, then draped by Blender's cloth solver so the folds are real."""
import bpy, numpy as np, body
from meshlib import *
from parts import unit, Surf, bez
def weld(groups,v):
    fs=np.array([[a[0] for a in f] for f,g in zip(body.FACES,body.GRP) if g in groups]); return fs
def compact(q,v,M): u,i=np.unique(q,return_inverse=True); return v[u],i.reshape(-1,4),M[u]
def armparam(p,J):
    s=np.where(p[:,0]>0,'L','R'); out=np.full(len(p),-1.); rad=np.zeros((len(p),3))
    for k in'LR':
        a,b=J['arm'+k],J['fore'+k]; d=b-a; L=ln(d); d=d/L; t=((p-a)@d)/L; m=s==k; out[m]=t[m]; r=(p-a)-((p-a)@d)[:,None]*d; rad[m]=unit(r)[m]
    return out,rad
def drape(name,v,q,pin,bodyv,bodyt,shrink=-.06,frames=45,grav=1.,stiff=18,bend=.35,thick=.004,mass=.25,wind=None):
    S=bpy.context.scene
    for o_ in list(bpy.data.objects): bpy.data.objects.remove(o_)
    def mk(n,v,f): m=bpy.data.meshes.new(n); m.from_pydata(v.tolist(),[],np.asarray(f).tolist()); m.update(); ob=bpy.data.objects.new(n,m); S.collection.objects.link(ob); return ob
    # Blender is z-up: rotate (x,y,z)->(x,-z,y)
    R=lambda a:np.stack([a[:,0],-a[:,2],a[:,1]],1); B=mk('body',R(bodyv),bodyt); B.modifiers.new('c','COLLISION'); B.collision.thickness_outer=thick; B.collision.cloth_friction=6
    C=mk(name,R(v),q); g=C.vertex_groups.new(name='pin'); [g.add([int(i)],float(w),'REPLACE') for i,w in enumerate(pin) if w>0]
    c=C.modifiers.new('cloth','CLOTH'); s=c.settings; s.quality=7; s.mass=mass; s.tension_stiffness=stiff; s.compression_stiffness=stiff*.6; s.shear_stiffness=stiff*.35; s.bending_stiffness=bend; s.tension_damping=8; s.compression_damping=8; s.shear_damping=6; s.bending_damping=.6; s.air_damping=2; s.vertex_group_mass='pin'; s.pin_stiffness=8; s.shrink_min=shrink; s.effector_weights.gravity=grav
    k=c.collision_settings; k.use_collision=True; k.distance_min=thick; k.collision_quality=3; k.use_self_collision=False; c.point_cache.frame_end=frames; S.frame_start=1; S.frame_end=frames
    for f in range(1,frames+1): S.frame_set(f)
    e=C.evaluated_get(bpy.context.evaluated_depsgraph_get()); m=e.to_mesh(); a=np.zeros(len(m.vertices)*3); m.vertices.foreach_get('co',a); a=a.reshape(-1,3); return np.stack([a[:,0],a[:,2],-a[:,1]],1)
_drape=drape
def drape(name,v,q,pin,bodyv,bodyt,*a,**k):
    import hashlib,os; h=hashlib.md5(v.astype('f4').round(4).tobytes()+q.tobytes()+pin.tobytes()+repr((a,sorted(k.items()))).encode()+bodyv.astype('f4').round(4).tobytes()).hexdigest()[:14]; os.makedirs('tools/cache',exist_ok=True); p=f'tools/cache/{name}_{h}.npy'
    if os.path.exists(p): return np.load(p)
    r=_drape(name,v,q,pin,bodyv,bodyt,*a,**k); np.save(p,r); return r
def lap(v,q,n=2,k=.4,keep=None):
    e=np.concatenate([q[:,[0,1]],q[:,[1,2]],q[:,[2,3]],q[:,[3,0]]]); e=np.concatenate([e,e[:,::-1]]); c=np.bincount(e[:,0],minlength=len(v))[:,None]
    for _ in range(n):
        s=np.zeros_like(v); np.add.at(s,e[:,0],v[e[:,1]]); w=k*(s/np.maximum(c,1)-v); v=v+(w if keep is None else w*keep[:,None])
    return v
def edges(q):
    e=np.sort(np.stack([q,np.roll(q,-1,1)],-1).reshape(-1,2),1); u,c=np.unique(e,axis=0,return_counts=True); return u[c==1]
def loops(q):
    """Open borders of a mesh as ordered loops."""
    e=edges(q); nb={}; [ (nb.setdefault(a,[]).append(b),nb.setdefault(b,[]).append(a)) for a,b in e.tolist()]; out=[]; seen=set()
    for s in nb:
        if s in seen: continue
        l=[s]; seen.add(s); p=None; c=s
        while 1:
            n=[x for x in nb[c] if x!=p and x not in seen]
            if not n: break
            p,c=c,n[0]; l.append(c); seen.add(c)
        out.append(l)
    return out
def rim(v,q,w,loop,d,inset):
    """Fold a hem to the inside so the cloth has thickness."""
    N=normals(v,tri(q)); n0=len(v); L=np.array(loop); a=v[L]+d-N[L]*inset*.35; b=v[L]-N[L]*inset; V=np.concatenate([v,b]); W=np.concatenate([w,w[L]]); k=len(L); i=np.arange(k); nq=np.stack([L[i],L[(i+1)%k],n0+(i+1)%k,n0+i],1); 
    # match winding of the neighbour faces
    es={(int(x),int(y)) for f in q for x,y in zip(f,np.roll(f,-1))}; 
    if (int(L[0]),int(L[1])) in es: nq=nq[:,::-1]
    return V,np.concatenate([q,nq]),W
def skin(v): fs=weld(['body'],v); return tri(fs)
def shirt(v,J,M,o,sleeve=.47,loose=.009,shrink=-.085,belt=None,neck=-.012,frames=45,hem=None):
    q=weld(['helper-tights'],v); c=v[q].mean(1); ap,_=armparam(c,J); by=J['hips'][1]+.055 if belt is None else belt; low=by-.035 if hem is None else hem; ny=J['neck'][1]+neck
    neckcut=c[:,1]<ny+.10*(-(c[:,2]-J['neck'][2]))-.0; k=(c[:,1]>low)&neckcut&~((c[:,1]<J['legL'][1]-.02)&(np.abs(c[:,0])<.03)&(hem is not None)&(np.abs(c[:,2]-J['hips'][2]-.02)<.05))&~((np.abs(c[:,0])>.20)&(ap>sleeve+.12))&~((np.abs(c[:,0])>.26)&(c[:,1]<J['chest'][1]))
    V,Q,W=compact(q[k],v,M); V,Q,W=catmull(V,Q,W,2); N=normals(V,tri(Q)); ap,rad=armparam(V,J); on=np.clip((ap-.0)/.45,0,1)*(np.abs(V[:,0])>.19); 
    waist=np.clip((V[:,1]-by)/.10,0,1); top=np.clip((ny+.02-V[:,1])/.07,0,1); V=V+N*(loose*np.minimum(waist,top)+.004)[:,None]+rad*(on*.017)[:,None]
    # even, straight sleeve hems
    bd=np.zeros(len(V),bool); bd[np.unique(edges(Q))]=1
    for s in'LR':
        a,b=J['arm'+s],J['fore'+s]; d=b-a; m=bd&(ap>.3)&(np.abs(V[:,0])>.2)&(V[:,1]>J['chest'][1]-.03)&(np.sign(V[:,0])==(1 if s=='L' else -1)); t=(V[m]-a)@d/(d@d); V[m]+=(sleeve-t)[:,None]*d
        r=V[m]-(a+d*sleeve); r2=unit(r)*o.get('cuffr',.061); V[m]=a+d*sleeve+r2*np.array([1,1,1.]); 
    m=bd&(V[:,1]<low+.05)&(np.abs(V[:,0])<.26); 
    V[m,1]=low
    V=lap(V,Q,3,.35,(~bd).astype(float)); pin=np.zeros(len(V)); pin[V[:,1]<by+.014]=1 if hem is None else 0; pin[(V[:,1]>ny-.018)&(np.abs(V[:,0])<.095)]=1; pin=np.maximum(pin,.0)
    R0=V.copy(); P=hems(drape('shirt',V,Q,pin,v,skin(v),shrink,frames,bend=.15,grav=1.4),Q); P=lap(P,Q,1,.3,(~bd).astype(float)); return P,Q,W,R0
def tuck(P,J,S,gap=.004):
    """Keep the tucked part of the shirt inside the trousers and under the belt."""
    by=J['hips'][1]+.055; c=np.array([0,0,J['hips'][2]+.045]); m=np.nonzero(P[:,1]<by+.034)[0]; P=P.copy()
    for i in m:
        y=P[i,1]; d=P[i]-c; d[1]=0; r=ln(d); d/=r; h,_=S.out([c[0],min(y,by+.012),c[2]],d,.35); 
        if h is None: continue
        lim=ln((h-c)*[1,0,1])-gap; k=np.clip((by+.034-y)/.012,0,1); r2=r+(min(r,lim+.003*(1-k))-r)*k; P[i]=[c[0]+d[0]*r2,y,c[2]+d[2]*r2]
    return P
def over(P,Q,J,S,gap=.007):
    """An untucked jersey hangs outside the trousers."""
    by=J['hips'][1]+.055; c=np.array([0,0,J['hips'][2]+.045]); m=np.nonzero(P[:,1]<by+.045)[0]; P=P.copy(); R=np.zeros(len(P)); D=np.zeros((len(P),3))
    for i in m:
        d=P[i]-c; d[1]=0; r=ln(d); d/=r; hit=[S.out([c[0],min(P[i,1]+dy,by+.010),c[2]],d,.35)[0] for dy in(-.02,0,.02)]; lim=max([ln((h-c)*[1,0,1]) for h in hit if h is not None] or [0]); k=np.clip((by+.045-P[i,1])/.04,0,1); R[i]=max(r,(lim+gap)*k+r*(1-k)); D[i]=d
    e=np.concatenate([Q[:,[0,1]],Q[:,[1,2]],Q[:,[2,3]],Q[:,[3,0]]]); e=np.concatenate([e,e[:,::-1]]); ok=np.zeros(len(P),bool); ok[m]=1; e=e[ok[e[:,0]]&ok[e[:,1]]]; cnt=np.maximum(np.bincount(e[:,0],minlength=len(P)),1); R0=R.copy()
    for _ in range(14): R=np.where(ok,np.maximum(R0*.985,.4*R+.6*np.bincount(e[:,0],R[e[:,1]],minlength=len(P))/cnt),R)
    P[m,0]=c[0]+D[m,0]*R[m]; P[m,2]=c[2]+D[m,2]*R[m]; return P
def hems(P,Q,n=14):
    """Calms the little ripples right at the cut edges."""
    P=P.copy()
    for l in loops(Q):
        if len(l)<8: continue
        L=np.array(l); q=P[L]
        for _ in range(n): q=q*.4+.3*(np.roll(q,1,0)+np.roll(q,-1,0))
        P[L]=q
    from scipy.spatial import cKDTree; b=np.unique(edges(Q)); d,_=cKDTree(P[b]).query(P); k=np.clip(1-d/.030,0,1); k[b]=0; return lap(P,Q,6,.5,k)
def trousers(v,J,M,o,loose=.010,shrink=-.10,frames=45,ankle=.075):
    q=weld(['helper-tights'],v); c=v[q].mean(1); by=J['hips'][1]+.055; k=(c[:,1]<by+.03)&(c[:,1]>ankle)&(np.abs(c[:,0])<.36); 
    V,Q,W=compact(q[k],v,M); V,Q,W=catmull(V,Q,W,2); N=normals(V,tri(Q)); y=V[:,1]; bd=np.zeros(len(V),bool); bd[np.unique(edges(Q))]=1; kn=J['shinL'][1]
    fl=.004+loose*np.clip((by-y)/.12,.35,1)+.006*np.clip((kn+.05-y)/.25,0,1); V=V+N*fl[:,None]; m=bd&(V[:,1]>by-.05); V[m,1]=by+.022; m=bd&(V[:,1]<.2); V[m,1]=ankle
    # straight-cut leg: round the lower part into a tube
    for s in'LR':
        sg=1 if s=='L' else -1; ax=lambda y:J['foot'+s]+(J['shin'+s]-J['foot'+s])*np.clip((y-J['foot'+s][1])/(kn-J['foot'+s][1]),-.2,1)[:,None]; m=(np.sign(V[:,0])==sg)&(V[:,1]<kn-.05); c0=ax(V[m,1]); r=(V[m]-c0)*np.array([1,0,1]); L=ln(r); t=np.clip((kn-.05-V[m,1])/.2,0,1)*.8; V[m]+=unit(r)*((np.maximum(L,.060)-L)*t)[:,None]
    V=lap(V,Q,3,.35,(~bd).astype(float)); pin=np.zeros(len(V)); pin[V[:,1]>by-.012]=1; pin[V[:,1]<ankle+.012]=1
    R0=V.copy(); P=drape('pants',V,Q,pin,v,skin(v),shrink,frames,stiff=22,bend=.25,grav=1.3); P=hems(P,Q); P=lap(P,Q,1,.3,(~bd).astype(float)); return P,Q,W,R0
def add(O,mat,v,q,w,hem=.004,aux=None,line=1):
    for l in loops(q):
        if len(l)>8: v,q,w=rim(v,q,w,l,0,hem)
    O.add(mat,v,tri(q),w,line=line)

def snap(S,pts,o=(0,0,-.0),d=None):
    return pts
def front(S,pts,side=1,z0=-.02):
    """(x,y) points on the front (side=1) or back (side=-1) of a garment."""
    out=[]
    for x,y in pts:
        p,_=S.out([x*.5,y,z0],unit(np.array([x*.5,0,side*.12])) if abs(x)>1e-6 else np.array([0,0,float(side)]),.5); p=p if p is not None else S.near([x,y,z0+side*.12])[0]
        q,_=S.near([x,y,p[2]]); out.append(q)
    return np.array(out)
def around(S,a,b,pts):
    """(t along, angle deg) points on a sleeve or leg. 0 deg = front, 90 = outer side of the left."""
    d=unit(b-a); f=np.array([0,0,1.]); f=unit(f-d*(f@d)); s=np.cross(f,d); s=s if s[0]>0 else -s; out=[]
    for t,g in pts:
        c=a+(b-a)*t; g=np.radians(g); r=f*np.cos(g)+s*np.sin(g); p,_=S.out(c,r,.16); out.append(p if p is not None else S.near(c+r*.08)[0])
    return np.array(out)
def shirt_folds(S,J,r,amt=1.,je=False):
    F=[]; j=lambda k=.008:r.uniform(-k,k); add=lambda P,A,w,l=1:F.append((P,A*amt*r.uniform(.85,1.15),w,l)); by=J['hips'][1]+.055; ay=J['armL'][1]
    for sg in(1,-1):
        a=J['arm'+('L' if sg>0 else 'R')]; b=J['fore'+('L' if sg>0 else 'R')]
        up=1. if sg>0 else .82
        # long straight pulls from the armpit towards the belt, different on each side
        for x,y,A,w in(((.055,-.060,.0050,.013),(.020,-.135,.0072,.017),(.060,-.235,.0066,.017)) if sg>0 else((.040,-.085,.0062,.015),(.075,-.165,.0054,.014),(.028,-.215,.0070,.018),(.095,-.290,.0050,.014))):
            p0=np.array([.168+j(.006),-.050+j(.012)]); p1=np.array([x,y]); mid=p0+(p1-p0)*.5+np.array([.004,.010]); add(front(S,[(sg*p[0],ay+p[1]) for p in(p0,p0+(mid-p0)*.6,mid,p1)]),A,w,sg)
        add(front(S,[(sg*.160,ay-.020),(sg*.118,ay+.020),(sg*.070,ay+.050)]),.0042,.012,-sg)
        for x,y,A,w in(((.030,-.090,.0060,.016),(.070,-.190,.0062,.017)) if sg>0 else((.015,-.130,.0066,.018),(.085,-.120,.0046,.013),(.060,-.260,.0056,.016))):
            p0=np.array([.168,-.055+j(.015)]); p1=np.array([x,y]); add(front(S,[(sg*p[0],ay+p[1]) for p in(p0,p0+(p1-p0)*.35,p0+(p1-p0)*.7,p1)],-1),A,w,-sg)
        # sag above the belt
        add(front(S,[(sg*.155,by+.155*up+j()),(sg*.10,by+.085),(sg*.045,by+.045+j())]),.0060,.016,-sg); add(front(S,[(sg*.150,by+.19*up+j()),(sg*.09,by+.105),(sg*.02,by+.050+j())],-1),.0060,.017,sg)
        for t0,g0,t1,g1,A in((.02,-75,.42,20,.0062),(.10,-95,.52,-20,.0058),(.05,-60,.28,55,.0050),(.16,-150,.50,-215,.0055),(.02,-130,.36,-240,.0055),(.30,60,.54,130,.0036)): add(around(S,a,b,[(t0+(t1-t0)*k,sg*(g0+(g1-g0)*k)) for k in(0,.35,.7,1)]),A,.013,sg*(1 if r.random()<.7 else -1))
    for side in(() if je else (1,-1)):
        for i in range(9): x=-.145+.036*i+j(.010); hgt=r.uniform(.045,.13); lean=np.sign(x+.001)*r.uniform(.01,.045); add(front(S,[(x,by+.006),(x+lean*.3,by+hgt*.45),(x+lean,by+hgt)],side),.0060,.0125,1 if r.random()<.5 else -1)
    return F
def pants_folds(S,J,r,amt=1.):
    F=[]; j=lambda k=.008:r.uniform(-k,k); add=lambda P,A,w,l=1:F.append((P,A*amt*r.uniform(.85,1.15),w,l)); hy=J['legL'][1]; ky=J['shinL'][1]
    for sg in(1,-1):
        k_='L' if sg>0 else 'R'; h,kn,ft=J['leg'+k_],J['shin'+k_],J['foot'+k_]
        for x1,y1,A,w in((.10,-.020,.0055,.015),(.135,-.065,.0065,.017),(.130,-.130,.0062,.018),(.105,-.200,.0052,.017)): add(front(S,[(sg*.022,hy-.055+j()),(sg*(x1*.5+.01),hy-.050+y1*.42),(sg*x1,hy+y1+j())]),A,w,-sg)
        for x1,y1,A,w in((.12,-.085,.0060,.017),(.135,-.135,.0060,.018),(.12,-.200,.0050,.017)): add(front(S,[(sg*.024,hy-.085+j()),(sg*(x1*.5+.01),hy-.09+y1*.35),(sg*x1,hy+y1+j())],-1),A,w,sg)
        for t0,g0,t1,g1,A in((.86,-110,.93,40,.0062),(.93,120,1.02,-30,.0066),(.76,-120,.90,-10,.0052),(.80,140,.93,250,.0062),(.94,230,1.0,110,.0065),(.64,120,.82,30,.0045),(.60,-130,.74,-40,.0045)): add(around(S,h,kn,[(t0+(t1-t0)*k,sg*(g0+(g1-g0)*k)) for k in(0,.35,.7,1)]),A,.014,sg*(1 if r.random()<.6 else -1))
        for t0,g0,t1,g1,A in((.06,-90,.16,60,.0055),(.12,150,.26,280,.0055),(.72,-100,.80,50,.0060),(.80,90,.90,-60,.0066),(.88,-130,.97,20,.0066),(.78,130,.90,260,.0064),(.90,240,.98,120,.0060),(.45,-100,.62,-20,.0040),(.40,100,.56,170,.0040)): add(around(S,kn,ft,[(t0+(t1-t0)*k,sg*(g0+(g1-g0)*k)) for k in(0,.35,.7,1)]),A,.013,sg*(1 if r.random()<.6 else -1))
    return F
ss=lambda a,b,x:np.clip((x-a)/(b-a),0,1)
def shirt_draw(J,o):
    by=J['hips'][1]+.055
    def f(R,m):
        x,y,z=R[...,0],R[...,1],R[...,2]; ink=np.zeros(x.shape,np.float32); tone=np.ones(x.shape,np.float32); L=lambda d,w:np.clip(1.4-np.abs(d)/w,0,1); fr=z>J['armL'][2]-.0
        dash=lambda s,p=.0075:(np.mod(s,p)<p*.62)
        if o.get('placket',1):
            F=fr&(np.abs(x)<.06)&(y<J['neck'][1]); ink=np.maximum(ink,F*L(x-.017,.0011)*.85); ink=np.maximum(ink,F*L(x-.0145,.0006)*dash(y)*.6); ink=np.maximum(ink,F*L(x+.0135,.0006)*dash(y)*.6)
        bk=z<J['armL'][2]-.03; ink=np.maximum(ink,bk*(np.abs(x)<.17)*L(y-(J['armL'][1]+.012-.10*np.maximum(0,np.abs(x)-.1)),.0010)*.7); ink=np.maximum(ink,bk*(np.abs(x)<.17)*L(y-(J['armL'][1]+.008-.10*np.maximum(0,np.abs(x)-.1)),.0006)*dash(x)*.5)
        for s,sg in(('L',1),('R',-1)):
            a,b=J['arm'+s],J['fore'+s]; d=b-a; t=((R-a)@d)/(d@d)*ln(d); hem=o.get('sleeve',.47)*ln(d); on=(x*sg>.16); ink=np.maximum(ink,on*L(t-(hem-.021),.0007)*dash(z+y)*.75); 
            # seam where the sleeve is sewn on
            c=on*(y>J['chest'][1]+.05); ink=np.maximum(ink,c*L(t-(-.004+.028*((y-a[1])/.08)),.0010)*.75); ink=np.maximum(ink,c*L(t-(-.0085+.028*((y-a[1])/.08)),.0006)*dash(y+z)*.55)
        return ink.astype(np.float32),tone
    return f
def pants_draw(J,o,je=False):
    by=J['hips'][1]+.055
    def f(R,m):
        x,y,z=R[...,0],R[...,1],R[...,2]; ink=np.zeros(x.shape,np.float32); tone=np.ones(x.shape,np.float32); L=lambda d,w:np.clip(1.4-np.abs(d)/w,0,1); fr=z>J['hips'][2]+.05; dash=lambda s,p=.0085:(np.mod(s,p)<p*.62); ax=np.abs(x)
        ink=np.maximum(ink,fr*(y>by-.125)*L(x-.002,.0010)*.9); cur=.030*np.sqrt(np.clip((y-(by-.115))/.03,0,1)); ink=np.maximum(ink,fr*(y>by-.115)*(x>0)*L(x-cur,.0006)*dash(y)*.6)
        k=(by-.004-y)/.13; ink=np.maximum(ink,fr*(k>0)*(k<1)*L(ax-(.098+.050*k),.0013)*.95); ink=np.maximum(ink,fr*(k>0)*(k<1)*L(ax-(.092+.050*k),.0006)*dash(y)*.6)
        if je: q=np.abs(z-(J['shinL'][2]-.004+.012)); on=(y<by-.02)*(ax>np.interp(y,[J['footL'][1],J['shinL'][1],J['legL'][1]],[J['footL'][0],J['shinL'][0],J['legL'][0]])); tone=1-(on*(q<.019)).astype(np.float32); tone=np.where(on*(q>.0225)*(q<.0265),0,tone).astype(np.float32)
        # side seam and a welt pocket behind
        ink=np.maximum(ink,(y<by-.13)*(ax>J['legL'][0]+.02)*L(z-(J['shinL'][2]-.008),.0009)*.6); b=z<J['hips'][2]-.02; ink=np.maximum(ink,b*(np.abs(ax-.085)<.045)*L(y-(by-.075),.0016)*.9); ink=np.maximum(ink,b*(np.abs(ax-.085)<.047)*(np.abs(y-(by-.075))<.007)*L(np.abs(y-(by-.075))-.0062,.0006)*.5)
        return ink.astype(np.float32),tone
    return f

def jersey_draw(J,o):
    """Cricket jersey: shoulder panels, slanted chest band, side piping, big number on the back."""
    import cv2
    T=np.zeros((700,900),np.uint8); n=o.get('num','7'); (tw,th),_=cv2.getTextSize(n,cv2.FONT_HERSHEY_DUPLEX,18,60); cv2.putText(T,n,((900-tw)//2,(700+th)//2),cv2.FONT_HERSHEY_DUPLEX,18,255,64,cv2.LINE_AA); T=T.astype(np.float32)/255
    base=shirt_draw(J,dict(o,placket=0))
    def f(R,m):
        ink,tone=base(R,m); x,y,z=R[...,0],R[...,1],R[...,2]; ax=np.abs(x); ay=J['armL'][1]; fr=z>J['armL'][2]-.0; L=lambda d,w:np.clip(1.4-np.abs(d)/w,0,1); e=.0016; st=lambda v:np.clip(.5+v/e,0,1); a2=np.zeros(x.shape,np.float32)
        # shoulder panel, cut on a slant
        sh=st(y-(ay+.020-.55*(ax-.06)))*st(ax-.055)*(ax<.24); a2=np.maximum(a2,sh); ink=np.maximum(ink,(ax>.055)*(ax<.21)*L(y-(ay+.020-.55*(ax-.06)),.0009)*.6)
        # two slanted bands across the chest
        s=y-(J['chest'][1]+.055)-.42*x*np.where(fr,1,-1); body_=(ax<.215)*(y<ay+.0); a2=np.maximum(a2,fr*body_*st(.017-np.abs(s))); a2=np.maximum(a2,fr*body_*st(.0045-np.abs(s+.030)))
        # number
        u=((-x)*np.where(fr,-1,1)/.20+.5)*900; v=((J['chest'][1]+.105-y)/.156+.5)*700; q=cv2.remap(T,u.astype(np.float32),v.astype(np.float32),cv2.INTER_LINEAR,borderValue=0); a2=np.maximum(a2,(~fr)*(ax<.12)*q)
        for s_,sg in(('L',1),('R',-1)):
            a,b=J['arm'+s_],J['fore'+s_]; d=b-a; t=((R-a)@d)/(d@d)*ln(d); hem=o.get('sleeve',.47)*ln(d); a2=np.maximum(a2,(x*sg>.17)*st(t-(hem-.026)))
        k=np.where(fr,0,0); sd=st(.016-np.abs(z-(J['armL'][2]-.020)))*(y<ay-.09)*(ax>.09); a2=np.maximum(a2,sd)
        if o.get('num'): bx,by_=.085,ay-.055; r=np.hypot((ax*np.sign(x)-bx),(y-by_)); a2=np.maximum(a2,fr*st(.0125-r)*st(r-.0095)); a2=np.maximum(a2,fr*st(.0055-np.abs(x-bx)-np.abs(y-by_)))
        return ink,(1-np.clip(a2,0,1)).astype(np.float32)
    return f
