from render import *
W,H=1600,1200
g=Gnomonic(84,1,44,W,H,rot=0)
render(W,H,g,'orion.jpg',mag_lim=7.2,scale=1.25,nebula=[(83.82,-5.39,30,(0.6,0.2,0.32),0.6),(83.82,-5.39,10,(0.6,0.5,0.6),0.45)],mw=1.6,extra_faint=22000,bg=(4,7,16))
out={}
for cu in ['w','s']:
  C=P['cul'][cu]; res={}
  for k in (['Ori','Lep','Tau','Mon','CMi','Eri'] if cu=='w' else ['Ori','Lep','Tau','Eri']):
    v=C.get(k)
    if not v: continue
    segs=[]
    for line in v['l']:
      pts=[g.fwd(BYH[h][1],BYH[h][2]) for h in line if h in BYH]
      if len(pts)>1 and all(pts): segs.append(' '.join(f'{x:.0f},{y:.0f}' for x,y in pts))
    a=v.get('a'); art=None
    if a:
      src=np.array([[p[0],p[1],1] for p in a['p']],float); dst=np.array([g.fwd(BYH[p[2]][1],BYH[p[2]][2]) for p in a['p']])
      M=np.linalg.solve(src,dst); art=[a['f'],a['sz'][0],a['sz'][1],[round(M[0,0],4),round(M[0,1],4),round(M[1,0],4),round(M[1,1],4),round(M[2,0],1),round(M[2,1],1)]]
    res[k]=dict(segs=segs,art=art)
  out[cu]=res
stars={}
for nm,h in [('Betelgeuse',27989),('Rigel',24436),('Bellatrix',25336),('Alnilam',26311),('Alnitak',26727),('Mintaka',25930),('Saiph',27366),('Meissa',26207)]:
  s=BYH[h]; p=g.fwd(s[1],s[2]); stars[nm]=[round(p[0]),round(p[1])]
out['stars']=stars
json.dump(out,open('orion.json','w'))
print(stars, {k:bool(v['art']) for k,v in out['s'].items()})
