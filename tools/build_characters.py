import bpy
import sys,numpy as np; sys.path.insert(0,'tools')
import body; from meshlib import *
from parts import unit
X='expression/units/caucasian/'
LOOK=dict(
 hero=dict(t={'macrodetails/asian-male-young':.42,'macrodetails/african-male-young':.18,'macrodetails/caucasian-male-young':.40,'macrodetails/universal-male-young-averagemuscle-minweight':.42,'macrodetails/universal-male-young-averagemuscle-averageweight':.38,'macrodetails/universal-male-young-maxmuscle-averageweight':.20,
   'macrodetails/height/male-young-averagemuscle-averageweight-maxheight':.0,'macrodetails/proportions/male-young-averagemuscle-averageweight-idealproportions':.7,
   'head/head-triangular':0,'head/head-invertedtriangular':.30,'head/head-fat-decr':.35,'head/head-age-decr':.95,'chin/chin-triangle':.10,'chin/chin-width-decr':.10,'chin/chin-bones-incr':.35,'chin/chin-prominent-incr':.25,'nose/nose-scale-horiz-decr':.45,'nose/nose-volume-decr':.35,'nose/nose-point-up':.35,'nose/nose-width3-decr':.3,'nose/nose-hump-decr':.4,'nose/nose-nostrils-width-decr':.35,'neck/neck-scale-horiz-decr':.2,
   X+'mouth-corner-puller@L':.62,X+'mouth-corner-puller@R':.36,X+'mouth-part-later':.42,X+'mouth-upward-retraction@L':.22,X+'mouth-upward-retraction@R':.08,'mouth/mouth-laugh-lines-out':.8,X+'eyebrows-left-down':.30,X+'eyebrows-right-down':.30,X+'eyebrows-left-extern-up':.35,X+'eyebrows-right-extern-up':.35,'mouth/mouth-scale-horiz-incr':.30,'mouth/mouth-upperlip-volume-decr':.55,'mouth/mouth-lowerlip-volume-decr':.35,
   'eyes/l-eye-trans-in':.25,'eyes/r-eye-trans-in':.25,'ears/l-ear-wing-decr':.6,'ears/r-ear-wing-decr':.6,'nose/nose-scale-vert-decr':.15,'mouth/mouth-trans-up':.35,'nose/nose-greek-incr':.25,'cheek/l-cheek-bones-incr':.15,'cheek/r-cheek-bones-incr':.15,'forehead/forehead-scale-vert-decr':.3}),)

U='macrodetails/universal-male-young-'
def face_t(**k):
    b={'head/head-age-decr':.8,X+'mouth-corner-puller@L':.45,X+'mouth-corner-puller@R':.45,X+'mouth-part-later':.0,'mouth/mouth-laugh-lines-out':.6,'eyes/l-eye-trans-in':.2,'eyes/r-eye-trans-in':.2,'ears/l-ear-wing-decr':.5,'ears/r-ear-wing-decr':.5,'nose/nose-scale-horiz-decr':.3,'nose/nose-volume-decr':.25,'nose/nose-point-up':.25,'mouth/mouth-upperlip-volume-decr':.45,'mouth/mouth-lowerlip-volume-decr':.25}; b.update(k); return b
LOOK['fast']=dict(t={'macrodetails/african-male-young':.55,'macrodetails/caucasian-male-young':.45,U+'averagemuscle-averageweight':.35,U+'maxmuscle-averageweight':.55,U+'averagemuscle-minweight':.10,'macrodetails/height/male-young-averagemuscle-averageweight-maxheight':.17,'macrodetails/proportions/male-young-averagemuscle-averageweight-idealproportions':.7,
   **face_t(),'head/head-rectangular':.35,'head/head-fat-decr':.6,'chin/chin-bones-incr':.55,'chin/chin-prominent-incr':.4,'nose/nose-hump-incr':.3,X+'eyebrows-left-down':.7,X+'eyebrows-right-down':.7,X+'mouth-corner-puller@L':.7,X+'mouth-corner-puller@R':.1,X+'mouth-part-later':.38,X+'mouth-upward-retraction@L':.3,'cheek/l-cheek-bones-incr':.4,'cheek/r-cheek-bones-incr':.4},
   head=1.06,eye=(1.30,1.42),tilt=2.6,jaw=.06,anger=1.35,brow=1.25,hair='mane',band=0,kit='jersey',num='7',sleeve=.42,cuffr=.064,gloves=0,det=.6,tex=1024,seed=11,wrist=1)
LOOK['swing']=dict(t={'macrodetails/caucasian-male-young':.55,'macrodetails/african-male-young':.25,'macrodetails/asian-male-young':.20,U+'averagemuscle-averageweight':.55,U+'averagemuscle-minweight':.45,'macrodetails/height/male-young-averagemuscle-averageweight-maxheight':.15,'macrodetails/proportions/male-young-averagemuscle-averageweight-idealproportions':.7,
   **face_t(),'head/head-oval':.4,'head/head-fat-decr':.3,'chin/chin-triangle':.25,'nose/nose-greek-incr':.4,X+'eyebrows-left-up':.30,X+'eyebrows-right-down':.2,X+'mouth-corner-puller@L':.25,X+'mouth-corner-puller@R':.75},
   head=1.09,eye=(1.36,1.55),tilt=1.7,jaw=.10,anger=.8,brow=.85,hair='sweep',band=0,kit='jersey',num='18',sleeve=.44,gloves=0,det=.6,tex=1024,seed=21,wrist=0)
LOOK['seam']=dict(t={'macrodetails/african-male-young':.45,'macrodetails/caucasian-male-young':.40,'macrodetails/asian-male-young':.15,U+'maxmuscle-averageweight':.70,U+'maxmuscle-maxweight':.22,U+'averagemuscle-averageweight':.08,'macrodetails/proportions/male-young-averagemuscle-averageweight-idealproportions':.5,
   **face_t(),'head/head-square':.55,'chin/chin-width-incr':.45,'chin/chin-bones-incr':.5,'nose/nose-width2-incr':.35,X+'eyebrows-left-down':.55,X+'eyebrows-right-down':.55,X+'mouth-corner-puller@L':.12,X+'mouth-corner-puller@R':.12},
   head=1.05,eye=(1.26,1.40),tilt=1.5,jaw=.02,anger=1.1,brow=1.35,hair='spikes',band=0,kit='jersey',num='23',sleeve=.42,cuffr=.070,gloves=0,det=.6,tex=1024,seed=31,wrist=0)
LOOK['spin']=dict(t={'macrodetails/caucasian-male-young':.45,'macrodetails/asian-male-young':.40,'macrodetails/african-male-young':.15,U+'averagemuscle-minweight':.65,U+'averagemuscle-averageweight':.35,'macrodetails/height/male-young-averagemuscle-averageweight-minheight':.13,'macrodetails/proportions/male-young-averagemuscle-averageweight-idealproportions':.6,
   **face_t(),'head/head-round':.45,'chin/chin-width-decr':.25,'nose/nose-point-up':.5,X+'eyebrows-left-up':.35,X+'eyebrows-right-up':.35,X+'eyebrows-left-inner-up':.35,X+'eyebrows-right-inner-up':.35,X+'mouth-corner-puller@L':.85,X+'mouth-corner-puller@R':.85},
   head=1.13,eye=(1.40,1.30),tilt=1.2,jaw=.12,anger=-.15,brow=.62,browlift=.004,hair='bun',band=0,kit='jersey',num='3',sleeve=.50,cuffr=.066,gloves=0,det=.6,tex=1024,seed=41,wrist=2)
def warp_for(o):
    def w(v,jt):
        v=v.copy(); hd=jt('head','head'); HS=o.get('head',1.10); k=np.clip((v[:,1]-hd[1]+.55)/.7,0,1); k=k*k*(3-2*k); piv=hd+np.array([0,-.2,-.1]); near=(np.abs(v[:,0])<1.6)&(v[:,1]>hd[1]-.6); v=np.where((near)[:,None],piv+(v-piv)*(1+(HS-1)*k)[:,None],v)
        E={s:jt('eye.'+s,'head') for s in'LR'}; E={s:piv+(e-piv)*HS for s,e in E.items()}; ec=(E['L']+E['R'])/2; dx,dy=o.get('eye',(1.38,1.74))
        for s,sg in(('L',1),('R',-1)):
            c=E[s]; d=v-c; r=np.sqrt((d[:,0]/.27)**2+(d[:,1]/.23)**2+(d[:,2]/.34)**2); f=np.clip(1.55-r,0,1); f=f*f*(3-2*f)
            v[:,0]+=f*(d[:,0]*(dx-1)+sg*.022); v[:,1]+=f*(d[:,1]*(dy-1)-.015); v[:,2]+=f*(d[:,2]*.10)
            # confident tilt: outer corner up, inner corner down
            v[:,1]+=f*np.clip(sg*d[:,0]/.18,-1,1)*.020*o.get('tilt',1.9)
        y=v[:,1]; ch=ec[1]-1.0*HS; t=np.clip((ec[1]-.25-y)/(ec[1]-.25-ch),0,1)*(near)*(v[:,2]>hd[2]-.35); v[:,0]*=1-o.get('jaw',.10)*t**1.2
        return v
    return w
def face_parts(O,v,J,M,o):
    """Skin, real eyeballs, lids, lashes, brows and teeth."""
    n=body.NAMES; sk=lambda c:c[1]>J['neck'][1]-.10 or abs(c[0])>.23*1
    sv,_,q,w,ix=body.part(['body'],v,M); 
    # weld the uv seams away
    u,inv=np.unique(ix,return_inverse=True); q=inv.reshape(-1)[np.array(q)]; sv=v[u]; w=M[u]
    cen=sv[q].mean(1); import cloth as cl; ap,_=cl.armparam(cen,J); ny=J['neck'][1]; neck_=((np.abs(cen[:,0])<.070)|((cen[:,1]>ny+.035)&(np.abs(cen[:,0])<.15)))&(cen[:,1]>ny-.045); arm_=(np.abs(cen[:,0])>.22)&(ap>o.get('sleeve',.47)-.16)&(cen[:,1]<ny); hand=np.minimum(ln(cen-J['handL']),ln(cen-J['handR'])); wr=np.maximum((cen-J['handL'])@unit(J['handL']-J['foreL']),(cen-J['handR'])@unit(J['handR']-J['foreR'])) 
    if o.get('gloves',1): arm_&=~((hand<.25)&(wr>-.030)&((cen[:,1]<J['handL'][1]+.1)))
    q=q[(neck_|arm_)&(cen[:,1]>.7)]
    us,inv=np.unique(q,return_inverse=True); q=inv.reshape(-1,4); sv=sv[us]; w=w[us]
    sv,q,w=catmull(sv,q,w,1 if o.get('det',1)>.3 else 0); hq=sv[q].mean(1)[:,1]>J['neck'][1]-.02; hq&=np.abs(sv[q].mean(1)[:,0])<.2; a=q[hq]; ua,inv=np.unique(a,return_inverse=True); hv,hqd,hw=catmull(sv[ua],inv.reshape(-1,4),w[ua],o.get('faceup',0))
    if .3<o.get('det',1)<.8: F0=len(q)//4; q=np.where(np.repeat(hq[:,None],4,1),q,q); q0=np.stack([q[k*F0:(k+1)*F0,0] for k in range(4)],1); hq=hq[:F0]&hq[F0:2*F0]&hq[2*F0:3*F0]&hq[3*F0:]; q=q0
    b=q[~hq]; ub,inv=np.unique(b,return_inverse=True); O.add('skin',sv[ub],tri(inv.reshape(-1,4)),w[ub],aux=np.tile([.1,1,0,0.],(len(ub),1)))
    e={s:J['eye'+s] for s in'LR'}; N=normals(hv,tri(hqd)); x,y,z=hv.T; uv=np.stack([.5+x/.20,(y-(e['L'][1]-.125))/.22],-1); uv[(N[:,2]<.02)|(z<J['head'][2])]=-1
    thin=np.clip((np.abs(x)-.078)/.012,0,1)*(z<J['head'][2]+.03); oil=np.exp(-((x/.010)**2+((y-e['L'][1]+.03)/.03)**2))+.6*np.exp(-(((np.abs(x)-.042)/.014)**2+((y-e['L'][1]+.028)/.010)**2))+.4*np.exp(-((x/.03)**2+((y-e['L'][1]-.05)/.02)**2)); blush=np.exp(-(((np.abs(x)-.045)/.022)**2+((y-e['L'][1]+.036)/.014)**2))*.8+np.exp(-((x/.012)**2+((y-e['L'][1]+.040)/.012)**2))*.7
    fc=np.array([0,e['L'][1]-.02,J['head'][2]+.02]); rn=(hv-fc)/np.array([.075,.115,.095])**2; rn/=ln(rn)[:,None]; km=(.80*np.clip((z-J['head'][2])/.03,0,1)*(1-np.exp(-((x/.020)**2+((y-e['L'][1]+.030)/.030)**2)))*(1-.7*np.exp(-((x/.034)**2+((y-e['L'][1]+.074)/.013)**2))))[:,None]; Ns=N*(1-km)+rn*km; Ns/=ln(Ns)[:,None]
    O.add('face',hv,tri(hqd),hw,n=Ns,uv=uv,aux=np.stack([thin,np.ones(len(x)),oil,blush],-1))
    info={}; EN=25 if o.get('det',1)>.3 else 11
    from mathutils.bvhtree import BVHTree; from mathutils import Vector
    P_f=O.P[-1]; bv=BVHTree.FromPolygons(hv.tolist(),tri(hqd).tolist())
    for i in np.nonzero((np.abs(x)<.045)&(np.abs(y-(e['L'][1]-.070))<.022)&(z>J['head'][2]+.03))[0]:
        if bv.ray_cast(Vector(hv[i]+np.array([0,0,.0015])),Vector((0,0,1)),.05)[0] is not None: P_f['aux'][i,1]=.02
    for s,sg in(('L',1),('R',-1)):
        g=body.part([f'helper-{s.lower()}-eye'],v,M); ev=g[0]; c=ev.mean(0); f=ev[ev[:,2]>ev[:,2].max()-.004].mean(0); rad=(ev.max(0)-ev.min(0))/2; c=(ev.max(0)+ev.min(0))/2
        U,Vv=np.meshgrid(np.linspace(-1.25,1.25,EN),np.linspace(-1.25,1.25,EN)); lon,lat=U*1.0,Vv*1.0; p=np.stack([np.sin(lon)*np.cos(lat),np.sin(lat),np.cos(lon)*np.cos(lat)],-1).reshape(-1,3); iu=np.arange(EN*EN).reshape(EN,EN); t=np.concatenate([np.stack([iu[:-1,:-1],iu[:-1,1:],iu[1:,:-1]],-1).reshape(-1,3),np.stack([iu[1:,:-1],iu[:-1,1:],iu[1:,1:]],-1).reshape(-1,3)])
        ir=o.get('iris',.80); look=np.array(o.get('look',(0,.0))); uvv=(p[:,:2]-look)/ir*.5/.5; O.add('eye',c+p*rad*np.array([1,1,.98]),t,O.one('head',len(p)),n=p,uv=uvv*1.0,line=0); info['eye'+s]=c.tolist(); info['rad'+s]=rad.tolist()
        # lid line and lashes, laid on the real edge of the eyelid
        for k,(th,up) in((2,(o.get('lash',.0056),1)),(1,(.0009,-1))):
            l=body.part([f'helper-{s.lower()}-eyelashes-{k}'],v,M)[0]; d=ln((l-c)/rad); base=l[d<np.percentile(d,52)]; xs=np.linspace(base[:,0].min(),base[:,0].max(),34); 
            from numpy.polynomial import polynomial as Pn
            fy=Pn.polyfit(base[:,0]-c[0],base[:,1],5); fz=Pn.polyfit(base[:,0]-c[0],base[:,2],4); xs=xs if sg>0 else xs[::-1]; P_=np.stack([xs,Pn.polyval(xs-c[0],fy),Pn.polyval(xs-c[0],fz)],-1); u_=np.linspace(0,1,34)
            if up>0: ext=np.stack([P_[-1]+np.array([sg*.0032*i,.0011*i*i*.5+.0012*i,-.0028*i]) for i in(1,2)]); P_=np.concatenate([P_,ext]); u_=np.linspace(0,1,36)
            prof=th*(np.sin(np.clip(u_*.86+.10,0,1)*np.pi)**.55*(.45+.75*u_)) ; prof[-1]=.0002; prof[0]=.0004; R=6; vv=[];tt=[]
            for i,pq in enumerate(P_):
                for j in range(R): a_=j/R*2*np.pi; vv.append(pq+np.array([0,np.sin(a_)*prof[i]*.62+up*prof[i]*.45,np.cos(a_)*prof[i]*.45+.0042]))
            m_=len(P_); tt=[(i*R+j,(i+1)*R+j,i*R+(j+1)%R) for i in range(m_-1) for j in range(R)]+[(i*R+(j+1)%R,(i+1)*R+j,(i+1)*R+(j+1)%R) for i in range(m_-1) for j in range(R)]; tt=np.array(tt); tt=tt if sg<0 else tt[:,::-1]; vv=np.array(vv); O.add('ink',vv,tt,O.one('head',len(vv)),line=0,ao=0)
        # eyebrow: many fine hairs in one tapering slash that follows the brow bone
        from scipy.spatial import cKDTree
        fr=(N[:,2]>.0)&(z>J['head'][2]); tr=cKDTree(hv[fr][:,:2]); hf=hv[fr]; nf=N[fr]; rg=np.random.default_rng(5+sg); B=o.get('brow',1.)
        def onf(px,py): dd,jj=tr.query([px,py],4); ww=1/(dd+1e-5); return (hf[jj]*ww[:,None]).sum(0)/ww.sum(),(nf[jj]*ww[:,None]).sum(0)/ww.sum()
        by=lambda t:c[1]+rad[1]*1.02-.0010+o.get('browlift',0)+(-.0085+.0330*t-.0205*t*t)*o.get('anger',1.); bx=lambda t:c[0]+sg*(-rad[0]*1.22+t*rad[0]*2.55); vv=[];tt=[]
        for h in range(int(o.get('browhairs',300)*(.75 if o.get('det',1)>.8 else .45 if o.get('det',1)>.3 else .15))):
            t0=rg.uniform(0,.90); a0=rg.uniform(-1,1); L=rg.uniform(.10,.17); pts=[]
            for i in range(6): t=t0+L*i/5; a1=a0*(1-.75*i/5); half1=.0062*B*(1-.80*min(1,t)**1.5)*min(1,(t+.06)/.14); q_,n_=onf(bx(t),by(t)+a1*half1); pts.append(q_+n_*(.0012+.0012*np.sin(i/5*3)))
            pts=np.array(pts); b0=len(vv)
            for i,pq in enumerate(pts): wd=.0011*(1 if o.get('det',1)>.8 else 1.35 if o.get('det',1)>.3 else 2.6)*(1-(i/5)**2)+.00008; tg=pts[min(i+1,5)]-pts[max(i-1,0)]; sd=np.cross(tg,[0,0,1.]); sd/=ln(sd)+1e-9; vv+= [pq+sd*wd,pq-sd*wd,pq+np.array([0,0,wd*1.2])]
            for i in range(5):
                for j in range(3): p0=b0+i*3+j; p1=b0+i*3+(j+1)%3; tt+=[(p0,p0+3,p1),(p1,p0+3,p1+3)]
        O.add('ink',np.array(vv),np.array(tt),O.one('head',len(vv)),line=0,ao=0)
    for g,b_,up in((['helper-upper-teeth'],'head',0),(['helper-lower-teeth'],'head',1)):
        t_,_,tq,tw,_=body.part(g,v,M); top=np.sort(t_[:,1])[-6:].mean() if up else 0; ymin=O.P[-1]['v'][:,1].min() if up else 0; O.add('teeth',t_+np.array([0,(ymin-top+.0012) if up else 0,.0012 if up else 0]),tri(np.array(tq)),O.one(b_,len(t_)),line=0)
    m=(np.abs(x)<.045)&(y<e['L'][1]-.045)&(y>e['L'][1]-.095)&(z>J['head'][2]+.05); info['mouthY']=float(np.median(y[m])) if m.any() else 0
    return info,(hv,N)

from parts import *
import cloth, time
import bake
from wear import *
def dress(O,v,J,M,o,nm):
    r=np.random.default_rng(o.get('seed',5)); t0=time.time(); je=o.get('kit')=='jersey'; sv,sq,sw,sr=cloth.shirt(v,J,M,o,**(dict(hem=J['hips'][1]-.075,loose=.017,shrink=-.05) if je else {})); pv,pq,pw,pr=cloth.trousers(v,J,M,o,**(dict(ankle=.055) if je else {})); print('drape',round(time.time()-t0)); t0=time.time(); P=Surf(pv,tri(pq)); sv=cloth.over(sv,sq,J,P) if je else cloth.tuck(sv,J,P); S=Surf(sv,tri(sq))
    S,_=bake.garment(O,'shirt',nm+'_shirt',sv,sq,sw,sr,cloth.shirt_folds(S,J,r,o.get('fold',1.),je),(cloth.jersey_draw(J,o) if je else cloth.shirt_draw(J,o)),size=o.get('tex',2048),det=o.get('det',1)); P,_=bake.garment(O,'pants',nm+'_pants',pv,pq,pw,pr,cloth.pants_folds(P,J,r,o.get('fold',1.)),cloth.pants_draw(J,o,je),size=o.get('tex',2048),det=o.get('det',1)); print('bake',round(time.time()-t0)); w=Wt([p for p in O.P if p['mat'] in('shirt','pants','skin')])
    if o.get('kit')=='jersey': collar(O,S,J,w,tip=.052,stitch=None,mat='trim',open_=.030); shoes(O,J); wrist(O,v,M,J,o,w); return S,P
    collar(O,S,J,w); tie(O,S,J,w); pocket(O,S,J,w); buttons(O,S,J,w); belt(O,P,J,w); gloves(O,v,M,J,body); pads(O,J,P,body); shoes(O,J); return S,P
if __name__=='__main__':
    for nm in(sys.argv[1:] or['hero']):
        lite=nm.endswith('L'); base=nm.rstrip('L'); o=dict(LOOK[base]); 
        if lite: o.update(det=.25,tex=512)
        v,J,M=body.build(o['t'],warp_for(o)); O=Out(body.NAMES); O.det=o.get('det',1); info,(hv,hn)=face_parts(O,v,J,M,o); H=Head(hv,hn,J,info); hair(O,H,o); band(O,H,J,o) if o.get('band',1) else None
        dress(O,v,J,M,o,'tmp' if 0 else nm)
        O.bake(24,.12,9000 if o.get('det',1)>.3 else 2500); [p['aux'].__setitem__((slice(None),1),np.maximum(p['aux'][:,1],.72)) for p in O.P if p['mat'] in('pants','shirt')]; O.write(nm+'2',J,dict(face=info,maps={k:nm+'_'+k for k in('shirt','pants')}))
