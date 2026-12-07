from render import *
W,H=2400,1350
g=Gnomonic(94,1,56,W,H,rot=-12)
neb=[(83.82,-5.39,26,(0.55,0.18,0.30),0.55),(83.82,-5.39,6,(0.6,0.5,0.6),0.4),(56.75,24.1,22,(0.10,0.16,0.35),0.5)]
render(W,H,g,'hero.jpg',mag_lim=7.0,scale=1.0,nebula=neb,horizon=True,mw=2.6,extra_faint=30000)
