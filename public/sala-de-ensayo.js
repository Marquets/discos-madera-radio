/*! Sala de ensayo · pixel art animado (Discos Madera)
 *  La casa en corte: la calle arriba y, en el garaje de debajo, la sala. Llega la banda,
 *  enciende las luces, ensaya y se va; el último apaga. Todo se dibuja con código.
 *
 *  Uso:
 *    <script src="sala-de-ensayo.js" defer></script>
 *    <sala-de-ensayo></sala-de-ensayo>
 *
 *  Atributos:
 *    wheel-zoom   permite acercar con la rueda del ratón (por defecto, doble clic y pellizco)
 *    no-controls  oculta los botones
 *
 *  Métodos (document.querySelector('sala-de-ensayo')...):
 *    goSala()  showAll()  zoomIn()  zoomOut()  pause()  resume()  setSpeed(1|2|4)  seek(segundos)   // el bucle dura 240 s
 */
(()=>{
function createScene(cv,opts){

/* ======================================================= base */
const W=960,H=536,CYCLE=240;
// el sótano se ve en una perspectiva de un punto; x en metros (26 px/m en el plano del corte), h altura, z fondo desde el corte
const GLV=300,RY=322,FY=416,VX=736,VY=374,KS=.6,DZ=4.5,PXM=26,EYE=(FY-VY)/PXM,CAMXM=VX/PXM;
const sOf=z=>1/(1+z/DZ*(1/KS-1));
const P=(x,h,z)=>{const s=sOf(z);return[VX+(x*PXM-VX)*s,VY+(FY-h*PXM-VY)*s,s]};
function mk(w=W,h=H){const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.imageSmoothingEnabled=false;return[c,x]}
const dctx=cv.getContext('2d');dctx.imageSmoothingEnabled=false;
const[FC,fc]=mk(),[EXT,ext]=mk(),[FOL,fol]=mk(),[UND,und]=mk(),[EF,ef]=mk(),[MK,mkx]=mk();
let X=fc;const rnd=Math.round;
const ID={x:0,y:0,m:1};let T=ID;
const at=(x,y,m=1)=>T={x:rnd(x),y:rnd(y),m};
const atW=(x,h,z,m=1)=>{const p=P(x,h,z);return at(p[0],p[1],m)};
function fr(x,y,w,h,c){let a=T.x+x*T.m,b=T.x+(x+w)*T.m;if(b<a)[a,b]=[b,a];const X0=rnd(a),Y0=rnd(T.y+y);X.fillStyle=c;X.fillRect(X0,Y0,Math.max(1,rnd(b)-X0),Math.max(1,rnd(T.y+y+h)-Y0))}
const px=(x,y,c)=>fr(x,y,1,1,c);
function line(x0,y0,x1,y1,c,w=1){const a=[T.x+x0*T.m,T.y+y0],b=[T.x+x1*T.m,T.y+y1],o=(w-1)/2,n=Math.max(Math.abs(b[0]-a[0]),Math.abs(b[1]-a[1]))|0;X.fillStyle=c;
  for(let i=0;i<=n;i++){const f=n?i/n:0;X.fillRect(rnd(a[0]+(b[0]-a[0])*f-o),rnd(a[1]+(b[1]-a[1])*f-o),w,w)}}
function ell(cx,cy,rx,ry,c){X.fillStyle=c;const sx=T.x+cx*T.m,sy=T.y+cy;for(let dy=-ry;dy<=ry;dy++){const hw=ry?rnd(rx*Math.sqrt(Math.max(0,1-(dy/(ry+.5))**2))):rx;X.fillRect(rnd(sx-hw),rnd(sy+dy),hw*2+1,1)}}
function polyS(pts,c){let y0=1e9,y1=-1e9;for(const p of pts){y0=Math.min(y0,p[1]);y1=Math.max(y1,p[1])}X.fillStyle=c;
  for(let y=Math.floor(y0);y<=Math.ceil(y1);y++){const yc=y+.5,xs=[];
    for(let i=0;i<pts.length;i++){const a=pts[i],b=pts[(i+1)%pts.length];if((a[1]<=yc&&b[1]>yc)||(b[1]<=yc&&a[1]>yc))xs.push(a[0]+(yc-a[1])/(b[1]-a[1])*(b[0]-a[0]))}
    xs.sort((a,b)=>a-b);for(let i=0;i+1<xs.length;i+=2){const xa=rnd(xs[i]),xb=rnd(xs[i+1]);if(xb>xa)X.fillRect(xa,y,xb-xa,1)}}}
const poly=(pts,c)=>polyS(pts.map(p=>[T.x+p[0]*T.m,T.y+p[1]]),c);
const q3=(pts,c)=>polyS(pts.map(p=>P(p[0],p[1],p[2])),c);
function line3(a,b,c,w=1){const t=T;T=ID;const p=P(...a),q=P(...b);line(p[0],p[1],q[0],q[1],c,w);T=t}
function box3(x0,x1,y0,y1,z0,z1,cf,ct,cs){
  if(x0>CAMXM)q3([[x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0]],cs);if(x1<CAMXM)q3([[x1,y0,z0],[x1,y0,z1],[x1,y1,z1],[x1,y1,z0]],cs);
  if(y1<EYE)q3([[x0,y1,z0],[x1,y1,z0],[x1,y1,z1],[x0,y1,z1]],ct);if(y0>EYE)q3([[x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1]],ct);
  q3([[x0,y0,z0],[x1,y0,z0],[x1,y1,z0],[x0,y1,z0]],cf)}
// pinta una superficie del sótano: pt(u,v)→[x,h,z], fn(u,v)→color o nada
function decal(pt,fn){const a=P(...pt(0,0)),b=P(...pt(1,0)),c=P(...pt(0,1)),nu=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])*1.6)+1,nv=Math.ceil(Math.hypot(c[0]-a[0],c[1]-a[1])*1.6)+1;
  for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const fu=(i+.5)/nu,fv=(j+.5)/nv,col=fn(fu,fv);if(!col)continue;const p=P(...pt(fu,fv));X.fillStyle=col;X.fillRect(Math.floor(p[0]),Math.floor(p[1]),1,1)}}
function hash(n){n=Math.imul(n|0,374761393)+668265263|0;n=Math.imul(n^(n>>>13),1274126177);return((n^(n>>>16))>>>0)/4294967296}
function rng(s){return()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,f)=>a+(b-a)*f;
const sstep=(a,b,v)=>{v=clamp((v-a)/(b-a),0,1);return v*v*(3-2*v)};
function hex(c){return[parseInt(c.slice(1,3),16),parseInt(c.slice(3,5),16),parseInt(c.slice(5,7),16)]}
const h2=v=>clamp(rnd(v),0,255).toString(16).padStart(2,'0');
function sh(c,a){const[r,g,b]=hex(c);return'#'+h2(r+a)+h2(g+a)+h2(b+a)}
const mixA=(a,b,f)=>[lerp(a[0],b[0],f),lerp(a[1],b[1],f),lerp(a[2],b[2],f)];
const toH=a=>'#'+h2(a[0])+h2(a[1])+h2(a[2]);
const GOLD='#c9a24c',GOLDL='#ecd286',STAND='#2a2a2e',CHROME='#a9adb3';
function tex(x0,y0,w,h,base,amp,seed){const b=hex(base);for(let y=y0;y<y0+h;y++)for(let x=x0;x<x0+w;x++){const v=(hash(x*73+y*977+seed)-.5)*amp;X.fillStyle=toH(b.map(c=>c+v));X.fillRect(x,y,1,1)}}

/* ======================================================= la calle (fondo fijo) */
X=ext;
// casa de la izquierda
tex(0,150,170,150,'#c9a07a',10,1);poly([[-8,152],[34,120],[136,120],[178,152]],'#b5502f');for(let y=124;y<152;y+=4)for(let x=0;x<176;x+=6)px(x+(y%8?3:0),y,'#9a3f24');
for(const wx of[24,104]){fr(wx,176,34,30,'#e9e2d4');fr(wx+3,179,28,24,'#3d4a58');fr(wx+16,179,2,24,'#e9e2d4');fr(wx-5,176,5,30,'#4e6b4c');fr(wx+34,176,5,30,'#4e6b4c')}
tex(0,262,170,38,'#a8543e',12,2);fr(0,260,170,2,'#b9644c');
// la casa: planta alta de pizarra con el tejado curvo, fachada roja, ojo de buey
tex(290,150,236,150,'#b13e33',12,3);tex(300,98,112,52,'#b13e33',12,4);
for(let y=96;y<150;y++)for(let x=410;x<524;x++){const u=(x+(y>>2)%2*3)%6,v=y%4;px(x,y,v===0?'#7f8388':u===0?'#868a8f':hash(x*7+y)<.2?'#9a9ea3':'#909499')}
fr(438,104,62,38,'#e9e6df');fr(441,107,56,32,'#2e4058');fr(468,107,2,32,'#e9e6df');fr(441,122,56,2,'#e9e6df');for(let i=0;i<6;i++)px(444+i*3,110+i,'#6f8aa6');
for(let x=398;x<=550;x++){const t=(x-398)/152,y=rnd(96-Math.sin(t*Math.PI*.55)*24);fr(x,y,1,(x<524?96:y+7)-y,x<524?'#9a9ea4':'#6d7177');fr(x,y-2,1,2,'#e2e5e8');px(x,y,'#b9bdc2')}
fr(300,92,100,5,'#8a8e94');for(let x=302;x<400;x+=4)line(x,84,x,92,'#3a3a3c');fr(300,83,100,1,'#3a3a3c');
fr(328,174,66,32,'#2a2522');fr(331,177,60,26,'#2c3440');for(let y=179;y<203;y+=3)fr(331,y,60,1,'#6f6a62');fr(326,206,70,3,'#8c8f94');
X.fillStyle='#e9e6df';ell(456,190,12,12,'#e9e6df');ell(456,190,9,9,'#384554');fr(447,190,19,1,'#e9e6df');fr(456,181,1,19,'#e9e6df');px(452,186,'#6f8aa6');px(453,185,'#6f8aa6');
fr(414,208,92,4,'#8c8f94');fr(418,212,84,20,'#252a31');for(let x=420;x<500;x+=12)fr(x,212,1,20,'#4a4f56');
fr(522,150,3,104,'#8c8f94');fr(290,240,236,3,'#9a3329');
// casa beige de la derecha con su torre blanca
tex(588,106,176,150,'#d6ae8a',10,5);fr(586,102,180,6,'#ece6da');fr(588,106,8,150,'#e2c2a2');
for(const[wx,wy]of[[608,124],[652,124],[608,186],[652,186],[700,186]]){fr(wx,wy,22,34,'#f1eee8');fr(wx+3,wy+3,16,28,'#5a86b4');fr(wx+10,wy+3,2,28,'#f1eee8');px(wx+5,wy+6,'#a9c8e6')}
tex(728,62,52,196,'#e9e6e0',6,6);for(let y=80;y<250;y+=26)fr(728,y,52,4,'#cfccc6');fr(732,56,44,8,'#3a3a3c');fr(728,64,52,2,'#bdbab4');
tex(566,252,200,48,'#c9c3b8',10,7);for(let i=0;i<50;i++){const x=566+i*4;ell(x,240+Math.sin(i)*2,4,4,['#3e6e32','#4f8a3c','#2f5a2a'][i%3])}
fr(640,250,120,50,'#7e8084');for(let k=0;k<3;k++){fr(642+k*40,252,38,48,'#a8aaac');fr(642+k*40,252,38,1,'#c4c6c8');fr(660+k*40,256,1,40,'#939598')}
tex(556,246,10,54,'#a83a30',10,8);tex(760,246,10,54,'#a83a30',10,9);
// casa blanca del fondo a la derecha
tex(800,150,160,150,'#e2dfd8',8,10);poly([[792,152],[840,116],[930,116],[968,152]],'#5a5a60');for(let y=120;y<152;y+=4)for(let x=800;x<960;x+=6)px(x+(y%8?3:0),y,'#46464c');
for(const wx of[820,880])for(const wy of[170,220]){fr(wx,wy,26,30,'#f5f3ee');fr(wx+3,wy+3,20,24,'#4a5a6a');fr(wx+12,wy+3,2,24,'#f5f3ee')}
tex(770,262,190,38,'#d8d4cc',8,11);ell(920,200,26,34,'#3f6a34');ell(910,190,18,22,'#4f8a3c');fr(918,232,4,30,'#5a4632');
// abedul (tronco detrás del muro)
function trunk(pts,w){for(let i=0;i+1<pts.length;i++){const a=pts[i],b=pts[i+1],n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1]));
  for(let k=0;k<=n;k++){const f=k/n,x=lerp(a[0],b[0],f),y=lerp(a[1],b[1],f),ww=Math.max(1,rnd(lerp(w[i],w[i+1],f)));fr(x-ww/2,y,ww,1,'#ece8de');px(x+ww/2-1,y,'#c9c3b6');if(hash(rnd(y)*13+rnd(x))<.18)fr(x-ww/2,y,Math.max(1,ww-1),1,'#2a2622')}}}
trunk([[318,300],[312,200],[322,120],[338,70]],[6,5,3,2]);trunk([[292,300],[284,210],[270,140],[252,86]],[5,4,3,2]);trunk([[300,250],[350,170],[392,128]],[3,2,1]);
for(const[a,b]of[[[322,140],[230,70]],[[322,120],[410,60]],[[284,190],[190,130]],[[270,150],[160,110]],[[338,90],[300,40]],[[312,200],[400,150]]])line(a[0],a[1],b[0],b[1],'#5a4e44');
// muro rojo con la placa, los buzones y la puerta (la puerta se pinta aparte)
tex(168,252,392,48,'#b8463a',12,12);fr(168,250,392,3,'#c9574a');for(let x=168;x<560;x++)if(hash(x*3)<.5)fr(x,292+rnd(hash(x)*4),1,8,'#9a3a30');
fr(278,266,32,18,'#d8d6cf');for(let i=0;i<4;i++)fr(281,269+i*4,24-i*4,1,'#8a8880');fr(392,260,12,26,'#c9c7c0');fr(394,263,8,2,'#8a8880');
fr(412,276,14,15,'#e6e4df');for(let i=0;i<6;i++)fr(414+(i%2)*6,278+(i>>1)*4,5,3,['#e05a3a','#4a8ad0','#f0c040','#5aa85a','#c84ad0','#e8e8e8'][i]);fr(466,258,5,8,'#e8642a');
// hiedra y bambú
{const r=rng(5);for(let i=0;i<70;i++){const x=480+r()*60,y=150+r()*70;line(x,y,x+(r()-.5)*4,y+16+r()*12,['#7aa84a','#8ab85a','#5f8f3a'][i%3])}
  for(let i=0;i<40;i++){const a=r()*6.28,rr=Math.sqrt(r())*.8;ell(514+Math.cos(a)*rr*44,258+Math.sin(a)*rr*46,7,6,'#2f5a2a')}
  for(let i=0;i<5200;i++){const a=r()*6.28,rr=Math.sqrt(r()),x=514+Math.cos(a)*rr*48,y=256+Math.sin(a)*rr*52;if(y>300)continue;px(x,y,['#2f5a2a','#3e6e32','#4f8a3c','#5f9a46','#2a4a24'][Math.floor(r()*5)])}}
// poste de madera, farola y cables
tex(402,52,7,248,'#7d6b52',14,13);fr(408,52,1,248,'#5e5040');fr(388,62,36,3,'#6d5d46');for(const x of[390,404,420])fr(x,59,2,3,'#e8e8e8');fr(410,150,8,18,'#9a9c9e');fr(411,152,6,2,'#e05a3a');
line(408,118,428,112,'#4a4a4c');fr(424,111,10,3,'#4a4a4c');fr(425,114,8,1,'#d8d4c0');
function wire(a,b,sag){const n=Math.ceil(Math.abs(b[0]-a[0]));for(let i=0;i<=n;i++){const f=i/n;px(lerp(a[0],b[0],f),lerp(a[1],b[1],f)+Math.sin(f*Math.PI)*sag,'#2a2a2e')}}
wire([0,48],[390,60],10);wire([0,62],[390,63],8);wire([420,60],[960,28],12);wire([420,61],[960,44],14);wire([404,60],[960,70],18);wire([0,30],[960,8],16);
// acera y calle
for(let y=300;y<306;y++)for(let x=0;x<W;x++)px(x,y,x%14===0||y===303?'#a49d92':hash(x*7+y*31)<.15?'#c6bfb3':'#bdb6aa');
fr(0,306,W,2,'#d9d5cd');tex(0,308,W,14,'#4b4d53',10,14);fr(0,308,W,1,'#3a3b40');ell(560,315,6,1,'#3a3b40');
// el follaje del abedul, delante de todo lo de arriba
X=fol;{const r=rng(17),C=['#e0902c','#f0b040','#c8701e','#f2c75a','#d9801f','#b8651a'];
  for(let i=0;i<3200;i++){const a=r()*6.28,rr=Math.sqrt(r()),x=300+Math.cos(a)*rr*175,y=125+Math.sin(a)*rr*100;if(hash(rnd(x/14)*31+rnd(y/12)*7)<.3)continue;
    const len=4+r()*20,col=C[Math.floor(r()*C.length)];for(let k=0;k<len;k+=1+(r()<.4))px(x+Math.sin(k*.3)*1.2,y+k,k%3?col:sh(col,-18))}}
X=fc;

/* ======================================================= el sótano en corte (fondo fijo) */
X=und;
for(let y=RY;y<H;y++)for(let x=0;x<W;x++){const v=hash(x*31+y*1013),d=(y-RY)/(H-RY);let c=mixA([118,86,58],[70,50,34],d);if(v<.06)c=c.map(q=>q*.82);else if(v>.95)c=c.map(q=>q*1.12);if(y<325)c=[47,48,52];else if(y<332)c=v<.3?[140,130,114]:[118,110,96];px(x,y,toH(c))}
{const r=rng(23);for(let i=0;i<120;i++){const x=r()*W,y=336+r()*200;if(x>404&&x<862&&y<442)continue;ell(x,y,1+r()*3,1+r()*2,['#8a8378','#7a7268','#9a9286'][i%3])}
  for(let i=0;i<9;i++){let x=250+r()*110,y=334;for(let k=0;k<40;k++){px(x,y,'#4e3622');x+=(r()-.5)*2.4;y+=1;if(x>404)break}}}
ell(120,356,13,13,'#9a958c');ell(120,356,10,10,'#2a2420');ell(900,350,6,6,'#7d8a96');ell(900,350,4,4,'#2a3038');fr(0,396,W,2,'#5a4836');
for(let x=0;x<W;x+=1)if(x<404||x>862)px(x,397,hash(x)<.5?'#3a4a6a':'#5a4836');
{let wx=210,wy=480;for(let k=0;k<14;k++){px(wx+k,wy+Math.round(Math.sin(k*.9)),'#c97a7a')}}
function concrete(x0,y0,w,h){for(let y=y0;y<y0+h;y++)for(let x=x0;x<x0+w;x++){const v=hash(x*7+y*131);px(x,y,(x+y)%6===0?'#6e6c68':v<.08?'#a3a09a':'#8c8a85')}}
// interiores: cada píxel mira qué pared, suelo o techo toca
const SP={gar:{x0:420/PXM,x1:620/PXM,h:2.7},sala:{x0:626/PXM,x1:846/PXM,h:2.7}};
const CUR0=hex('#1f2126'),CUR1=hex('#5a5d66');
function curtain(u,h,k){if(h>2.56)return[30,30,34];if(h>2.5)return hex('#2742a8');let v=(Math.sin(u*26+Math.sin(u*3)*2)*.6+Math.sin(u*9+1)*.4+1)/2;if(h>2.38)v-=(u*26%6.28<2)?.3:0;if(h<.06)v-=.25;return mixA(CUR0,CUR1,clamp(v,0,1)).map(c=>c*k)}
function rug(U,V,w,h,Pp){const d=Math.min(U,w-U,V,h-V);
  if(d<3)return Pp.edge;if(d<11)return(Math.floor(U/6)+Math.floor(V/6))%2?Pp.acc:Pp.bord;if(d<14)return Pp.edge;if(d<17)return Pp.dark;
  const per=w/Math.max(1,Math.round(w/95)),k=Math.abs(U%per-per/2)+Math.abs(V-h/2)*1.3;if(k<44){if(k<7)return Pp.dark;if(k<15)return Pp.acc;if(k<26)return Pp.edge;if(k<31)return Pp.dark;return Pp.med}
  return hash((U>>3)*91+(V>>3)*7)<.08?Pp.acc:Pp.field}
const RUGS=[
  {x0:25.4,x1:31.6,z0:.2,z1:4.2,f:(U,V,w,h)=>Math.min(V,h-V,U,w-U)<3?'#932a23':hash((U>>2)*7+(V>>2)*31)<.2?'#a8322a':'#b9392f'},
  {x0:24.3,x1:27.4,z0:.1,z1:2.8,fr:1,f:(U,V,w,h)=>rug(U,V,w,h,{field:'#a43a2b',bord:'#6b2420',acc:'#e0b97c',edge:'#ead9b4',dark:'#2c3a5a',med:'#c9572e'})},
  {x0:27.2,x1:29.4,z0:2.9,z1:4.45,fr:1,f:(U,V,w,h)=>rug(U,V,w,h,{field:'#33456a',bord:'#7a2a24',acc:'#d9b37a',edge:'#e7d6b4',dark:'#1d2438',med:'#b8452f'})}];
function shade(k,sp,x,h,z){
  if(k==='gar'){if(sp==='floor'){if((x-20.6)**2+(z-2.6)**2*3<.5)return[70,68,64];const v=hash((x*40|0)*17+(z*40|0)*101);return v<.1?[128,124,116]:[143,139,130]}
    if(sp==='ceil')return(x*PXM|0)%31<3?[150,146,138]:[183,178,168];const k2=sp==='left'?.86:1;return(h<1.0?(h>.96?[120,116,108]:[141,135,124]):hash((x*20|0)+(h*30|0)*7+(z*20|0)*13)<.05?[200,192,176]:[216,209,192]).map(c=>c*k2)}
  if(sp==='back')return curtain(x,h,1);if(sp==='left')return curtain(z,h,.8);if(sp==='right')return curtain(z,h,.9);
  if(sp==='ceil')return z>4.15||x<SP.sala.x0+.25||x>SP.sala.x1-.25?((x*30|0)+(z*30|0))%2?[29,29,32]:[43,43,48]:[226,222,213];
  let cc=null;for(const r of RUGS){if(z<r.z0||z>r.z1)continue;const U=(x-r.x0)*100,V=(z-r.z0)*100,w=(r.x1-r.x0)*100,hh=(r.z1-r.z0)*100;if(U>=0&&U<=w)cc=r.f(U|0,V|0,w,hh);else if(r.fr&&(U>-7&&U<0||U>w&&U<w+7)&&(V>>1)%2===0)cc='#ece2cc'}
  if(cc)return hex(cc);const v=hash((x*60|0)*17+(z*60|0)*101);return hex(v<.05?'#a89452':v<.55?'#b9a862':'#b4a35c')}
{const img=und.getImageData(0,0,W,H),D=img.data;
  for(const k in SP){const s=SP[k],x0=rnd(s.x0*PXM),x1=rnd(s.x1*PXM),top=k==='gar'?RY:rnd(FY-s.h*PXM);
    for(let Y=top;Y<FY;Y++)for(let Xp=x0;Xp<x1;Xp++){const dx=Xp+.5-VX,dy=Y+.5-VY;let best=KS,sp='back';
      const cand=(sv,n)=>{if(sv>best&&sv<=1){best=sv;sp=n}};
      if(dy>0)cand(dy/(FY-VY),'floor');
      if(dy<0){const sv=dy/(FY-s.h*PXM-VY),xw=(VX+dx/sv)/PXM;if(k!=='gar'||xw>500/PXM)cand(sv,'ceil');else cand(dy/(RY-VY),'ceil')}
      if(dx<0)cand(dx/(s.x0*PXM-VX),'left');if(dx>0)cand(dx/(s.x1*PXM-VX),'right');
      const xw=(VX+dx/best)/PXM,hw=(FY-(VY+dy/best))/PXM,zw=DZ*(1/best-1)/(1/KS-1);let c=shade(k,sp,xw,hw,zw);
      const dk=.78+.22*best;const i=(Y*W+Xp)*4;D[i]=c[0]*dk;D[i+1]=c[1]*dk;D[i+2]=c[2]*dk;D[i+3]=255}}
  und.putImageData(img,0,0)}
// losas y muros cortados
concrete(500,336,352,10);concrete(414,322,6,106);concrete(846,336,6,92);concrete(620,346,6,70);concrete(414,416,438,12);concrete(406,428,22,12);concrete(838,428,22,12);concrete(410,322,90,4);
// escalera desde la puerta de la calle hasta el garaje
const STN=14,ST0=16.25,ST1=19.85,STH=(FY-RY)/PXM;
for(let i=0;i<STN;i++){const xa=ST0+(ST1-ST0)*i/STN,xb=ST0+(ST1-ST0)*(i+1)/STN,ht=STH*(1-(i+.6)/STN);T=ID;box3(xa,xb,0,ht,0,1,'#8c8a85','#c2bdb2','#a8a398');const p=P(xa,ht,0),q=P(xb,ht,0);line(p[0],p[1],q[0],p[1],'#6e6c68')}
line3([ST0,STH+.9,.95],[ST1,.9,.95],'#3a3a3e');line3([ST0,STH,.95],[ST0,STH+.9,.95],'#3a3a3e');
const GAR=[[420,RY],[500,RY],[500,346],[620,346],[620,FY],[420,FY]],SAL=[[626,346],[846,346],[846,FY],[626,FY]];
function clipTo(ctx,poly2){ctx.save();ctx.beginPath();poly2.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.closePath();ctx.clip()}
// el garaje: estantería, lavadora, bici, cajas y aspiradora
clipTo(und,GAR);
T=ID;box3(20.4,23.5,0,2.05,4.05,4.5,'#5a5d62','#6a6d72','#4a4d52');
for(const hh of[.05,.6,1.15,1.7]){box3(20.4,23.5,hh,hh+.04,4.05,4.5,'#7a7d82','#8a8d92','#6a6d72');let x=20.5;const r=rng(hh*100|0);while(x<23.3){const w=.25+r()*.4,bh=.2+r()*.3;box3(x,Math.min(23.4,x+w),hh+.04,hh+.04+bh,4.08,4.45,['#c8a272','#b5884f','#6a8ab0','#c84a3a','#e8e4da'][Math.floor(r()*5)],'#d8b888','#a0784a');x+=w+.05}}
for(const x of[20.4,23.46])box3(x,x+.04,0,2.05,4.05,4.1,'#4a4d52','#4a4d52','#4a4d52');
box3(17.9,18.7,0,.88,3.8,4.45,'#eceae4','#f4f2ee','#d8d6d0');{const p=P(18.3,.5,3.8);at(p[0],p[1]);ell(0,0,4,4,'#9aa0a8');ell(0,0,3,3,'#3a4654');T=ID}
{at(...P(21.6,0,3.4));line(-12,-1,12,-1,'#2a2a2e');ell(-9,-5,4,4,'#1d1d20');ell(-9,-5,3,3,'#b9b6b0');ell(9,-5,4,4,'#1d1d20');ell(9,-5,3,3,'#b9b6b0');line(-9,-5,0,-12,'#c84a3a');line(0,-12,9,-5,'#c84a3a');line(-3,-12,7,-12,'#c84a3a');line(-9,-5,-3,-12,'#c84a3a');fr(-4,-14,4,1,'#1d1d20');line(7,-12,8,-15,'#1d1d20');T=ID}
for(const[x,z,c]of[[19.6,2.3,'#c8a272'],[19.9,2.1,'#b5884f']])box3(x,x+.45,0,.4,z,z+.4,c,sh(c,14),sh(c,-14));
{at(...P(21.0,0,1.9));fr(-3,-5,7,5,'#e8c020');fr(-3,-5,7,1,'#f4d850');fr(-2,-1,2,1,'#1d1d20');fr(2,-1,2,1,'#1d1d20');line(3,-5,6,-13,'#1d1d20');fr(5,-15,3,2,'#1d1d20');T=ID}
{at(...P(17.0,1.6,4.45));for(let i=0;i<3;i++){line(i*5,0,i*5,2,'#2a2a2e');fr(i*5-2,2,5,9,['#5a3a2a','#2f4a6a','#6a6a4a'][i])}T=ID}
// cartel de salida sobre la puerta de la sala
{const p=P(23.1,2.25,.5);at(p[0],p[1]);line(0,-6,0,-3,'#5a5a5a');fr(-8,-3,16,7,'#f2eee6');const F={E:[7,4,6,4,7],X:[5,5,2,5,5],I:[7,2,2,2,7],T:[7,2,2,2,2]};'EXIT'.split('').forEach((ch,i)=>F[ch].forEach((row,j)=>{for(let k=0;k<3;k++)if(row&(4>>k))px(-7+i*4+k,-2+j,'#c62a22')}));T=ID}
und.restore();clipTo(und,SAL);
// la sala: paneles naranjas, cuadro, sofá, lámpara de papel, altavoz, Peavey, lámpara de pie, piano
q3([[27.6,0,4.44],[28.75,0,4.44],[28.8,2.25,4.49],[27.65,2.25,4.49]],'#e2652a');q3([[27.6,0,4.44],[27.66,0,4.44],[27.71,2.25,4.49],[27.65,2.25,4.49]],'#c4521f');
q3([[30.5,0,4.44],[31.3,0,4.44],[31.32,2.1,4.49],[30.52,2.1,4.49]],'#e2652a');
decal((u,v)=>[29.5+u*.6,1.95-v*.7,4.49],(u,v)=>{const dx=u-.5,dy=v-.55;if(u<.05||u>.95||v<.04||v>.96)return'#2a2420';if(dx*dx*1.2+dy*dy<.04)return dx*dx+dy*dy<.004?'#3a2a20':'#f3c79a';return u>v*.8?'#3c7fc0':'#f08a2a'});
box3(24.2,26.1,.05,.42,3.85,4.48,'#8a7d5e','#b4a680','#9a8d69');box3(24.2,26.1,.42,.88,4.25,4.48,'#968965','#a8996f','#9a8d69');box3(24.2,24.45,.42,.65,3.85,4.48,'#9b8e6a','#b0a27c','#a39572');box3(25.85,26.1,.42,.65,3.85,4.48,'#9b8e6a','#b0a27c','#a39572');
decal((u,v)=>[24.3+u*1.7,.86-v*.42,4.25],(u,v)=>(u*14%1<.12&&v*4%1<.25)?'#7e7256':null);box3(24.6,25.0,.42,.6,4.0,4.2,'#3b4f8a','#4a5f9a','#33467c');
const RICE=[24.42,4.25];{at(...P(RICE[0],0,RICE[1]));fr(-3,-34,7,34,'#f3e3bd');for(let y=-32;y<0;y+=4)fr(-3,y,7,1,'#e7d2a6');fr(-3,-34,1,34,'#fbf1d8');T=ID}
{at(...P(26.9,0,4.4));line(0,-20,0,-38,STAND);line(0,-20,-4,0,STAND);line(0,-20,4,0,STAND);fr(-5,-52,10,15,'#18181b');fr(-4,-51,8,11,'#26262a');T=ID}
box3(26.25,26.75,0,.4,4.05,4.45,'#2c3b6e','#34457a','#22305c');decal((u,v)=>[26.25+u*.5,.4-v*.4,4.05],(u,v)=>(u*7|0)%2===0&&(v*6|0)%2===0?'#c9d0e6':null);
box3(26.27,26.73,.4,.9,4.08,4.42,'#151517','#1d1d20','#101012');decal((u,v)=>[26.27+u*.46,.9-v*.5,4.08],(u,v)=>v<.14?(u*10|0)%2?'#a7a9ad':'#8a8c90':u<.06||u>.94||v>.94?'#151517':v>.32&&v<.48&&Math.abs(v-.4-Math.sin(u*14)*.06)<.04&&u>.25&&u<.75?'#e8e8e8':(v*20|0)%2?'#2a2a2c':'#232325');
const FLAMP=[30.0,4.35];{at(...P(FLAMP[0],0,FLAMP[1]));line(0,-36,0,0,'#2a2a2a');fr(-3,0,7,1,'#2a2a2a');poly([[-3,-40],[3,-40],[5,-34],[-5,-34]],'#f6ecd0');T=ID}
box3(31.95,32.5,.62,.88,1.6,3.6,'#141416','#1b1b1e','#18181b');box3(31.86,31.95,.7,.78,1.65,3.55,'#141416','#ece9e2','#141416');
decal((u,v)=>[31.88,.78,1.65+u*1.9],(u)=>{const k=(u*72|0)%7;return k===1||k===2||k===4||k===5?'#18181b':null});
for(const z of[1.65,3.5])box3(32.0,32.1,0,.62,z,z+.05,'#141416','#141416','#141416');
for(const z of[1.7,3.3]){box3(32.05,32.35,.88,1.22,z,z+.22,'#141416','#1c1c1f','#121214');decal((u,v)=>[32.05,1.2-v*.3,z+u*.22],(u,v)=>{const r=(u-.5)**2+(v-.62)**2;return r<.09?(r<.05?'#2a2a2c':'#d8dadd'):null})}
box3(32.1,32.3,.88,.9,2.4,2.7,'#9aa0a8','#b9bec4','#8a9096');q3([[32.28,.9,2.4],[32.28,.9,2.7],[32.28,1.08,2.7],[32.28,1.08,2.4]],'#2a2a2e');
{at(...P(32.3,.88,3.05));line(0,-9,0,0,'#b08a3a');poly([[-3,-13],[3,-13],[4,-8],[-4,-8]],'#f6e4b8');T=ID}
box3(31.15,31.55,.42,.47,2.35,2.85,'#151517','#1f1f22','#121214');for(const[x,z]of[[31.17,2.37],[31.53,2.37],[31.17,2.83],[31.53,2.83]])line3([x,0,z],[x,.42,z],'#151517');
// techo de la sala: nubes, plafones y cables por el suelo
for(const[x0,x1,z0,z1]of[[24.8,27.2,1.2,2.4],[28.6,31.2,2.6,3.8]]){line3([x0+.2,2.7,z0+.2],[x0+.2,2.5,z0+.2],'#8a8a8a');line3([x1-.2,2.7,z0+.2],[x1-.2,2.5,z0+.2],'#8a8a8a');box3(x0,x1,2.42,2.5,z0,z1,'#cfcbc2','#ebe8e1','#dcd8d0')}
line3([28.0,2.7,2.2],[28.0,2.3,2.2],'#8a8a8a');
for(const[x,z]of[[26.0,3.4],[30.2,1.2]])decal((u,v)=>[x-.25+u*.5,2.699,z-.25+v*.5],(u,v)=>{const r=(u-.5)**2+(v-.5)**2;return r<.25?(r<.16?'#fffdf6':'#d6d2c8'):null});
function cable(pts,c){for(let i=0;i+1<pts.length;i++)line3([pts[i][0],0,pts[i][1]],[pts[i+1][0],0,pts[i+1][1]],c)}
cable([[26.5,4.0],[26.0,2.6],[25.6,1.6],[25.3,.9]],'#c0262a');cable([[27.3,1.0],[27.8,2.0],[28.2,3.2]],'#18181a');cable([[30.4,.5],[30.0,1.2],[29.9,1.5]],'#c0262a');cable([[31.6,2.5],[30.8,2.9],[29.4,2.6]],'#2a3b6e');
// interruptor junto a la puerta de la sala
decal((u,v)=>[SP.sala.x0+.001,1.25-v*.14,1.15+u*.1],(u,v)=>Math.abs(u-.5)<.2&&Math.abs(v-.5)<.25?'#d8d2c4':'#f4f1ea');
und.restore();concrete(500,336,352,10);concrete(620,346,6,70);concrete(846,336,6,92);concrete(414,416,438,12);
X=fc;T=ID;

/* ======================================================= luces */
function glowS(r,rgb){const[c,x]=mk(r*2,r*2);const gr=x.createRadialGradient(r,r,0,r,r,r);gr.addColorStop(0,`rgba(${rgb},1)`);gr.addColorStop(.3,`rgba(${rgb},.4)`);gr.addColorStop(1,`rgba(${rgb},0)`);x.fillStyle=gr;x.fillRect(0,0,r*2,r*2);return c}
const GL={warm:glowS(30,'255,190,110'),big:glowS(70,'255,226,180'),small:glowS(7,'255,220,150'),blue:glowS(8,'120,170,255'),red:glowS(3,'255,60,40'),exit:glowS(10,'255,70,50'),lamp:glowS(40,'255,200,120'),win:glowS(12,'255,200,120'),head:glowS(18,'255,240,200')};
function glow(s,x,y,a,sx=1,sy=1){if(a<=.005)return;fc.globalAlpha=Math.min(1,a);fc.drawImage(s,rnd(x-s.width*sx/2),rnd(y-s.height*sy/2),rnd(s.width*sx),rnd(s.height*sy));fc.globalAlpha=1}
const gw=(s,x,h,z,a,sx,sy)=>{const p=P(x,h,z);glow(s,p[0],p[1],a,sx,sy)};
const WINS=[[24,176,34,30,.3],[104,176,34,30,.7],[441,107,56,32,.4],[331,177,60,26,.2],[447,181,19,19,.5],[418,212,84,20,.6],[608,124,22,34,.35],[652,186,22,34,.25],[700,186,22,34,.8],[820,170,26,30,.5],[880,220,26,30,.45]];

/* ======================================================= gente */
const LK={
  drum:{skin:'#d9a383',hair:'#2a1d17',hs:'short',shirt:'#283150',pat:'#c94a3a',pat2:'#3f8f6a',pant:'#2a2a2a',shoe:'#1c1c1c'},
  gtr:{skin:'#e0ae8c',hair:'#1f1714',hs:'short',shirt:'#24305a',pat:'#6a7fb8',pant:'#5f7fa8',shoe:'#1c1c1c',phones:1},
  voc:{skin:'#e6b493',hair:'#3a2a22',hs:'curly',shirt:'#ebe5d8',hood:1,pant:'#9c9a96',shoe:'#f2f0ea'},
  bass:{skin:'#e3ae8a',hair:'#6a4528',hs:'curly',shirt:'#6f8aa6',pant:'#2a2a2a',shoe:'#3a2418',glasses:1,beard:'#7a5232'},
  keys:{skin:'#d8a07e',hair:'#1c1714',hs:'curly',shirt:'#2f6a45',pant:'#8a8270',shoe:'#1c1c1c',phones:1},
  sofa:{skin:'#e3ae8a',hair:'#2a1d17',hs:'curly',shirt:'#1d1d20',stripe:'#e8e8e8',pant:'#a9bdd0',shoe:'#1c1c1c',beard:'#3a2a20'}};
const PEDS=[{skin:'#f1c9a6',hair:'#b9ad9c',hs:'short',shirt:'#8aa0c8',pant:'#5a4a3a',shoe:'#2a2622'},{skin:'#c98e66',hair:'#1c1c1c',hs:'curly',shirt:'#d88aa8',pant:'#2e3a55',shoe:'#2a2622'},
  {skin:'#e2b08a',hair:'#7a5232',hs:'short',shirt:'#3f8f4f',pant:'#8a8070',shoe:'#2a2622'},{skin:'#a86f4c',hair:'#2a1d17',hs:'curly',shirt:'#e0b040',pant:'#3a3a3a',shoe:'#2a2622'},
  {skin:'#f1c9a6',hair:'#c98a4a',hs:'curly',shirt:'#c94a3a',pant:'#2e3a55',shoe:'#2a2622'},{skin:'#e2b08a',hair:'#3a2a22',hs:'short',shirt:'#ebe7dd',pant:'#4b4a33',shoe:'#2a2622'}];
const SHF=[[-4,-23],[4,-23]];
function arm(a,b,c,L){line(a[0],a[1],b[0],b[1],L.shirt,2);line(b[0],b[1],c[0],c[1],L.shirt,2);fr(c[0]-1,c[1]-1,2,2,L.skin)}
// de frente (o de espaldas): pies en 0, mide 34
function upper(L,oy,o={}){const sd=sh(L.shirt,-24),y=v=>v+oy,lx=o.lx||0;
  if(L.hs==='curly')fr(-4,y(-34),9,6,L.hair);
  fr(-3,y(-24),7,11,L.shirt);fr(3,y(-24),1,11,sd);
  if(L.pat)for(let x=-3;x<4;x++){px(x,y(-20)+((x+4)&1),L.pat);px(x,y(-17)+((x+5)&1),L.pat2||L.pat)}
  if(L.stripe){fr(-3,y(-21),7,1,L.stripe);fr(-3,y(-20),7,1,'#c23a3a')}
  if(L.hood){fr(-3,y(-25),7,2,sd);if(!o.back){px(-1,y(-22),'#cfc8b8');px(1,y(-22),'#cfc8b8')}}
  fr(-1,y(-25),3,1,sh(L.skin,-18));
  fr(-2,y(-32),5,7,L.skin);fr(-3,y(-31),7,5,L.skin);
  if(o.back){fr(-3,y(-33),7,6,L.hair);if(L.hs==='curly')fr(-4,y(-33),9,5,L.hair)}
  else{const e='#1a1410',ey=y(-29)+(o.down?1:0);px(-1+lx,ey,e);px(1+lx,ey,e);if(o.laugh){px(-1+lx,ey,L.skin);px(1+lx,ey,L.skin);px(-2+lx,ey,e);px(2+lx,ey,e)}
    if(L.glasses){px(-2+lx,ey,'#9aa0a8');px(0+lx,ey,'#9aa0a8');px(2+lx,ey,'#9aa0a8')}
    if(L.beard)fr(-3,y(-28),7,2,L.beard);px(lx,y(-27),o.mouth?'#4a1818':L.beard?sh(L.beard,-30):sh(L.skin,-40));if(o.mouth)px(lx,y(-26),'#4a1818');
    if(L.hs==='curly'){fr(-4,y(-34),9,3,L.hair);px(-4,y(-31),L.hair);px(4,y(-31),L.hair);px(-4,y(-30),L.hair);px(4,y(-30),L.hair)}else{fr(-3,y(-33),7,2,L.hair);px(-3,y(-31),L.hair);px(3,y(-31),L.hair)}}
  if(L.phones){fr(-3,y(-35),7,1,'#111');fr(-4,y(-30),1,3,'#151515');fr(4,y(-30),1,3,'#151515')}}
function legs(L,k=0){const a=k>.3?1:0,b=k<-.3?1:0;fr(-3,-13,7,2,L.pant);fr(-3,-11,3,10-a,L.pant);fr(1,-11,3,10-b,L.pant);fr(3,-11,1,10-b,sh(L.pant,-18));fr(-3,-1-a,3,1,L.shoe);fr(1,-1-b,3,1,L.shoe)}
function sitLegs(L){fr(-3,-9,7,2,sh(L.pant,12));fr(-3,-7,3,6,L.pant);fr(1,-7,3,6,L.pant);fr(-3,-1,3,1,L.shoe);fr(1,-1,3,1,L.shoe)}
// de perfil mirando a la derecha (T.m=-1 lo da la vuelta)
function profile(L,o={}){const dy=o.sit?4:0,sw=o.ph==null?0:Math.sin(o.ph*Math.PI*2),sd=sh(L.shirt,-24);
  if(o.bag==='gig'){fr(-5,-33+dy,2,20,'#1b1b1d');fr(-5,-36,1,3,'#1b1b1d')}
  if(o.sit){fr(-1,-9,6,2,sh(L.pant,12));fr(4,-8,2,7,L.pant);fr(4,-1,4,1,L.shoe)}
  else{line(0,-12,-sw*3,-2,sh(L.pant,-22),2);fr(-sw*3-1,-1,4,1,L.shoe);line(0,-12,sw*3,-2,L.pant,2);fr(sw*3-1,-1,4,1,L.shoe)}
  fr(-2,-24+dy,5,11,L.shirt);fr(-2,-24+dy,1,11,sd);if(L.stripe)fr(-2,-21+dy,5,1,L.stripe);if(L.pat)for(let x=-2;x<3;x++)px(x,-20+dy+((x+4)&1),L.pat);
  fr(0,-25+dy,2,1,sh(L.skin,-18));
  if(L.hs==='curly')fr(-4,-34+dy,7,7,L.hair);
  fr(-2,-32+dy,5,7,L.skin);px(3,-29+dy,L.skin);px(1,-30+dy,'#1a1410');if(L.glasses){px(0,-30+dy,'#9aa0a8');px(2,-30+dy,'#9aa0a8')}
  if(L.beard)fr(0,-28+dy,3,3,L.beard);px(2,-27+dy,o.mouth?'#4a1818':sh(L.skin,-40));
  if(L.hs==='curly'){fr(-4,-34+dy,7,3,L.hair);fr(-4,-31+dy,3,4,L.hair)}else{fr(-3,-33+dy,5,2,L.hair);fr(-3,-31+dy,2,3,L.hair)}
  if(L.phones){fr(-2,-35+dy,4,1,'#111');fr(-1,-30+dy,2,3,'#151515')}
  const s=[0,-23+dy];if(o.arm)o.arm(s);else{const hx=o.carry?3:-sw*3;arm(s,[hx*.5,-19+dy],[hx,-15+dy],L);
    if(o.carry==='six'){fr(hx,-16+dy,5,3,'#c58a2a');for(let i=0;i<3;i++)px(hx+1+i*1.5,-17+dy,'#5b3711')}if(o.carry==='sticks')fr(hx,-19+dy,1,5,'#3a2a20');if(o.carry==='beer'){fr(hx,-18+dy,1,4,'#5b3711');px(hx,-19+dy,'#5b3711')}if(o.carry==='bags'){fr(hx-2,-15+dy,6,6,'#ecebe6');fr(hx-2,-15+dy,6,1,'#cfcdc6');px(hx-1,-16+dy,'#5b3711');px(hx+2,-16+dy,'#3a6a2a');px(hx,-17+dy,'#5b3711')}}}
function smoker(L,t,stand){const ph=t%11,drink=!stand&&ph<1.6,puff=ph>5&&ph<6.6||stand&&ph>1&&ph<2.4,laugh=ph>8&&ph<9.5,o=stand?-4:0;if(stand)legs(L);else sitLegs(L);upper(L,4+o,{laugh,mouth:laugh&&Math.floor(t*6)%2});const T0=T;T={...T,y:T.y+o};
  if(drink){arm([-4,-19],[-5,-12],[-1,-21],L);fr(-2,-25,1,4,'#5b3711')}else{arm([-4,-19],[-6,-14],[-6,-10],L);fr(-7,-14,1,4,'#5b3711');px(-7,-15,'#5b3711')}
  const tip=puff?[2,-22]:[7,-11];if(puff)arm([4,-19],[5,-12],[1,-21],L);else arm([4,-19],[6,-15],[6,-10],L);px(tip[0],tip[1],'#eeeae0');px(tip[0]+1,tip[1],puff?'#ff7a2a':'#c8502a');
  const src=puff?[0,-23]:[tip[0]+1,tip[1]-1];for(let k=0;k<6;k++){const a=((t*.9+k/6)%1);if(!puff&&a>.8)continue;X.globalAlpha=(1-a)*.55;px(src[0]+Math.sin(t*2+k*1.7)*a*3+a*2,src[1]-a*16,'#d8d8dc')}X.globalAlpha=1;T=T0}
function walker(L,w,o={}){if(w.face==='l'||w.face==='r'){T.m=w.face==='l'?-1:1;profile(L,{ph:w.moving?w.ph:null,bag:o.bag,carry:o.carry});return}
  const k=w.moving?Math.sin(w.ph*Math.PI*2):0,back=w.face==='b';if(o.bag==='gig'&&!back)fr(2,-37,2,6,'#1b1b1d');
  legs(L,k);upper(L,0,{back});arm(SHF[0],[-5,-19],[-5,-15+rnd(k)],L);arm(SHF[1],[5,-19],[5,-15-rnd(k)],L);
  if(o.carry==='six')fr(4,-16,5,3,'#c58a2a');if(o.carry==='beer')fr(5,-18,1,4,'#5b3711');if(o.carry==='bags')for(const bx of[-9,5]){fr(bx,-15,5,6,'#ecebe6');px(bx+1,-16,'#5b3711');px(bx+3,-16,'#5b3711')}if(o.bag==='gig'&&back){fr(-2,-36,4,21,'#1b1b1d');line(-3,-23,-1,-30,'#111')}}
function guitar(wy,B){const ne=B?[9,wy-11]:[7,wy-8];line(1,wy-2,ne[0],ne[1],B?'#e3cc9a':'#4a2e1c');fr(ne[0],ne[1]-2,2,2,B?'#e3cc9a':'#2a1a12');
  const bc=B?'#efe7d2':'#8e1b22';fr(-4,wy-1,5,4,bc);fr(-5,wy,1,2,bc);fr(0,wy-2,2,2,bc);px(-2,wy,B?'#6e2f1c':'#151515');px(-3,wy+1,B?'#1f1f1f':'#d9d9d9');fr(-4,wy+3,4,1,sh(bc,-30));
  return t=>[lerp(1,ne[0],t),lerp(wy-2,ne[1],t)]}
function cymbal(x,y,rx,hit){const w=hit>0?(Math.floor(hit*20)%2):0;fr(x-rx,y+w,rx*2+1,1,hit>.3?GOLDL:GOLD);fr(x-rx+1,y+1+w,rx*2-1,1,'#9c7a30')}
function shell(x,y,w,h){fr(x,y,w,h,'#2a2a30');for(let i=0;i<w*h/4;i++)px(x+(hash(i*31+w)*w|0),y+(hash(i*17+h)*h|0),'#5d5d66');fr(x,y,w,1,'#e8e5de');fr(x,y+h-1,w,1,CHROME)}
function kitBody(kick){shell(-11,-9,5,9);line(-9,0,-9,-1,STAND);shell(5,-8,5,2);line(7,-6,7,0,STAND);shell(-3,-13,5,3);
  ell(0,-5,5,5,'#26262a');ell(0,-5,4,4,kick?'#ffffff':'#efece4');px(-2,-5,'#1a1a1a');px(-1,-6,'#1a1a1a');px(0,-5,'#1a1a1a');px(1,-6,'#1a1a1a');px(2,-5,'#1a1a1a')}
function car(L){const c=L.c,d=sh(c,-30),k=L.k;fr(4,-14,82,9,c);fr(2,-12,2,7,c);fr(86,-12,3,6,c);fr(4,-6,85,1,d);poly([[22,-14],[30,-24],[60,-24],[70,-14]],c);
  poly([[25,-14],[31,-22],[44,-22],[44,-14]],L.night?'#1d2530':'#9fb4c4');poly([[47,-14],[47,-22],[59,-22],[66,-14]],L.night?'#1d2530':'#9fb4c4');fr(45,-23,1,9,d);fr(46,-12,1,6,d);
  for(const wx of[18,72]){ell(wx,-3,5,5,'#1a1a1c');ell(wx,-3,2,2,'#9a9ea4');px(wx+Math.round(Math.cos(k)*2),-3+Math.round(Math.sin(k)*2),'#1a1a1c')}
  fr(87,-12,2,2,'#f4f0d0');fr(2,-12,2,2,'#c02020')}

/* ======================================================= el guion */
const HOURS=[[0,18.3],[24,19.8],[234,25.4],[240,42.3]];
const hourAt=c=>{for(let i=0;i+1<HOURS.length;i++){const a=HOURS[i],b=HOURS[i+1];if(c<=b[0])return(a[1]+(b[1]-a[1])*(c-a[0])/(b[0]-a[0]))%24}return 18.3};
const SONGS=[{a:72,b:112,bpm:112},{a:156,b:190,bpm:128}];
const STOP=[ST0+.05,STH-.05,.5],GATE=[452,304],SPD_ST=46,SPD_IN=1.3;
const IN=(x,z,o={})=>({w:1,x,h:o.h||0,z,...o}),ST=(x,o={})=>({w:0,x,y:304,...o});
function route(side,inner){return[ST(side<0?-24:984),ST(GATE[0],{g:1,wait:.7,gate:1}),IN(STOP[0],STOP[2],{h:STOP[1],g:1}),IN(ST1,.5,{gsw:1}),IN(23.6,.5),IN(24.7,.5,{door:1,ssw:1}),...inner]}
const CH=[
  {k:'drum',L:LK.drum,ta:16,tl:211,side:-1,carry:'sticks',inner:[IN(26.6,2.9),IN(27.2,4.3),IN(28.3,4.1)]},
  {k:'keys',L:LK.keys,ta:24,tl:201,side:1,inner:[IN(30.9,1.5),IN(31.3,2.6)]},
  {k:'gtr',L:LK.gtr,ta:30,tl:207,side:-1,bag:'gig',inner:[IN(25.0,1.0)]},
  {k:'bass',L:LK.bass,ta:35,tl:204,side:1,bag:'gig',inner:[IN(29.7,1.6)]},
  {k:'voc',L:LK.voc,ta:40,tl:198,side:-1,inner:[IN(27.0,.7)]},
  {k:'sofa',L:LK.sofa,ta:46,tl:194,side:1,carry:'six',inner:[IN(24.8,.75,{wait:1.2,drop:1}),IN(25.2,3.6),IN(25.2,4.05)]}];
const scr=p=>p.w?P(p.x,p.h,p.z):[p.x,p.y];
function plan(pts,k=1){const seg=[];let t=0;const ev={};for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i];let d=0;
    if(!(a.g&&b.g))d=a.w&&b.w?Math.hypot(b.x-a.x,b.z-a.z,b.h-a.h)/SPD_IN:Math.abs(b.x-a.x)/SPD_ST;d/=k;seg.push({a,b,t0:t,t1:t+d,jump:a.g&&b.g});t+=d;
    for(const f of['gsw','ssw','door','gate','drop'])if(b[f])ev[f]=t;t+=b.wait||0}return{seg,T:t,ev}}
for(const c of CH){const pts=route(c.side,c.inner);c.pin=plan(pts);c.pout=plan(pts.slice().reverse())}
const DR=CH[0],G_ON=DR.ta+DR.pin.ev.gsw+.2,S_ON=DR.ta+DR.pin.ev.ssw+.3,S_OFF=DR.tl+DR.pout.ev.ssw+.3,G_OFF=DR.tl+DR.pout.ev.gsw+.2,BEERS=CH[5].ta+CH[5].pin.ev.drop+.6;
function posOf(pl,t){let acc=0;for(const s of pl.seg){if(t<=s.t1||s===pl.seg[pl.seg.length-1]&&t<=pl.T){
      if(s.jump)return{hide:1};const f=s.t1>s.t0?clamp((t-s.t0)/(s.t1-s.t0),0,1):1,a=s.a,b=s.b;
      if(t>s.t1){const B=b;return{x:B.x,h:B.h||0,z:B.z,y:B.y,w:B.w,moving:0,face:'f',hide:B.g&&!B.w}}
      const sa=scr(a),sb=scr(b),dX=sb[0]-sa[0],dY=sb[1]-sa[1],face=Math.abs(dX)>Math.abs(dY)*1.2?(dX<0?'l':'r'):dY>0?'f':'b';
      if(a.w!==b.w)return{hide:1};
      return{x:lerp(a.x,b.x,f),h:lerp(a.h||0,b.h||0,f),z:lerp(a.z||0,b.z||0,f),y:a.y,w:a.w,moving:1,face,ph:(acc+f*(s.t1-s.t0))*1.6}}
    acc+=s.t1-s.t0;
    if(t<s.t1+(s.b.wait||0)+1e-6&&t>s.t1){const B=s.b;return{x:B.x,h:B.h||0,z:B.z,y:B.y,w:B.w,moving:0,face:'f',hide:!!B.g}}}
  return{hide:1}}
const TRIPS={
  gtr:[{t:114.5,back:149.4,pts:[IN(25,1.0),IN(24.9,.62,{wait:.8,drop:1}),IN(25.0,3.4),IN(24.68,4.05)],seat:1}],
  bass:[{t:115.5,back:149.6,pts:[IN(29.7,1.6),IN(27.5,3.0),IN(25.72,4.05)],seat:1,beer:1}],
  voc:[{t:84,back:99,pts:[IN(27,.7),IN(24.7,.5,{door:1}),IN(23.6,.5),IN(21.7,1.4)],stand:1},
    {t:113.8,back:132,pts:[IN(27,.7),IN(24.7,.5,{door:1}),IN(23.6,.5),IN(ST1,.5),IN(STOP[0],STOP[2],{h:STOP[1]})]}],
  sofa:[{t:85,back:100,pts:[IN(25.2,4.05),IN(25.2,3.6),IN(24.9,.9),IN(24.7,.5,{door:1}),IN(23.6,.5),IN(22.4,1.8)],stand:1}]};
// a por más cervezas: el batería y el teclista salen a la calle y vuelven con bolsas
TRIPS.drum=[{t:114,pts:route(-1,CH[0].inner).reverse(),fast:1.45,shop:3,bags:1}];TRIPS.keys=[{t:114.6,pts:route(1,CH[1].inner).reverse(),fast:1.45,shop:3.5,bags:1}];
for(const k in TRIPS)for(const tr of TRIPS[k]){tr.out=plan(tr.pts,tr.fast);tr.ret=plan(tr.pts.slice().reverse(),tr.fast);if(tr.shop)tr.back=tr.t+tr.out.T+tr.shop}
const BAGS=Math.max(...['drum','keys'].map(k=>TRIPS[k][0].back+TRIPS[k][0].ret.T));
const GT=TRIPS.gtr[0],GRAB=GT.t+GT.out.ev.drop;
function where(ch,c){const tr=(TRIPS[ch.k]||[]).find(q=>c>=q.t&&c<q.back+q.ret.T);if(tr){const beer=tr.bags?(c>=tr.back?'bags':null):ch.k==='bass'||ch.k==='gtr'&&c>=GRAB?'beer':null;
    if(c<tr.t+tr.out.T)return{walk:posOf(tr.out,c-tr.t),trip:1,beer};if(c>=tr.back)return{walk:posOf(tr.ret,c-tr.back),trip:1,beer};
    return tr.seat||tr.stand?{seat:tr.pts[tr.pts.length-1],stand:tr.stand,away:1}:{walk:{hide:1},away:1,loo:1}}
  if(c<ch.ta||c>=ch.tl+ch.pout.T)return null;if(c<ch.ta+ch.pin.T)return{walk:posOf(ch.pin,c-ch.ta)};if(c>=ch.tl)return{walk:posOf(ch.pout,c-ch.tl)};return{spot:1}}
const flick=(c,t0)=>c<t0?0:c<t0+.7?(hash(Math.floor((c-t0)*14))>.45?1:.12):1;
function opening(c,key){let o=0;for(const ch of CH)for(const[pl,t0]of[[ch.pin,ch.ta],[ch.pout,ch.tl],...(TRIPS[ch.k]||[]).flatMap(q=>[[q.out,q.t],[q.ret,q.back]])])if(pl.ev[key]!=null)o=Math.max(o,clamp(1-(Math.abs(c-t0-pl.ev[key])-.7)/.5,0,1));return o}
function state(c){let st={mode:'brk',beat:0,bt:-1};
  for(const s of SONGS){const ci=4*60/s.bpm;
    if(c>=s.a-ci&&c<s.a)st={mode:'cnt',beat:(c-s.a+ci)*s.bpm/60};
    else if(c>=s.a&&c<s.b)st={mode:'play',beat:(c-s.a)*s.bpm/60};
    else if(c>=s.b&&c<s.b+1.6)st={mode:'end',beat:0,bt:c-s.b};
    else if(c>=s.b+1.6&&st.mode==='brk')st.bt=c-s.b}
  return st}
// cielo y luz de fuera según la hora
const SKY=[[0,'#070b1c','#1a2140'],[5.5,'#0d1430','#2a2d55'],[7,'#3a4d84','#f0a070'],[8.5,'#4f8fd0','#bcdcf2'],[17.5,'#4f8fd0','#bcdcf2'],[19,'#3b5b9a','#f4a46a'],[20,'#1c2350','#7a4a6a'],[21.5,'#0b1026','#232a4c'],[24,'#070b1c','#1a2140']];
const TINT=[[0,[70,80,135]],[6,[80,85,135]],[7.3,[235,190,175]],[8.5,[255,255,255]],[17.8,[255,250,240]],[19.2,[255,200,170]],[20.3,[150,130,170]],[21.5,[70,80,135]],[24,[70,80,135]]];
function key(tab,h){for(let i=0;i+1<tab.length;i++){const a=tab[i],b=tab[i+1];if(h<=b[0]){const f=(h-a[0])/(b[0]-a[0]);return a.slice(1).map((v,k)=>typeof v==='string'?mixA(hex(v),hex(b[k+1]),f):mixA(v,b[k+1],f))}}return tab[0].slice(1).map(v=>typeof v==='string'?hex(v):v)}

/* ======================================================= render */
let S=0,speed=1,paused=false,running=false,last=0,raf=0,ANIM=0;const notes=[],bubbles=[];
const cam={x:W/2,y:H/2,z:1},camT={x:W/2,y:H/2,z:1},ZL=[1,2,3,4,6];
function render(dt){
  const c=((S%CYCLE)+CYCLE)%CYCLE,hr=hourAt(c),st=state(c),pl=st.mode==='play',bt=st.mode==='brk'?st.bt:-1,b=st.beat,bp=b%1;
  const bob=pl&&bp<.22?1:0,eighth=(b*2)%1,bar=Math.floor(b/4),fill=pl&&bar%8===7&&b%4>=2;
  const Lg=flick(c,G_ON)*(c<G_OFF?1:0),Ls=flick(c,S_ON)*(c<S_OFF?1:0),gate=opening(c,'gate'),door=opening(c,'door');
  const night=1-sstep(6.5,8,hr)*(1-sstep(19.3,21,hr));
  const W8=CH.map(ch=>where(ch,c)),here=k=>{const i=CH.findIndex(q=>q.k===k);return W8[i]&&W8[i].spot};
  X=fc;T=ID;fc.globalCompositeOperation='source-over';

  // cielo
  {const[top,bot]=key(SKY,hr),g=fc.createLinearGradient(0,0,0,RY);g.addColorStop(0,toH(top));g.addColorStop(1,toH(bot));fc.fillStyle=g;fc.fillRect(0,0,W,RY);
    if(night>.05)for(let i=0;i<90;i++){const x=hash(i)*W,y=hash(i+300)*200;if(hash(i+7+Math.floor(S*2))<.97){fc.globalAlpha=night*(.4+.6*hash(i+50));px(x,y,'#ffffff')}}fc.globalAlpha=1;
    const sa=(hr-6.8)/(20-6.8);if(sa>0&&sa<1){const sx=80+sa*800,sy=210-Math.sin(sa*Math.PI)*170;ell(sx,sy,7,7,'#fff3c4');ell(sx,sy,5,5,'#fffbe8')}
    const mh=(hr+24-20)%24/10;if(mh>0&&mh<1){const mx=880-mh*760,my=180-Math.sin(mh*Math.PI)*140;ell(mx,my,6,6,'#f4f0e0');ell(mx+2,my-1,5,5,toH(top))}
    for(let i=0;i<5;i++){const x=((hash(i)*W+S*(3+i))%(W+120))-60,y=30+hash(i+9)*90;const cl=toH(mixA(mixA(top,bot,.5),[255,255,255],.5-night*.42));ell(x,y,18+i*3,5,cl);ell(x+10,y-4,11,5,cl);ell(x-12,y+1,9,4,cl)}}

  // la calle (todo lo de fuera se tiñe con la hora)
  X=ef;T=ID;ef.globalCompositeOperation='source-over';ef.clearRect(0,0,W,RY+2);ef.drawImage(EXT,0,0);
  {const o=gate*1.2,w=rnd(21*Math.cos(o));fr(432,254,42,46,'#2a2622');fr(432,254,w,46,'#a3a5a8');fr(474-w,254,w,46,'#a3a5a8');for(const x of[432+w/2,474-w/2])fr(x,256,1,42,'#8b8d90');fr(432,254,42,2,'#7e8084')}
  ef.drawImage(FOL,0,0);
  for(let i=0;i<22;i++){const per=6+hash(i)*5,t=((S+hash(i+3)*per)%per)/per,x=150+hash(i+11)*300+Math.sin(t*12+i)*6+t*30,y=150+t*155;if(y<302)px(x,y,['#e0902c','#f0b040','#c8701e'][i%3])}
  const peds=[];
  for(let i=0;i<9;i++){const per=34+hash(i)*30,dir=i%2?1:-1,t=((S+hash(i+40)*per)%per)/per,x=dir>0?-30+t*1020:990-t*1020,busy=(hr>8&&hr<22)?.75:.12;if(hash(i*13+Math.floor((S+hash(i+40)*per)/per))>busy)continue;
    peds.push({y:304+(i%3),f:()=>{at(x,304+(i%3),dir);profile(PEDS[i%6],{ph:t*per*1.5});if(i===3){at(x-14*dir,304,dir);fr(-4,-5,8,3,'#8a6a4a');fr(3,-7,3,3,'#8a6a4a');px(-4,-6,'#8a6a4a');fr(-3,-2,1,2,'#6a4a2a');fr(2,-2,1,2,'#6a4a2a')}}})}
  CH.forEach((ch,i)=>{const w=W8[i];if(w&&w.walk&&!w.walk.hide&&!w.walk.w){const p=w.walk;peds.push({y:305,f:()=>{at(p.x,304);walker(ch.L,p,w.trip?{carry:w.beer}:{bag:ch.bag,carry:ch.carry==='six'&&c>=BEERS?null:ch.carry})}})}});
  peds.sort((a,b)=>a.y-b.y).forEach(p=>{p.f();T=ID});
  if(hr>19&&hr<23.5){const t=((c-30)%60)/60;if(t>0&&t<.9){const x=180+t*370,yy=250;fr(x,yy-4,7,3,'#2a2a2e');px(x+7,yy-5,'#2a2a2e');px(x+7,yy-6,'#2a2a2e');px(x-1,yy-5-(Math.floor(S*3)%2),'#2a2a2e');fr(x+1,yy-1,1,1,'#2a2a2e');fr(x+5,yy-1,1,1,'#2a2a2e')}}
  if(night<.5)for(let i=0;i<3;i++){const t=((S*.04+hash(i))%1),bx=t*W,by=60+i*20+Math.sin(S*2+i)*4,up=Math.floor(S*8+i)%2;px(bx,by,'#2a2a30');px(bx-1,by-up,'#2a2a30');px(bx+1,by-up,'#2a2a30')}
  const CARS=[{c:'#2b4b7a',x:610,park:1},{c:'#1b1c20',x:-40,park:1}];
  for(const pc of CARS){at(pc.x,317);car({c:pc.c,k:0,night:night>.5});T=ID}
  const moving=[];for(let i=0;i<4;i++){const per=18+hash(i+70)*16,dir=i%2?1:-1,t=((S+hash(i+80)*per)%per)/per;if(hash(i*7+Math.floor((S+hash(i+80)*per)/per))>(hr>7&&hr<23?.8:.3))continue;
    const x=dir>0?-110+t*1180:1070-t*1180;moving.push({x,dir});at(x,322,dir);car({c:['#c94a3a','#e8e4da','#6a7f9f','#3f8f4f'][i],k:-S*12*dir,night:night>.5});T=ID}
  mkx.clearRect(0,0,W,H);mkx.drawImage(EF,0,0);ef.globalCompositeOperation='multiply';ef.fillStyle=toH(key(TINT,hr)[0]);ef.fillRect(0,0,W,RY+2);ef.globalCompositeOperation='destination-in';ef.drawImage(MK,0,0);ef.globalCompositeOperation='source-over';
  X=fc;fc.drawImage(UND,0,0);fc.drawImage(EF,0,0);

  // el sótano: lo que se mueve, recortado por cada espacio
  const LG=[],LS=[];const add=(sp,z,f)=>(sp==='gar'?LG:LS).push({z,f});
  CH.forEach((ch,i)=>{const w=W8[i];if(!w)return;
    if(w.trip||w.away){if(ch.k==='gtr')add('sala',1.0,()=>{atW(25.0,0,1.0);guitar(-4,0)});if(ch.k==='bass')add('sala',1.6,()=>{atW(29.7,0,1.6);guitar(-4,1)})}
    if(w.walk){const p=w.walk;if(p.hide||!p.w)return;const sp=p.x<SP.gar.x1+.05?'gar':'sala';add(sp,p.z,()=>{atW(p.x,p.h,p.z);walker(ch.L,p,w.trip?{carry:w.beer}:{bag:ch.bag,carry:ch.carry==='six'&&c>=BEERS?null:ch.carry})});return}
    if(w.seat){const q=w.seat;add(q.x<SP.gar.x1?'gar':'sala',q.z+.01*i,()=>{atW(q.x,0,q.z);smoker(ch.L,c+i*3.7,w.stand)});return}
    if(ch.k==='drum')add('sala',4.0,drumKit);
    else if(ch.k==='keys')add('sala',2.6,()=>{atW(31.3,0,2.6);const sw=pl?Math.floor(b*2)%2:0;profile(ch.L,{sit:1,arm:s=>arm(s,[3,s[1]+5],[6+sw,s[1]+9-(pl?sw:0)],ch.L)})});
    else if(ch.k==='gtr')add('sala',1.0,()=>{atW(25.0,0,1.0);const L=ch.L,tune=c<SONGS[0].a-3&&Math.floor(c/3)%2||bt>=3&&bt<12;legs(L);upper(L,bob,{down:!pl});const neck=guitar(-13+bob,0);
      const fh=tune?neck(1):neck(pl||st.mode==='end'?[.55,.4,.62,.48][bar%4]:.5),sy=pl?(eighth<.5?-1:1):0;arm(SHF[1],[6,-17+bob],[fh[0],fh[1]+1],L);arm(SHF[0],[-6,-17+bob],[-2,-12+bob+sy-(st.mode==='end'?5:0)],L)});
    else if(ch.k==='bass')add('sala',1.6,()=>{atW(29.7,0,1.6);const L=ch.L,phone=bt>=2&&bt<12||c<SONGS[0].a-4&&Math.floor(c/5)%2,lg=bt>=12&&bt<15;legs(L);upper(L,bob,{down:phone,laugh:lg,mouth:lg&&Math.floor(S*5)%2});const neck=guitar(-13+bob,1);
      if(phone){arm(SHF[1],[4,-18],[1,-20],L);arm(SHF[0],[-4,-18],[-1,-20],L);fr(-1,-23,2,3,'#121212');px(0,-22,'#8fd0ff')}
      else{const fh=neck(pl?[.45,.45,.62,.3][bar%4]:.5),pk=pl&&bp<.3?1:0;arm(SHF[1],[7,-17+bob],[fh[0],fh[1]+1],L);arm(SHF[0],[-6,-17+bob],[-1,-13+bob+pk],L)}});
    else if(ch.k==='voc'){add('sala',.95,()=>{atW(27.05,0,.95);line(0,-4,-2,0,STAND);line(0,-4,2,0,STAND);line(0,-4,0,-24,STAND);line(0,-24,-2,-28,STAND);px(-2,-29,'#3a3a3e')});
      add('sala',.7,()=>{atW(27.0,0,.7);const L=ch.L,drink=bt>=3&&bt<7;legs(L);upper(L,bob,{back:1});arm(SHF[1],[5,-19],[3,-26],L);
        if(drink){arm(SHF[0],[-5,-20],[-2,-29],L);fr(-3,-32,2,3,'#c3262b')}else{const up=pl&&Math.floor(b/2)%2?-4:0;arm(SHF[0],[-6,-19+up/2],[-6,-15+up],L)}})}
    else if(ch.k==='sofa')add('sala',4.05,()=>{atW(25.2,0,4.05);const L=ch.L,brk=!pl,laugh=brk&&(c%9)<2.5,drinkT=(c%14)>8&&(c%14)<11;sitLegs(L);upper(L,4,{laugh,mouth:laugh&&Math.floor(S*6)%2,down:brk&&!laugh});
      if(drinkT){arm(SHF[0].map((v,k)=>k?v+4:v),[-5,-12],[-1,-21],L);fr(-2,-25,1,4,'#5b3711')}else{const tap=pl&&bp<.25?1:0;arm([-4,-19],[-5,-14],[-3,-10-tap],L);if(brk){fr(-4,-12,2,3,'#121212');px(-3,-11,'#8fd0ff')}}
      arm([4,-19],[6,-16],[7,-12],L)})});
  if(!here('drum'))add('sala',4.0,()=>{atW(28.3,0,3.5);cymbal(-13,-17,5,0);cymbal(11,-15,4,0);cymbal(8,-21,4,0);line(-13,-16,-13,0,STAND);line(11,-14,11,0,STAND);line(8,-20,8,0,STAND);kitBody(0);atW(28.3,0,4.0);fr(-3,-9,6,2,'#1d1d20');line(0,-7,0,0,STAND)});
  function drumKit(){const L=CH[0].L,k=P(28.3,0,3.5),me=P(28.3,0,4.0),rel=(dx,dy)=>[k[0]+dx-me[0],k[1]+dy-me[1]];let tL=rel(-13,-17),tR=rel(6,-9),hL=0,hR=0;
    if(st.mode==='cnt'){hL=hR=Math.sin(Math.PI*(b%1))*3;tL=[-2,-33];tR=[2,-33]}
    else if(pl&&fill){const s16=(b*4)%1,kk=Math.floor(b*4)%4;hL=hR=Math.sin(Math.PI*s16)*3;tL=tR=kk<2?rel(0,-13):rel(-8,-9);if(kk%2)hL+=2;else hR+=2}
    else if(pl){hL=Math.sin(Math.PI*eighth)*3;hR=b%2>=1?Math.sin(Math.PI*bp)*4:4}
    else if(st.mode==='end'){tR=rel(8,-21);hL=hR=st.bt<.25?0:2}
    else{hL=2;hR=bt>=0&&bt%16>6&&bt%16<10?8:2}
    at(me[0],me[1]);const wy=pl?bob:0;upper(L,4+wy,{down:!pl&&bt<0,mouth:st.mode==='end'});
    const rideHit=pl&&!fill&&eighth<.2?1-eighth*5:0,crashHit=st.mode==='end'?Math.max(0,1-st.bt):pl&&b%32<.6?1-b%32/.6:0,hat=pl&&!fill&&b%1<.15;
    at(k[0],k[1]);line(-13,-16,-13,0,STAND);line(11,-14,11,0,STAND);line(8,-20,8,0,STAND);cymbal(-13,-17,5,rideHit);cymbal(11,-15+(hat?1:0),4,hat?.5:0);cymbal(8,-21,4,crashHit);kitBody(pl&&!fill&&(b%2)<.15);
    at(me[0],me[1]);const hl=[tL[0]+2,tL[1]-2-hL],hr2=[tR[0]-2,tR[1]-2-hR];arm([-4,-19+wy],[-7,-13],hl,L);arm([4,-19+wy],[7,-13],hr2,L);line(hl[0],hl[1],hl[0]-3,hl[1]+2,'#e0c890');
    if(bt>=0&&bt%16>6&&bt%16<10){const an=S*14;line(hr2[0],hr2[1],hr2[0]+Math.cos(an)*3,hr2[1]+Math.sin(an)*3,'#e0c890')}else line(hr2[0],hr2[1],hr2[0]+3,hr2[1]+2,'#e0c890')}
  add('sala',3.84,()=>{T=ID;box3(24.2,26.1,.05,.42,3.85,4.0,'#8a7d5e','#b4a680','#9a8d69');box3(24.2,24.45,.42,.65,3.85,4.0,'#9b8e6a','#b0a27c','#a39572');box3(25.85,26.1,.42,.65,3.85,4.0,'#9b8e6a','#b0a27c','#a39572')});
  add('sala',.6,()=>{atW(25.6,0,.6);fr(-7,-1,14,2,'#151517');for(let i=0;i<4;i++)fr(-6+i*3.5,-2,3,1,['#f08a2a','#3a6ad0','#e8e8e8','#c62a22'][i])});
  add('sala',.35,()=>{atW(24.75,0,.35);for(let i=0;i<6;i++)line(-5+i*2,-12,-5+i*2+((i&1)?2:-2),-1,'#2a2a2e');line(-6,-13,-5,0,'#1d1d20');line(6,-13,5,0,'#1d1d20');ell(0,-13,6,1,'#1b1b1d');
    if(c>=BEERS)for(const bx of(c>=GRAB&&c<GT.back+GT.ret.T?[-3,2]:[-3,-1,2])){fr(bx,-19,1,5,'#5b3711');px(bx,-20,'#5b3711');px(bx,-17,'#e8d8a0')}
    if(c>=BAGS){for(const bx of[0,4]){fr(bx-1,-19,1,5,'#5b3711');px(bx-1,-20,'#5b3711')}fr(7,-6,6,6,'#ecebe6');fr(7,-6,6,1,'#cfcdc6');px(9,-7,'#5b3711');fr(-13,-5,6,5,'#ecebe6');px(-11,-6,'#3a6a2a')}});
  add('sala',.3,()=>{T=ID;box3(30.4,30.85,0,.5,.3,.55,'#c8b07a','#d2bc88','#b59a62');decal((u,v)=>[30.4+u*.45,.5-v*.5,.3],(u,v)=>u<.1||u>.9||v<.12||v>.88?null:v>.72?(u*8|0)%2?'#d9c49a':'#2a2a2a':(v*14|0)%2?'#6b4a2e':'#5e4028')});
  add('sala',2.2,()=>{atW(28.0,2.25,2.2);for(let dy=-3;dy<=3;dy++){const hw=rnd(3*Math.sqrt(1-(dy/3.5)**2));for(let dx=-hw;dx<=hw;dx++){const kk=Math.floor(dx+S*3+(dy&1)*.5)&3,v=hash(((dx+Math.floor(S*3))&15)*9+dy*31);px(dx,dy,Ls>.5&&v<.07?'#ffffff':kk===0?'#7d828a':dy<-1?'#e4e8ee':'#b9bcc2')}}});
  // puerta de la sala: en la pared izquierda; se abre hacia dentro y deja ver el garaje
  add('sala',1.05,()=>{T=ID;const x0=SP.sala.x0+.002,th=door*1.35;q3([[x0,0,.1],[x0,0,1.0],[x0,2.05,1.0],[x0,2.05,.1]],Lg>.5?'#cfc6b0':'#1c1d26');
    const ex=x0+.9*Math.sin(th),ez=.1+.9*Math.cos(th),lf=(u,h)=>[lerp(x0,ex,u),h,lerp(.1,ez,u)];q3([lf(0,0),lf(1,0),lf(1,2.05),lf(0,2.05)],'#3d4046');
    decal((u,v)=>lf(u,2.05-v*2.05),(u,v)=>{const r=((u-.5)*.8)**2+((v-.28)*2)**2;return r<.014?(r<.009?(Lg>.5?'#e6dcc0':'#33404a'):'#a3a8ae'):Math.abs(u-.85)<.06&&Math.abs(v-.52)<.02?'#c8ccd0':null})});
  const clipDraw=(poly2,list)=>{fc.save();fc.beginPath();poly2.forEach((p,i)=>i?fc.lineTo(p[0],p[1]):fc.moveTo(p[0],p[1]));fc.closePath();fc.clip();list.sort((a,b2)=>b2.z-a.z);for(const it of list){it.f();T=ID}fc.restore()};
  clipDraw(GAR,LG);clipDraw(SAL,LS);

  if(pl&&!paused&&Math.random()<dt*2.6){const who=[[25,1.0],[27,.7],[28.3,4.0],[29.7,1.6],[31.3,2.6]][Math.floor(Math.random()*5)],p=P(who[0],1.4,who[1]);notes.push({x:p[0],y:p[1]-6,b:S,c:['#fff2c0','#ffd6f0','#cfe8ff'][Math.floor(Math.random()*3)]})}
  if(!paused&&Ls>.5&&!pl&&st.mode!=='cnt'&&Math.random()<dt*.35){const i=Math.floor(Math.random()*6);if(W8[i]&&W8[i].spot){const sp=[[28.3,4.0],[31.3,2.6],[25,1.0],[29.7,1.6],[27,.7],[25.2,4.05]][i],p=P(sp[0],1.5,sp[1]);bubbles.push({x:p[0],y:p[1]-8,b:S})}}

  // luces: dentro, cada espacio con su interruptor; fuera, ventanas, farola y faros
  const dim=(poly2,L,lit)=>{fc.save();fc.beginPath();poly2.forEach((p,i)=>i?fc.lineTo(p[0],p[1]):fc.moveTo(p[0],p[1]));fc.closePath();fc.clip();fc.globalCompositeOperation='multiply';fc.fillStyle=toH(mixA([22,24,40],lit,L));fc.fillRect(0,0,W,H);fc.restore()};
  dim(GAR,Lg,[255,242,220]);dim(SAL,Ls,[255,240,222]);
  fc.globalCompositeOperation='lighter';
  if(Lg>.01){gw(GL.big,20.5,2.3,2.0,.22*Lg,1,.8);gw(GL.small,20.5,2.3,2.0,.9*Lg)}
  if(Ls>.01){gw(GL.big,26.0,2.6,3.4,.16*Ls,1.2,.7);gw(GL.big,30.2,2.6,1.2,.16*Ls,1.2,.7);gw(GL.warm,RICE[0],.9,RICE[1],.5*Ls,.6,1.3);gw(GL.small,RICE[0],.7,RICE[1],.8*Ls,1,2);gw(GL.warm,FLAMP[0],1.4,FLAMP[1],.4*Ls);gw(GL.small,FLAMP[0],1.45,FLAMP[1],.8*Ls);gw(GL.small,32.3,1.25,3.05,.7*Ls)}
  if(here('keys'))gw(GL.blue,32.25,1.0,2.55,.4);if(here('gtr'))gw(GL.red,26.68,.86,4.08,Ls>.5?.9:.3);
  clipTo(fc,GAR);gw(GL.exit,23.1,2.22,.5,.5+.4*(1-Lg));fc.restore();if(door>0&&Lg>.5&&Ls<.5)gw(GL.warm,SP.sala.x0,1.0,.55,door*.6,.6,1.2);
  {fc.globalCompositeOperation='source-over';
    for(const[x,y,w,h,th]of WINS){if(night<th||hash(rnd(x)+Math.floor((c+x)/50))<.25)continue;fc.globalAlpha=night*.85;fc.fillStyle='#ffd184';fc.fillRect(x+3,y+3,w-6,h-6);fc.globalAlpha=1}
    if(W8[4]&&W8[4].loo){fc.fillStyle='#fff0c8';fc.fillRect(450,184,13,13);fc.fillStyle='#384554';fc.fillRect(447,190,19,1);fc.fillRect(456,181,1,19)}
    fc.globalCompositeOperation='lighter';if(W8[4]&&W8[4].loo)glow(GL.win,456,190,.9,1.4,1.4);for(const[x,y,w,h,th]of WINS)if(night>=th)glow(GL.win,x+w/2,y+h/2,night*.35,w/18,h/18);
    if(night>.4){glow(GL.lamp,428,150,night*.8,1.4,1.8);glow(GL.small,429,115,night)}
    for(const m of moving){if(night>.3){glow(GL.head,m.x+(m.dir>0?96:-96),314,night*.7);glow(GL.red,m.x+(m.dir>0?2:-2),312,night*.6)}}
}
  fc.globalCompositeOperation='source-over';
  for(let i=notes.length-1;i>=0;i--){const n=notes[i],age=S-n.b;if(age>3||age<0){notes.splice(i,1);continue}const nx=n.x+Math.sin(age*3)*2,ny=n.y-age*6;fc.globalAlpha=1-age/3;fr(nx+1,ny,1,3,n.c);fr(nx,ny+2,1,2,n.c);px(nx+2,ny,n.c);fc.globalAlpha=1}
  for(let i=bubbles.length-1;i>=0;i--){const q=bubbles[i],age=S-q.b;if(age>2.2||age<0||Ls<.5){bubbles.splice(i,1);continue}const bx=rnd(q.x+3),by=rnd(q.y-4);fr(bx,by,9,5,'#f4f1ea');px(bx+1,by+5,'#f4f1ea');for(let j=0;j<3;j++)if(age*4>j)px(bx+2+j*2,by+2,'#2a2a2e')}}

function clampCam(c){const cw=W/c.z,ch=H/c.z;c.x=clamp(c.x,cw/2,W-cw/2);c.y=clamp(c.y,ch/2,H-ch/2)}
function frame(now){if(!running)return;const dtR=Math.min(.1,(now-last)/1000);last=now;const dt=paused?0:dtR*speed;S+=dt;ANIM+=dt;render(dt);
  const k=Math.min(1,dtR*7);for(const q of['z','x','y']){cam[q]+=(camT[q]-cam[q])*k;if(Math.abs(camT[q]-cam[q])<.01)cam[q]=camT[q]}
  clampCam(camT);clampCam(cam);const cw=W/cam.z,ch=H/cam.z;let x0=cam.x-cw/2,y0=cam.y-ch/2;if(cam.z===camT.z&&Number.isInteger(cam.z)){x0=rnd(x0*cam.z)/cam.z;y0=rnd(y0*cam.z)/cam.z}
  dctx.clearRect(0,0,W,H);dctx.drawImage(FC,x0,y0,cw,ch,0,0,W,H);cv.style.touchAction=cam.z>1.01?'none':'pan-y';raf=requestAnimationFrame(frame)}

/* ======================================================= cámara y gestos */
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
  goSala(){setZoom(2,636,372)},showAll(){setZoom(1,W/2,H/2)},zoomIn(){stepZoom(1)},zoomOut(){stepZoom(-1)},
  pause(){paused=true},resume(){paused=false},isPaused(){return paused},setSpeed(n){speed=+n||1},getSpeed(){return speed},
  seek(s){S=+s||0;notes.length=0;bubbles.length=0;render(0);dctx.drawImage(FC,0,0)}};
}
class SalaDeEnsayo extends HTMLElement{
  connectedCallback(){
    if(this._api){this._io.observe(this);document.addEventListener('visibilitychange',this._vis);return} // vuelve tras un disconnectedCallback (Next mueve el nodo al navegar)
    const root=this.attachShadow({mode:'open'});
    root.innerHTML='<style>:host{display:block;position:relative;line-height:0;background:#000}canvas{display:block;width:100%;height:auto;aspect-ratio:960/536;image-rendering:pixelated;image-rendering:crisp-edges;-webkit-user-select:none;user-select:none}'
      +'.ctl{position:absolute;right:12px;bottom:12px;display:flex;flex-wrap:wrap;justify-content:flex-end;gap:6px;line-height:1}'
      +'.ctl button{font:500 13px/1 "Space Mono",ui-monospace,monospace;color:#ff7a2e;background:rgba(0,0,0,.72);border:1px solid #ff7a2e;border-radius:999px;min-width:40px;height:40px;padding:0 12px;cursor:pointer;display:flex;align-items:center;justify-content:center}'
      +'.ctl button[aria-pressed=true]{background:#ff7a2e;color:#000}.ctl button:focus-visible{outline:2px solid #fff;outline-offset:2px}.ctl[hidden]{display:none}</style>'
      +'<canvas width="960" height="536" role="img" aria-label="Animación en pixel art de la casa en corte: la banda llega por la calle, baja al garaje, enciende la luz de la sala, ensaya y se va"></canvas>'
      +'<div class="ctl" part="controls"><button data-z="sala">Ir a la sala</button><button data-z="all">Ver la casa</button><button data-a="pp" aria-label="Pausa" aria-pressed="false"></button><button data-s="1" aria-pressed="true">×1</button><button data-s="2" aria-pressed="false">×2</button><button data-s="4" aria-pressed="false">×4</button></div>';
    const cv=root.querySelector('canvas');
    this._api=createScene(cv,{wheel:this.hasAttribute('wheel-zoom')});
    const ctl=root.querySelector('.ctl'),pp=ctl.querySelector('[data-a=pp]');ctl.hidden=this.hasAttribute('no-controls');
    const ICO={pause:'<svg width="12" height="14" viewBox="0 0 12 14" aria-hidden="true"><rect x="1" y="1" width="3.5" height="12" fill="currentColor"/><rect x="7.5" y="1" width="3.5" height="12" fill="currentColor"/></svg>',play:'<svg width="12" height="14" viewBox="0 0 12 14" aria-hidden="true"><path d="M2 1l9 6-9 6z" fill="currentColor"/></svg>'};
    this._sync=()=>{const p=this._api.isPaused();pp.innerHTML=p?ICO.play:ICO.pause;pp.setAttribute('aria-label',p?'Seguir':'Pausa');pp.setAttribute('aria-pressed',p);ctl.querySelectorAll('[data-s]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.s===this._api.getSpeed()))};
    pp.addEventListener('click',()=>{this._api.isPaused()?this._api.resume():this._api.pause();this._sync()});
    ctl.querySelectorAll('[data-s]').forEach(b=>b.addEventListener('click',()=>{this._api.setSpeed(+b.dataset.s);this._sync()}));
    ctl.querySelector('[data-z=sala]').addEventListener('click',()=>this._api.goSala());ctl.querySelector('[data-z=all]').addEventListener('click',()=>this._api.showAll());
    if(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches){this._api.seek(90);this._api.pause()}
    this._sync();
    this._io=new IntersectionObserver(es=>{for(const e of es){if(e.isIntersecting)this._api.start();else this._api.stop()}},{rootMargin:'100px'});
    this._io.observe(this);
    this._vis=()=>{if(document.hidden)this._api.stop();else if(this._inView())this._api.start()};document.addEventListener('visibilitychange',this._vis);
  }
  _inView(){const r=this.getBoundingClientRect();return r.bottom>0&&r.top<innerHeight}
  disconnectedCallback(){if(this._api)this._api.stop();if(this._io)this._io.disconnect();document.removeEventListener('visibilitychange',this._vis)}
  goSala(){this._api&&this._api.goSala()} showAll(){this._api&&this._api.showAll()} zoomIn(){this._api&&this._api.zoomIn()} zoomOut(){this._api&&this._api.zoomOut()}
  pause(){this._api&&(this._api.pause(),this._sync())} resume(){this._api&&(this._api.resume(),this._sync())} setSpeed(n){this._api&&(this._api.setSpeed(n),this._sync())}
  seek(s){this._api&&this._api.seek(s)}
}
if(!customElements.get('sala-de-ensayo'))customElements.define('sala-de-ensayo',SalaDeEnsayo);
})();
