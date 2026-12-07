"""Star-field pictures for the home page (art/home/hero.webp, art/home/orion.webp), drawn from the site's own star catalogue
(data/pointsky.json): real positions, brightness and colours, plus a soft Milky Way and the Orion Nebula.
Run from this folder: python3 hero.py; python3 orion.py; then convert the .jpg files to .webp. Needs numpy, pillow and scipy."""
import json, math, numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
import os
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','data')+'/'
P=json.load(open(R+'pointsky.json'))
ST=P['stars']; BYH={s[0]:s for s in ST}
rng=np.random.default_rng(7)
d2r=math.pi/180

def bv_rgb(bv):
    bv=max(-0.4,min(2.0,bv))
    # simple blackbody-ish ramp
    t=(bv+0.4)/2.4
    stops=[(0,(155,180,255)),(0.18,(200,215,255)),(0.32,(248,247,255)),(0.45,(255,244,232)),(0.6,(255,224,188)),(0.8,(255,196,140)),(1,(255,165,110))]
    for (a,ca),(b,cb) in zip(stops,stops[1:]):
        if t<=b:
            f=(t-a)/(b-a); return np.array([ca[i]+(cb[i]-ca[i])*f for i in range(3)])/255
    return np.array(stops[-1][1])/255

def gal_b(ra,dec):
    # galactic latitude (J2000)
    ra,dec=ra*d2r,dec*d2r
    ragp,decgp=192.85948*d2r,27.12825*d2r
    s=math.sin(dec)*math.sin(decgp)+math.cos(dec)*math.cos(decgp)*math.cos(ra-ragp)
    return math.asin(max(-1,min(1,s)))/d2r

def fbm(h,w,seed=1):
    r=np.random.default_rng(seed); out=np.zeros((h,w))
    for i,s in enumerate([2,4,8,16,32]):
        n=r.random((h//s+2,w//s+2)); n=np.array(Image.fromarray((n*255).astype(np.uint8)).resize((w,h),Image.BICUBIC))/255
        out+=n/(1.6**i)
    return out/out.max()

def render(W,H,proj,out,mag_lim=6.8,scale=1.0,nebula=None,horizon=False,bg=(4,7,16),mw=0.0,extra_faint=4000,grad_top=None):
    img=np.zeros((H,W,3)); img[:]=np.array(bg)/255
    # sky gradient / atmosphere
    yy=np.linspace(0,1,H)[:,None]
    if horizon:
        g=np.clip((yy-0.55)/0.45,0,1)**2.2
        img+= g[...,None]*np.array([0.05,0.10,0.22])
    if grad_top is not None:
        img+= (1-yy)[...,None]*np.array(grad_top)
    # milky way density map
    if mw>0:
        B=np.zeros((H//8+1,W//8+1))
        for j in range(B.shape[0]):
            for i in range(B.shape[1]):
                p=proj.inv(i*8,j*8)
                B[j,i]=99 if p is None else gal_b(*p)
        B=np.array(Image.fromarray(B.astype(np.float32)).resize((W,H),Image.BILINEAR))
        n1=fbm(H,W,3); n2=fbm(H,W,11)
        dens=np.exp(-(B/10)**2)*(0.25+0.75*n1**2)*np.clip(1.25-1.1*n2**3,0,1)
        img+= dens[...,None]*np.array([0.075,0.07,0.085])*mw
    else: dens=np.zeros((H,W))
    # nebula
    if nebula:
        for (ra,dec,rad,col,amp) in nebula:
            xy=proj.fwd(ra,dec)
            if xy is None: continue
            x,y=xy; Y,X=np.ogrid[:H,:W]
            r2=((X-x)**2+(Y-y)**2)/(rad*rad)
            n=fbm(H,W,int(ra*10)%97+5)
            img+= (np.exp(-r2)*(0.6+0.6*n))[...,None]*np.array(col)*amp
    # stars layer (point flux then blur at two scales)
    L=np.zeros((H,W,3)); BIG=[]
    for hip,ra,dec,m,bv in ST:
        if m>mag_lim: continue
        xy=proj.fwd(ra,dec)
        if xy is None: continue
        x,y=xy
        if not(0<=x<W and 0<=y<H): continue
        f=10**(-0.4*(m-1.5))*scale
        c=bv_rgb(bv if bv is not None else 0.6)
        L[int(y),int(x)]+=c*f
        if m<4.2: BIG.append((x,y,m,c))
    # faint background stars, denser in the milky way
    if extra_faint:
        n=extra_faint
        xs=rng.integers(0,W,n*3); ys=rng.integers(0,H,n*3)
        keep=rng.random(n*3)< (0.25+0.75*dens[ys,xs])
        xs,ys=xs[keep][:n],ys[keep][:n]
        mags=rng.uniform(5.9,9.0,len(xs))
        for x,y,m in zip(xs,ys,mags):
            L[y,x]+=bv_rgb(rng.uniform(0,1.2))*10**(-0.4*(m-1.5))*scale
    core=np.stack([gaussian_filter(L[...,k],0.75*scale**.5) for k in range(3)],-1)*70
    halo=np.stack([gaussian_filter(L[...,k],2.6*scale**.5) for k in range(3)],-1)*9
    halo2=np.stack([gaussian_filter(L[...,k],10*scale**.5) for k in range(3)],-1)*1.2
    img=img+np.tanh(core)*1.0+np.tanh(halo)*0.6+np.tanh(halo2)*0.35
    for x,y,m,c in BIG:
        k=(4.2-m)/5.7; sg=(0.9+3.2*k**1.3)*scale; r=int(sg*14)+2
        x0,x1,y0,y1=max(0,int(x)-r),min(W,int(x)+r),max(0,int(y)-r),min(H,int(y)+r)
        Y,X=np.mgrid[y0:y1,x0:x1]; d2=(X-x)**2+(Y-y)**2
        core=np.exp(-d2/(2*sg*sg))*(0.5+0.9*k)
        glow=np.exp(-np.sqrt(d2)/(sg*3.2))*0.16*k**1.4
        img[y0:y1,x0:x1]+= (core*(0.55+0.45*c[None,None,:].mean())+0)[...,None]*(0.35+0.65*c) + glow[...,None]*c
    img=np.clip(img,0,1)**(1/1.05)
    Image.fromarray((img*255).astype(np.uint8)).save(out,quality=88)

class Gnomonic:
    def __init__(s,ra0,dec0,fov,W,H,rot=0):
        s.ra0,s.dec0=ra0*d2r,dec0*d2r; s.W,s.H=W,H; s.k=(W/2)/math.tan(fov/2*d2r); s.rot=rot*d2r
    def fwd(s,ra,dec):
        ra,dec=ra*d2r,dec*d2r
        c=math.sin(s.dec0)*math.sin(dec)+math.cos(s.dec0)*math.cos(dec)*math.cos(ra-s.ra0)
        if c<=0.05: return None
        x=math.cos(dec)*math.sin(ra-s.ra0)/c
        y=(math.cos(s.dec0)*math.sin(dec)-math.sin(s.dec0)*math.cos(dec)*math.cos(ra-s.ra0))/c
        xr=x*math.cos(s.rot)-y*math.sin(s.rot); yr=x*math.sin(s.rot)+y*math.cos(s.rot)
        return (s.W/2-xr*s.k, s.H/2-yr*s.k)   # east to the left, north up
    def inv(s,px,py):
        xr=(s.W/2-px)/s.k; yr=(s.H/2-py)/s.k
        x=xr*math.cos(-s.rot)-yr*math.sin(-s.rot); y=xr*math.sin(-s.rot)+yr*math.cos(-s.rot)
        rho=math.hypot(x,y); c=math.atan(rho)
        if rho==0: return (s.ra0/d2r,s.dec0/d2r)
        dec=math.asin(math.cos(c)*math.sin(s.dec0)+y*math.sin(c)*math.cos(s.dec0)/rho)
        ra=s.ra0+math.atan2(x*math.sin(c),rho*math.cos(s.dec0)*math.cos(c)-y*math.sin(s.dec0)*math.sin(c))
        return (ra/d2r%360,dec/d2r)

# Alt-az dome (stereographic, zenith centre) for Riyadh
LAT,LON=24.71,46.68
def lst_deg(y,mo,d,hh,mi,tz=3):
    import datetime
    t=datetime.datetime(y,mo,d,hh,mi)-datetime.timedelta(hours=tz)
    jd=(t-datetime.datetime(2000,1,1,12)).total_seconds()/86400
    return (280.46061837+360.98564736629*jd+LON)%360
class Dome:
    def __init__(s,lst,R,W,H):
        s.lst=lst; s.R=R; s.W=W; s.H=H
    def altaz(s,ra,dec):
        h=(s.lst-ra)*d2r; dec*=d2r; la=LAT*d2r
        alt=math.asin(math.sin(dec)*math.sin(la)+math.cos(dec)*math.cos(la)*math.cos(h))
        az=math.atan2(-math.sin(h)*math.cos(dec), math.cos(la)*math.sin(dec)-math.sin(la)*math.cos(dec)*math.cos(h))
        return alt,az
    def fwd(s,ra,dec):
        alt,az=s.altaz(ra,dec)
        if alt< -0.02: return None
        r=s.R*math.tan((math.pi/2-alt)/2)/math.tan(math.pi/4)
        # north up, east left (looking up)
        return (s.W/2 - r*math.sin(az), s.H/2 - r*math.cos(az))
    def inv(s,px,py):
        dx=(s.W/2-px); dy=(s.H/2-py); r=math.hypot(dx,dy)/s.R
        if r>1.02: return None
        z=2*math.atan(r*math.tan(math.pi/4)); alt=math.pi/2-z; az=math.atan2(dx,dy)
        la=LAT*d2r
        dec=math.asin(math.sin(alt)*math.sin(la)+math.cos(alt)*math.cos(la)*math.cos(az))
        h=math.atan2(-math.sin(az)*math.cos(alt), math.cos(la)*math.sin(alt)-math.sin(la)*math.cos(alt)*math.cos(az))
        return ((s.lst-h/d2r)%360, dec/d2r)
