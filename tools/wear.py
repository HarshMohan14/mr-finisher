"""Collar, tie, belt, pocket, gloves, pads and shoes: modelled piece by piece, sitting on the draped clothes."""
import numpy as np
from meshlib import *
from parts import *
def grid(O,mat,G,bone=None,w=None,closed=(0,0),flip=None,line=1,uv=None,aux=None,ref=None,both=0):
    """Surface from a (n,m,3) grid. ref = a point inside, so the outside faces out."""
    n,m=G.shape[:2]; V=G.reshape(-1,3); I=np.arange(n*m).reshape(n,m); 
    if closed[0]: I=np.concatenate([I,I[:1]])
    if closed[1]: I=np.concatenate([I,I[:,:1]],1)
    a,b,c,d=I[:-1,:-1],I[1:,:-1],I[:-1,1:],I[1:,1:]; t=np.concatenate([np.stack([a,b,c],-1).reshape(-1,3),np.stack([c,b,d],-1).reshape(-1,3)])
    if ref is not None and ((V-np.asarray(ref))*normals(V,t)).sum()<0: t=t[:,::-1]
    if flip: t=t[:,::-1]
    W=O.one(bone,len(V)) if w is None else w; O.add(mat,V,t,W,line=line,uv=uv,aux=aux); return V,t
def slab(O,mat,G,th,bone=None,w=None,line=1,out=None,uvs=None,aux=None):
    """A sheet with real thickness and rounded edges. G (n,m,3), th thickness, out = outward normal grid."""
    n,m=G.shape[:2]; V=G.reshape(-1,3); I=np.arange(n*m).reshape(n,m); a,b,c,d=I[:-1,:-1],I[1:,:-1],I[:-1,1:],I[1:,1:]; t=np.concatenate([np.stack([a,b,c],-1).reshape(-1,3),np.stack([c,b,d],-1).reshape(-1,3)]); N=normals(V,t)
    if out is not None and (N*np.asarray(out).reshape(-1,3)).sum()<0: t=t[:,::-1]; N=-N
    k=len(V); B=np.concatenate([I[0,:],I[1:,-1],I[-1,-2::-1],I[-2:0:-1,0]]); q=len(B); V2=np.concatenate([V+N*th*.5,V-N*th*.5]); t2=np.concatenate([t,t[:,::-1]+k]); i=np.arange(q); e=np.concatenate([np.stack([B[i],B[(i+1)%q],B[i]+k],1),np.stack([B[(i+1)%q],B[(i+1)%q]+k,B[i]+k],1)]); 
    c0=V.mean(0); en=np.cross(V2[e[:,1]]-V2[e[:,0]],V2[e[:,2]]-V2[e[:,0]]); 
    if ((V2[e].mean(1)-c0)*en).sum()<0: e=e[:,::-1]
    W=(O.one(bone,2*k) if w is None else np.concatenate([w,w])); O.add(mat,V2,np.concatenate([t2,e]),W,line=line,aux=None if aux is None else np.concatenate([aux,aux]))
def tube(O,mat,P,r,bone=None,w=None,R=6,up=(0,1,0),flat=1.,line=1,caps=1):
    P=np.asarray(P,float); n=len(P); T=unit(np.gradient(P,axis=0)); r=np.broadcast_to(np.asarray(r,float),(n,)); V=[]; n0=np.asarray(up,float)
    for i in range(n):
        n0=n0-T[i]*(n0@T[i]); n0=unit(n0); s=np.cross(T[i],n0)
        for j in range(R): a=j/R*2*np.pi; V.append(P[i]+r[i]*(s*np.cos(a)+n0*np.sin(a)*flat))
    V=np.array(V); I=np.arange(n*R).reshape(n,R); a,b=I[:-1],I[1:]; a2,b2=np.roll(a,-1,1),np.roll(b,-1,1); t=np.concatenate([np.stack([a,b,a2],-1).reshape(-1,3),np.stack([a2,b,b2],-1).reshape(-1,3)])
    if caps: V=np.concatenate([V,P[[0,-1]]]); t=np.concatenate([t,np.stack([np.full(R,n*R),I[0],np.roll(I[0],-1)],1),np.stack([np.full(R,n*R+1),np.roll(I[-1],-1),I[-1]],1)])
    N=normals(V,t); C=np.concatenate([np.repeat(P,R,0),P[[0,-1]]]) if caps else np.repeat(P,R,0)
    if ((V-C)*N).sum()<0: t=t[:,::-1]
    if w is None: W=O.one(bone,len(V))
    else: w=np.asarray(w); W=np.concatenate([np.repeat(w,R,0),w[[0,-1]]]) if caps else np.repeat(w,R,0)
    O.add(mat,V,t,W,line=line)
class Wt:
    """Copies bone weights from the nearest clothed or bare vertex."""
    def __init__(s,parts):
        from scipy.spatial import cKDTree; s.v=np.concatenate([p['v'] for p in parts]); s.w=np.concatenate([p['w'] for p in parts]); s.t=cKDTree(s.v)
    def __call__(s,p,k=5): d,j=s.t.query(p,k); w=1/(d+1e-4)**2; return (s.w[j]*w[...,None]).sum(-2)/w.sum(-1,keepdims=True)
def collar(O,S,J,w,mat='shirt2',open_=.030,tip=.070,stitch='thread'):
    """Stand and folded leaf with pointed tips."""
    c=np.array([0,J['neck'][1]-.036,J['neck'][2]-.004]); K=21 if getattr(O,'det',1)<.3 else 41 if getattr(O,'det',1)<.8 else 57; ph=np.linspace(-np.pi+.24*(open_/.03),np.pi-.24*(open_/.03),K) # 0 = back of the neck
    def base(a,dy,r): s,co=np.sin(a),-np.cos(a); y=c[1]+.034-.036*(co*.5+.5)*1.0+dy; return np.array([s*(.066+r),y,c[2]+co*(.063+r)+.004])
    G=np.array([[base(a,d,r) for a in ph] for d,r in((-.030,.016),(-.010,.006),(.012,.0015),(.026,.0005),(.0315,.0015))]); slab(O,mat,G,.0022,w=w(G.reshape(-1,3)),out=(G-c)*[1,0,1])
    L=[]
    for k in np.linspace(0,1,9):
        row=[]
        for a in ph:
            f=np.clip((abs(a)-1.75)/(np.pi-.3-1.75),0,1); f=f*f*(3-2*f); leaf=.038+f*(tip-.030); top=base(a,.0335,.0030); out=np.array([np.sin(a),0,-np.cos(a)]); lean=out*(k*(.011+.013*f)+.004*np.sin(k*np.pi)); fwd=np.array([np.sign(a)*.020*f*k*k,0,0]); p=top+np.array([0,-leaf*k,0])+lean+fwd
            if k>0:
                q,n=S.near(p); g=(p-q)@n
                if g<.005: p=p+n*(.005-g)
            row.append(p)
        L.append(row)
    L=np.array(L); slab(O,mat,L,.0028,w=w(L.reshape(-1,3)),out=(L-c)*[1,0,1]+[0,.02,0])
    if stitch: # sewn line around the leaf
        m=.0045; idx=lambda r,cc:L[r,cc]; path=[L[7,i] for i in range(1,K-1)]; N=unit((np.array(path)-c)*[1,.2,1]); dash(O,stitch,np.array(path)+N*.0022,w,.0052,.0032,.0005)
        for e in(0,-1):
            i=1 if e==0 else K-2; pp=L[1:8,i]; dash(O,stitch,bez(pp,12)+unit((pp.mean(0)-c)*[1,.2,1])*.0024,w,.0052,.0032,.0005)
def dash(O,mat,P,w,p=.0052,l=.0032,r=.0005):
    """Little stitches along a line."""
    P=np.asarray(P); L=np.concatenate([[0],np.cumsum(ln(np.diff(P,axis=0)))]); at=lambda s:np.array([np.interp(s,L,P[:,k]) for k in range(3)]).T; V=[];T=[]
    for s in np.arange(0,L[-1]-l,p):
        a,b=at(s),at(s+l); d=unit(b-a); u=unit(np.cross(d,[.3,.5,.8])); v=np.cross(d,u); n=len(V); V+=[a+u*r,a-u*r*.5+v*r*.87,a-u*r*.5-v*r*.87,b+u*r,b-u*r*.5+v*r*.87,b-u*r*.5-v*r*.87]; T+=[(n,n+1,n+4),(n,n+4,n+3),(n+1,n+2,n+5),(n+1,n+5,n+4),(n+2,n,n+3),(n+2,n+3,n+5)]
    V=np.array(V); O.add(mat,V,np.array(T),w(V),line=0,ao=0)
def tie(O,S,J,w):
    ky=J['neck'][1]-.066; q=lambda x,y:S.out([x*.6,y,J['neck'][2]-.03],unit([x*.3,0,1.]),.3)[0]; f=q(0,ky)
    # loop under the collar
    c=np.array([0,J['neck'][1]-.030,J['neck'][2]-.004])
    for sg in(1,-1): P=bez([c+[sg*.062,.012,.018],c+[sg*.044,-.012,.056],c+[sg*.016,-.030,.0]+[0,0,f[2]-c[2]+.004]],10); tube(O,'tie',P,.0105,w=w(P),up=(0,1,.2),flat=.30,R=8)
    # knot: a soft wedge with folds
    n=20; rows=[]; ys=np.linspace(.024,-.024,9); wd=[.0150,.0205,.0210,.0200,.0185,.0168,.0152,.0140,.0120]; dp=[.008,.0125,.014,.0145,.014,.013,.012,.011,.008]
    for y,a,b in zip(ys,wd,dp): rows.append([f+np.array([a*np.sign(np.cos(t))*abs(np.cos(t))**.75,y+.0016*np.sin(np.cos(t)*5+y*60),.009+b*np.sign(np.sin(t))*abs(np.sin(t))**.8+.0011*np.sin(np.cos(t)*7+1+y*40)]) for t in np.linspace(0,2*np.pi,n,endpoint=False)])
    G=np.array(rows); G=np.concatenate([np.repeat(G[:1].mean(1,keepdims=True),n,1),G,np.repeat(G[-1:].mean(1,keepdims=True),n,1)]); grid(O,'tie',G,w=w(G.reshape(-1,3)),closed=(0,1),ref=f+[0,0,.008])
    # blade: hangs on the chest, driven by its own three bones
    y0=ky-.018; y1=J['hips'][1]+.085; L=[]; M=26; W=[]; nm=O.names
    for i in range(M):
        u=i/(M-1); y=y0+(y1-y0)*u; hw=.0135+.0215*min(1,u/.80)**.8 if u<.86 else .0350*(1-(u-.86)/.14)+.0006; row=[]
        for j in range(9):
            k=j/8*2-1; x=k*hw; p=q(x*.9,y); z=max(p[2] if p is not None else 0,(q(0,y)[2])-.002)+.0062+.0022*np.sin(k*4+u*5)*(1-u*.4)+.0035*np.exp(-u*9)*(1-abs(k)) ; row.append([x+.0025*np.sin(u*4),y-(.016*(1-abs(k)) if u>.86 else 0)*0,z]); 
            wt=np.zeros(len(nm)); s=u*3; b0=min(2,int(s)); fr=s-b0; seq=['chest','tie1','tie2','tie3']; wt[nm.index(seq[b0])]=1-fr if b0<3 else 0; wt[nm.index(seq[b0+1])]+=fr; W.append(wt)
        L.append(row)
    L=np.array(L); 
    for i in range(1,M-1): L[i,:,2]=(L[i-1,:,2]+2*L[i,:,2]+L[i+1,:,2])/4
    slab(O,'tie',L,.0032,w=np.array(W),out=np.tile([0,0,1.],(M*9,1))); 
    for i,u in enumerate((.0,.33,.66)): J[f'tie{i+1}']=np.array([0,y0+(y1-y0)*u,L[int(u*(M-1)),4,2]])
    J['tieEnd']=np.array([0,y1,L[-1,4,2]])
def pocket(O,S,J,w,mat='shirt2',badge=1):
    cx,cy=.088,J['armL'][1]-.092; hw,hh=.034,.040; q=lambda x,y:S.out([x*.6,y,J['neck'][2]-.03],unit([x*.55,0,.1]),.3)[0]; G=[]
    for i in range(11):
        v=i/10; row=[]
        for j in range(9): u=j/8*2-1; dr=max(0,(v-.80)/.20)*(1-abs(u))*.012; row.append([cx+u*hw*(1-.03*v),cy+hh*(1-2*v)-dr])
        G.append(row)
    P=np.array([[S.near([x,y,q(x,y)[2] if q(x,y) is not None else .1])[0] for x,y in r] for r in G]); 
    for _ in range(3): P[1:-1]=(P[:-2]+2*P[1:-1]+P[2:])/4
    N=np.tile(unit(np.array([.42,0,1.])),(99,1)).reshape(11,9,3); slab(O,mat,P+N*.0030,.0030,w=w(P.reshape(-1,3)),out=N); F=P+N*.0050
    e=np.concatenate([F[1:,0]*.86+F[1:,1]*.14,F[-1,1:-1]*.86+F[-2,1:-1]*.14,(F[1:,-1]*.86+F[1:,-2]*.14)[::-1]]); dash(O,'thread',e,w); dash(O,'thread',F[1]*.4+F[2]*.6,w); dash(O,'thread',F[0]*.75+F[1]*.25,w)
    if badge:
        c=F[5,4]; n=unit(np.array([.42,0,1.])); s=unit(np.cross([0,1,0],n)); u_=np.cross(n,s); 
        for sc,mt,o_ in((1.,'badgeEdge',.0006),(.80,'badge',.0014)):
            ring=[(-.0125,.0135),(0,.0112),(.0125,.0135),(.0128,.000),(.0095,-.0085),(0,-.0160),(-.0095,-.0085),(-.0128,.0)]; ring=np.array(ring)*sc; V=[c+n*(o_+.0012)]+[c+s*a+u_*b+n*o_ for a,b in ring]; k=len(ring); t=[(0,i+1,(i+1)%k+1) for i in range(k)]; V=np.array(V); t=np.array(t); t=t if normals(V,t)[0]@n>0 else t[:,::-1]; O.add(mt,V,t,w(V),line=0,ao=0)
def buttons(O,S,J,w,n=5):
    y0,y1=J['neck'][1]-.10,J['hips'][1]+.085
    for y in np.linspace(y0,y1,n): p,m=S.out([0,y,J['neck'][2]-.03],[0,0,1.],.3); blob(O,'button',p+[.001,0,.0022],(.0050,.0050,.0018),'chest',p=.8,n=10,w=w(p[None])[0],line=0)
def belt(O,P,J,w,mat='belt',hw=.019,buckle=1):
    y=J['hips'][1]+.055; c=np.array([0,y,J['hips'][2]+.045]); n=72; G=[]
    for i in range(n):
        a=i/n*2*np.pi; d=np.array([np.sin(a),0,np.cos(a)]); r=max((np.linalg.norm(((h:=P.out(c+[0,dy,0],d,.35)[0]) if h is not None else c)-c-[0,dy,0]) if (h:=P.out(c+[0,dy,0],d,.35)[0]) is not None else 0) for dy in(-.012,0,.010)); G.append(r)
    G=np.array(G); 
    for _ in range(6): G=np.maximum(G,(np.roll(G,1)+np.roll(G,-1))/2); 
    G=(np.roll(G,1)+G*2+np.roll(G,-1))/4+.0045; pr=[(-.0,-1),(.0045,-.92),(.0052,-.5),(.0055,0),(.0052,.5),(.0045,.92),(0,1)]
    V=np.array([[c+[np.sin(i/n*2*np.pi)*(r+o),k*hw,np.cos(i/n*2*np.pi)*(r+o)] for o,k in pr] for i,r in enumerate(G)]); grid(O,mat,V,w=w(V.reshape(-1,3)),closed=(1,0),ref=c)
    at=lambda a,o:c+np.array([np.sin(a)*(np.interp(a%(2*np.pi),np.arange(n+1)/n*2*np.pi,np.append(G,G[0]))+o),0,np.cos(a)*(np.interp(a%(2*np.pi),np.arange(n+1)/n*2*np.pi,np.append(G,G[0]))+o)])
    for a in(.62,-.62,1.5,-1.5,2.6,-2.6): # loops
        q=np.array([[at(a+da,o)+[0,dy,0] for da in(-.030,0,.030)] for dy,o in((.024,.002),(.021,.0082),(0,.0092),(-.021,.0082),(-.024,.002))]); slab(O,'pantsIn',q,.0022,w=w(q.reshape(-1,3)),out=(q-c)*[1,0,1])
    if buckle:
        f=at(0,.0085); W=w(f[None]); b=[[-.020,-.017],[.020,-.017],[.020,.017],[-.020,.017]]; b=np.array(b); R=[]
        for k in range(4): a_,b_=b[k],b[(k+1)%4]; P2=np.array([f+[*(a_+(b_-a_)*t),-.0008*abs(k%2-1)] for t in np.linspace(0,1,5)]); tube(O,'metal',P2,.0030,w=np.repeat(W,5,0),R=8,up=(0,0,1))
        P2=np.array([f+[-.018+.036*t,.0,.0022] for t in np.linspace(0,1,4)]); tube(O,'metal',P2,.0019,w=np.repeat(W,4,0),R=6,up=(0,0,1))
def frame(J,a,b,up): d=unit(J[b]-J[a]); u=np.asarray(up); u=unit(u-d*(u@d)); return d,u,np.cross(d,u)
def rbox(O,mat,c,X,s,bone=None,w=None,p=.55,n=10,bow=0.,line=1):
    """Soft padded brick. X = 3 axes (rows), s = half sizes."""
    la=np.linspace(-np.pi/2,np.pi/2,n//2+1); lo=np.linspace(0,2*np.pi,n,endpoint=False); f=lambda x:np.sign(x)*np.abs(x)**p; Q=np.array([[f(np.cos(a))*f(np.cos(b)),f(np.cos(a))*f(np.sin(b)),f(np.sin(a))] for a in la for b in lo]); Q[:,1]+=-bow*Q[:,0]**2; V=np.asarray(c)+(Q*np.asarray(s))@np.asarray(X); I=np.arange(len(V)).reshape(len(la),n); a,b=I[:-1],I[1:]; t=np.concatenate([np.stack([a,b,np.roll(a,-1,1)],-1).reshape(-1,3),np.stack([np.roll(a,-1,1),b,np.roll(b,-1,1)],-1).reshape(-1,3)]); t=t if ((V-np.asarray(c))*normals(V,t)).sum()>0 else t[:,::-1]; O.add(mat,V,t,O.one(bone,len(V)) if w is None else np.tile(w,(len(V),1)),line=line)
def gloves(O,v,M,J,body):
    """Batting gloves: leather palm made from the real hand, padded rolls on each finger bone, thick cuff."""
    import cloth; q=cloth.weld(['body'],v); 
    for s in'LR':
        sg=1 if s=='L' else -1; hd=J['hand'+s]; d=unit(J['f31'+s]-hd); fa=unit(J['hand'+s]-J['fore'+s]); c=v[q].mean(1); k=(np.sign(c[:,0])==sg)&(((c-hd)@fa)>-.045)&(np.abs(c[:,0])>.3); V,Q,W=cloth.compact(q[k],v,M); V=V+normals(V,tri(Q))*.0040; V,Q,W=catmull(V,Q,W,1); O.add('cream',V,tri(Q),W)
        back=-J['palm'+s]; ax=J['axis'+s]
        mix=lambda a,b,t:(O.one(a+s,1)*(1-t)+O.one(b+s,1)*t)[0]
        for f in(2,3,4,5):
            sc={2:1.,3:1.04,4:1.,5:.86}[f]
            for k_ in(1,2,3):
                a,b=J[f'f{f}{k_}{s}'],J[f'f{f}{k_+1}{s}']; dd=unit(b-a); up=unit(back-dd*(back@dd)); sd=np.cross(dd,up); L=np.linalg.norm(b-a); m=(a+b)/2+up*.0085*sc; rbox(O,'red' if k_==2 or(k_==3 and f in(2,4)) else 'cream',m,[sd,up,dd],(.0112*sc,.0112*sc,L*.54+(.004 if k_==3 else 0)),bone=f'f{f}{k_}{s}',p=.62,bow=.22)
        # thumb
        for k_,mt in((2,'cream'),(3,'red')):
            a,b=J[f'f1{k_}{s}'],J[f'f1{k_+1}{s}']; dd=unit(b-a); up=unit(back*.7+ax*.7-dd*((back*.7+ax*.7)@dd)); sd=np.cross(dd,up); rbox(O,mt,(a+b)/2+up*.0075,[sd,up,dd],(.0135,.0115,np.linalg.norm(b-a)*.60),bone=f'f1{k_}{s}',p=.62,bow=.2)
        # back of the hand: two rows of rolls
        kn=[J[f'f{f}1{s}'] for f in(2,3,4,5)]
        for f,p in zip((2,3,4,5),kn):
            dd=unit(p-hd-ax*0.0); up=unit(back-dd*(back@dd)); sd=np.cross(dd,up); L=np.linalg.norm(p-hd)
            rbox(O,'cream',hd+(p-hd)*.80+up*.0165,[sd,up,dd],(.0118,.0110,L*.185),bone='hand'+s,p=.6,bow=.2); rbox(O,'red' if f in(3,4) else 'cream',hd+(p-hd)*.42+up*.0160,[sd,up,dd],(.0108,.0100,L*.185),bone='hand'+s,p=.6,bow=.2)
        # cuff
        up=unit(back-fa*(back@fa)); sd=np.cross(fa,up); W0=(O.one('hand'+s,1)*.55+O.one('foreTw'+s,1)*.45)[0]
        for t,r,h,mt,W_ in((-.002,.0350,.0070,'red',W0),(-.0170,.0385,.0105,'cream',W0),(-.0315,.0375,.0060,'red',W0*.6+O.one('foreTw'+s,1)[0]*.4),(-.0465,.0395,.0115,'cream',W0*.5+O.one('foreTw'+s,1)[0]*.5)):
            G=[]
            for a in np.linspace(0,2*np.pi,28,endpoint=False):
                e=np.array([np.cos(a)*1.02,np.sin(a)*.84]); puff=1+.045*abs(np.sin(a*5)) if mt=='cream' else 1.03; G.append([hd+fa*(t+h*y)+(sd*e[0]+up*e[1])*r*puff*x for x,y in((.70,-1.),(.93,-.92),(1.0,-.5),(1.03,0),(1.0,.5),(.93,.92),(.70,1.))])
            G=np.array(G); grid(O,mt,G,w=np.tile(W_,(28*7,1)),closed=(1,0),ref=hd+fa*t)
def pads(O,J,P,body):
    """Batting pads: ribbed front, three knee rolls, flared top, wings and buckled straps."""
    for s in'LR':
        sg=1 if s=='L' else -1; kn,ft=J['shin'+s],J['foot'+s]; ax=unit(kn-ft); L=np.linalg.norm(kn-ft); f=np.array([sg*.10,0,1.]); f=unit(f-ax*(f@ax)); sd=np.cross(ax,f); bone='shin'+s
        def pt(a,h,o): # h metres above the ankle
            u=np.clip(h/L,0,1.4); rx=np.interp(h/L,[0,.12,.35,.7,.95,1.1,1.32],[.066,.066,.073,.082,.088,.092,.090]); rz=np.interp(h/L,[0,.12,.35,.7,.95,1.1,1.32],[.066,.064,.066,.080,.092,.094,.082]); c=ft+ax*h+f*np.interp(h/L,[0,1,1.32],[.006,.006,.014]); return c+sd*np.sin(a)*(rx+o)+f*np.cos(a)*(rz+o)
        def shell(mat,h0,h1,a0,a1,o,rib=0,n=49,m=15,top=0,puff=.006,tt=.010):
            G=[];N=[]
            for i in range(m):
                v=i/(m-1); row=[]; nr=[]
                for j in range(n):
                    u=j/(n-1); a=a0+(a1-a0)*u; h=h0+(h1-h0)*v-(top*(abs(u*2-1)**2.6)*v if top>0 else 0); e=min(1,min(v,1-v)*m/2.2)*min(1,min(u,1-u)*n/3.); e=np.sin(e*np.pi/2); r=(np.abs(np.sin(u*rib*np.pi))**.55 if rib else 1.); row.append(pt(a,h,o+(puff*r*e if rib else puff*np.sin(np.clip(v,0,1)*np.pi)**.55*e**.5)))
                G.append(row)
            G=np.array(G); I=pt(0,0,0); slabs(G,mat,o,h0,h1,a0,a1,top,n,m)
        def slabs(G,mat,o,h0,h1,a0,a1,top,n,m):
            B=np.array([[pt(a0+(a1-a0)*j/(n-1),h0+(h1-h0)*i/(m-1)-(top*(abs(j/(n-1)*2-1)**2.6)*i/(m-1) if top>0 else 0),o-.006) for j in range(n)] for i in range(m)]); I=np.arange(n*m).reshape(m,n); V=np.concatenate([G.reshape(-1,3),B.reshape(-1,3)]); a,b,c,d=I[:-1,:-1],I[1:,:-1],I[:-1,1:],I[1:,1:]; t=np.concatenate([np.stack([a,b,c],-1).reshape(-1,3),np.stack([c,b,d],-1).reshape(-1,3)]); C=np.array([ft+ax*((p-ft)@ax) for p in G.reshape(-1,3)[::7]]); nn=normals(G.reshape(-1,3),t)[::7]
            if ((G.reshape(-1,3)[::7]-C)*nn).sum()<0: t=t[:,::-1]
            k=n*m; E=np.concatenate([I[0,:],I[1:,-1],I[-1,-2::-1],I[-2:0:-1,0]]); i=np.arange(len(E)); j=(i+1)%len(E); e=np.concatenate([np.stack([E[i],E[j],E[i]+k],1),np.stack([E[j],E[j]+k,E[i]+k],1)]); c0=G.reshape(-1,3).mean(0); en=np.cross(V[e[:,1]]-V[e[:,0]],V[e[:,2]]-V[e[:,0]])
            if ((V[e].mean(1)-c0)*en).sum()<0: e=e[:,::-1]
            O.add(mat,V,np.concatenate([t,e]),O.one(bone,len(V)))
        A=1.28
        shell('cream',.075,L*.80,-A,A,.004,rib=7,puff=.013,m=9,n=50)            # ribbed shin
        shell('cream',L*1.10,L*1.40,-1.16,1.16,.002,rib=6,puff=.014,m=9,n=44,top=.075) # flared top
        for h0,h1,o in((L*.80,L*.905,.006),(L*.90,L*1.005,.008),(L*1.0,L*1.105,.006)): shell('cream',h0,h1,-A*1.02,A*1.02,o,puff=.017,m=9,n=26) # knee rolls
        shell('cream',.010,.078,-.92,.92,.008,rib=3,puff=.010,m=7,n=24)            # instep flap
        for sg2 in(1,-1): shell('cream',.10,L*.79,sg2*1.30 if sg2>0 else -1.72,1.72 if sg2>0 else -1.30,.000,puff=.012,m=9,n=8) # side wings
        for h in(.115,L*.46,L*.80): # straps with buckles
            G=[]
            for a in np.linspace(1.15,2*np.pi-1.15,30):
                c=ft+ax*h; r=pt(a,h,.0)-c; dr=unit(r); hit,_=P.out(c,dr,.25); m_=min(np.linalg.norm(hit-c),.135) if hit is not None else np.linalg.norm(r); back=abs(a-np.pi)<1.25; e_=np.clip((min(a,2*np.pi-a)-1.15)/.55,0,1); e_=e_*e_*(3-2*e_); m_=np.linalg.norm(r)*(1-e_)*.985+m_*e_+.004; G.append([c+dr*m_+ax*y for y in(-.0135,-.0125,0,.0125,.0135)])
            G=np.array(G); 
            for _ in range(3): G[1:-1]=(G[:-2]+2*G[1:-1]+G[2:])/4
            slab(O,'cream',G,.0045,bone=bone,out=[g-(ft+ax*h) for g in G.reshape(-1,3)])
            i=5 if sg>0 else 24; c=G[i].mean(0); n_=unit((c-(ft+ax*h))); s_=np.cross(ax,n_); rbox(O,'metal',c+n_*.004,[s_,n_,ax],(.009,.0026,.0165),bone=bone,p=.45,n=12)
def shoes(O,J,mats=('shoe','shoe2','sole'),lace='lace'):
    """Canvas sneakers: rubber sole with a stripe, toe cap, side panels, tongue and laces."""
    red,white,rub=mats; D=getattr(O,'det',1); lo=D<.3; mi=D<.8
    for s in'LR':
        sg=1 if s=='L' else -1; ft=J['foot'+s]; te=J['toeEnd'+s]; f=unit((te-ft)*[1,0,1]); r=np.cross([0,1,0],f)*1.; r=r if r[0]*sg>0 else -r; heel=ft-f*.066; heel=np.array([heel[0],0,heel[2]]); Ln=.292; nm=O.names
        # width to the outer / inner side, instep height
        t_=[0,.04,.12,.25,.42,.58,.72,.84,.93,.98,1.]; ow=[.012,.026,.034,.036,.039,.046,.050,.046,.033,.018,.003]; iw=[.012,.026,.033,.033,.031,.036,.042,.041,.030,.016,.003]; hh=[.050,.074,.084,.088,.080,.063,.050,.042,.035,.029,.024]
        g=lambda a,t:np.interp(t,t_,a); lift=lambda t:.010*np.clip((t-.70)/.30,0,1)**2; wt=lambda z:np.clip((z-.60)/.14,0,1)
        def W(P): z=((P-heel)@f)/Ln; k=wt(z)[:,None]; return O.one('foot'+s,len(P))*(1-k)+O.one('toe'+s,len(P))*k
        def pos(t,x,y): return heel+f*Ln*t+r*x+np.array([0,y+lift(t),0])
        # sole
        n=44; ang=np.linspace(0,2*np.pi,n,endpoint=False); G=[]
        def outline(a,k): # closed curve around the foot
            t=.5-.5*np.cos(a); side=np.sin(a); x=(g(ow,t) if side>=0 else -g(iw,t)); return t,x
        TT=.5-.5*np.cos(np.linspace(0,np.pi,12 if lo else 20 if mi else 30)); ring=[(t,g(ow,t)) for t in TT]+[(t,-g(iw,t)) for t in TT[-2:0:-1]]; ring=np.array(ring); cx=np.array([.5,0.]); 
        prof=[(.86,.0),(1.04,.001),(1.085,.006),(1.085,.0125),(1.062,.0140),(1.062,.0165),(1.085,.0180),(1.085,.0275),(1.05,.0315),(.90,.0315)]
        G=np.array([[pos(.5+(t-.5)*(1+(k-1)*.45),x*k+np.sign(x)*(.003 if k>1 else 0),y) for t,x in ring] for k,y in prof]); grid(O,rub,G,w=W(G.reshape(-1,3)),closed=(0,1),ref=pos(.5,0,.015)); 
        b=np.concatenate([G[0],[pos(.5,0,0.)]]); k=len(ring); tt=np.stack([np.arange(k),(np.arange(k)+1)%k,np.full(k,k)],1); tt=tt if normals(b,tt)[-1][1]<0 else tt[:,::-1]; O.add('tread',b,tt,W(b),line=0,ao=0)
        G2=np.array([[pos(.5+(t-.5)*(1+(kk-1)*.45),x*kk+np.sign(x)*.0036,y) for t,x in ring] for kk,y in((1.068,.0140),(1.072,.0152),(1.068,.0166))]); grid(O,red,G2,w=W(G2.reshape(-1,3)),closed=(0,1),ref=pos(.5,0,.015),line=0)
        # upper as cross sections, open at the ankle
        def sec(t,a): # a: 0 outer bottom .. 1 inner bottom, over the top
            th=np.pi*a; x=np.cos(th); y=np.sin(th); w_=(g(ow,t) if x>0 else g(iw,t)); H=g(hh,t); return x*w_*(1-.10*y)*np.abs(x)**(-.25) if abs(x)>1e-3 else 0.,.026+(H-.026)*abs(y)**.72
        def upper(t,a,o=0.): x,y=sec(t,a); p=pos(t,x,y); c=pos(t,0,.03); return p+unit(p-c)*o
        def patch(mat,t0,t1,a0,a1,o,n=16,m=12,th=.0024): 
            G=np.array([[upper(*( (t0(q) if callable(t0) else t0)+((t1(q) if callable(t1) else t1)-(t0(q) if callable(t0) else t0))*p, (a0(p) if callable(a0) else a0)+((a1(p) if callable(a1) else a1)-(a0(p) if callable(a0) else a0))*q ),o) for q in np.linspace(0,1,m)] for p in np.linspace(0,1,n)]); slab(O,mat,G,th,w=W(G.reshape(-1,3)),out=(G-pos(.5,0,.03))); return G
        CT,CA=(12,9) if lo else (22,15) if mi else (40,25)
        G=np.array([[upper(t,a) for a in np.linspace(0,1,CA)] for t in np.linspace(.004,.996,CT)]); keep=np.array([[not(.13<t<.36 and .30<a<.70) for a in np.linspace(0,1,CA)] for t in np.linspace(.004,.996,CT)]); V=G.reshape(-1,3); I=np.arange(CT*CA).reshape(CT,CA); T=[]
        for i in range(CT-1):
            for j in range(CA-1):
                if keep[i,j] or keep[i+1,j+1]: T+=[(I[i,j],I[i+1,j],I[i,j+1]),(I[i,j+1],I[i+1,j],I[i+1,j+1])]
        T=np.array(T); T=T if ((V-pos(.5,0,.03))*normals(V,T)).sum()>0 else T[:,::-1]; O.add(red,V,T,W(V))
        patch(white,.82,.990,.03,.97,.0022,n=6 if mi else 14,m=12 if mi else 22)              # toe cap
        for a0,a1 in((.02,.30),(.98,.70)): patch(white,lambda q:.36+.10*q,lambda q:.60+.03*q,a0,a1,.0024,n=10,m=10); patch(white,lambda q:.02,lambda q:.13-.05*q,a0,a1 if a1<.5 else a1,.0024,n=7,m=8) # side flash, heel tab
        for a0,a1 in((.30,.42),(.70,.58)): patch(white,.36,.72,a0,a1,.0036,n=16,m=5)  # eyelet strips
        # padded ankle collar and tongue
        P2=[]
        for a in np.linspace(0,2*np.pi,30,endpoint=False): t=.245+.120*np.cos(a); x=.030*np.sin(a); P2.append(pos(t,x,.083+.012*np.cos(a)**2*(1 if np.cos(a)<0 else .55)+.004))
        P2=np.array(P2+P2[:1]); tube(O,white,P2,.0082,w=W(P2),R=8,caps=0)
        G=np.array([[pos(.33+.32*u,x*.019*(1.1-.2*u),.118-.052*u-.018*u*u-.004*x*x) for x in np.linspace(-1,1,7)] for u in np.linspace(0,1,10)]); slab(O,white,G,.0065,w=W(G.reshape(-1,3)),out=np.tile([0,1,.3],(70,1)))
        if lo: continue
        for i in range(5):
            u=.10+i*.19; t=.345+.32*u*1.05; h=.118-.052*u-.018*u*u+.0075
            for q in(1,-1): P3=bez([pos(t-.004,q*.022,h-.0085),pos(t+.012,q*.008,h+.002),pos(t+.034,-q*.012,h-.005),pos(t+.046,-q*.0215,h-.0165)],9); tube(O,lace,P3,.0027,w=W(P3),R=6,flat=.6)
        for q in(1,-1): P3=bez([pos(.352,0,.126),pos(.345,q*.020,.140),pos(.372,q*.034,.128),pos(.374,q*.018,.119),pos(.355,0,.124)],14); tube(O,lace,P3,.0021,w=W(P3),R=5); P3=bez([pos(.355,0,.125),pos(.385,q*.013,.122),pos(.43,q*.026,.098),pos(.45,q*.033,.078)],10); tube(O,lace,P3,.0021,w=W(P3),R=5)
        blob(O,lace,pos(.352,0,.1255),(.006,.005,.006),'foot'+s,n=8)

def wrist(O,v,M,J,o,w):
    """Sweat bands, or a red thread tied on the wrist."""
    k=o.get('wrist',0); 
    if not k: return
    sk=[p for p in O.P if p['mat']=='skin'][0]; S=Surf(sk['v'],sk['t'])
    for s in('LR' if k==1 else 'R'):
        h,f=J['hand'+s],J['fore'+s]; d=unit(h-f); up=unit(-J['palm'+s]-d*(-J['palm'+s]@d)); sd=np.cross(d,up); c=h-d*(.040 if k==1 else .020); G=[]; prof=((-.026,-.001),(-.024,.0055),(-.012,.0085),(0,.0092),(.012,.0085),(.024,.0055),(.026,-.001)) if k==1 else ((-.003,.0002),(-.002,.0030),(0,.0040),(.002,.0030),(.003,.0002))
        for a in np.linspace(0,2*np.pi,26,endpoint=False):
            q=sd*np.cos(a)+up*np.sin(a); row=[]
            for t,r in prof: p,_=S.out(c+d*t,q,.09); row.append((p if p is not None else c+d*t+q*.028)+q*(r+.0008*np.sin(a*9)*(k==2)))
            G.append(row)
        G=np.array(G); grid(O,'trim' if k==1 else 'threadred',G,w=np.tile((O.one('foreTw'+s,1)*.75+O.one('hand'+s,1)*.25)[0],(G.shape[0]*G.shape[1],1)),closed=(1,0),ref=c)
        if k==2: e=c+up*.030; tube(O,'threadred',bez([e,e+up*.006+sd*.008,e+sd*.020+d*.010,e+sd*.026+d*.024],8),.0013,bone='hand'+s,R=5)
