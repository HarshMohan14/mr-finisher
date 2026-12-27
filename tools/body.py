"""Loads the CC0 MakeHuman body, shapes it, and gives back metres, bones and skin weights."""
import numpy as np, json, re, os
D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'assets','')
def _obj():
    v,vt,F,G=[],[],[],[]; g=''
    for l in open(D+'3dobjs/base.obj'):
        p=l.split()
        if not p: continue
        if p[0]=='v': v.append([float(x) for x in p[1:4]])
        elif p[0]=='vt': vt.append([float(x) for x in p[1:3]])
        elif p[0]=='g': g=p[1]
        elif p[0]=='f': q=[[int(y) if y else 0 for y in x.split('/')] for x in p[1:]]; F.append([[a[0]-1,a[1]-1] for a in q]); G.append(g)
    return np.array(v),np.array(vt),F,np.array(G)
V0,VT,FACES,GRP=_obj(); _c={}
def target(n):
    if n not in _c:
        I,X=[],[]
        for l in open(D+'targets/'+n+'.target'):
            if l[0]=='#' or not l.strip(): continue
            p=l.split(); I.append(int(p[0])); X.append([float(x) for x in p[1:4]])
        _c[n]=(np.array(I,int),np.array(X).reshape(-1,3))
    return _c[n]
BN={'hips':['root','pelvis.*','spine05'],'spine':['spine04','spine03'],'chest':['spine02','spine01','breast.*'],'neck':['neck0.'],'jaw':['jaw','oris0[567].*','tongue.*','special0[14]','oris04.*','oris03.*'],'clav':['clavicle','shoulder01'],'arm':['upperarm01'],'armTw':['upperarm02'],'fore':['lowerarm01'],'foreTw':['lowerarm02'],'hand':['wrist','metacarpal.'],'leg':['upperleg01','upperleg02'],'shin':['lowerleg01','lowerleg02'],'foot':['foot'],'toe':['toe.*']}
for f in range(1,6):
    for k in range(1,4): BN[f'f{f}{k}']=[f'finger{f}-{k}']
SINGLE=['hips','spine','chest','neck','jaw']
NAMES=['hips','spine','chest','neck','head','jaw']+[b+s for s in 'LR' for b in BN if b not in SINGLE]+['tie1','tie2','tie3']
def build(targets,warp=None):
    v=V0.copy()
    for n,w in targets.items():
        if abs(w)>1e-6:
            n,_,sd=n.partition('@'); i,x=target(n); k=1. if not sd else np.clip(.5+(1 if sd=='L' else -1)*V0[i][:,0]/.5,0,1)[:,None]; v[i]+=x*w*k
    rig=json.load(open(D+'rigs/default.mhskel')); jt=lambda b,e:v[rig['joints'][rig['bones'][b][e]]].mean(0)
    if warp is not None: v=warp(v,jt)
    y0=v[(GRP=='body').nonzero()[0].shape[0] and np.unique([a[0] for f,g in zip(FACES,GRP) if g=='body' for a in f]),1].min(); off=np.array([0,y0,0]); 
    J={}
    H=lambda b,e='head':(jt(b,e)-off)*.1
    J['hips']=H('root'); J['spine']=H('spine04'); J['chest']=H('spine02'); J['neck']=H('neck01'); J['head']=H('head'); J['headEnd']=H('head','tail'); J['jaw']=H('jaw')
    for s in 'LR':
        for k,b in dict(clav='clavicle',arm='upperarm01',armTw='upperarm02',fore='lowerarm01',foreTw='lowerarm02',hand='wrist',leg='upperleg01',shin='lowerleg01',foot='foot',toe='toe2-1',eye='eye').items(): J[k+s]=H(f'{b}.{s}')
        J['toeEnd'+s]=H(f'toe2-3.{s}','tail')
        for f in range(1,6):
            for k in range(1,4): J[f'f{f}{k}{s}']=H(f'finger{f}-{k}.{s}')
            J[f'f{f}4{s}']=H(f'finger{f}-3.{s}','tail')
        kn=np.stack([J[f'f{f}1{s}'] for f in(2,3,4,5)]); ax=kn[0]-kn[3]; ax/=np.linalg.norm(ax); fd=kn.mean(0)-J['hand'+s]; fd/=np.linalg.norm(fd); pn=np.cross(ax,fd)*(1 if s=='L' else -1); th=J['f12'+s]-kn.mean(0); pn=pn/np.linalg.norm(pn)
        if s=='L' or 1: 
            # palm side: the way the fingers bend a little already
            bnd=(J['f34'+s]-J['f31'+s])/np.linalg.norm(J['f34'+s]-J['f31'+s])-fd
            if pn@bnd<0: pn=-pn
        J['axis'+s]=ax; J['palm'+s]=pn; J['grip'+s]=kn.mean(0)+pn*.031-fd*.012
    W=json.load(open(D+'rigs/default_weights.mhw'))['weights']; M=np.zeros((len(v),len(NAMES)))
    for b,l in W.items():
        base,_,sd=b.partition('.'); key='head'
        for k,pats in BN.items():
            if any(re.fullmatch(p,b) or re.fullmatch(p,base) for p in pats): key=k; break
        if key!='head' and key not in SINGLE: key+=sd
        a=np.array(l); M[a[:,0].astype(int),NAMES.index(key)]+=a[:,1]
    M/=np.maximum(M.sum(1,keepdims=True),1e-9)
    return (v-off)*.1,J,M
def part(groups,v,M,keep=None):
    """Quads of some groups -> compact arrays (verts, uv, tris, weights, quads)."""
    fs=[f for f,g in zip(FACES,GRP) if g in groups]
    if keep is not None: fs=[f for f in fs if keep(v[[a[0] for a in f]].mean(0))]
    key={}; ix=[]; q=[]
    for f in fs:
        r=[]
        for a in f:
            k=(a[0],a[1])
            if k not in key: key[k]=len(ix); ix.append(k)
            r.append(key[k])
        q.append(r)
    ix=np.array(ix); return v[ix[:,0]],VT[ix[:,1]],q,M[ix[:,0]],ix[:,0]
