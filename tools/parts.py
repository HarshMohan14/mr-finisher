"""Hair, headband and everything worn, built on top of the anatomy."""
import numpy as np
from meshlib import *
import bpy
from mathutils.bvhtree import BVHTree
from mathutils import Vector
def unit(a): return a/np.maximum(np.linalg.norm(a,axis=-1,keepdims=True),1e-9)
def bez(P,n):
    """Smooth curve through control points (Catmull-Rom)."""
    P=np.asarray(P,float); k=len(P); Q=np.concatenate([[2*P[0]-P[1]],P,[2*P[-1]-P[-2]]]); out=[]
    for u in np.linspace(0,k-1,n): i=min(int(u),k-2); t=u-i; a,b,c,d=Q[i:i+4]; out.append(.5*((2*b)+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    return np.array(out)
class Surf:
    """Lets parts find and hug another surface."""
    def __init__(s,v,t): s.v=v; s.t=t; s.b=BVHTree.FromPolygons(v.tolist(),np.asarray(t).tolist()); s.n=normals(v,t)
    def ray(s,o,d,far=2.):
        h=s.b.ray_cast(Vector(o),Vector(d),far); return (np.array(h[0]),np.array(h[1])) if h[0] is not None else (None,None)
    def out(s,o,d,far=.6):
        """Outermost hit along a ray from inside."""
        h=s.b.ray_cast(Vector(np.asarray(o)+np.asarray(d)*far),Vector(-np.asarray(d)),far); return (np.array(h[0]),np.array(h[1])) if h[0] is not None else (None,None)
    def near(s,p): h=s.b.find_nearest(Vector(p)); return np.array(h[0]),np.array(h[1])
class Head(Surf):
    def __init__(s,hv,hn,J,info):
        q=hv; from scipy.spatial import Delaunay; s.J=J; s.eye=info['eyeL'][1]; s.c=np.array([0,s.eye+.040,(hv[:,2].max()+hv[:,2].min())/2-.004]); s.info=info
    def bind(s,v,t): Surf.__init__(s,v,t); return s
    def at(s,az,el):
        """az 0 = face, + = his left. el up."""
        a,e=np.radians(az),np.radians(el); d=np.array([np.sin(a)*np.cos(e),np.sin(e),np.cos(a)*np.cos(e)]); p,n=s.out(s.c,d,.3); return p,unit(n),d
def lock(P,w,N,up,flat=.36,R=6,twist=0.,tip=1.):
    """One lock of hair: a blade with a raised middle, wide in the first half and drawn out to a point."""
    C=bez(P,N); T=unit(np.gradient(C,axis=0)); u=np.linspace(0,1,N); prof=w*np.minimum(1,(.52+1.5*u))*np.clip(1-u**2.3,0,1)**.82; prof[-1]=w*.012; V=[];U=[]; n0=up
    ang=np.array([0,55,125,180,235,305]) if R==6 else np.arange(R)*360/R; ang=np.radians(ang); rad=np.array([1,.95,.95,1,.62,.62]) if R==6 else np.ones(R)
    for i in range(N):
        n0=n0-T[i]*(n0@T[i]); n0=n0/(np.linalg.norm(n0)+1e-9); sd=np.cross(T[i],n0); a=twist*u[i]; nn=n0*np.cos(a)+sd*np.sin(a); ss=np.cross(T[i],nn)
        for j,q in enumerate(ang): V.append(C[i]+prof[i]*(ss*np.cos(q)*rad[j]+nn*np.sin(q)*flat*rad[j]*(1.25 if 40<np.degrees(q)<140 else .8))); U.append((j/R,u[i]))
    k=len(ang); I=np.arange(N*k).reshape(N,k); a=I[:-1]; b=I[1:]; a2=np.roll(a,-1,1); b2=np.roll(b,-1,1); t=np.concatenate([np.stack([a,a2,b],-1).reshape(-1,3),np.stack([a2,b2,b],-1).reshape(-1,3)]); V=np.array(V)
    f=np.cross(V[t[:,1]]-V[t[:,0]],V[t[:,2]]-V[t[:,0]]); 
    if ((V[t].mean(1)-C[np.clip((t[:,0]//k),0,N-1)])*f).sum()<0: t=t[:,::-1]
    return V,t,np.array(U)
class Hair:
    def __init__(s,O,seed=3): s.O=O; s.r=np.random.default_rng(seed); s.V=[];s.T=[];s.U=[];s.A=[];s.n=0; s.id=0
    def clump(s,P,w,up,k=3,N=12,spread=.5,shade=1.,bone='head'):
        """A clump: one main lock with smaller ones that split away near the end."""
        r=s.r; P=np.asarray(P,float); dt=getattr(s.O,'det',1); 
        if dt<.3: k=1; N=6; w=w*1.35
        elif dt<.8: k=max(1,k-1); w=w*1.05
        L=np.linalg.norm(np.diff(P,axis=0),axis=1).sum(); d=unit(P[-1]-P[0]); sd=unit(np.cross(d,up)); s.id+=1
        for i in range(k):
            m=0 if i==0 else (1 if i%2 else -1)*(.55+.30*(i//2)); q=P.copy(); g=np.linspace(0,1,len(P))[:,None]; cut=1. if i==0 else r.uniform(.62,.92)
            q=q+sd*w*m*(.55+spread*2.2*g**1.6)+up*w*(0 if i==0 else r.uniform(-.40,.15))*(1-g*.4); q=q[0]+(q-q[0])*(1 if i==0 else cut); 
            if i: q[-1]+=(sd*m*.35+up*r.uniform(-.2,.35))*L*.10
            V,t,U=lock(q,w*.92*(1. if i==0 else r.uniform(.50,.78)),N if i==0 else max(6,N-2),up,twist=r.uniform(-.4,.4),**({} if dt>.3 else {'R':4})); A=np.zeros((len(V),4)); A[:,1]=shade*np.clip(.30+1.35*U[:,1],0,1)*(1 if i==0 else .92); A[:,3]=(s.id*7+i*3)%23/23
            s.V.append(V); s.T.append(t+s.n); s.U.append(U); s.A.append(A); s.n+=len(V)
    def done(s,mat='hair',bone='head',line=1):
        V=np.concatenate(s.V); s.O.add(mat,V,np.concatenate(s.T),s.O.one(bone,len(V)),uv=np.concatenate(s.U),aux=np.concatenate(s.A),line=line); print('hair',len(V),sum(len(t) for t in s.T))
def cap(O,H,low,off=.004):
    """Dark hair base close to the skull, so no skin shows between locks. low(az)=lowest height above eye."""
    az=np.linspace(-180,180,73); V=[];U=[]; K=16
    for a in az:
        # walk down from the top until the hairline
        els=np.linspace(90,-55,60); pts=[H.at(a,e) for e in els]; ok=[i for i,p in enumerate(pts) if p[0] is not None and p[0][1]>H.eye+low(a)+.0035*np.sin(a*.55)*np.cos(a*.21)+.006*np.clip(1-abs(a)/9,0,1)*-1]; m=ok[-1] if ok else 0; el=np.linspace(90,els[m],K)
        for k,e in enumerate(el): p,n,_=H.at(a,e); V.append(p+n*off*(1 if k<K-1 else .1)); U.append((a/12.,.15))
    I=np.arange(len(V)).reshape(len(az),K); a=I[:-1,:-1]; b=I[1:,:-1]; c=I[:-1,1:]; d=I[1:,1:]; t=np.concatenate([np.stack([a,c,b],-1).reshape(-1,3),np.stack([b,c,d],-1).reshape(-1,3)]); V=np.array(V); nn=normals(V,t); 
    if ((V-H.c)*nn).sum()<0: t=t[:,::-1]
    A=np.zeros((len(V),4)); A[:,1]=.55; O.add('hair',V,t,O.one('head',len(V)),uv=np.array(U),aux=A,line=0,ao=0)
def hair(O,H,o):
    H.bind(np.concatenate([p['v'] for p in O.P if p['mat']=='face']),next(p['t'] for p in O.P if p['mat']=='face'))
    globals()['hair_'+o.get('hair','hero')](O,H,o)
def hair_hero(O,H,o):
    """Big, messy, swept back and out, tips curling up. Front locks fall over the headband."""
    cap(O,H,lambda a:.060-.055*np.clip((abs(a)-52)/22,0,1)-.075*np.clip((abs(a)-105)/30,0,1)); h=Hair(O,4); r=h.r; Y=np.array([0,1.,0])
    # crown and top: rings of clumps from the back to the front so the front overlaps
    for el,n,L,w in((6,15,.080,.0145),(18,17,.092,.016),(32,17,.105,.0165),(46,15,.118,.0175),(62,11,.125,.0175),(80,5,.120,.0175)):
        for i in range(n):
            a=-180+360*(i+.5*(el%3))/n+r.uniform(-7,7); 
            if abs(a)<62 and el<20: continue
            p,nn,d=H.at(a,el+r.uniform(-4,4)); side=np.sign(np.sin(np.radians(a))) if abs(np.sin(np.radians(a)))>.15 else r.choice([-1,1]); outw=unit(np.array([d[0],0,d[2]*1.0])); front=np.cos(np.radians(a))*np.cos(np.radians(el)); l=L*r.uniform(.82,1.18)
            v0=unit(nn*.80+Y*(.42 if el>25 else .05)+np.array([side*.12-.10,0,-.42])+r.normal(0,.13,3)); fl=unit(outw*(.75 if el<15 else .85)*.55+np.array([side*.10-.22,-1.0 if el<12 else -.72 if el<25 else -.50 if el<40 else -.30,-.75 if front<.5 else -.45])+r.normal(0,.14,3))
            c1=p+v0*l*.34; c2=c1+unit(v0*.5+fl*.8)*l*.36; c3=c2+unit(fl+Y*.05)*l*.26; c4=c3+unit(fl*.9+Y*r.uniform(.05,.75)+outw*.25)*l*.24
            h.clump([p-nn*.006,c1,c2,c3,c4],w*r.uniform(.85,1.15),unit(nn+Y*.5),k=5 if el>15 else 4,shade=1. if el>20 else .85)
    # tall front crest, swept up then to his left
    for a,el,l,sx in((-34,40,.118,-.75),(-16,46,.135,-.55),(4,48,.142,-.25),(22,45,.135,.35),(40,40,.120,.75),(-50,34,.105,-.95),(56,34,.105,1.0)):
        p,nn,d=H.at(a,el); v0=unit(nn*.6+Y*.9+np.array([sx*.25,0,.12])); fl=unit(np.array([sx,.12,-.55]))
        c1=p+v0*l*.36; c2=c1+unit(v0*.7+fl*.6)*l*.32; c3=c2+unit(fl)*l*.28; c4=c3+unit(fl*.9+Y*.40)*l*.22; h.clump([p-nn*.005,c1,c2,c3,c4],.021*r.uniform(.9,1.1),unit(nn*.4+Y*.6+np.array([0,0,.5])),k=5)
    # fringe that falls over the band towards the brows
    for a,el,l,sx,w in((-44,30,.120,-.30,.017),(-28,32,.128,-.10,.018),(-9,34,.135,.28,.020),(9,34,.118,.42,.017),(27,32,.125,.35,.018),(45,30,.118,.30,.017)):
        p,nn,d=H.at(a,el); v0=unit(nn*.8+Y*.45); dn=unit(np.array([sx+d[0]*.35,-1.0,.10])); c1=p+v0*l*.22; c2=c1+unit(nn*.75+dn*.55)*l*.22; c3=c2+unit(dn+nn*.22)*l*.32; c4=c3+unit(dn+np.array([sx*.5,.12,.0]))*l*.30; h.clump([p-nn*.004,c1,c2,c3,c4],w,unit(nn+Y*.25),k=3,spread=.35)
    # thin loose strands that break up the outline
    for i in range(70):
        a,el=r.uniform(-180,180),r.uniform(12,85); 
        if abs(a)<60 and el<30: continue
        p,nn,d=H.at(a,el); outw=unit(np.array([d[0],0,d[2]])); l=r.uniform(.10,.150)*(1 if el>30 else .8); v0=unit(nn*.8+Y*.35+np.array([-.08,0,-.4])+r.normal(0,.22,3)); fl=unit(outw*.6+np.array([-.2,-.45 if el>40 else -.8,-.6])+r.normal(0,.22,3)); c1=p+v0*l*.36; c2=c1+unit(v0*.5+fl*.8)*l*.34; c3=c2+fl*l*.28; c4=c3+unit(fl+Y*r.uniform(-.1,1.1)+outw*.2)*l*.24; h.clump([p-nn*.004,c1,c2,c3,c4],r.uniform(.0045,.0075),unit(nn+Y*.4),k=2,N=10)
    # sideburns, behind the ears and nape
    for sg in(-1,1):
        for a,y0,l,w in((70,.030,.075,.012),(79,.028,.066,.011),(112,.012,.075,.014),(126,.004,.082,.016),(141,-.004,.085,.017),(156,-.006,.085,.017),(171,-.008,.088,.018)):
            el=0
            for e in np.linspace(30,-50,60):
                q=H.at(sg*a,e)
                if q[0] is not None and q[0][1]<H.eye+y0: el=e; break
            p,nn,d=H.at(sg*a,el); back=a>100; f=unit(np.array([sg*(.25 if back else .05),-1,-.35 if back else .10])+nn*(.35 if back else .10)); l*=r.uniform(.9,1.12); c1=p+unit(f+nn*.5)*l*.35; c2=c1+f*l*.35; c3=c2+unit(f*.7+nn*(.75 if back else .15)+Y*(.15 if back else 0))*l*.32; h.clump([p-nn*.002,c1,c2,c3],w,nn,k=3,N=9,shade=.85)
    h.done()
def band(O,H,J,o):
    """Tied headband with stretched folds that run to the knot."""
    n=144; R=9; V=[];U=[]; ph=np.linspace(-np.pi,np.pi,n,endpoint=False); r=np.random.default_rng(2); f1,f2,f3=r.uniform(0,6,3)
    for a in ph:
        c=np.cos(a); y=H.eye+.030+.031*c+.004*np.cos(2*a); hw=.0165+.0035*c
        for j in range(R):
            k=j/(R-1)*2-1; yy=y+k*hw; d=np.array([np.sin(a),0,np.cos(a)]); p,m=H.out([0,yy,H.c[2]],d,.3); m=unit(np.array([m[0],0,m[2]])); q=1-abs(k)**6; fold=.0011*np.sin(k*5.2+f1+1.7*np.sin(a*1.5+f2))+.0008*np.sin(k*9.5+a*3+f3); w=.0085+(.0022+fold*(1.5-.35*c))*q; V.append(p+m*w); U.append((a/6.28,k))
    V=np.array(V); I=np.arange(n*R).reshape(n,R); S=np.roll(I,-1,0); a,b,c,d=I[:,:-1],I[:,1:],S[:,:-1],S[:,1:]; t=np.concatenate([np.stack([a,c,b],-1).reshape(-1,3),np.stack([b,c,d],-1).reshape(-1,3)])
    # smooth where it bridges over the ears and temples
    G=V.reshape(n,R,3)
    for _ in range(10): rr=np.linalg.norm((G-np.array([0,0,H.c[2]]))[:,:,[0,2]],axis=2); m=(np.roll(rr,1,0)+np.roll(rr,-1,0))/2; k=np.maximum(m,rr)/rr; G[:,:,0]*=k; G[:,:,2]=H.c[2]+(G[:,:,2]-H.c[2])*k
    # tuck the edges under
    V=G.reshape(-1,3); nr=unit((V-H.c)*np.array([1,0,1.])); e1=I[:,0]; e2=I[:,-1]; V=np.concatenate([V,V[e1]-nr[e1]*.007,V[e2]-nr[e2]*.007]); m0=np.arange(n)+n*R; m1=m0+n; t=np.concatenate([t,np.stack([m0,np.roll(m0,-1),e1],-1),np.stack([e1,np.roll(m0,-1),np.roll(e1,-1)],-1),np.stack([e2,np.roll(e2,-1),m1],-1),np.stack([m1,np.roll(e2,-1),np.roll(m1,-1)],-1)]); nn=normals(V,t)
    if ((V-H.c)*nn)[:n*R].sum()<0: t=t[:,::-1]
    O.add('band',V,t,O.one('head',len(V)))
    k=np.array([0,H.eye-.002,V[:,2].min()-.004]); J['knot']=k
    for cx,cy,cz,sx,sy,sz in((0,0,-.004,.013,.016,.011),(.015,.003,.002,.014,.013,.008),(-.015,.003,.002,.014,.013,.008)): blob(O,'band',k+np.array([cx,cy,cz]),(sx,sy,sz),'head',p=.8,ridge=.10)
def blob(O,mat,c,s,bone,p=1.,rot=None,n=16,ridge=0,w=None,aux=None,line=1):
    """Rounded box / ball."""
    la=np.linspace(-np.pi/2,np.pi/2,n//2+1); lo=np.linspace(0,2*np.pi,n,endpoint=False); f=lambda x:np.sign(x)*np.abs(x)**p; V=np.array([[f(np.cos(a))*f(np.cos(b)),f(np.sin(a)),f(np.cos(a))*f(np.sin(b))] for a in la for b in lo]); 
    if ridge: V*=(1+ridge*np.sin(np.arctan2(V[:,2],V[:,0])*5)*(1-np.abs(V[:,1])))[:,None]
    V=V*np.array(s); V=V if rot is None else V@np.asarray(rot).T; V=V+np.asarray(c); I=np.arange(len(V)).reshape(len(la),n); a,b=I[:-1],I[1:]; t=np.concatenate([np.stack([a,b,np.roll(a,-1,1)],-1).reshape(-1,3),np.stack([np.roll(a,-1,1),b,np.roll(b,-1,1)],-1).reshape(-1,3)]); 
    N=normals(V,t); t=t if ((V-np.asarray(c))*N).sum()>0 else t[:,::-1]; O.add(mat,V,t,O.one(bone,len(V)) if w is None else np.tile(w,(len(V),1)),aux=aux,line=line)

def _root(H,a,y0):
    el=0
    for e in np.linspace(60,-50,80):
        q=H.at(a,e)
        if q[0] is not None and q[0][1]<H.eye+y0: return e
    return el
def _side(h,H,L,w,flick=.4,back=1.,rows=((68,.034,.8),(78,.030,.7),(96,.030,.8),(112,.016,1.),(126,.006,1.05),(141,-.002,1.1),(156,-.004,1.1),(172,-.006,1.1))):
    r=h.r; Y=np.array([0,1.,0])
    for sg in(-1,1):
        for a,y0,k in rows:
            l=L*k*r.uniform(.9,1.12); p,nn,d=H.at(sg*a,_root(H,sg*a,y0)); bk=a>90; f=unit(np.array([sg*(.2 if bk else .04),-1,(-.45 if bk else -.10)*back])+nn*(.30 if bk else .12)); c1=p+unit(f+nn*.5)*l*.35; c2=c1+f*l*.35; c3=c2+unit(f*.8+nn*flick+Y*flick*.3)*l*.32; h.clump([p-nn*.002,c1,c2,c3],w*(1. if bk else .8),nn,k=3,N=9,shade=.85)
def _line(h,H,low,dirf,l=.040,w=.0062,a1=62,step=3.1):
    """Fine hairs that start at the hairline, so the forehead edge looks grown, not cut."""
    r=h.r; Y=np.array([0,1.,0])
    if getattr(h.O,'det',1)<.3: step=9; w*=2
    for a in np.arange(-a1,a1+.1,step):
        a=a+r.uniform(-1.2,1.2); p,nn,d=H.at(a,_root(H,a,low(a)-.004+r.uniform(-.003,.003))); t=dirf(a); t=unit(t-nn*(t@nn)); L=l*r.uniform(.8,1.25); q=[p-nn*.0005]
        for k in(.35,.7,1.): z=p+t*L*k; hh,_=H.out(H.c,unit(z-H.c),.3); q.append(hh+unit(z-H.c)*(.0055+.0035*k))
        h.clump(np.array(q),w*r.uniform(.8,1.2),nn,k=2,N=8,spread=.25,shade=1.2)
def _rows(h,H,rows,fn,skipfront=None):
    r=h.r
    for el,n,L,w in rows:
        for i in range(n):
            a=-180+360*(i+.5*(int(el)%3))/n+r.uniform(-6,6)
            if skipfront and abs(a)<skipfront[0] and el<skipfront[1]: continue
            p,nn,d=H.at(a,el+r.uniform(-3,3)); fn(p,nn,d,a,el,L*r.uniform(.85,1.15),w*r.uniform(.88,1.12))
def hair_mane(O,H,o):
    """Fast bowler: long mane blown straight back."""
    cap(O,H,lambda a:.062-.055*np.clip((abs(a)-52)/22,0,1)-.075*np.clip((abs(a)-105)/30,0,1)); h=Hair(O,9); r=h.r; Y=np.array([0,1.,0])
    def f(p,nn,d,a,el,l,w):
        s=np.sin(np.radians(a)); v0=unit(nn*.75+Y*(.55 if el>25 else .0)+np.array([0,0,-.3])+r.normal(0,.08,3)); fl=unit(np.array([s*.32,-.28 if el>40 else -.75,-1.])+r.normal(0,.10,3)); c1=p+v0*l*.22; c2=c1+unit(v0*.35+fl)*l*.33; c3=c2+fl*l*.30; c4=c3+unit(fl+Y*r.uniform(-.25,.45)+np.array([s*.25,0,0]))*l*.24; h.clump([p-nn*.004,c1,c2,c3,c4],w,unit(nn+Y*.4),k=5,N=13)
    _rows(h,H,((8,15,.175,.0150),(22,16,.190,.0165),(36,16,.200,.0170),(50,14,.205,.0175),(66,9,.205,.0175),(82,4,.200,.0175)),f,(58,20))
    for a,el,l in((-46,34,.17),(-30,37,.19),(-14,40,.20),(3,41,.205),(19,40,.20),(35,37,.19),(50,33,.17)):
        p,nn,d=H.at(a,el); s=np.sin(np.radians(a)); c1=p+unit(nn*.5+Y*1.1)*l*.26; c2=c1+unit(np.array([s*.35,.55,-.75]))*l*.28; c3=c2+unit(np.array([s*.35,-.02,-1]))*l*.28; c4=c3+unit(np.array([s*.4,.12,-1]))*l*.24; h.clump([p-nn*.004,c1,c2,c3,c4],.0185,unit(nn*.5+Y*.6+np.array([0,0,.4])),k=5)
    _line(h,H,lambda a:.062-.055*np.clip((abs(a)-52)/22,0,1),lambda a:np.array([np.sin(np.radians(a))*.7,1.,-.4]),.045)
    for a,sx in((-24,-.35),(21,.45)): # two rebel strands
        p,nn,d=H.at(a,36); c1=p+unit(nn+Y*.6)*.025; c2=c1+unit(nn*.8+np.array([sx,-.5,0]))*.035; c3=c2+unit(np.array([sx*.6,-1,.1]))*.045; c4=c3+unit(np.array([-sx*.5,-1,0]))*.030; h.clump([p,c1,c2,c3,c4],.0065,nn,k=2,N=10)
    _side(h,H,.125,.0165,.35); h.done()
def hair_sweep(O,H,o):
    """Swing bowler: one big wave combed to the side, short sides."""
    cap(O,H,lambda a:.062-.058*np.clip((abs(a)-48)/22,0,1)-.070*np.clip((abs(a)-105)/30,0,1),.005); h=Hair(O,14); r=h.r; Y=np.array([0,1.,0])
    def f(p,nn,d,a,el,l,w):
        fl=unit(np.array([1.0,-.10-.5*max(0,d[0]),-.55])); v0=unit(nn*.7+Y*.45+fl*.35+r.normal(0,.07,3)); c1=p+v0*l*.26; c2=c1+unit(v0*.4+fl)*l*.32; c3=c2+unit(fl+Y*-.35)*l*.27; c4=c3+unit(fl*.7+Y*r.uniform(-.5,.35))*l*.2; h.clump([p-nn*.004,c1,c2,c3,c4],w,unit(nn+Y*.6),k=5,N=12)
    _rows(h,H,((40,14,.095,.0160),(54,12,.120,.0175),(70,8,.125,.0180),(84,4,.120,.0175)),f)
    for a,el,l in((-46,36,.150),(-34,40,.165),(-20,42,.172),(-6,43,.170),(9,42,.155),(24,40,.135),(38,37,.110)): # the wave
        p,nn,d=H.at(a,el); c1=p+unit(nn*.65+Y*.9)*l*.30; c2=c1+unit(np.array([.75,.35,.25]))*l*.30; c3=c2+unit(np.array([.95,-.45,.05]))*l*.28; c4=c3+unit(np.array([.75,-.75+r.uniform(0,.3),-.25]))*l*.22; h.clump([p-nn*.004,c1,c2,c3,c4],.0200,unit(nn*.4+Y*.7+np.array([0,0,.5])),k=5,N=13)
    _line(h,H,lambda a:.062-.058*np.clip((abs(a)-48)/22,0,1),lambda a:np.array([.55,1.,-.2]),.045)
    # short combed sides
    for sg in(-1,1):
        for a in np.arange(66,180,9):
            for y0 in(.050,.026,.004,-.018,-.040):
                if a<100 and y0<(.020 if a>76 else .0): continue
                p,nn,d=H.at(sg*a,_root(H,sg*a,y0+r.uniform(-.004,.004))); f_=unit(np.array([0,-.75,-.75 if a<150 else -.1])+nn*.16); l=r.uniform(.028,.038); h.clump([p-nn*.002,p+unit(f_+nn*.5)*l*.4,p+f_*l*.8+nn*.003,p+f_*l*1.15+nn*.004],.0090,nn,k=2,N=7,shade=.8)
    h.done()
def hair_spikes(O,H,o):
    """Seam bowler: short hard spikes, like a brush."""
    cap(O,H,lambda a:.058-.055*np.clip((abs(a)-50)/22,0,1)-.070*np.clip((abs(a)-105)/30,0,1),.006); h=Hair(O,19); r=h.r; Y=np.array([0,1.,0])
    def f(p,nn,d,a,el,l,w):
        v0=unit(nn*.9+Y*(.75 if el>25 else .1)+np.array([0,0,-.10])+r.normal(0,.12,3)); c1=p+v0*l*.4; c2=c1+unit(v0+np.array([0,0,-.10]))*l*.35; c3=c2+unit(v0+np.array([0,.1,-.25]))*l*.3; h.clump([p-nn*.004,c1,c2,c3],w,unit(nn+np.array([0,0,.4])),k=3,N=8,spread=.35)
    _rows(h,H,((30,20,.034,.0105),(38,19,.046,.0115),(47,18,.054,.0120),(57,15,.058,.0125),(68,11,.060,.0125),(80,6,.060,.0125)),f)
    _line(h,H,lambda a:.058-.055*np.clip((abs(a)-50)/22,0,1),lambda a:np.array([np.sin(np.radians(a))*.2,1.,-.1]),.030,.0056)
    for a in np.linspace(-46,46,11): p,nn,d=H.at(a,38); v0=unit(nn*.45+Y*1.); l=r.uniform(.050,.064); h.clump([p-nn*.003,p+v0*l*.4,p+v0*l*.75,p+v0*l*1.05+np.array([0,.004,-.008])],.0125,unit(nn+Y*.2),k=3,N=8,spread=.35)
    for sg in(-1,1):
        for a in np.arange(64,180,8.5):
            for y0 in(.056,.034,.012,-.010,-.032):
                if a<100 and y0<(.020 if a>76 else -.012): continue
                p,nn,d=H.at(sg*a,_root(H,sg*a,y0+r.uniform(-.004,.004))); f_=unit(np.array([0,-.9,-.35])+nn*.25); l=r.uniform(.018,.026); h.clump([p-nn*.002,p+unit(f_+nn*.6)*l*.45,p+f_*l*.85+nn*.003,p+f_*l*1.15+nn*.004],.0085,nn,k=1,N=6,shade=.8)
    h.done()
def hair_bun(O,H,o):
    """Spin bowler: tied up in a top knot, a few curls falling in front."""
    cap(O,H,lambda a:.060-.055*np.clip((abs(a)-52)/22,0,1)-.075*np.clip((abs(a)-105)/30,0,1)); h=Hair(O,24); r=h.r; Y=np.array([0,1.,0]); top=H.at(180,62)[0]+np.array([0,.020,.006])
    for y0,n in((None,26),(2,18)):
        for i in range(n):
            a=-180+360*i/n; low=.056-.052*np.clip((abs(a)-50)/24,0,1)-.070*np.clip((abs(a)-108)/30,0,1); e=_root(H,a,low+.002) if y0 is None else 34; p,nn,d=H.at(a,e); pts=[p]; 
            for k in(.33,.66): q=p*(1-k)+top*k; hh,_=H.out(H.c,unit(q-H.c),.3); m=unit(q-H.c); pts.append(hh+m*(.012 if y0 is None else .016))
            pts.append(top); h.clump(np.array(pts),.0165,nn,k=4,N=11,spread=.12)
    _line(h,H,lambda a:.056-.052*np.clip((abs(a)-50)/24,0,1),lambda a:np.array([-np.sin(np.radians(a))*.6,1.,-.5]),.055,.0060,70)
    # the knot: strands wound round a ball
    c=top+np.array([0,.030,-.012]); 
    for i in range(26):
        t=r.uniform(0,6.28); ax_=unit(r.normal(size=3)*np.array([1,.45,1])+Y*.3); u=unit(np.cross(ax_,r.normal(size=3))); v_=np.cross(ax_,u); R_=r.uniform(.026,.033); P=[c+(u*np.cos(q)+v_*np.sin(q))*R_ for q in np.linspace(t,t+r.uniform(2.6,4.),8)]; h.clump(np.array(P),.0115,unit(P[0]-c),k=2,N=11,spread=.1)
    for i in range(10): d=unit(r.normal(size=3)+np.array([0,.6,-.3])); l=r.uniform(.035,.06); p=c+d*.026; h.clump([p,p+unit(d+Y*.3)*l*.4,p+d*l*.75-Y*.004,p+d*l-Y*.014],.0062,Y,k=2,N=8)
    for a,sx,l in((-34,-.45,.125),(-22,-.10,.090),(26,.30,.115),(40,.50,.140)):
        p,nn,d=H.at(a,35); c1=p+unit(nn+Y*.5)*.022; c2=c1+unit(nn*.7+np.array([sx*.7,-.7,0]))*l*.28; c3=c2+unit(np.array([sx*.4,-1,.10]))*l*.36; c4=c3+unit(np.array([-sx*1.1,-.8,.05]))*l*.24; h.clump([p-nn*.002,c1,c2,c3,c4],.0078,nn,k=2,N=12,spread=.3)
    _side(h,H,.050,.0100,.5,rows=((70,.030,1.3),(80,.026,1.),(150,-.030,.9),(165,-.034,1.),(178,-.036,1.))); h.done()
