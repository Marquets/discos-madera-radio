/*! Huerto del Mar · pixel art animado (Discos Madera)
 *  Todo se dibuja con código: sin imágenes ni dependencias.
 *
 *  Uso:
 *    <script src="huerto-del-mar.js" defer></script>
 *    <huerto-del-mar></huerto-del-mar>
 *
 *  Atributos:
 *    mode="realtime"  (por defecto) sigue la hora de Madrid; mode="cycle" hace el bucle de ~3 min
 *    speed="2"        velocidad; en mode="realtime", más de 1 corre el reloj y 1 vuelve a la hora real
 *    tz="Europe/Madrid" zona horaria
 *    wheel-zoom       permite acercar con la rueda del ratón (por defecto, doble clic y pellizco)
 *    no-controls      oculta los botones de pausa y velocidad (×1 ×2 ×4)
 *
 *  Métodos (document.querySelector('huerto-del-mar')...):
 *    goHuerto()  showAll()  zoomIn()  zoomOut()  pause()  resume()  setSpeed(1|2|4)
 *    setHour(23.5) / setHour(null)  hour()
 */
(()=>{
function createScene(cv,opts){

/* ======================================================= base */
const W=960,H=536,SKY=44,CYCLE=200,K=.585;
function mk(w=W,h=H){const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.imageSmoothingEnabled=false;return[c,x]}
const dctx=cv.getContext('2d');dctx.imageSmoothingEnabled=false;
const[LC,g]=mk(),[MC,mx]=mk(),[FC,f2]=mk();
let X=g;const rnd=Math.round;
let BB=null,MASK=false,WALLID=0;const WKEY=new Map();
function bb(x0,y0,x1,y1){if(x0<BB[0])BB[0]=x0;if(y0<BB[1])BB[1]=y0;if(x1>BB[2])BB[2]=x1;if(y1>BB[3])BB[3]=y1}
function fr(x,y,w,h,c){if(BB)bb(x,y,x+w,y+h);X.fillStyle=MASK?'#000':c;X.fillRect(rnd(x),rnd(y),rnd(w),rnd(h))}
function px(x,y,c){if(BB)bb(x,y,x+1,y+1);X.fillStyle=MASK?(c&&c.m?c.m:'#000'):c;X.fillRect(rnd(x),rnd(y),1,1)}
function hash(n){n=Math.imul(n|0,374761393)+668265263|0;n=Math.imul(n^(n>>>13),1274126177);return((n^(n>>>16))>>>0)/4294967296}
function rng(s){return()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const lerp=(a,b,f)=>a+(b-a)*f,clamp=(v,a,b)=>v<a?a:v>b?b:v;
const sstep=(a,b,v)=>{v=clamp((v-a)/(b-a),0,1);return v*v*(3-2*v)};
const pick=(a,r)=>a[Math.floor(r()*a.length)];
function poly(pts,c){let y0=1e9,y1=-1e9;for(const p of pts){y0=Math.min(y0,p[1]);y1=Math.max(y1,p[1])}if(BB){let a=1e9,b=-1e9;for(const p of pts){a=Math.min(a,p[0]);b=Math.max(b,p[0])}bb(a,y0,b+1,y1+1)}X.fillStyle=MASK?'#000':c;
  for(let y=Math.floor(y0);y<=Math.ceil(y1);y++){const yc=y+.5,xs=[];
    for(let i=0;i<pts.length;i++){const a=pts[i],b=pts[(i+1)%pts.length];if((a[1]<=yc&&b[1]>yc)||(b[1]<=yc&&a[1]>yc))xs.push(a[0]+(yc-a[1])/(b[1]-a[1])*(b[0]-a[0]))}
    xs.sort((a,b)=>a-b);for(let i=0;i+1<xs.length;i+=2){const xa=rnd(xs[i]),xb=rnd(xs[i+1]);if(xb>xa)X.fillRect(xa,y,xb-xa,1)}}}
function inPoly(x,y,pts){let c=false;for(let i=0,j=pts.length-1;i<pts.length;j=i++){const a=pts[i],b=pts[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])c=!c}return c}
function ell(cx,cy,rx,ry,c){if(BB)bb(cx-rx-1,cy-ry-1,cx+rx+2,cy+ry+2);X.fillStyle=MASK?'#000':c;for(let dy=-ry;dy<=ry;dy++){const hw=ry?rnd(rx*Math.sqrt(Math.max(0,1-(dy/(ry+.5))**2))):rx;X.fillRect(rnd(cx-hw),rnd(cy+dy),hw*2+1,1)}}
function seg(a,b,w,c){const dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1,nx=-dy/l*w/2,ny=dx/l*w/2;poly([[a[0]+nx,a[1]+ny],[b[0]+nx,b[1]+ny],[b[0]-nx,b[1]-ny],[a[0]-nx,a[1]-ny]],c)}
function line(a,b,c){const n=Math.max(Math.abs(b[0]-a[0]),Math.abs(b[1]-a[1]))|0;for(let i=0;i<=n;i++){const f=n?i/n:0;px(lerp(a[0],b[0],f),lerp(a[1],b[1],f),c)}}
function hex(c){return[parseInt(c.slice(1,3),16),parseInt(c.slice(3,5),16),parseInt(c.slice(5,7),16)]}
function shade(c,a){const[r,gg,b]=hex(c);const f=v=>clamp(rnd(v+a),0,255).toString(16).padStart(2,'0');return'#'+f(r)+f(gg)+f(b)}
function pat(w,h,fn,seed=1){const[c,x]=mk(w,h);const r=rng(seed*977+w*31+h);for(let j=0;j<h;j++)for(let i=0;i<w;i++){const col=fn(i,j,r);if(col){x.fillStyle=col;x.fillRect(i,j,1,1)}}return g.createPattern(c,'repeat')}
const M=(x,y)=>[x*K,SKY+y*K],MS=v=>v*K,Mp=a=>a.map(p=>M(p[0],p[1]));

/* ======================================================= palette & textures */
const SK=['#f1c9a6','#e2b08a','#c98e66','#a86f4c','#7a4e34'];
const HAIR=['#2a1d17','#4a3021','#7a5232','#1c1c1c','#b9ad9c','#c98a4a','#3a2a22','#8a3a24'];
const SHIRT=['#ebe7dd','#2a2a2a','#9ec0e0','#c94a3a','#3f8f4f','#e0b040','#d88aa8','#6a7fb8','#f0a060','#8a6aa8','#e9dcc0','#4a6a4a','#f4f4f0','#b23a48','#5a8ab0','#d4c07a'];
const PANT=['#2e3a55','#3a3a3a','#6a7f9f','#5a4a3a','#8a8070','#2a2522','#4b4a33','#c8bca0'];
const CARC=['#e9e9e9','#dcdee2','#2a2b2f','#1b1c20','#c2c5ca','#8a8e96','#b3262a','#2b4b7a','#e4e0d2','#4a4f57','#7a1e22','#a9b2bc'];
const P={
 grass:pat(16,16,(i,j,r)=>{const v=r();return v<.07?'#a7b36a':v<.2?'#7f9446':v<.55?'#8b9c4f':v<.8?'#94a356':(r()<.5?'#9a9a5c':'#86964a')},1),
 lawn:pat(16,16,(i,j,r)=>{const v=r();return v<.1?'#9bb064':v<.4?'#7c9a48':v<.75?'#86a24e':'#718f42'},2),
 dry:pat(16,16,(i,j,r)=>{const v=r();return v<.15?'#c2b67e':v<.5?'#b3a872':v<.8?'#a99f68':'#9c9a5e'},3),
 garden:pat(16,16,(i,j,r)=>{const v=r();return v<.12?'#86a452':v<.5?'#6f8f43':v<.8?'#7b9a4a':'#66863e'},4),
 asph:pat(16,16,(i,j,r)=>{const v=r();return v<.08?'#45484e':v<.14?'#5e6168':v<.18?'#666a70':'#52555b'},5),
 walk:pat(8,8,(i,j,r)=>i===0||j===0?'#bdb5aa':r()<.12?'#d4cdc3':'#ccc4b9',6),
 brick:pat(8,4,(i,j)=>{const off=j<2?0:4;if(j===1||j===3)return'#bf8573';return((i+off)%8===0)?'#c48a77':(i%3===1?'#d9a08b':'#d39885')},7),
 tile:pat(8,8,(i,j,r)=>i===0||j===0?'#c39484':r()<.15?'#d9ab9a':'#d2a090',8),
 gravel:pat(8,8,(i,j,r)=>pick(['#d6c6a2','#d6c6a2','#cbb995','#e2d4b2','#bfae8a'],r),9),
 soil:pat(6,6,(i,j,r)=>pick(['#6b5238','#5e4730','#77603f','#634b33'],r),10),
 gabion:pat(10,8,(i,j,r)=>(i%5===0||j%4===0)?'#6d6a66':pick(['#ebe5d9','#d6ccba','#c2b59f','#a69a86','#dcc8b0','#e8d8c0'],r),11),
 mesh:pat(4,4,(i,j)=>((i+j)%4===0||(i-j+8)%4===0)?'rgba(210,214,218,.5)':null,12),
 roofG:pat(8,8,(i,j,r)=>pick(['#8e9197','#8a8d93','#94979c','#878a90'],r),13),
 roofL:pat(8,8,(i,j,r)=>pick(['#c9cccf','#c3c6ca','#cfd2d4','#bfc2c6'],r),14),
 terr:pat(8,8,(i,j,r)=>pick(['#b9997a','#b0906f','#c0a080'],r),15),
 wood:pat(6,3,(i,j)=>j===2?'#7a5a3a':(i===5?'#8f6c46':'#9e7a50'),16),
 planting:pat(8,8,(i,j,r)=>{const v=r();return v<.25?'#6a5638':v<.55?'#4f6e33':v<.8?'#5d7c39':'#7a8f45'},17),
 padel:pat(4,4,(i,j,r)=>r()<.3?'#4c8a5c':'#468257',18)
};

/* ======================================================= geometry */
const cy=x=>340.6+.121*x;               // Canet centreline
const cn=(x,o)=>[x,cy(x)+o];
const CA=Math.atan(.121);
const A=[216.4,20],D=[.8249,.5653],N=[-.5653,.8249];
const dg=(s,o)=>[A[0]+D[0]*s+N[0]*o,A[1]+D[1]*s+N[1]*o];
const DA=Math.atan2(D[1],D[0]);
const vx=y=>826.4-.1*y;                  // vertical street
function onRoad(x,y){if(Math.abs(y-cy(x))<22)return 1;const rx=x-A[0],ry=y-A[1],s=rx*D[0]+ry*D[1],o=rx*N[0]+ry*N[1];if(s>-40&&s<720&&Math.abs(o)<22)return 1;
  if(y<cy(x)&&Math.abs(x-vx(y))<15)return 1;if(y>cy(x)&&Math.abs(x-430)<20)return 1;return 0}

/* ======================================================= registries */
const WINS=[],LAMPS=[];

/* ======================================================= walls & buildings */
const BRK=['#b8593d','#ad5238','#c06244','#a94f36','#b45a40'];
function wallPix(o,u,v,len,h,nx,r){ // u along edge, v height from ground (0 bottom)
  const lit=o.lit;let c,win=null;const fh=7,f=Math.floor((v-1)/fh),lv=(v-1)%fh;
  if(v>=h-1)return shade(o.wall==='brick'?'#cdbca8':o.cap||'#d8d0c4',lit);
  if(o.wall==='brick'){
    const course=v>>1,off=(course&1)*2;c=((u+off)%5===0||v%2===0&&hash(u*3+v)<.15)?'#97462f':BRK[(hash((u+off)/5*7|0+course*131)*5)|0];
    if(v<3)c='#7d6a5c';
    const col=Math.floor((u-2)/8),lu=((u-2)%8+8)%8;
    if(f>=1&&v<h-3){const mir=o.mir&&col%3===1;
      if(mir&&lu>=0&&lu<=6&&lv>=1&&lv<=6){c=(lu===0||lu===6||lv===6||lv===1)?'#f1eee8':(lu%2?'#9fbccb':'#e8e6e0');}
      else if(!mir&&lu>=2&&lu<=5&&lv>=2&&lv<=5){const sh=hash(col*31+f*7+o.seed)<.35;c=lv===5?'#e4ddd2':lv===2?'#f2eee8':sh&&lv>=3?'#d9cfbd':(lv===4?'#a9c6d4':'#7f9fb0');if(lv===3||lv===4)win=col;
        if(o.reg&&lu===2&&lv===3)regWin(u,v,o,col,f)}}
    if(f===0&&lu>=3&&lu<=5&&lv<=5&&col%4===1&&v>=1)c='#5a3f2e';
  }else{
    const base=o.wall==='white'?'#efebe2':o.wall==='beige'?'#ddd0b6':o.wall==='grey'?'#b9b6b0':'#e8dcc2';c=hash(u*7+v*13+o.seed)<.12?shade(base,-6):base;
    if(v<2)c=shade(base,-30);
    const sp=o.wall==='beige'?6:9,col=Math.floor(u/sp),lu=u%sp;
    if(o.bands){if(lv>=2&&lv<=5&&v<h-2&&lu<sp-1){c=lv===5?'#c9c2b4':'#4a5866';if(lv===4&&lu%2)c='#5d6d7c';if(lv===3||lv===4)win=col;if(o.reg&&lu===1&&lv===3)regWin(u,v,o,col,f)}}
    else if(lu>=3&&lu<=6&&lv>=2&&lv<=5&&v<h-2&&u>2&&u<len-3){const sh=o.shut||'#4d6b4f';c=(lu===3||lu===6)?sh:lv===5?'#f6f2ea':'#3d4a55';if((lv===3||lv===4)&&(lu===4||lu===5))win=col;if(o.reg&&lu===4&&lv===3)regWin(u,v,o,col,f)}
    if(o.door&&f===0&&Math.abs(u-len/2)<2&&lv<=5)c='#6b4a33';
  }
  if(MASK){if(win===null)return'#000';const idx=WKEY.get(o.id+'_'+win+'_'+f);if(idx===undefined)return'#000';const n=idx+1;return{m:`rgb(${n>>8},${n&255},7)`}}
  return shade(c,lit)}
function regWin(u,v,o,col,f){if(MASK)return;const key=o.id+'_'+col+'_'+f;if(WKEY.has(key))return;WKEY.set(key,WINS.length);WINS.push({u,v,o,col,f})}
function extrude(fp,h,o){const r=rng(o.seed||7);let cx=0,cyy=0;fp.forEach(p=>{cx+=p[0];cyy+=p[1]});cx/=fp.length;cyy/=fp.length;
  const walls=[];
  for(let i=0;i<fp.length;i++){const a=fp[i],b=fp[(i+1)%fp.length];let nx=b[1]-a[1],ny=-(b[0]-a[0]);const l=Math.hypot(nx,ny);nx/=l;ny/=l;
    const mxp=(a[0]+b[0])/2-cx,myp=(a[1]+b[1])/2-cyy;if(nx*mxp+ny*myp<0){nx=-nx;ny=-ny}
    if(ny<.08||Math.abs(b[0]-a[0])<1)continue;walls.push([a,b,nx,ny])}
  const out=[];
  for(const[a,b,nx]of walls){const x0=Math.min(a[0],b[0]),x1=Math.max(a[0],b[0]),len=Math.hypot(b[0]-a[0],b[1]-a[1]);const lit=rnd(-nx*22-4);
    const oo={...o,lit,reg:!MASK,id:WALLID++};
    for(let xx=Math.floor(x0);xx<Math.ceil(x1);xx++){const t=(xx+.5-a[0])/(b[0]-a[0]);if(t<0||t>1)continue;const gy=a[1]+(b[1]-a[1])*t;const u=Math.round(t*len);
      for(let yy=Math.round(gy-h);yy<Math.round(gy);yy++){const v=Math.round(gy)-yy;const c=wallPix(oo,u,v,len,h,nx,r);if(c)px(xx,yy,c)}
      const wl=MASK?[]:WINS.filter(w=>w.o===oo&&w.u===u);for(const w of wl){w.rev=b[0]<a[0];w.x=xx;w.y=Math.round(gy)-w.v-1;w.w=o.wall==='brick'?4:o.bands?(o.wall==='beige'?5:8):4;w.h=o.wall==='brick'?2:2;w.th=.2+hash(w.col*13+w.f*7+o.seed)*1.15;w.off=.55+hash(w.col+w.f*3+o.seed*5)*.4;w.cool=hash(w.col*5+w.f+o.seed)<.14;w.dawn=hash(w.col*9+w.f*2+o.seed)<.1;if(w.rev)w.x=xx-w.w+1;w.o=null}}}
  // roof
  const rp=fp.map(p=>[p[0],p[1]-h]);
  if(o.roof==='hip'){const xs=rp.map(p=>p[0]),ys=rp.map(p=>p[1]);hipRoof(Math.min(...xs)-1,Math.min(...ys)-2,Math.max(...xs)-Math.min(...xs)+2,Math.max(...ys)-Math.min(...ys)+2,o)}
  else flatRoof(rp,o,r)}
function flatRoof(rp,o,r){poly(rp,o.rpat||P.roofG);
  for(let i=0;i<rp.length;i++){const a=rp[i],b=rp[(i+1)%rp.length];line(a,b,o.par||'#c4c6ca');line([a[0],a[1]+1],[b[0],b[1]+1],'rgba(0,0,0,.12)')}
  const xs=rp.map(p=>p[0]),ys=rp.map(p=>p[1]),x0=Math.min(...xs),y0=Math.min(...ys),x1=Math.max(...xs),y1=Math.max(...ys);
  const ins=(x,y,w,h)=>inPoly(x,y,rp)&&inPoly(x+w,y,rp)&&inPoly(x,y+h,rp)&&inPoly(x+w,y+h,rp);
  if(o.terr)for(const t of o.terr){const[a,b]=[M(t[0],t[1]),M(t[2],t[3])];poly([[a[0],a[1]-o.h],[b[0],a[1]-o.h],[b[0],b[1]-o.h],[a[0],b[1]-o.h]],t[4]==='w'?P.wood:P.terr)}
  if(o.solar){const[a,b]=[M(o.solar[0],o.solar[1]),M(o.solar[2],o.solar[3])];for(let y=a[1]-o.h+2;y+4<b[1]-o.h;y+=6)for(let x=a[0]+2;x+6<b[0];x+=8){if(!ins(x,y,6,4))continue;fr(x,y,7,5,'#26365a');fr(x,y,7,1,'#5d72a0');for(let k=1;k<7;k+=2)fr(x+k,y+1,1,4,'#33477a');px(x+1,y+1,'#8aa0cc');fr(x,y+5,7,1,'rgba(0,0,0,.25)')}}
  if(o.pool){const[a,b]=[M(o.pool[0],o.pool[1]),M(o.pool[2],o.pool[3])];fr(a[0],a[1]-o.h,b[0]-a[0],b[1]-a[1],'#e6e2d8');fr(a[0]+1,a[1]-o.h+1,b[0]-a[0]-2,b[1]-a[1]-2,'#5cc2d8');fr(a[0]+1,a[1]-o.h+1,b[0]-a[0]-2,1,'#a8e6f0')}
  const n=o.ac??Math.floor((x1-x0)*(y1-y0)/700);for(let k=0;k<n;k++){const ax=x0+3+r()*(x1-x0-8),ay=y0+3+r()*(y1-y0-8);if(!ins(ax,ay,5,4))continue;fr(ax,ay,5,4,'#e9e9e6');fr(ax+1,ay+1,3,2,'#b9bcc0');px(ax+2,ay+1,'#6a6e74');fr(ax,ay+4,5,1,'rgba(0,0,0,.28)');fr(ax+5,ay+1,1,3,'rgba(0,0,0,.2)')}
  if(o.box){const bx=x0+(x1-x0)*o.box[0],by=y0+(y1-y0)*o.box[1];if(ins(bx,by-4,10,10)){fr(bx,by-4,10,6,'#a9acb1');fr(bx,by+2,10,5,'#8b8e94');fr(bx+3,by+3,3,4,'#5a5d63');fr(bx+10,by-3,2,10,'rgba(0,0,0,.2)')}}
  if(o.ant){const ax=x0+(x1-x0)*.7,ay=y0+(y1-y0)*.3;fr(ax,ay-10,1,10,'#55585e');fr(ax-3,ay-8,7,1,'#55585e');fr(ax-2,ay-5,5,1,'#55585e')}
  if(o.laundry){const lx=x0+6,ly=y0+(y1-y0)*.55;line([lx,ly],[lx+18,ly],'#d9d9d9');[0,4,8,12].forEach((k,i)=>fr(lx+1+k,ly+1,2,3,['#e86a6a','#f2f2f2','#6aa0e8','#f0d060'][i]))}
}
function hipRoof(x,y,w,d,o){x=rnd(x);y=rnd(y);w=rnd(w);d=rnd(d);
  const cols=o.tiles||['#e2845f','#d36d4b','#bf5b3d','#a24733'];
  for(let j=0;j<d;j++)for(let i=0;i<w;i++){const dx=Math.min(i,w-1-i),dy=Math.min(j,d-1-j);let c,side=dx<dy;
    if(side)c=i<w/2?cols[0]:cols[3];else c=j<d/2?cols[1]:cols[2];
    if(side){if(i%3===2)c=shade(c,-16);else if(((j+(Math.floor(i/3)%2)*2)%4)===0)c=shade(c,-8)}
    else{if(j%3===2)c=shade(c,-16);else if(((i+(Math.floor(j/3)%2)*2)%4)===0)c=shade(c,-8)}
    if(Math.abs(dx-dy)<.6&&dx<Math.min(w,d)/2-1)c=shade(cols[0],22);
    if(j===d-1||i===0||i===w-1||j===0)c=shade(c,-28);
    px(x+i,y+j,c)}
  const m=Math.floor(Math.min(w,d)/2);if(w>d)fr(x+m,y+m,w-2*m,1,shade(cols[0],26));else if(d>w)fr(x+m,y+m,1,d-2*m,shade(cols[0],26));
  if(o.chim){const cx2=x+w*o.chim,cy2=y+d*.3;fr(cx2,cy2-3,4,6,'#a7563f');fr(cx2,cy2-4,4,1,'#cfc6bb');fr(cx2+1,cy2-3,2,1,'#3a2a22');fr(cx2+4,cy2-2,2,6,'rgba(0,0,0,.2)')}
  if(o.solar){const sx=x+w*.15,sy=y+d*.55;for(let i=0;i<3;i++)for(let j=0;j<2;j++){fr(sx+i*7,sy+j*5,6,4,'#26365a');px(sx+i*7+1,sy+j*5+1,'#7088c0')}}
}

/* ======================================================= trees */
const TREE={pine:['#1d3620','#2a4a2a','#386033','#4c7a3e','#679247'],broad:['#2a5129','#386a32','#4d823b','#6a9c48','#8fbb5a'],
 olive:['#56634a','#6d7c58','#86956a','#a2af80','#bcc597'],cyp:['#1c3622','#27472b','#345c35','#46733f','#5e8a4c'],acacia:['#456f30','#58873c','#70a048','#8fb958','#b0d06e'],plane:['#3a5f2c','#4c7636','#628f40','#7eaa4e','#a3c46a']};
function tree(x,y,type,s,seed){const r=rng(seed),cols=TREE[type];x=rnd(x);y=rnd(y);
  let rx=s,ry=Math.round(s*.82),hgt=Math.round(s*.85)+5;
  if(type==='cyp'){rx=Math.max(3,Math.round(s*.3));ry=s;hgt=s+3}
  if(type==='pine'){ry=Math.round(s*.7);hgt=Math.round(s*1.1)+6}
  const cx=x,cyy=y-hgt;
  if(hgt-ry>0){fr(cx-1,cyy+ry-2,2,hgt-ry+2,'#5a4030');px(cx,cyy+ry-2,'#7a5a40')}
  ell(cx,cyy,rx,ry,cols[0]);
  const n=type==='cyp'?ry*3:Math.round(rx*ry*.45);const cl=[];
  for(let i=0;i<n;i++){const a=r()*6.283,d=Math.sqrt(r())*.86;const ox=Math.cos(a)*d,oy=Math.sin(a)*d;cl.push([cx+ox*rx,cyy+oy*ry,-(ox*.8+oy*.95)+(r()-.5)*.45])}
  cl.sort((a,b)=>a[2]-b[2]);
  const cr=type==='cyp'?1:Math.max(1,Math.round(rx*.2));
  for(const[a,b,l]of cl){const c=l>.75?cols[4]:l>.3?cols[3]:l>-.15?cols[2]:l>-.6?cols[1]:cols[0];ell(a,b,cr,Math.max(1,cr-1),c)}
  for(let i=0;i<rx*1.5;i++){const a=3.5+r()*1.4,d=.3+r()*.55;px(cx+Math.cos(a)*d*rx,cyy+Math.sin(a)*d*ry,cols[4])}
  for(let i=0;i<rx;i++){const a=.2+r()*1.2,d=.6+r()*.35;px(cx+Math.cos(a)*d*rx,cyy+Math.sin(a)*d*ry,'#142616')}
}
function treeShadow(x,y,type,s){let rx=s,ry=Math.round(s*.82),hgt=Math.round(s*.85)+5;if(type==='cyp'){rx=Math.max(3,Math.round(s*.3));ry=s;hgt=s+3}if(type==='pine'){ry=Math.round(s*.7);hgt=Math.round(s*1.1)+6}
  ell(x+hgt*.75,y-hgt*.15,rx+(type==='cyp'?ry*.6:2)|0,Math.max(2,Math.round(ry*.6)),'#151524')}

/* ======================================================= layout */
const OBJ=[],OVER=[],SHADOWS=[];
function B(fpS,h,o){const fp=Mp(fpS);const ys=fp.map(p=>p[1]);o={...o,h,seed:o.seed||(fpS[0][0]*7+fpS[0][1]*3|0)};OBJ.push({k:Math.max(...ys),f:()=>extrude(fp,h,o)});
  SHADOWS.push(()=>{const st=Math.max(4,h);for(let i=0;i<=st;i++)poly(fp.map(p=>[p[0]+h*.85*i/st,p[1]-h*.22*i/st]),'#151524')})}
const R=(x0,y0,x1,y1)=>[[x0,y0],[x1,y0],[x1,y1],[x0,y1]];
function T(sx,sy,t,s,over){const[x,y]=M(sx,sy);const seed=sx*97+sy*13|0;(over?OVER:OBJ).push({k:y,f:()=>tree(x,y,t,s,seed)});SHADOWS.push(()=>treeShadow(x,y,t,s))}
// NW houses
B(R(0,0,240,135),22,{wall:'white',rpat:P.roofL,par:'#e2e2e0',solar:[60,4,165,62],terr:[[8,70,100,128,'w'],[170,80,236,130,'t']],ac:3,laundry:1});
B(R(300,42,480,140),14,{wall:'cream',rpat:P.terr,par:'#d9c0a6',terr:[[310,50,380,95,'w']],ac:2,ant:1});
B(R(360,145,478,232),14,{wall:'cream',roof:'hip',chim:.7,door:1});
B(R(350,232,470,330),12,{wall:'white',roof:'hip',chim:.25,shut:'#7a5236'});
B(R(35,175,185,330),16,{wall:'cream',rpat:pat(8,8,(i,j,r)=>pick(['#6d3b38','#663634','#74413e'],r),40),par:'#9a5a50',terr:[[45,185,110,240,'t'],[130,270,180,320,'w']],ac:2,box:[.6,.6],door:1});
B(R(185,250,270,330),10,{wall:'beige',rpat:P.terr,par:'#d6c2a6',ac:1});
B(R(120,138,250,172),8,{wall:'white',rpat:P.roofL,ac:1});
// NE
B([[800,0],[1075,0],[1075,238],[905,238],[800,178]],22,{wall:'beige',rpat:P.roofL,par:'#e6e6e4',pool:[915,10,960,60],ac:5,box:[.35,.65],bands:1});
B(R(1110,0,1262,95),30,{wall:'brick',mir:1,ac:3,ant:1});
B(R(1150,95,1322,292),36,{wall:'brick',mir:1,solar:[1182,104,1312,272],box:[.15,.85]});
B(R(1262,0,1330,88),12,{wall:'white',rpat:P.roofL,ac:1});
B(R(1195,296,1368,470),30,{wall:'brick',mir:1,ac:4,box:[.8,.2],laundry:1});
B(R(1412,232,1641,535),16,{wall:'beige',rpat:P.roofL,par:'#ecebe6',ac:8,box:[.3,.4],bands:1});
// south
B(R(20,628,138,785),12,{wall:'cream',roof:'hip',chim:.7,door:1});
B(R(125,628,305,841),18,{wall:'white',roof:'hip',tiles:['#7d8590','#6a727d','#5c636d','#4c525b'],solar:1,door:1});
B(R(305,640,342,760),14,{wall:'white',rpat:P.roofL,ac:1});
B(R(342,655,445,841),12,{wall:'beige',rpat:pat(8,8,(i,j,r)=>pick(['#d9c6a6','#d1bd9c','#e0cdae'],r),41),par:'#ead9bd',ac:2,laundry:1});
B(R(440,650,545,772),12,{wall:'cream',roof:'hip',chim:.3,door:1});
B(R(545,660,640,772),12,{wall:'white',roof:'hip',chim:.75,shut:'#7a5236',door:1});
B(R(790,655,860,841),12,{wall:'beige',rpat:P.terr,ac:1});
B(R(860,700,900,841),16,{wall:'white',rpat:P.roofL,ac:1,ant:1});
B(R(900,720,965,841),10,{wall:'cream',rpat:P.roofL,ac:1});
B(R(985,718,1095,841),12,{wall:'cream',roof:'hip',chim:.6,door:1});
B(R(1130,750,1210,841),10,{wall:'white',rpat:P.roofL,ac:1});
B(R(1205,705,1300,841),12,{wall:'white',roof:'hip',tiles:['#e09078','#cf7a62','#bb6a52','#a05844'],door:1});
B(R(1340,735,1500,841),12,{wall:'white',rpat:P.roofL,ac:2,laundry:1});
B(R(1500,740,1641,841),10,{wall:'beige',rpat:P.terr,ac:2});
// trees (base)
[[60,600,'broad',16],[650,650,'plane',17],[1230,730,'broad',15],[1290,670,'broad',13],[1100,700,'olive',10],[700,790,'broad',13],[1330,800,'cyp',14],[960,690,'olive',9],
 [1500,90,'plane',30],[1590,180,'broad',28],[1470,210,'broad',20],[1610,40,'plane',24],[1060,80,'broad',16],[1000,30,'broad',14],[1150,320,'cyp',16],[1380,40,'broad',12],
 [290,150,'olive',10],[260,60,'broad',12],[30,160,'cyp',14],[200,350,'cyp',14],[560,40,'plane',18],[1580,470,'broad',16]
].forEach(t=>T(...t,0));
// trees (over the walkers)
[[300,330,'pine',26],[392,318,'pine',28],[470,368,'pine',24],[330,425,'pine',27],[430,445,'pine',26],[360,505,'pine',24],[468,515,'pine',20],[262,498,'pine',19],[230,420,'broad',14],
 [910,268,'acacia',11],[1350,520,'broad',22],[1290,505,'plane',16],[1560,565,'plane',26],[1610,640,'broad',20],[150,560,'broad',11]
].forEach(t=>T(...t,1));

/* ======================================================= park (from the detailed capture) */
const Zf=(x,y)=>{const dx=x-368,dy=y-437;return[408.33+.3191*dx-.03656*dy,284.17+.0399*dx+.3290*dy]};
const Zp=a=>a.map(p=>Zf(p[0],p[1])),Zq=(x0,y0,x1,y1)=>Zp([[x0,y0],[x1,y0],[x1,y1],[x0,y1]]);
Object.assign(P,{
 sand:pat(8,8,(i,j,r)=>{const v=r();return v<.1?'#cdb99f':v<.2?'#e3d2ba':'#dac7ae'},20),
 shrub:pat(8,8,(i,j,r)=>{const v=r();return v<.3?'#2c4524':v<.6?'#3b5a2c':v<.85?'#4d7234':'#6a8f44'},21),
 redplant:pat(8,8,(i,j,r)=>{const v=r();return v<.3?'#8a5a3f':v<.55?'#9c6a48':v<.72?'#74483a':v<.88?'#6b7a3a':'#b88058'},22),
 lawn2:pat(8,8,(i,j,r)=>{const v=r();return v<.3?'#8f9a6c':v<.6?'#9aa576':v<.85?'#85916a':'#a8b083'},23),
 gravelH:pat(8,8,(i,j,r)=>pick(['#dcc9ae','#d4c0a4','#e3d2b8','#cdb89c','#d8c2a6'],r),24),
 slope:pat(8,8,(i,j,r)=>{const v=r();return v<.25?'#a99f68':v<.45?'#b9ad74':v<.7?'#4d7234':v<.85?'#3b5a2c':'#8a7a52'},25)});
function prism(fp,h,side,top,edge){let cx=0,cyy=0;fp.forEach(p=>{cx+=p[0];cyy+=p[1]});cx/=fp.length;cyy/=fp.length;
  for(let i=0;i<fp.length;i++){const a=fp[i],b=fp[(i+1)%fp.length];let nx=b[1]-a[1],ny=-(b[0]-a[0]);const mxp=(a[0]+b[0])/2-cx,myp=(a[1]+b[1])/2-cyy;if(nx*mxp+ny*myp<0){nx=-nx;ny=-ny}
    if(ny<=0||Math.abs(b[0]-a[0])<.5)continue;poly([a,b,[b[0],b[1]-h],[a[0],a[1]-h]],side)}
  const tp=fp.map(p=>[p[0],p[1]-h]);poly(tp,top);if(edge)for(let i=0;i<tp.length;i++)line(tp[i],tp[(i+1)%tp.length],edge)}
function vplane(a,b,h,fill){poly([a,b,[b[0],b[1]-h],[a[0],a[1]-h]],fill)}
function posts(a,b,h,step,c){const n=Math.max(1,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/step));for(let i=0;i<=n;i++){const x=lerp(a[0],b[0],i/n),y=lerp(a[1],b[1],i/n);fr(x,y-h,1,h,c)}}
function TZ(zx,zy,t,s,over){const[x,y]=Zf(zx,zy);const seed=zx*91+zy*17|0;(over?OVER:OBJ).push({k:y,f:()=>tree(x,y,t,s,seed)});SHADOWS.push(()=>treeShadow(x,y,t,s))}
const HUZ=[[52,352],[336,356],[338,646],[46,650]];
const BEDS=[[85,398,265,422],[87,443,265,467],[87,487,267,511],[88,532,266,557]];
const WEDGE=[[418,345],[470,358],[560,393],[650,424],[724,446],[706,462],[640,471],[560,468],[480,459],[426,453],[410,420]];
const REDP=[[408,452],[480,459],[560,468],[640,471],[704,462],[672,490],[624,514],[562,544],[500,573],[440,588],[410,590]];
const PLAZA=[[338,515],[412,515],[420,590],[500,578],[640,515],[705,515],[770,560],[822,606],[828,648],[336,650]];
const MOUND=[[832,505],[880,484],[952,490],[1010,526],[1030,580],[1016,630],[962,642],[830,642]];
const PITS=[[45,25],[130,78],[250,128],[30,100],[455,262],[550,300],[672,348],[722,398],[880,465]];
const PATHZ=[[160,55],[78,135],[76,200],[98,243],[200,252],[300,258],[360,278],[390,315],[396,400],[398,480],[402,560],[404,628]];
// trees of the park
[[45,25,'olive',6],[130,78,'olive',6],[250,128,'olive',6],[30,100,'olive',5],[360,125,'plane',15],[900,545,'broad',8],[40,322,'cyp',13],[346,300,'cyp',12],[300,40,'olive',7]].forEach(t=>TZ(...t,0));
[[455,262,'acacia',6],[550,300,'acacia',6],[672,348,'acacia',6],[722,398,'acacia',6],[880,465,'acacia',6]].forEach(t=>TZ(...t,1));
const FONT={D:['11110','10001','10001','10001','10001','10001','11110'],I:['010','000','110','010','010','010','111'],S:['01111','10000','10000','01110','00001','00001','11110'],
 C:['01111','10000','10000','10000','10000','10000','01111'],O:['01110','10001','10001','10001','10001','10001','01110'],M:['10001','11011','10101','10101','10001','10001','10001'],
 A:['01110','10001','10001','11111','10001','10001','10001'],E:['11111','10000','10000','11110','10000','10000','11111'],R:['11110','10001','10001','11110','10100','10010','10001']};
const txtW=s=>[...s].reduce((w,ch)=>w+FONT[ch][0].length+1,-1);
function txt(s,x,y,c){let cx=x;for(const ch of s){const f=FONT[ch];for(let j=0;j<7;j++)for(let i=0;i<f[j].length;i++)if(f[j][i]==='1')px(cx+i,y+j,c);cx+=f[0].length+1}}
const STGZ=[[62,342],[302,346],[302,372],[62,368]],STH=6,STK=Zf(302,372)[1];
const stTop=(zx)=>{const p=Zf(zx,357);return[rnd(p[0]),rnd(p[1])-STH]};
// railing at the top of the slope
OBJ.push({k:Zf(48,268)[1],f:()=>{const a=Zf(48,268),b=Zf(342,272);posts(a,b,7,1.5,'#34353c');line([a[0],a[1]-7],[b[0],b[1]-7],'#4a4b52');line([a[0],a[1]-1],[b[0],b[1]-1],'#2a2b30')}});
// chain fence behind the stage + cardboard sign
OBJ.push({k:Zf(52,341)[1]+1,f:()=>{const a=Zf(52,341),b=Zf(338,345);vplane(a,b,24,P.mesh);line([a[0],a[1]-24],[b[0],b[1]-24],'#c9ccd0');posts(a,b,26,14,'#8c9096');
  const c=Zf(185,343),sw=46,sh=20,sx=rnd(c[0]-sw/2),sy=rnd(c[1]-36);line([sx+2,sy],[sx+6,sy+sh+6],'#d0d0d0');line([sx+sw-3,sy],[sx+sw-7,sy+sh+6],'#d0d0d0');
  fr(sx+1,sy+1,sw,sh,'rgba(0,0,0,.25)');fr(sx,sy,sw,sh,'#c8a074');for(let i=0;i<sw;i+=3)fr(sx+i,sy,1,sh,'rgba(150,110,70,.18)');fr(sx,sy,sw,1,'#dcb98c');fr(sx,sy+sh-1,sw,1,'#a88458');
  [[sx+3,sy+3],[sx+sw-4,sy+3],[sx+3,sy+sh-4],[sx+sw-4,sy+sh-4]].forEach(([q,w],i)=>{px(q,w,'#e0792c');px(q+(i%2?1:-1),w-1,'#e0792c');px(q+(i%2?-1:1),w+1,'#e0792c')});
  txt('DISCOS',sx+(sw-txtW('DISCOS')>>1),sy+2,'#1d1610');txt('MADERA',sx+(sw-txtW('MADERA')>>1),sy+11,'#1d1610');
  [[sx+1,sy+2,'#ff6fb0'],[sx+sw-2,sy+3,'#7ad0ff'],[sx+2,sy+sh-3,'#ff6fb0'],[sx+sw-2,sy+sh-4,'#ffd24a']].forEach(q=>fr(q[0]-1,q[1],3,1,q[2]))}});
// gabion stage
OBJ.push({k:Zf(302,372)[1],f:()=>{prism(Zp(STGZ),STH,P.gabion,'#bdb19b','#d6ccb8');const sh=p=>[p[0],p[1]-STH];
  poly(Zp([[92,347],[176,349],[176,367],[92,365]]).map(sh),'#8d7d63');poly(Zp([[200,350],[262,352],[262,366],[200,364]]).map(sh),'#a08a66');
  const q=Zp([[92,365],[176,367]]).map(sh);line(q[0],q[1],'#6e604c')}});
// huerto furniture that stands up
OBJ.push({k:Zf(110,660)[1],f:()=>{prism(Zq(50,596,110,660),12,P.wood,'#4a3e36','#6a5a4e');const d=Zf(80,660);fr(d[0]-2,d[1]-8,4,8,'#3a2a1e');
  prism(Zq(115,596,180,627),7,'#2e3a40','#3e4c54','#58666e');prism(Zq(188,600,215,618),4,'#6e5034','#9a7a50');prism(Zq(222,598,250,620),3,'#4e5e6e','#7a8a9a')}});
OBJ.push({k:Zf(326,566)[1],f:()=>{prism(Zq(300,536,326,566),9,'#d8d2c6','#f0ece4');const tp=Zq(300,536,326,566).map(p=>[p[0],p[1]-9]);
  for(let i=0;i<4;i++)for(let j=0;j<3;j++){const p=Zf(304+i*6,541+j*9);fr(p[0],p[1]-9,2,2,'#2a2a2a');px(p[0],p[1]-10,'#f0c432');px(p[0]+1,p[1]-10,'#ffd84a')}}});
OBJ.push({k:Zf(326,620)[1],f:()=>{prism(Zq(302,604,326,618),4,'#bcb8ae','#f4f2ec');for(let i=0;i<4;i++){const p=Zf(306+i*5,608);px(p[0],p[1]-5,'#ffffff');px(p[0],p[1]-4,'#e0e0e0')}const w=Zf(322,606);fr(w[0],w[1]-7,2,3,'#9fd0ef')}});
function huertoFence(){const a=Zf(52,352),b=Zf(46,650),c=Zf(338,646),d=Zf(336,356),gA=Zf(337,568),gB=Zf(337,600);
  // west & south mesh, east low gabion wall + mesh with the gate gap
  vplane(b,c,9,P.mesh);posts(b,c,10,12,'#8c9096');line([b[0],b[1]-9],[c[0],c[1]-9],'#c9ccd0');
  posts(a,b,9,10,'#8c9096');line([a[0],a[1]-9],[b[0],b[1]-9],'#c9ccd0');
  for(const[p,q]of[[d,gA],[gB,c]]){posts(p,q,4,1,'#d6ccba');posts(p,q,10,12,'#8c9096');line([p[0],p[1]-10],[q[0],q[1]-10],'#c9ccd0');line([p[0],p[1]-4],[q[0],q[1]-4],'#efe8da')}
  const l1=Zf(318,564),l2=Zf(318,604);vplane(gA,l1,10,P.mesh);line(gA,[gA[0],gA[1]-10],'#b9bdc2');vplane(gB,l2,10,P.mesh);line(gB,[gB[0],gB[1]-10],'#b9bdc2');
  const bin=Zf(350,612);fr(bin[0],bin[1]-6,4,6,'#2f5a3a');fr(bin[0],bin[1]-6,4,1,'#4a7a52')}
function parkGround(){
  poly([[289.6,108.8],dg(612.6,32),[703.6,392.7],[289.6,342.6]],P.sand);
  poly(Zp([[-60,180],[48,240],[46,650],[-60,660]]),P.grass);
  poly(Zp([[100,168],[330,186],[338,236],[250,242],[100,238]]),P.shrub);
  {const r=rng(32);for(let i=0;i<40;i++){const p=Zf(105+r()*225,175+r()*60);ell(p[0],p[1],1,1,pick(['#6a8f44','#2c4524','#87a85a'],r))}}
  poly(Zp([[45,262],[342,266],[346,346],[48,350]]),P.slope);
  {const r=rng(31);for(let i=0;i<60;i++){const p=Zf(50+r()*290,270+r()*72);ell(p[0],p[1],1+(r()*2|0),1,pick(['#2c4524','#4d7234','#6a8f44','#c2b67e'],r))}}
  poly(Zp(PLAZA),P.brick);
  for(let i=0;i+1<PATH.length;i++){seg(PATH[i],PATH[i+1],11,P.brick);ell(PATH[i][0],PATH[i][1],5,5,P.brick)}
  poly(Zp(REDP),P.redplant);{const r=rng(33);for(let i=0;i<70;i++){const p=Zf(420+r()*280,460+r()*120);if(inPoly(p[0],p[1],Zp(REDP)))px(p[0],p[1],pick(['#d06a4a','#e0a060','#5f7a35','#c88a9a'],r))}}
  poly(Zp(WEDGE),P.lawn2);{const e=Zp(WEDGE);for(let i=0;i<e.length;i++)line(e[i],e[(i+1)%e.length],'#cfc6b6')}
  {const b=Zp([[518,345],[540,370],[575,394],[620,410],[636,418]]);for(let i=0;i+1<b.length;i++){seg([b[i][0]+1,b[i][1]+1],[b[i+1][0]+1,b[i+1][1]+1],2,'rgba(0,0,0,.25)');seg(b[i],b[i+1],2,'#efebe4')}}
  // amphitheatre steps
  {const c=[630,655];for(let k=0;k<6;k++){const r1=140+k*12,r2=r1+12,pts=[];for(let a=-1.32;a<=-.1;a+=.03)pts.push([c[0]+Math.cos(a)*r2,c[1]+Math.sin(a)*r2]);for(let a=-.1;a>=-1.32;a-=.03)pts.push([c[0]+Math.cos(a)*r1,c[1]+Math.sin(a)*r1]);
    poly(Zp(pts),k%2?'#d8d0c4':'#cbc2b5');const edge=[];for(let a=-1.32;a<=-.1;a+=.02)edge.push(Zf(c[0]+Math.cos(a)*r1,c[1]+Math.sin(a)*r1));for(let i=0;i+1<edge.length;i++)line(edge[i],edge[i+1],'#a59b8e')}}
  poly(Zp(MOUND),P.shrub);{const r=rng(34);for(let i=0;i<90;i++){const p=Zf(840+r()*185,490+r()*150);if(inPoly(p[0],p[1],Zp(MOUND)))px(p[0],p[1],pick(['#e8d24a','#d87ab0','#9a7ad0','#f0f0e0','#a8c860','#6a8f44'],r))}}
  for(const q of PITS){const p=Zf(...q);ell(p[0],p[1],3,2,'#8e8a84');ell(p[0],p[1],2,1,'#5e4730')}
  [[160,160],[36,90]].forEach(q=>{const p=Zf(...q);fr(p[0],p[1],7,2,'#8a6a44');fr(p[0],p[1]+2,7,1,'#5a4630')});
  // huerto ground
  poly(Zp(HUZ),P.gravelH);
  poly(Zq(250,630,300,646),P.wood);
  for(const[k,b]of BEDS.entries()){prism(Zq(...b),2,'#6e5034','#8a6a44');const inner=Zq(b[0]+5,b[1]+5,b[2]-5,b[3]-5).map(p=>[p[0],p[1]-2]);poly(inner,P.soil);
    const r=rng(50+k);for(let x=b[0]+9;x<b[2]-6;x+=11){const p=Zf(x,(b[1]+b[3])/2),y=p[1]-2;
      if(k===0){ell(p[0],y,2,1,'#4d7a2c');px(p[0]-1,y-1,'#7aa83e');px(p[0]+1,y,'#8fbf4a');if(r()<.4)px(p[0],y+1,'#e8c33a')}
      else if(k===1){fr(p[0],y-2,2,3,'#4f7f30');px(p[0]+1,y-2,'#79a84a');if(r()<.6)px(p[0],y,'#d8402a');px(p[0],y-3,'#c9b48a')}
      else if(k===2){px(p[0],y,'#9ec24a');px(p[0]+1,y,'#86b040');px(p[0],y+1,'#78a03c');px(p[0]+1,y-1,'#a8cc5a')}
      else{ell(p[0],y,1,1,'#5f8f34');if(r()<.5)px(p[0],y-1,'#d8c64a')}}}
  for(const q of[[306,386],[306,409]]){const p=Zf(...q);ell(p[0],p[1]-3,3,2,'#e9e9e6');ell(p[0],p[1]-4,2,1,'#ffffff');fr(p[0]-3,p[1]-1,7,1,'rgba(0,0,0,.25)')}
}
/* ======================================================= ground */
const PATH=Zp(PATHZ);
function ground(){
  fr(0,SKY,W,H-SKY,P.garden);
  // north-west private & park lawns
  poly([[0,316],[289,316],[289,108],dg(612,32),[704,400],[0,400]],P.grass);
  poly([[289.6,108.8],dg(612.6,32),[703.6,392.7],[289.6,342.6]],P.lawn);
  // padel court
  {const[a,b]=M(5,335),[c,d]=M(225,465);fr(a,b,c-a,d-b,P.padel);fr(a,b,c-a,1,'#e8efe9');fr(a,d-1,c-a,1,'#e8efe9');fr(a,b,1,d-b,'#e8efe9');fr(c-1,b,1,d-b,'#e8efe9');fr((a+c)/2,b,1,d-b,'#f4f6f4');
   fr(a+12,b+8,c-a-24,1,'#e8efe9');fr(a+12,d-9,c-a-24,1,'#e8efe9');fr(a+12,b+8,1,d-b-16,'#e8efe9');fr(c-13,b+8,1,d-b-16,'#e8efe9');fr(a+12,(b+d)/2,c-a-24,1,'#e8efe9');
   fr(a-1,b-2,c-a+2,2,'rgba(220,240,255,.55)');fr(a-1,b,1,d-b,'rgba(220,240,255,.45)');fr(c,b,1,d-b,'rgba(220,240,255,.45)')}
  // pools & yards south
  {const[a,b]=M(545,808);fr(a,b,34,20,'#e6e1d8');fr(a+2,b+2,30,16,'#55bfd6');fr(a+2,b+2,30,2,'#9fe2ef')}
  // parking lot surfaces NE
  poly(Mp([[730,20],[795,20],[795,150],[730,150]]),'#8e8c88');
  poly(Mp([[1325,70],[1370,70],[1370,295],[1325,295]]),'#8e8c88');
  poly(Mp([[1090,190],[1145,190],[1145,390],[1090,390]]),'#8e8c88');poly(Mp([[1032,232],[1068,232],[1068,300],[1032,300]]),'#8e8c88');
  // sidewalks
  poly([cn(-20,-33),cn(980,-33),cn(980,33),cn(-20,33)],P.walk);
  poly([dg(-60,-32),dg(740,-32),dg(740,32),dg(-60,32)],P.walk);
  poly([dg(-60,22),dg(690,22),dg(690,32),dg(-60,32)],P.sand);
  poly([[vx(0)-25,0],[vx(0)+25,0],[vx(440)+25,440],[vx(440)-25,440]],P.walk);
  fr(400,cy(430),60,H,P.walk);
  parkGround();
  // roads
  poly([cn(-20,-22),cn(980,-22),cn(980,22),cn(-20,22)],P.asph);
  poly([dg(-60,-22),dg(722,-22),dg(722,22),dg(-60,22)],P.asph);
  poly([[vx(0)-15,0],[vx(0)+15,0],[vx(446)+15,446],[vx(446)-15,446]],P.asph);
  fr(410,cy(430),40,H,P.asph);
  poly([dg(640,-22),[vx(380)+15,380],[vx(440)+15,cy(vx(440))-10],[720,cy(720)]],P.asph);
  // curbs
  for(let x=-20;x<980;x++){px(x,cy(x)-22,'#e2ddd6');px(x,cy(x)+22,'#e2ddd6');px(x,cy(x)-23,'#9e978e')}
  for(let s=-60;s<700;s+=.6){const p=dg(s,22),q=dg(s,-22);if(p[1]<cy(p[0])-22)px(p[0],p[1],'#e2ddd6');if(q[1]<cy(q[0])-22&&q[0]<vx(q[1])-15)px(q[0],q[1],'#e2ddd6')}
  // markings
  for(let x=-20;x<980;x+=14){if(x>455&&x<480)continue;seg(cn(x,0),cn(x+7,0),1,'#e4e0d4')}
  for(let o=-18;o<=18;o+=4){if(Math.abs(o)<2)continue;seg(cn(458,o),cn(472,o),2,'#e4e0d4')}
  for(const s of[230,316,472]){for(let o=-19;o<=19;o+=4)seg(dg(s-7,o),dg(s+7,o),2,'#e4e0d4')}
  seg(dg(660,1),dg(660,21),2,'#e4e0d4');for(let s=0;s<640;s+=16)seg(dg(s,0),dg(s+8,0),1,'#e4e0d4');
  // STOP lettering block (stylised)
  {const p=dg(646,11);fr(p[0]-6,p[1]-2,12,1,'#e4e0d4')}
  for(let y=10;y<420;y+=14)seg([vx(y),y],[vx(y+7),y+7],1,'#e4e0d4');
  // parking-bay ticks on Canet
  for(let x=-20;x<980;x+=22){seg(cn(x,-22),cn(x,-14),1,'rgba(230,226,214,.6)');seg(cn(x,14),cn(x,22),1,'rgba(230,226,214,.6)')}
  // manholes & stains
  {const r=rng(3);for(let i=0;i<14;i++){const x=r()*960,o=(r()-.5)*30;const p=cn(x,o);ell(p[0],p[1],2,1,'#3e4146')}for(let i=0;i<8;i++){const p=dg(r()*680,(r()-.5)*30);ell(p[0],p[1],2,1,'#3e4146')}}
}

/* ======================================================= lamp posts */
const LAMPXY=[];
for(const x of[40,150,260,370,480,590,700,880,940])LAMPXY.push(cn(x,-30).map(Math.round));
for(const x of[90,200,330,520,640,760,900])LAMPXY.push(cn(x,30).map(Math.round));
for(const s of[60,200,340,480,600])LAMPXY.push(dg(s,29).map(Math.round));
for(const s of[120,260,400,540])LAMPXY.push(dg(s,-29).map(Math.round));
for(const y of[100,240,360])LAMPXY.push([Math.round(vx(y)+21),y]);
for(const q of[[420,250],[415,560],[250,250],[600,600],[160,110]])LAMPXY.push(Zf(...q).map(Math.round));
function drawPoles(){for(const[x,y]of LAMPXY){fr(x,y-24,1,24,'#3a3c44');px(x+1,y-24,'#5a5d66');fr(x-2,y-26,5,2,'#2c2e35');fr(x-1,y-24,3,1,'#e8dcc0');fr(x,y,2,1,'rgba(0,0,0,.3)')}
  for(const q of[PA,PB])fr(q[0],q[1]-56,1,56,'#7e8288')}
const PA=Zf(58,352).map(Math.round),PB=Zf(306,358).map(Math.round);

/* ======================================================= cars */
const CAR=['...bbbbbbbbbbbb...','.bLLLLLLLLLLLLLLb.','tbLrrbllllllwwwbbh','bbbrrbllllllwwwbbb','bbbrrbllllllwwwbbb','tbbrrbllllllwwwbbh','.bbbbbbbbbbbbbbbb.','..ssssssssssssss..'];
const carCache=new Map();
function carSprite(col,ang){const key=col+'|'+Math.round(ang*40);if(carCache.has(key))return carCache.get(key);
  let flip=false,a=ang;if(Math.cos(ang)<-.01){flip=true;a=ang-Math.PI}
  const S=28,[c,x]=mk(S,S),ca=Math.cos(a),sa=Math.sin(a),shear=Math.abs(sa)<.2,light=shade(col,18),hl=shade(col,34),side=shade(col,-42);
  for(let v=0;v<S;v++)for(let u=0;u<S;u++){const du=u-S/2+.5,dv=v-S/2+.5;let tx,ty;
    if(shear){tx=du+9;ty=dv-du*Math.tan(a)+4}else{tx=du*ca+dv*sa+9;ty=-du*sa+dv*ca+4}
    if(flip)tx=17.999-tx;const i=Math.floor(tx),j=Math.floor(ty);if(i<0||j<0||i>17||j>7)continue;let ch=CAR[j][i];if(flip){if(ch==='t')ch='h';else if(ch==='h')ch='t'}
    const m={b:col,l:light,L:hl,r:'#26303a',w:'#2f3c4a',s:side,t:'#8a1a1a',h:'#f4f0d8'}[ch];if(!m)continue;x.fillStyle=m;x.fillRect(u,v,1,1)}
  carCache.set(key,c);return c}
function drawCar(ctx,x,y,col,ang){if(MASK)return;if(BB)bb(x-14,y-14,x+14,y+14);ctx.drawImage(carSprite(col,ang),rnd(x)-14,rnd(y)-14)}

/* ======================================================= build static layers */
const[G0,gx]=mk();X=gx;ground();
{const id=gx.getImageData(0,0,W,H),d=id.data;for(let i=0;i<W*H;i++){const n=(hash(i*7+3)-.5)*7;d[i*4]+=n;d[i*4+1]+=n;d[i*4+2]+=n}gx.putImageData(id,0,0)}
gx.clearRect(0,0,W,SKY);
const[SHc,shx]=mk();X=shx;SHADOWS.forEach(f=>f());fr(390,250,14,14,'#151524');shx.clearRect(0,0,W,SKY);
const STAT=[...OBJ,...OVER];
{const r=rng(77);const car=(x,y,c,a)=>STAT.push({k:y+4,f:()=>drawCar(X,x,y,c,a)});
  for(let x=-6;x<975;x+=21+(r()*3|0)){if((x>448&&x<482)||(x>690&&x<800)||r()<.15)continue;const c=pick(CARC,r),p=cn(x,-17);car(p[0],p[1],c,CA+(r()<.5?0:Math.PI))}
  for(let x=-6;x<975;x+=21+(r()*3|0)){if((x>400&&x<482)||(x>740&&x<790)||r()<.18)continue;const c=pick(CARC,r),p=cn(x,17);car(p[0],p[1],c,CA+(r()<.5?0:Math.PI))}
  for(const[x0,y0,y1]of[[762,30,140],[1347,80,290],[1455,0,195],[1117,200,385],[1050,240,300]])for(let y=y0;y<y1;y+=19){if(r()<.2)continue;const p=M(x0,y);car(p[0],p[1],pick(CARC,r),r()<.5?0:Math.PI)}
  for(let y=40;y<400;y+=20){if(r()<.3)continue;car(vx(y)+10,y,pick(CARC,r),Math.PI/2-.1)}
  for(let y=cy(430)+40;y<H;y+=22){if(r()<.3)continue;car(442,y,pick(CARC,r),Math.PI/2)}}
for(const[x,y]of LAMPXY)STAT.push({k:y,f:()=>{fr(x,y-24,1,24,'#3a3c44');px(x+1,y-24,'#5a5d66');fr(x-2,y-26,5,2,'#2c2e35');fr(x-1,y-24,3,1,'#e8dcc0');fr(x,y,2,1,'rgba(0,0,0,.3)')}});
for(const q of[PA,PB])STAT.push({k:q[1]+.2,f:()=>fr(q[0],q[1]-56,1,56,'#7e8288')});
STAT.push({k:Zf(338,646)[1]+.5,f:huertoFence});
STAT.sort((a,b)=>a.k-b.k);
const[TMP,tmx]=mk();WALLID=0;
const SPR=STAT.map(o=>{BB=[1e9,1e9,-1e9,-1e9];X=tmx;o.f();const x0=clamp(Math.floor(BB[0]),0,W),y0=clamp(Math.floor(BB[1]),0,H),x1=clamp(Math.ceil(BB[2]),0,W),y1=clamp(Math.ceil(BB[3]),0,H);BB=null;
  if(x1<=x0||y1<=y0)return null;const[c,cx]=mk(x1-x0,y1-y0);cx.drawImage(TMP,x0,y0,x1-x0,y1-y0,0,0,x1-x0,y1-y0);tmx.clearRect(x0,y0,x1-x0,y1-y0);return{y:o.k,spr:c,x:x0,y0}}).filter(Boolean);
// window visibility mask: everything drawn in the same order, windows coloured by id
{const[WMc,wmx]=mk();wmx.fillStyle='#000';wmx.fillRect(0,0,W,H);X=wmx;MASK=true;WALLID=0;STAT.forEach(o=>o.f());MASK=false;
  const md=wmx.getImageData(0,0,W,H).data,spans=WINS.map(()=>[]);
  for(let y=0;y<H;y++){let run=-1,rs=0;for(let x=0;x<=W;x++){let id=-1;if(x<W){const i=(y*W+x)*4;if(md[i+2]===7)id=(md[i]<<8|md[i+1])-1}if(id!==run){if(run>=0&&spans[run])spans[run].push([rs,y,x-rs]);run=id;rs=x}}}
  WINS.forEach((w,i)=>{w.sp=spans[i];let sx=0,sy=0,n=0;for(const[a,b,l]of w.sp){sx+=(a+l/2)*l;sy+=b*l;n+=l}if(n){w.cx=sx/n;w.cy=sy/n}})}
const[B0,b0]=mk(),[B1,b1]=mk(),[DLc,dlx]=mk(),[EC,ex]=mk();
b0.drawImage(G0,0,0);b0.globalAlpha=.22;b0.drawImage(SHc,0,0);b0.globalAlpha=1;
b1.drawImage(G0,0,0);b1.globalAlpha=.6;b1.drawImage(SHc,0,0);b1.globalAlpha=1;

/* ======================================================= time model */
const KF=[[0,[255,247,234],1,0,[118,172,228],[204,222,238]],[.17,[255,222,182],1,.05,[112,160,220],[250,198,150]],[.255,[214,170,170],.55,.35,[78,108,186],[248,160,130]],
 [.31,[136,138,196],.2,.7,[48,66,140],[196,132,150]],[.4,[74,82,146],.12,1,[16,22,58],[40,52,104]],[.8,[60,66,124],.1,1,[10,14,42],[30,38,80]],
 [.88,[96,96,150],.1,.85,[26,34,82],[90,80,130]],[.94,[196,180,200],.3,.35,[96,128,196],[244,186,160]],[1,[255,247,234],1,0,[118,172,228],[204,222,238]]];
function env(t){let i=0;while(i<KF.length-2&&KF[i+1][0]<=t)i++;const a=KF[i],b=KF[i+1],f=sstep(0,1,(t-a[0])/(b[0]-a[0]));const L=(p,q)=>p.map((v,k)=>lerp(v,q[k],f));
  return{tint:L(a[1],b[1]),sh:lerp(a[2],b[2],f),dark:lerp(a[3],b[3],f),top:L(a[4],b[4]),bot:L(a[5],b[5])}}
const CLK=[[0,18.5],[.255,21.75],[.4,22.6],[.82,25.1],[.88,26],[.94,30.6],[1,42.5]];
function clock(t){let i=0;while(i<CLK.length-2&&CLK[i+1][0]<=t)i++;const a=CLK[i],b=CLK[i+1];let h=lerp(a[1],b[1],(t-a[0])/(b[0]-a[0]))%24;const hh=Math.floor(h),mm=Math.floor((h-hh)*60);return String(hh).padStart(2,'0')+':'+String(mm).padStart(2,'0')}
function phaseName(t){return t<.17?'tarde':t<.22?'atardecer':t<.83?(stageState(t).playing?'concierto':t<.3?'atardecer':'entre canciones'):t<.9?'recogiendo':t<.96?'amanecer':'tarde'}
const SETS=[{a:.205,b:.455,songs:[[.22,.295],[.305,.375],[.385,.445]],bpm:118},{a:.455,b:.625,songs:[[.47,.54],[.55,.615]],bpm:126},{a:.625,b:.83,songs:[[.64,.725],[.735,.815]],bpm:112}];
function stageState(t){for(let i=0;i<SETS.length;i++){const s=SETS[i];if(t>=s.a&&t<s.b){for(let j=0;j<s.songs.length;j++){const[a,b]=s.songs[j];if(t>=a&&t<b)return{set:i,song:j,playing:true,bpm:s.bpm};if(t>=b&&t<b+.009)return{set:i,song:j,playing:false,clap:true,bpm:s.bpm}}return{set:i,playing:false,bpm:s.bpm}}}
  return{set:-1,playing:false,clap:t>=.815&&t<.83}}

/* ======================================================= people */
function person(x,y,p,o={}){x=rnd(x);y=rnd(y);const f=o.f||0,sd=shade(p.shirt,-28);
  fr(x-2,y+1,5,1,'rgba(12,12,30,.3)');fr(x-1,y+2,4,1,'rgba(12,12,30,.15)');
  if(o.kid){fr(x-1,y-6,3,1,p.hair);fr(x-1,y-5,3,1,p.skin);fr(x-1,y-4,3,2,p.shirt);px(x+1,y-4,sd);px(x+1,y-3,sd);
    if(o.arms){px(x-2,y-6-(f%2),p.skin);px(x+2,y-6-((f+1)%2),p.skin)}else{px(x-2,y-4,p.skin);px(x+2,y-4,p.skin)}
    fr(x-1,y-2,3,1,p.pant);const l=f%4;if(l===1){px(x-1,y-1,p.pant);px(x+1,y-1,p.pant);px(x-1,y,'#2a2622')}else if(l===3){px(x-1,y-1,p.pant);px(x+1,y-1,p.pant);px(x+1,y,'#2a2622')}else{px(x-1,y-1,p.pant);px(x+1,y-1,p.pant);px(x-1,y,'#2a2622');px(x+1,y,'#2a2622')}return}
  if(o.sit){fr(x-1,y-7,3,1,p.cap||p.hair);if(p.cap)px(x+2,y-7,p.cap);fr(x-1,y-6,3,1,p.skin);if(p.long){px(x-1,y-6,p.hair);px(x-1,y-5,p.hair)}
    fr(x-1,y-5,3,3,p.shirt);px(x+1,y-5,sd);px(x+1,y-4,sd);px(x-2,y-4,p.skin);px(x+2,y-4,p.skin);fr(x-1,y-2,4,1,p.pant);px(x-1,y-1,p.pant);px(x+2,y-1,p.pant);px(x-1,y,'#2a2622');px(x+2,y,'#2a2622');
    px(x-2,y-1,'#6e6a64');px(x-2,y,'#6e6a64');px(x+3,y-2,'#6e6a64');return}
  fr(x-1,y-9,3,1,p.cap||p.hair);if(p.cap)px(x+2,y-9,p.cap);
  fr(x-1,y-8,3,1,p.skin);if(p.long){px(x-1,y-8,p.hair);px(x+1,y-8,p.hair);px(x-1,y-7,p.hair);px(x+1,y-7,p.hair)}
  fr(x-1,y-7+(p.long?0:0),3,3,p.shirt);if(p.long){px(x-1,y-7,p.hair);px(x+1,y-7,p.hair)}px(x+1,y-6,sd);px(x+1,y-5,sd);
  px(x-2,y-7,p.shirt);px(x+2,y-7,sd);
  if(o.arms){px(x-2,y-9-(f%2),p.skin);px(x+2,y-9-((f+1)%2),p.skin);px(x-2,y-8,p.skin);px(x+2,y-8,p.skin)}
  else if(o.wave){px(x+2,y-9,p.skin);px(x+2,y-8,p.skin);px(x-2,y-6,p.skin)}
  else{const sw=o.walk?f%4:0;px(x-2,y-6,p.skin);px(x+2,y-6,p.skin);if(sw===1)px(x-2,y-5,p.skin);else if(sw===3)px(x+2,y-5,p.skin);else{px(x-2,y-5,p.skin);px(x+2,y-5,p.skin)}}
  if(p.dress){fr(x-1,y-4,3,2,p.shirt);px(x+1,y-4,sd);fr(x-1,y-2,1,2,p.skin);fr(x+1,y-2,1,2,p.skin);px(x-1,y,'#2a2622');px(x+1,y,'#2a2622');return}
  fr(x-1,y-4,3,1,p.pant);
  const l=o.walk?f%4:0;const pd=shade(p.pant,-20);
  if(l===0){fr(x-1,y-3,1,3,p.pant);fr(x+1,y-3,1,3,pd);px(x-1,y,'#2a2622');px(x+1,y,'#2a2622')}
  else if(l===1){fr(x-1,y-3,1,3,p.pant);fr(x+1,y-3,1,2,pd);px(x-1,y,'#2a2622');px(x+1,y-1,'#2a2622')}
  else if(l===2){fr(x,y-3,1,3,p.pant);px(x,y,'#2a2622')}
  else{fr(x-1,y-3,1,2,p.pant);fr(x+1,y-3,1,3,pd);px(x-1,y-1,'#2a2622');px(x+1,y,'#2a2622')}
  if(p.bag){px(x+2,y-4,p.bag);px(x+2,y-3,p.bag)}}
function dog(x,y,S,sit){x=rnd(x);y=rnd(y);const c='#9a6a3a',d2='#7a4e2a';fr(x-2,y+1,6,1,'rgba(0,0,0,.25)');
  if(sit){fr(x,y-4,3,4,c);fr(x+1,y-6,2,2,c);px(x+2,y-6,d2);px(x+3,y-5,'#2a2a2a');px(x-1,y-1-(Math.floor(S*6)%2),c);px(x,y-1,d2)}
  else{const st=Math.floor(S*10)%2;fr(x-2,y-4,6,2,c);fr(x+3,y-6,2,3,c);px(x+5,y-5,'#2a2a2a');px(x+3,y-6,d2);px(x-2+st,y-2,d2);px(x-1-st,y-1,d2);px(x+2+st,y-2,d2);px(x+3-st,y-1,d2);px(x-3,y-5-st,c)}}
function randLook(r){const dress=r()<.12;return{hair:pick(HAIR,r),skin:pick(SK,r),shirt:pick(SHIRT,r),pant:pick(PANT,r),long:r()<.4?1:0,cap:r()<.08?pick(['#e58aa6','#2a4a7a','#c94a3a','#e8e0c8'],r):null,dress,bag:r()<.15?pick(['#8a5a3a','#2a2a2a','#d9c49a'],r):null}}
function pathLen(pts){let L=0;for(let i=1;i<pts.length;i++)L+=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);return L}
function along(pts,u,L=pathLen(pts)){let d=clamp(u,0,1)*L;for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(d<=l||i===pts.length-1){const f=l?Math.min(1,d/l):0;return[lerp(a[0],b[0],f),lerp(a[1],b[1],f)]}d-=l}return pts[pts.length-1]}
const GATE=Zf(352,584),IN=Zf(318,584),XP=Zf(404,650)[0],PL=[Zf(404,628),Zf(372,588)];
const SIDE_IN=[[cn(-10,-27),cn(XP,-27),...PL,GATE,IN],[cn(975,-27),cn(XP,-27),...PL,GATE,IN],[[405,H+6],cn(405,28),cn(465,28),cn(465,-27),cn(XP,-27),...PL,GATE,IN],
  [dg(-50,27),dg(600,27),cn(720,-27),cn(XP,-27),...PL,GATE,IN],[...PATH,PL[1],GATE,IN]];
const AUD=[];{const r=rng(321);const spots=[];let tries=0;
  const zones=[[95,290,379,397,.5],[90,268,428,437,.17],[90,268,473,481,.17],[92,268,517,526,.16]];
  while(spots.length<44&&tries<8000){tries++;const zr=r();let z=zones[0],acc=0;for(const q of zones){acc+=q[4];if(zr<acc){z=q;break}}const zx=z[0]+r()*(z[1]-z[0]),zy=z[2]+r()*(z[3]-z[2]);const[x,y]=Zf(zx,zy);
    if(zx>130&&zx<165&&zy<392)continue;if(spots.every(s=>Math.hypot(s[0]-x,(s[1]-y)*1.5)>5.2))spots.push([x,y])}
  spots.sort((a,b)=>a[1]-b[1]);
  spots.forEach((s,i)=>{const a=.11+Math.pow(r(),1.4)*.4,d=.818+r()*.06,ri=(r()*5)|0,ro=(r()*5)|0;const inR=[...SIDE_IN[ri],s],outR=[s,...SIDE_IN[ro].slice().reverse()];
    AUD.push({s,a,d,inR,outR,inL:pathLen(inR),outL:pathLen(outR),look:randLook(r),kid:r()<.1,seed:i,sw:r()*6})})}
const SPD=24;
function hourOf(t){let i=0;while(i<CLK.length-2&&CLK[i+1][0]<=t)i++;const a=CLK[i],b=CLK[i+1];return lerp(a[1],b[1],(t-a[0])/(b[0]-a[0]))}
function el(t,ta){return REAL?(hourOf(t)-hourOf(ta))*3600:(t-ta)*CYCLE}
function audPos(m,t){if(t<m.a)return null;const wi=m.inL/SPD,wo=m.outL/SPD,ea=el(t,m.a);
  if(ea<wi){const q=along(m.inR,ea/wi,m.inL);return{x:q[0],y:q[1],walk:1}}
  if(t<m.d)return{x:m.s[0],y:m.s[1],walk:0};
  const ed=el(t,m.d);if(ed<wo){const q=along(m.outR,ed/wo,m.outL);return{x:q[0],y:q[1],walk:1}}return null}
const ROUTES=[[cn(-10,-27),cn(975,-27)],[cn(975,-28),cn(-10,-28)],[cn(-10,27),cn(975,27)],[cn(975,28),cn(-10,28)],
  [cn(-10,27),cn(465,27),cn(465,-27),cn(720,-27),dg(600,27),dg(-50,27)],[[405,H+6],cn(405,28),cn(-10,28)],[[vx(0)+21,-6],[vx(420)+21,420],cn(975,-27)],
  [dg(-50,-27),dg(640,-27),[vx(400)-21,400],cn(975,-27)],[...PATH],[cn(975,28),cn(455,28),[455,H+6]],[cn(-10,-28),cn(XP,-28),...PATH.slice().reverse()],
  [dg(700,27),dg(-50,27)],[cn(600,-27),cn(-10,-27)]];
const WALK=[];{const r=rng(99);for(let k=0;k<28;k++){const ro=ROUTES[k%ROUTES.length];const L=pathLen(ro),sp=16+r()*12;WALK.push({ro,L,sp,P:L/sp+10+r()*50,off:r()*400,look:randLook(r),dog:r()<.22,jog:r()<.08,k})}}
function density(t){return t<.17?1:t<.3?.85:t<.82?.45:t<.9?.3:.25}
const GTR={hair:'#3a2a20',skin:SK[1],shirt:'#ece8e0',pant:'#4b4a33',cap:'#e58aa6'};
const PERF=[[{x:160,p:{hair:'#5a3a26',skin:SK[1],shirt:'#d9d2e6',pant:'#2a2522',long:1},i:'sax'},{x:215,p:GTR,i:'gtr',sit:1}],
 [{x:165,p:{hair:'#5a3a26',skin:SK[0],shirt:'#a8302a',pant:'#a8302a',long:1},i:'voc',sit:1},{x:215,p:{hair:'#7a5232',skin:SK[1],shirt:'#2f5a4a',pant:'#2a2a2a'},i:'gtr',sit:1}],
 [{x:110,p:{hair:'#4a3021',skin:SK[1],shirt:'#e9e4da',pant:'#2a2a2a',long:1},i:'drm',sit:1},{x:155,p:{hair:'#2a1d17',skin:SK[1],shirt:'#f0f0f0',pant:'#2a2a2a'},i:'bass',sit:1},
  {x:200,p:{hair:'#5a3a26',skin:SK[0],shirt:'#d9883a',pant:'#5a3a2a',long:1},i:'gtr',sit:1},{x:245,p:GTR,i:'gtr',sit:1}]];
const KIDS=[{hair:'#4a3021',skin:SK[1],shirt:'#2fa64a',pant:'#1d1d1d'},{hair:'#2a1d17',skin:SK[2],shirt:'#f0d040',pant:'#3a3a5a'}];

/* ======================================================= car sim */
function mkLane(pts){let L=0;const cum=[0];for(let i=1;i<pts.length;i++){L+=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);cum.push(L)}return{pts,cum,L,cars:[]}}
const LANES={E:mkLane([cn(-30,6),cn(990,6)]),W:mkLane([cn(990,-6),cn(-30,-6)]),D:mkLane([dg(-70,9),dg(690,9)]),U:mkLane([dg(700,-9),dg(-70,-9)])};
function laneAt(l,s){const{pts,cum}=l;let i=1;while(i<pts.length-1&&cum[i]<s)i++;const a=pts[i-1],b=pts[i],f=(s-cum[i-1])/(cum[i]-cum[i-1]);return[lerp(a[0],b[0],f),lerp(a[1],b[1],f),Math.atan2(b[1]-a[1],b[0]-a[0])]}
const JS=(dg(690,9)[0]+30)/Math.cos(CA);
let spawnT={E:0,W:0,D:0,U:0},storyCar=-1;
function resetCars(){for(const k in LANES){const l=LANES[k];l.cars=[];for(let s=10;s<l.L-20;s+=110+Math.random()*160)l.cars.push({s,v:40,col:pick(CARC,Math.random),tgt:40+Math.random()*14})}}
resetCars();
function stepCars(dt,t,obs){const traffic=t<.3?1:t<.85?.55:.35;
  for(const k in LANES){const l=LANES[k];spawnT[k]-=dt;
    if(spawnT[k]<=0){spawnT[k]=(k==='D'||k==='U'?8:4.5)/traffic+Math.random()*7;if(!l.cars.some(c=>c.s<30))l.cars.push({s:0,v:38,col:pick(CARC,Math.random),tgt:38+Math.random()*16})}
    l.cars.sort((a,b)=>b.s-a.s);
    for(let i=0;i<l.cars.length;i++){const c=l.cars[i];const[x,y,an]=laneAt(l,c.s);let block=false;
      if(i>0&&l.cars[i-1].s-c.s<26)block=true;const ca=Math.cos(an),sa=Math.sin(an);
      for(const o of obs){const dx=o[0]-x,dy=o[1]-y,ah=dx*ca+dy*sa,lat=Math.abs(-dx*sa+dy*ca);if(ah>4&&ah<40&&lat<9){block=true;break}}
      if(k==='D'&&c.s>l.L-3){if(LANES.E.cars.some(e=>Math.abs(e.s-JS)<30))block=true;else{c.s=JS;LANES.E.cars.push(c);l.cars.splice(i,1);i--;continue}}
      const tv=block?0:c.tgt;c.v+=(tv-c.v)*Math.min(1,dt*(block?6:1.4));c.brake=block||c.v<tv-6;c.s+=c.v*dt}
    l.cars=l.cars.filter(c=>c.s<l.L+5)}}

/* ======================================================= glows */
function glowS(rx,ry,col){const r=Math.max(rx,ry);const[c,x]=mk(rx*2,ry*2);x.translate(rx,ry);x.scale(rx/r,ry/r);const gr=x.createRadialGradient(0,0,0,0,0,r);gr.addColorStop(0,col);gr.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=gr;x.fillRect(-r,-r,r*2,r*2);return c}
const GL={bulb:glowS(10,10,'rgba(255,196,110,.85)'),lamp:glowS(40,25,'rgba(255,160,70,.5)'),lampH:glowS(8,8,'rgba(255,205,130,.95)'),win:glowS(9,7,'rgba(255,180,90,.32)'),
 stage:glowS(110,64,'rgba(255,165,85,.5)'),head:glowS(18,18,'rgba(255,240,200,.5)'),red:glowS(5,5,'rgba(255,40,30,.9)'),blue:glowS(5,5,'rgba(90,150,255,.95)'),hu:glowS(70,52,'rgba(255,165,85,.5)'),pool:glowS(12,8,'rgba(255,190,110,.6)'),moon:glowS(50,50,'rgba(190,205,255,.45)'),sun:glowS(44,44,'rgba(255,220,150,.7)')};
function glow(s,x,y,a){if(a<=0)return;g.globalAlpha=Math.min(1,a);g.drawImage(s,rnd(x-s.width/2),rnd(y-s.height/2))}
function cat(a,b,sag,n){const out=[];for(let i=0;i<=n;i++){const f=i/n;out.push([lerp(a[0],b[0],f),lerp(a[1],b[1],f)+Math.sin(f*Math.PI)*sag])}return out}
const LA=[PA[0],PA[1]-55],LB=[PB[0],PB[1]-55],dA=Zf(50,430),dB=Zf(334,436);const BLINES=[cat(LA,LB,4,16),cat(LA,[dA[0],dA[1]-14],2,5),cat(LB,[dB[0],dB[1]-14],2,5)];const BULBS=[BLINES[0],BLINES[1].slice(1),BLINES[2].slice(1)].flat();
const up=(p,h)=>[p[0],p[1]-h];const BUNT=[cat(up(LA,-4),up(LB,-4),3,20),...[398,488].map(y=>cat(up(Zf(52,y),16),up(Zf(336,y+4),16),4,26))];
const HBULBS=BUNT.slice(1).flatMap(l=>l.filter((p,i)=>i%2===1&&i<l.length-1)).map(p=>[p[0],p[1]-1]);const ALLB=[...BULBS,...HBULBS];
const BCOL=['#3a7bd5','#f2d21b','#e63b2e','#2fbf4a','#ff4fa3','#ff8a1f'];

/* ======================================================= sky */
const SKYL=[];{const r=rng(5);let x=0;while(x<W){const w=6+r()*22|0,h=4+r()*14|0;SKYL.push([x,w,h,r()]);x+=w}}
const TOWERS=[[130,7,38],[144,7,40],[158,7,36],[172,8,37]];
const CLOUDS=[];{const r=rng(9);for(let i=0;i<16;i++)CLOUDS.push([r()*W,6+r()*24,12+r()*34|0,r()])}
const STARS=[];{const r=rng(13);for(let i=0;i<60;i++)STARS.push([r()*W,r()*30,r()])}
function drawSky(t,e,S){
  for(let y=0;y<SKY;y++){const f=y/(SKY-1);const c=e.top.map((v,k)=>rnd(lerp(v,e.bot[k],f)));X.fillStyle=`rgb(${c})`;X.fillRect(0,y,W,1)}
  if(e.dark>.5)for(const[x,y,r]of STARS){if(Math.sin(S*2+r*20)>-.3){X.fillStyle=`rgba(255,255,240,${(e.dark-.5)*1.6*(.4+r*.6)})`;X.fillRect(rnd(x),rnd(y),1,1)}}
  if(t<.3){const f=t/.28;const sx=lerp(210,170,f),sy=lerp(4,SKY+10,Math.pow(f,1.3));X.globalCompositeOperation='lighter';X.globalAlpha=.8;X.drawImage(GL.sun,rnd(sx-44),rnd(sy-44));X.globalAlpha=1;X.globalCompositeOperation='source-over';ell(sx,sy,6,6,t<.2?'#fff2cc':'#ffcf8a')}
  if(t>.33&&t<.97){const f=(t-.33)/.64;const mx2=lerp(930,560,f),my=lerp(SKY+4,8,Math.sin(Math.min(1,f*1.6)*Math.PI/2));X.globalCompositeOperation='lighter';X.globalAlpha=.8*e.dark;X.drawImage(GL.moon,rnd(mx2-50),rnd(my-50));X.globalAlpha=1;X.globalCompositeOperation='source-over';ell(mx2,my,5,5,'#f3f0e4');px(mx2+2,my-1,'#d8d4c8');px(mx2-1,my+2,'#e2ddd0');px(mx2-2,my-2,'#dcd8cc')}
  const cc=e.dark>.5?`rgba(${rnd(lerp(150,80,e.dark))},${rnd(lerp(150,88,e.dark))},${rnd(lerp(180,130,e.dark))},.85)`:`rgba(255,${rnd(lerp(250,200,e.dark*2))},${rnd(lerp(245,190,e.dark*2))},.6)`;
  const cl=e.dark>.5?`rgba(${rnd(lerp(190,140,e.dark))},${rnd(lerp(190,150,e.dark))},${rnd(lerp(220,200,e.dark))},.6)`:'rgba(255,255,255,.5)';
  for(const[cx0,cy0,w,r]of CLOUDS){const cx=((cx0+S*(1+r))%(W+80))-40;fr(cx,cy0,w,3,cc);fr(cx+3,cy0-2,w-8,2,cc);fr(cx+6,cy0+3,w-12,2,cc);fr(cx+4,cy0-2,w-12,1,cl)}
  const sc=e.top.map((v,k)=>rnd(lerp(v,e.bot[k],.9)*.55+20)),scs=`rgb(${sc})`;
  for(const[x,w,h,r]of SKYL){X.fillStyle=scs;X.fillRect(x,SKY-h,w,h);if(e.dark>.4&&r>.25){X.fillStyle=`rgba(255,200,120,${.6*e.dark})`;for(let i=1;i<w-1;i+=3)for(let j=SKY-h+2;j<SKY-1;j+=3)if(hash(x*7+i*3+j)<.3)X.fillRect(x+i,j,1,1)}}
  for(const[x,w,h]of TOWERS){X.fillStyle=scs;X.fillRect(x,SKY-h,w,h);X.fillStyle=shade('#'+sc.map(v=>v.toString(16).padStart(2,'0')).join(''),12);X.fillRect(x,SKY-h,1,h);
    if(e.dark>.4){for(let j=SKY-h+3;j<SKY-2;j+=3)for(let i=1;i<w-1;i+=2)if(hash(x+i*5+j*11)<.35){X.fillStyle=`rgba(255,220,160,${.5*e.dark})`;X.fillRect(x+i,j,1,1)}X.fillStyle=`rgba(255,40,30,${(Math.sin(S*3+x)>.2?1:.2)*e.dark})`;X.fillRect(x+3,SKY-h-1,1,1)}}
  X.fillStyle=scs;X.fillRect(144,SKY-44,2,4);X.fillRect(149,SKY-44,2,4);X.fillRect(144,SKY-45,7,1);
  for(let i=0;i<6;i++){X.fillStyle=`rgba(${e.bot.map(rnd)},${.5-i*.08})`;X.fillRect(0,SKY+i,W,1)}}

/* ======================================================= render */
let t=0,ANIM=0,prevT=0,speed=+opts.speed||1,paused=false,last=performance.now(),running=false,raf=0,fixedHour=null;let REAL=opts.mode!=='cycle';const cam={z:1,x:W/2,y:H/2},camT={z:1,x:W/2,y:H/2};const ZL=[1,2,3,4,6];const notes=[];
function kidStory(t,S){const out=[],obs=[];if(t<.02||t>.2)return{out,obs};
  const k1=Zf(520,612),k2=Zf(585,604),ts=el(t,.1);let ball,k2p=k2.slice(),wave=false,mv=false;
  if(ts<0||ts>10){const ph=(S%2.4)/2.4,dir=Math.floor(S/2.4)%2,a=dir?k1:k2,b=dir?k2:k1;ball=[lerp(a[0],b[0],ph),lerp(a[1],b[1],ph)-Math.sin(ph*Math.PI)*5]}
  else{const miss=cn(k2[0]+4,-8);
    if(ts<1.6){const f=ts/1.6;ball=[lerp(k2[0]-2,miss[0],f),lerp(k2[1],miss[1],f)-Math.sin(Math.min(1,f*2)*Math.PI)*4]}else ball=miss.slice();
    if(ts>1.2&&ts<3.6){const f=(ts-1.2)/2.4;k2p=[lerp(k2[0],miss[0]-2,f),lerp(k2[1],miss[1]+2,f)];mv=true}
    else if(ts>=3.6&&ts<5.6){k2p=[miss[0]-2,miss[1]+2];ball=[miss[0]-2,miss[1]-7];wave=ts>4.1}
    else if(ts>=5.6&&ts<8.2){const f=(ts-5.6)/2.6;k2p=[lerp(miss[0]-2,k2[0],f),lerp(miss[1]+2,k2[1],f)];ball=[k2p[0],k2p[1]-7];mv=true}
    if(ts>=8.2){ball=[k2[0]-2,k2[1]]}
    if(onRoad(ball[0],ball[1]+6))obs.push(ball);if(onRoad(k2p[0],k2p[1]))obs.push(k2p)}
  out.push({y:k1[1],f:()=>person(k1[0],k1[1],KIDS[1],{kid:1})});
  out.push({y:k2p[1],f:()=>person(k2p[0],k2p[1],KIDS[0],{kid:1,f:mv?Math.floor(S*10)%4:0,arms:wave})});
  out.push({y:ball[1]+5,f:()=>{fr(ball[0]-1,ball[1]+5,3,1,'rgba(0,0,0,.25)');fr(ball[0]-1,ball[1]-1,3,3,'#f4f4f4');px(ball[0],ball[1],'#3a7bd5');px(ball[0]-1,ball[1]-1,'#ffffff')}});
  return{out,obs}}
function render(dt){X=g;const S=ANIM,e=env(t),st=stageState(t);
  g.globalCompositeOperation='source-over';g.globalAlpha=1;g.clearRect(0,0,W,H);
  g.drawImage(B0,0,0);g.globalAlpha=clamp(e.sh,0,1);g.drawImage(B1,0,0);g.globalAlpha=1;
  // animated water glints in pools
  if(Math.floor(S*2)%2){const[a,b]=M(545,808);px(a+8,b+8,'#c8f2fa');px(a+20,b+12,'#c8f2fa')}
  const L=[],obs=[];const perf=st.set>=0?PERF[st.set]:null,beat=st.bpm?S*st.bpm/60:0,bph=beat%1;
  L.push({y:STK+.2,f:()=>{[stTop(72),stTop(292)].forEach(([x,y])=>{y-=8;fr(x,y,6,8,'#18181c');fr(x+1,y+1,4,1,'#2c2c32');ell(x+3,y+5,1,1,'#3a3a42');px(x+5,y+1,'#3a6aff')});
    if(t>.18&&t<.84){const[mx0,my0]=Zf(80,390).map(rnd);fr(mx0,my0-5,12,5,'#b8bcc2');fr(mx0+1,my0-4,10,2,'#3e4148');for(let i=0;i<5;i++)px(mx0+2+i*2,my0-4+(Math.floor(S*6+i)%2),'#e8e8e8');px(mx0+9,my0-2,(Math.floor(S*5)%2)?'#7cff6a':'#ffcc3a');fr(mx0,my0,12,1,'rgba(0,0,0,.3)');
      const st2=stTop(110);line([mx0+11,my0-4],[st2[0],st2[1]+2],'#202024')}}});
  if(perf)perf.forEach((m,k)=>{const[x,y]=stTop(m.x),pl=st.playing,fb=pl?(Math.floor(beat*2+k)%2):0;
    L.push({y:STK+.3+k*.01,f:()=>{
      if(m.i==='drm'){ell(x+5,y-2,3,2,'#e8e6e0');fr(x+3,y-2,5,1,'#2a2a2a');ell(x-4,y-3,2,1,'#d9d9d9');fr(x+4,y-9,5,1,'#d6a84a');fr(x+6,y-8,1,7,'#9a9a9a');fr(x-6,y-7,4,1,'#d6a84a');fr(x-4,y-6,1,5,'#9a9a9a');if(pl&&bph<.15)fr(x+4,y-10,5,1,'#fff0b0')}
      if(m.i!=='drm'&&m.i!=='voc'){fr(x+3,y-12,1,12,'#2a2a2e');px(x+2,y-12,'#9a9aa0')}
      const bob=pl&&m.i==='sax'&&bph<.5?1:0;person(x,y-bob,m.p,{sit:m.sit});
      if(m.i==='sax'){const yy=y-bob;px(x,y-9-bob,'#2a2a2a');px(x+1,yy-7,'#d9b44a');px(x+1,yy-6,'#c99a34');px(x+1,yy-5,'#c99a34');px(x+2,yy-4,'#e8c45a');fr(x+2,yy-3,2,1,'#f0d070');if(pl&&Math.floor(S*6)%5===0)px(x+3,yy-3,'#fffbe0')}
      if(m.i==='gtr'||m.i==='bass'){const body=m.i==='bass'?'#efefef':'#a8653a';fr(x-1,y-4,3,3,body);px(x,y-3,m.i==='bass'?'#2a2a2a':'#3a2416');px(x+2,y-5,'#d8c8a0');px(x+3,y-6,'#d8c8a0');px(x+4,y-7,'#c8b890');px(x+5,y-8,'#3a3a3a');px(x+(fb?-1:0),y-5+(fb?1:0),m.p.skin)}
      if(m.i==='voc'){fr(x+2,y-8,1,8,'#2a2a2e');px(x+1,y-7,'#b0b0b8');px(x+2,y-8,'#2a2a2e');if(pl&&bph<.5)px(x,y-7,'#3a1010')}
      if(m.i==='drm'&&pl){px(x-2,y-8-fb,m.p.skin);px(x+2,y-8-(1-fb),m.p.skin);line([x-2,y-8-fb],[x-4,y-5],'#d8c8a0');line([x+2,y-8-(1-fb)],[x+4,y-4],'#d8c8a0')}}})});
  if(st.playing&&perf&&!paused&&Math.random()<dt*2.4){const m=pick(perf,Math.random);const pp=stTop(m.x);notes.push({x:pp[0]+1,y:pp[1]-16,b:S,c:pick(['#fff2c0','#ffd6f0','#cfe8ff'],Math.random)})}
  const clap=st.clap;
  for(const m of AUD){const q=audPos(m,t);if(!q)continue;const o={kid:m.kid,f:q.walk?Math.floor(S*8+m.seed)%4:Math.floor(S*5+m.seed)%2,walk:q.walk,arms:!q.walk&&clap};
    let x=q.x,y=q.y;if(!q.walk&&st.playing)x+=Math.sin(S*2.2+m.sw)>.6?1:0;if(!q.walk&&st.playing&&st.set===2&&bph<.25&&m.seed%3===0)y-=1;
    L.push({y,f:()=>person(x,y,m.look,o)});if(q.walk&&onRoad(x,y))obs.push([x,y]);
    if(m.seed===7){const dp=Zf(150,382),dx=q.walk?x-6:dp[0],dy=q.walk?y:dp[1];L.push({y:dy,f:()=>dog(dx,dy,S,!q.walk)})}}
  if(t>.15&&t<.84){const s1=Zf(292,611),s2=Zf(84,402),s3=Zf(290,550);L.push({y:s1[1],f:()=>person(s1[0],s1[1],{hair:'#2a1d17',skin:SK[2],shirt:'#e9e4da',pant:'#3a3a3a',long:1},{})});L.push({y:s2[1],f:()=>person(s2[0],s2[1],{hair:'#1c1c1c',skin:SK[1],shirt:'#2a2a2a',pant:'#2a2a2a',cap:'#2a2a2a'},{})});
    L.push({y:s3[1],f:()=>person(s3[0],s3[1],{hair:'#b9ad9c',skin:SK[0],shirt:'#7a9a5a',pant:'#5a4a3a'},{})})}
  if(t<.19){const pts=Zp([[80,432],[272,432],[272,477],[80,477]]);const u=(S/30)%1,q=along([...pts,pts[0]],u),stop=Math.floor(S/3)%2;
    L.push({y:q[1],f:()=>{person(q[0],q[1],{hair:'#b9ad9c',skin:SK[0],shirt:'#8aa0c8',pant:'#5a4a3a',cap:'#e8e0c8'},{f:Math.floor(S*8)%4,walk:!stop});fr(q[0]+2,q[1]-4,3,3,'#7c8a96');if(stop&&Math.floor(S*8)%2){px(q[0]+5,q[1]-2,'#9fd8ff');px(q[0]+6,q[1],'#9fd8ff')}}})}
  if(t>.22&&t<.45){const kp=Zf(362,622);L.push({y:kp[1],f:()=>person(kp[0],kp[1],KIDS[0],{kid:1})})}
  const dens=density(t);
  for(const w of WALK){const sp=w.sp*(w.jog?1.9:1),P2=w.P/(w.jog?1.9:1),tt=(S+w.off)%P2,loop=Math.floor((S+w.off)/P2),u=tt/(w.L/sp);if(u>1)continue;if(hash(w.k*131+loop)>dens)continue;if(w.jog&&!(t>.86||t<.1))continue;
    const q=along(w.ro,u,w.L);const lk=w.jog?{...w.look,shirt:'#ff6a3a',pant:'#1d1d1d',dress:false}:w.look;
    L.push({y:q[1],f:()=>person(q[0],q[1],lk,{f:Math.floor(S*(w.jog?14:8)+w.k)%4,walk:1})});if(onRoad(q[0],q[1]))obs.push(q);
    if(w.dog){const q2=along(w.ro,Math.max(0,u-9/w.L),w.L);L.push({y:q2[1],f:()=>dog(q2[0],q2[1],S,false)})}}
  const ks=kidStory(t,S);L.push(...ks.out);obs.push(...ks.obs);
  if(prevT<.088&&t>=.088&&t<.2)LANES.W.cars.push({s:0,v:44,col:'#b3262a',tgt:44});
  if(t>.48&&t<.76){const f=(t-.48)/.28,cx=lerp(206,252,f<.5?f*2:2-f*2),cyy=432;L.push({y:999,f:()=>{fr(cx,cyy,3,2,'#1a1a1a');px(cx+(f<.5?3:-1),cyy-1,'#1a1a1a');px(cx+(f<.5?3:-1),cyy-2,'#1a1a1a');px(cx+(f<.5?-1:3),cyy-1-(Math.floor(S*3)%2),'#1a1a1a')}})}
  stepCars(dt,t,obs);
  for(const k in LANES)for(const c of LANES[k].cars){const[x,y,a]=laneAt(LANES[k],c.s);c._x=x;c._y=y;c._a=a;L.push({y:y+3,f:()=>drawCar(X,x,y,c.col,a)})}
  const DYN=L.filter(it=>it.y>SKY+8);const ALL=DYN.concat(SPR);ALL.sort((a,b)=>a.y-b.y);X=g;for(const it of ALL){if(it.spr)g.drawImage(it.spr,it.x,it.y0);else it.f()}
  dlx.clearRect(0,0,W,H);X=dlx;for(const it of DYN)it.f();X=g;
  X=g;for(const l of BUNT){for(let i=0;i+1<l.length;i++)line(l[i],l[i+1],'rgba(240,240,240,.65)');l.forEach((p,i)=>{if(i===0||i===l.length-1)return;const c=BCOL[(i+(l[0][1]|0))%6],fl=Math.sin(S*3+i)>.7?1:0;fr(p[0]-1,p[1]+1,4,1,c);fr(p[0]-1+fl,p[1]+2,3,1,c);px(p[0]+fl,p[1]+3,c);px(p[0]-1,p[1]+1,shade(c,30))})}
  for(const l of BLINES)for(let i=0;i+1<l.length;i++)line(l[i],l[i+1],'#2e2e2e');for(const b of ALLB)fr(b[0],b[1]+1,2,2,'#d8d0b8');
  if(t>.1&&t<.34){for(let i=0;i<11;i++){const a=S*(.5+hash(i)*.4)+i*.7,r2=70+hash(i+5)*110;const bx=560+Math.cos(a)*r2*1.3+Math.sin(S*.2)*60,by=200+Math.sin(a*1.3)*r2*.5;const up=Math.floor(S*9+i)%2;
    px(bx,by,'#1e1f28');px(bx+1,by,'#1e1f28');px(bx-1,by-up,'#1e1f28');px(bx-2,by-up,'#1e1f28');px(bx+2,by-up,'#1e1f28');px(bx+3,by-up,'#1e1f28')}}
  for(let i=notes.length-1;i>=0;i--){const n=notes[i],age=S-n.b;if(age>3.2||age<0){notes.splice(i,1);continue}const nx=n.x+Math.sin(age*3)*3,ny=n.y-age*9;g.globalAlpha=1-age/3.2;
    fr(nx+2,ny,1,5,n.c);fr(nx,ny+4,2,2,n.c);px(nx+3,ny,n.c);px(nx+4,ny+1,n.c);g.globalAlpha=1}
  // ---- lighting (scene only)
  mx.clearRect(0,0,W,H);mx.drawImage(LC,0,0);
  g.globalCompositeOperation='multiply';g.fillStyle=`rgb(${e.tint.map(rnd)})`;g.fillRect(0,0,W,H);
  g.globalCompositeOperation='destination-in';g.drawImage(MC,0,0);g.globalCompositeOperation='source-over';
  const dk=e.dark,lightsOn=sstep(.24,.29,t)*(1-sstep(.86,.89,t)),lamps=sstep(.2,.27,t)*(1-sstep(.92,.95,t));
  ex.globalCompositeOperation='source-over';ex.clearRect(0,0,W,H);
  for(const w of WINS){if(!w.sp||!w.sp.length)continue;const on=(dk>w.th&&t<w.off)||(w.dawn&&t>.86&&t<.95&&dk>.4);if(!on)continue;
    ex.globalCompositeOperation='lighter';ex.globalAlpha=dk*.5;ex.drawImage(GL.win,rnd(w.cx-9),rnd(w.cy-7));ex.globalAlpha=1;ex.globalCompositeOperation='source-over';
    ex.fillStyle=w.cool?(Math.sin(S*7+w.cx)>0?'#bcd8ff':'#9cc0f0'):'#ffd184';for(const[a,b,l]of w.sp)ex.fillRect(a,b,l,1)}
  ex.globalCompositeOperation='destination-out';ex.drawImage(DLc,0,0);ex.globalCompositeOperation='source-over';g.drawImage(EC,0,0);
  if(lightsOn>.01)for(const b of ALLB){g.fillStyle=`rgba(255,240,200,${lightsOn})`;g.fillRect(rnd(b[0]),rnd(b[1])+1,2,2)}
  if(lamps>.01)for(const[x,y]of LAMPXY){g.fillStyle=`rgba(255,220,160,${lamps})`;g.fillRect(x-1,y-24,3,1)}
  g.globalCompositeOperation='lighter';
  for(const[x,y]of LAMPXY){glow(GL.lamp,x+3,y+4,lamps*.9*dk);glow(GL.lampH,x,y-24,lamps*dk)}
  {const c1=Zf(182,350),c2=Zf(180,400);if(lightsOn>.01){glow(GL.stage,c1[0],c1[1]-8,lightsOn*.5);glow(GL.stage,c2[0],c2[1],lightsOn*(.75+.1*Math.sin(S*2)));ALLB.forEach((b,i)=>glow(GL.bulb,b[0]+1,b[1]+2,lightsOn*(.34+.1*Math.sin(S*4+i*1.7))));
    X=g;poly(Zp(HUZ),`rgba(255,150,70,${.05*lightsOn})`);poly(Zp([[338,515],[412,515],[420,600],[338,650]]),`rgba(255,150,70,${.04*lightsOn})`);
    const hc=Zf(190,470);glow(GL.hu,hc[0],hc[1],lightsOn*.28);const hc2=Zf(190,560);glow(GL.hu,hc2[0],hc2[1],lightsOn*.14);
    for(const q of HBULBS)glow(GL.pool,q[0],q[1]+14,lightsOn*.12)}}
  if(st.set>=0){const a=stTop(72),b=stTop(292);glow(GL.blue,a[0]+5,a[1]-7,dk);glow(GL.blue,b[0]+5,b[1]-7,dk)}
  for(const k in LANES)for(const c of LANES[k].cars){const ca=Math.cos(c._a),sa=Math.sin(c._a);glow(GL.head,c._x+ca*16,c._y+sa*16,dk*.8);glow(GL.red,c._x-ca*9,c._y-sa*9,dk*.55+(c.brake?.6:0))}
  g.globalCompositeOperation='source-over';g.globalAlpha=1;
  // compose: sky under scene
  X=f2;drawSky(t,e,S);f2.drawImage(LC,0,0);X=g}
function clampCam(c){const cw=W/c.z,ch=H/c.z;c.x=clamp(c.x,cw/2,W-cw/2);c.y=clamp(c.y,ch/2,H-ch/2)}
const fmt=new Intl.DateTimeFormat('en-GB',{timeZone:opts.tz||'Europe/Madrid',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
let hCache=0,hAt=-1e9;
function hourNow(){if(fixedHour!==null)return fixedHour;const now=performance.now();if(now-hAt>500){const p=fmt.formatToParts(new Date()),v=k=>+p.find(q=>q.type===k).value;hCache=v('hour')+v('minute')/60+v('second')/3600;hAt=now}return hCache}
function tFromHour(h){h=((h%24)+24)%24;if(h<18.5)h+=24;for(let i=0;i+1<CLK.length;i++){const a=CLK[i],b=CLK[i+1];if(h>=a[1]&&h<=b[1])return a[0]+(b[0]-a[0])*(h-a[1])/(b[1]-a[1])}return 0}
function frame(now){if(!running)return;const dtR=Math.min(.1,(now-last)/1000);last=now;
  if(!paused){if(REAL)t=tFromHour(hourNow());else t=(t+dtR*speed/CYCLE)%1}const dt=paused?0:dtR*speed;ANIM+=dt;
  render(dt);prevT=t;const k=Math.min(1,dtR*7);for(const q of['z','x','y']){cam[q]+=(camT[q]-cam[q])*k;if(Math.abs(camT[q]-cam[q])<.01)cam[q]=camT[q]}
  clampCam(camT);clampCam(cam);const cw=W/cam.z,ch=H/cam.z;let x0=cam.x-cw/2,y0=cam.y-ch/2;if(cam.z===camT.z&&Number.isInteger(cam.z)){x0=rnd(x0*cam.z)/cam.z;y0=rnd(y0*cam.z)/cam.z}
  dctx.clearRect(0,0,W,H);dctx.drawImage(FC,x0,y0,cw,ch,0,0,W,H);cv.style.touchAction=cam.z>1.01?'none':'pan-y';raf=requestAnimationFrame(frame)}


/* ======================================================= camera & input */
function setZoom(z,x,y){camT.z=z;if(x!==undefined){camT.x=x;camT.y=y}clampCam(camT)}
function stepZoom(dir,sx,sy){const nz=dir>0?(ZL.find(v=>v>camT.z+.01)??ZL[ZL.length-1]):([...ZL].reverse().find(v=>v<camT.z-.01)??1);
  if(sx===undefined){setZoom(nz);return}const fx=(sx-(camT.x-W/camT.z/2))/(W/camT.z),fy=(sy-(camT.y-H/camT.z/2))/(H/camT.z);setZoom(nz,sx-(fx-.5)*W/nz,sy-(fy-.5)*H/nz)}
function toScene(e){const r=cv.getBoundingClientRect(),cw=W/cam.z,ch=H/cam.z;return[cam.x-cw/2+(e.clientX-r.left)/r.width*cw,cam.y-ch/2+(e.clientY-r.top)/r.height*ch]}
if(opts.wheel){let wAcc=0,wT=0;cv.addEventListener('wheel',e=>{if(!e.ctrlKey&&!e.metaKey)return;e.preventDefault();const now=performance.now();if(now-wT>250)wAcc=0;wT=now;wAcc+=e.deltaY*(e.deltaMode===1?30:1);
  if(Math.abs(wAcc)>=50){const[sx,sy]=toScene(e);stepZoom(wAcc<0?1:-1,sx,sy);wAcc=0}},{passive:false})}
cv.addEventListener('dblclick',e=>{const[sx,sy]=toScene(e);stepZoom(e.shiftKey?-1:1,sx,sy)});
const ptrs=new Map();let pinch=null;
cv.addEventListener('pointerdown',e=>{ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY});if(cam.z>1.01||ptrs.size===2){try{cv.setPointerCapture(e.pointerId)}catch(_){}cv.style.cursor='grabbing'}
  if(ptrs.size===2){const[a,b]=[...ptrs.values()];pinch={d:Math.hypot(a.x-b.x,a.y-b.y),z:camT.z}}});
cv.addEventListener('pointermove',e=>{if(!ptrs.has(e.pointerId))return;const pr=ptrs.get(e.pointerId),r=cv.getBoundingClientRect();
  if(ptrs.size===1&&cam.z>1.01){const dx=(e.clientX-pr.x)/r.width*W/cam.z,dy=(e.clientY-pr.y)/r.height*H/cam.z;camT.x-=dx;camT.y-=dy;cam.x-=dx;cam.y-=dy;clampCam(camT);clampCam(cam)}
  pr.x=e.clientX;pr.y=e.clientY;
  if(ptrs.size===2&&pinch){const[a,b]=[...ptrs.values()];const z=clamp(pinch.z*Math.hypot(a.x-b.x,a.y-b.y)/pinch.d,1,6);const[sx,sy]=toScene({clientX:(a.x+b.x)/2,clientY:(a.y+b.y)/2});
    const fx=(sx-(cam.x-W/cam.z/2))/(W/cam.z),fy=(sy-(cam.y-H/cam.z/2))/(H/cam.z);camT.z=cam.z=z;camT.x=cam.x=sx-(fx-.5)*W/z;camT.y=cam.y=sy-(fy-.5)*H/z;clampCam(camT);clampCam(cam)}});
function endPtr(e){ptrs.delete(e.pointerId);cv.style.cursor=cam.z>1.01?'grab':'';if(ptrs.size<2&&pinch){pinch=null;camT.z=ZL.reduce((a,b)=>Math.abs(b-camT.z)<Math.abs(a-camT.z)?b:a);clampCam(camT)}}
cv.addEventListener('pointerup',endPtr);cv.addEventListener('pointercancel',endPtr);
return{
  start(){if(running)return;running=true;last=performance.now();raf=requestAnimationFrame(frame)},
  stop(){running=false;cancelAnimationFrame(raf)},
  goHuerto(){setZoom(3,384,280)},showAll(){setZoom(1,W/2,H/2)},zoomIn(){stepZoom(1)},zoomOut(){stepZoom(-1)},
  pause(){paused=true},resume(){paused=false},isPaused(){return paused},setSpeed(n){speed=+n||1;REAL=opts.mode!=='cycle'&&speed===1},getSpeed(){return speed},
  setHour(h){fixedHour=(h===null||h===undefined)?null:+h;resetCars()},
  hour(){return clock(t)}};

}
class HuertoDelMar extends HTMLElement{
  connectedCallback(){
    if(this._api){this._io.observe(this);document.addEventListener('visibilitychange',this._vis);return} // vuelve tras un disconnectedCallback (Next mueve el nodo al navegar)
    const root=this.attachShadow({mode:'open'});
    root.innerHTML='<style>:host{display:block;position:relative;line-height:0;background:#000}canvas{display:block;width:100%;height:auto;aspect-ratio:960/536;image-rendering:pixelated;image-rendering:crisp-edges;-webkit-user-select:none;user-select:none}'
      +'.ctl{position:absolute;right:12px;bottom:12px;display:flex;gap:6px;line-height:1}'
      +'.ctl button{font:500 13px/1 "Space Mono",ui-monospace,monospace;color:#ff7a2e;background:rgba(0,0,0,.72);border:1px solid #ff7a2e;border-radius:999px;min-width:40px;height:40px;padding:0 12px;cursor:pointer;display:flex;align-items:center;justify-content:center}'
      +'.ctl button[aria-pressed=true]{background:#ff7a2e;color:#000}.ctl button:focus-visible{outline:2px solid #fff;outline-offset:2px}.ctl[hidden]{display:none}</style>'
      +'<canvas width="960" height="536" role="img" aria-label="Animación en pixel art del barrio y el Huerto del Mar"></canvas>'
      +'<div class="ctl" part="controls"><button data-a="pp" aria-label="Pausa" aria-pressed="false"></button><button data-s="1" aria-pressed="true">×1</button><button data-s="2" aria-pressed="false">×2</button><button data-s="4" aria-pressed="false">×4</button></div>';
    const cv=root.querySelector('canvas');
    this._api=createScene(cv,{mode:this.getAttribute('mode')||'realtime',speed:this.getAttribute('speed')||1,tz:this.getAttribute('tz')||'Europe/Madrid',wheel:this.hasAttribute('wheel-zoom')});
    const ctl=root.querySelector('.ctl'),pp=ctl.querySelector('[data-a=pp]');ctl.hidden=this.hasAttribute('no-controls');
    const ICO={pause:'<svg width="12" height="14" viewBox="0 0 12 14" aria-hidden="true"><rect x="1" y="1" width="3.5" height="12" fill="currentColor"/><rect x="7.5" y="1" width="3.5" height="12" fill="currentColor"/></svg>',play:'<svg width="12" height="14" viewBox="0 0 12 14" aria-hidden="true"><path d="M2 1l9 6-9 6z" fill="currentColor"/></svg>'};
    this._sync=()=>{const p=this._api.isPaused();pp.innerHTML=p?ICO.play:ICO.pause;pp.setAttribute('aria-label',p?'Seguir':'Pausa');pp.setAttribute('aria-pressed',p);ctl.querySelectorAll('[data-s]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.s===this._api.getSpeed()))};
    pp.addEventListener('click',()=>{this._api.isPaused()?this._api.resume():this._api.pause();this._sync()});
    ctl.querySelectorAll('[data-s]').forEach(b=>b.addEventListener('click',()=>{this._api.setSpeed(+b.dataset.s);this._sync()}));
    this._sync();
    const reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
    this._io=new IntersectionObserver(es=>{for(const e of es){if(e.isIntersecting)this._api.start();else this._api.stop()}},{rootMargin:'100px'});
    this._io.observe(this);
    this._vis=()=>{if(document.hidden)this._api.stop();else if(this._inView())this._api.start()};document.addEventListener('visibilitychange',this._vis);
    if(reduce)this._api.start();
  }
  _inView(){const r=this.getBoundingClientRect();return r.bottom>0&&r.top<innerHeight}
  disconnectedCallback(){if(this._api)this._api.stop();if(this._io)this._io.disconnect();document.removeEventListener('visibilitychange',this._vis)}
  goHuerto(){this._api&&this._api.goHuerto()} showAll(){this._api&&this._api.showAll()}
  zoomIn(){this._api&&this._api.zoomIn()} zoomOut(){this._api&&this._api.zoomOut()}
  setHour(h){this._api&&this._api.setHour(h)} hour(){return this._api?this._api.hour():''}
  pause(){this._api&&(this._api.pause(),this._sync())} resume(){this._api&&(this._api.resume(),this._sync())} setSpeed(n){this._api&&(this._api.setSpeed(n),this._sync())}
}
if(!customElements.get('huerto-del-mar'))customElements.define('huerto-del-mar',HuertoDelMar);
})();
