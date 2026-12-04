/* =========================================================
   Motor de figuras animadas de los ejercicios
   Esqueleto 2D con cinemática directa: cada pose son ángulos de
   las articulaciones y se interpola entre poses.
   Genera SVG como texto a partir de datos propios (no hay entrada
   del usuario), así que es seguro insertarlo en el DOM.
   ========================================================= */
const FL={t:50,th:44,sh:42,ua:30,fa:28,ft:14};
const dd=a=>{const r=a*Math.PI/180;return [Math.sin(r),Math.cos(r)]};
const add=(p,v,l)=>[p[0]+v[0]*l,p[1]+v[1]*l];
function skelSide(p){
  const f1=dd(p.f??90),f2=dd(p.f2??p.f??90);
  let hip;
  if(p.root==='hip')hip=[p.x,p.y];
  else{let an=p.root==='toe'?[p.x-f1[0]*FL.ft,p.y-f1[1]*FL.ft]:[p.x,p.y];const s=dd(p.sh),t=dd(p.th);hip=[an[0]-s[0]*FL.sh-t[0]*FL.th,an[1]-s[1]*FL.sh-t[1]*FL.th]}
  const k1=add(hip,dd(p.th),FL.th),a1=add(k1,dd(p.sh),FL.sh),t1=add(a1,f1,FL.ft);
  const k2=add(hip,dd(p.th2??p.th),FL.th),a2=add(k2,dd(p.sh2??p.sh),FL.sh),t2=add(a2,f2,FL.ft);
  const tr=p.t*Math.PI/180,td=[Math.sin(tr),-Math.cos(tr)];
  const sh=add(hip,td,FL.t),hd=add(sh,td,16);
  const e1=add(sh,dd(p.ua),FL.ua),h1=add(e1,dd(p.fa),FL.fa);
  const e2=add(sh,dd(p.ua2??p.ua),FL.ua),h2=add(e2,dd(p.fa2??p.fa),FL.fa);
  return {hip,k1,a1,t1,k2,a2,t2,sh,hd,e1,h1,e2,h2,td};
}
function skelFront(p){
  const cx=120,hy=p.sit?150:118,sy=hy-50-(p.lift||0);
  const S={hd:[cx,sy-18],sh:[cx,sy],hip:[cx,hy],arms:[],legs:[]};
  for(const s of [-1,1]){
    const sh=[cx+s*16,sy+2];
    const u=p.abs?dd(p.ua):[s*dd(p.ua)[0],dd(p.ua)[1]],f=p.abs?dd(p.fa):[s*dd(p.fa)[0],dd(p.fa)[1]];
    const e=add(sh,u,FL.ua),h=add(e,f,FL.fa);S.arms.push([sh,e,h]);
    const hp=[cx+s*9,hy];
    if(p.sit){const kx=p.kx??24,k=[cx+s*kx,hy+4],a=[cx+s*Math.max(14,kx-4),hy+46];S.legs.push([hp,k,a,[a[0]+s*8,a[1]+2]])}
    else{const k=[cx+s*12,hy+43],a=[cx+s*15,hy+84];S.legs.push([hp,k,a,[a[0]+s*9,a[1]+2]])}
  }
  return S;
}
const L=(a,b,w=7,o=1,c='var(--fig)')=>`<line x1="${a[0].toFixed(1)}" y1="${a[1].toFixed(1)}" x2="${b[0].toFixed(1)}" y2="${b[1].toFixed(1)}" stroke="${c}" stroke-width="${w}" stroke-linecap="round" opacity="${o}"/>`;
const C=(p,r,c='var(--fig)',o=1)=>`<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${r}" fill="${c}" opacity="${o}"/>`;
const plate=(h,r=12)=>`<circle cx="${h[0].toFixed(1)}" cy="${h[1].toFixed(1)}" r="${r}" fill="var(--eq)" stroke="var(--eq2)" stroke-width="3"/>`;
const dumb=(h)=>`<rect x="${(h[0]-9).toFixed(1)}" y="${(h[1]-4).toFixed(1)}" width="18" height="8" rx="3" fill="var(--eq)"/><rect x="${(h[0]-12).toFixed(1)}" y="${(h[1]-7).toFixed(1)}" width="6" height="14" rx="2" fill="var(--eq2)"/><rect x="${(h[0]+6).toFixed(1)}" y="${(h[1]-7).toFixed(1)}" width="6" height="14" rx="2" fill="var(--eq2)"/>`;
const cable=(a,h)=>L(a,h,2,1,'var(--eq2)')+C(a,4,'var(--eq2)');
const rect=(x,y,w,h,c='var(--eq)',r=3)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`;
function drawSide(p,eq,extra){
  const k=skelSide(p);let g='';
  g+=L(k.hip,k.k2,8,.38)+L(k.k2,k.a2,7,.38)+L(k.a2,k.t2,6,.38);
  g+=L(k.sh,k.e2,7,.38)+L(k.e2,k.h2,6,.38);
  g+=L(k.hip,k.sh,12)+C(k.hd,10)+L(k.hip,k.k1,9)+L(k.k1,k.a1,8)+L(k.a1,k.t1,6);
  if(extra)g+=extra(k,p);
  g+=L(k.sh,k.e1,7)+L(k.e1,k.h1,6);
  if(eq==='bar')g+=plate(k.h1);else if(eq==='db')g+=dumb(k.h1);else if(eq==='kb')g+=C(k.h1,8,'var(--eq)');
  return g;
}
function drawFront(p,eq,extra){
  const k=skelFront(p);let g='';
  k.legs.forEach(([h,kn,a,t])=>g+=L(h,kn,9)+L(kn,a,8)+L(a,t,6));
  g+=L([k.hip[0],k.hip[1]],[k.sh[0],k.sh[1]+2],16)+L([k.sh[0]-16,k.sh[1]+2],[k.sh[0]+16,k.sh[1]+2],8)+L([k.hip[0]-9,k.hip[1]],[k.hip[0]+9,k.hip[1]],9);
  g+=C(k.hd,11);
  if(extra)g+=extra(k,p);
  k.arms.forEach(([s,e,h])=>{g+=L(s,e,7)+L(e,h,6);if(eq==='db')g+=dumb(h);if(eq==='h')g+=rect(h[0]-3,h[1]-8,6,16,'var(--eq2)',2)});
  if(eq==='bar'){const [a,b]=[k.arms[0][2],k.arms[1][2]];g+=L([a[0]-14,a[1]],[b[0]+14,b[1]],4,1,'var(--eq2)')}
  return g;
}
const SIDE={r:'foot',x:118,y:202,th:0,sh:0,t:0,ua:0,fa:0};
export const PAT={
 squat:{fr:[{...SIDE,t:8,ua:25,fa:165},{...SIDE,th:88,sh:-32,t:38,ua:40,fa:175}],
   ex:k=>rect(k.sh[0]-10,k.sh[1]-7,20,10,'var(--eq2)',4)},
 rdl:{eq:'bar',fr:[{...SIDE},{...SIDE,th:32,sh:-4,t:72}]},
 deadlift:{eq:'bar',fr:[{...SIDE,th:80,sh:-25,t:60},{...SIDE}]},
 bulgarian:{eq:'db',scene:rect(30,156,56,10)+rect(36,166,6,38)+rect(74,166,6,38),
   fr:[{r:'foot',x:140,y:202,th:10,sh:0,th2:-30,sh2:-95,f2:-90,t:8,ua:0,fa:0},{r:'foot',x:140,y:202,th:65,sh:-12,th2:-18,sh2:-139,f2:-90,t:18,ua:0,fa:0}]},
 lunge:{fr:[{r:'foot',x:140,y:202,th:10,sh:0,th2:-20,sh2:-33,f2:60,t:0,ua:30,fa:170},{r:'foot',x:140,y:202,th:80,sh:-5,th2:-16,sh2:-98,f2:45,t:5,ua:30,fa:170}],
   ex:k=>`<ellipse cx="${k.sh[0].toFixed(1)}" cy="${(k.sh[1]-4).toFixed(1)}" rx="20" ry="8" fill="var(--eq)"/>`},
 legpress:{scene:L([60,175],[130,175],6,1,'var(--eq)')+L([98,168],[53,134],8,1,'var(--eq)'),
   fr:[{r:'hip',x:95,y:160,th:150,sh:95,f:215,t:-55,ua:20,fa:60},{r:'hip',x:95,y:160,th:125,sh:125,f:215,t:-55,ua:20,fa:60}],
   ex:k=>{const d=dd(215);return L(add(k.a1,d,-12),add(k.a1,d,26),6,1,'var(--eq2)')}},
 legcurl:{scene:rect(40,157,145,9)+rect(60,166,6,38)+rect(160,166,6,38),
   fr:[{r:'hip',x:100,y:150,th:-90,sh:-90,f:0,t:90,ua:20,fa:80},{r:'hip',x:100,y:150,th:-90,sh:-205,f:-115,t:90,ua:20,fa:80}],
   ex:k=>C(k.a1,6,'var(--eq2)')},
 legext:{scene:rect(78,157,62,9)+rect(84,96,9,66)+rect(100,166,6,38),
   fr:[{r:'hip',x:100,y:150,th:90,sh:5,t:-5,ua:10,fa:40},{r:'hip',x:100,y:150,th:90,sh:85,t:-5,ua:10,fa:40}],
   ex:k=>C(add(k.a1,dd(90),4),6,'var(--eq2)')},
 calf:{fr:[{r:'toe',x:150,y:203,th:90,sh:0,f:90,t:0,ua:10,fa:60},{r:'toe',x:150,y:203,th:90,sh:0,f:55,t:0,ua:10,fa:60}],
   ex:k=>rect(k.hip[0]-14,k.hip[1]+7,44,8)+rect(k.k1[0]-14,k.k1[1]-14,28,8,'var(--eq2)',3)},
 bench:{eq:'bar',scene:rect(38,156,104,9)+rect(50,165,6,39)+rect(126,165,6,39),
   fr:[{r:'hip',x:120,y:150,th:75,sh:10,t:-90,ua:50,fa:170},{r:'hip',x:120,y:150,th:75,sh:10,t:-90,ua:175,fa:180}]},
 incline:{eq:'bar',scene:L([129,157],[75,112],9,1,'var(--eq)')+L([129,157],[160,157],9,1,'var(--eq)')+rect(118,160,6,44),
   fr:[{r:'hip',x:125,y:148,th:70,sh:10,t:-50,ua:60,fa:175},{r:'hip',x:125,y:148,th:70,sh:10,t:-50,ua:175,fa:178}]},
 skull:{eq:'kb',scene:rect(38,156,104,9)+rect(50,165,6,39)+rect(126,165,6,39),
   fr:[{r:'hip',x:120,y:150,th:75,sh:10,t:-90,ua:185,fa:185},{r:'hip',x:120,y:150,th:75,sh:10,t:-90,ua:198,fa:315}]},
 curl:{eq:'bar',fr:[{...SIDE,ua:-3,fa:0},{...SIDE,ua:5,fa:150}]},
 preacher:{eq:'kb',fr:[{...SIDE,t:20,ua:35,fa:40},{...SIDE,t:20,ua:35,fa:165}],
   ex:k=>L([k.sh[0]+4,k.sh[1]+14],[k.e1[0]+6,k.e1[1]+10],9,1,'var(--eq)')},
 inclinecurl:{eq:'db',scene:L([124,158],[95,108],9,1,'var(--eq)')+L([124,158],[160,158],9,1,'var(--eq)')+rect(118,161,6,43),
   fr:[{r:'hip',x:120,y:150,th:80,sh:5,t:-30,ua:-6,fa:-6},{r:'hip',x:120,y:150,th:80,sh:5,t:-30,ua:-4,fa:140}]},
 pushdown:{fr:[{...SIDE,x:112,t:12,ua:-8,fa:150},{...SIDE,x:112,t:12,ua:-8,fa:-4}],ex:k=>cable([170,18],k.h1)+L([166,12],[174,12],6,1,'var(--eq2)')},
 facepull:{fr:[{...SIDE,x:105,t:-6,ua:100,fa:100},{...SIDE,x:105,t:-8,ua:92,fa:205}],ex:k=>cable([228,58],k.h1)},
 row:{scene:rect(62,160,56,9)+L([182,168],[182,205],6,1,'var(--eq)'),
   fr:[{r:'hip',x:90,y:152,th:80,sh:55,t:15,ua:95,fa:95},{r:'hip',x:90,y:152,th:80,sh:55,t:-8,ua:-35,fa:75}],ex:k=>cable([228,150],k.h1)},
 plank:{fr:[{r:'toe',x:40,y:204,f:0,th:-82,sh:-82,t:82,ua:0,fa:90},{r:'toe',x:40,y:204,f:0,th:-77,sh:-77,t:77,ua:0,fa:90}]},
 // Tumbado boca arriba: el cuerpo hacia la izquierda (t:-90), cadera en el suelo
 legraise:{fr:[{r:'hip',x:130,y:196,th:88,sh:88,f:180,t:-90,ua:90,fa:90},{r:'hip',x:130,y:196,th:178,sh:178,f:270,t:-90,ua:90,fa:90}]},
 crunch:{fr:[{r:'hip',x:125,y:196,th:145,sh:30,f:90,t:-90,ua:-150,fa:-60},{r:'hip',x:125,y:196,th:145,sh:30,f:90,t:-58,ua:-150,fa:-60}]},
 deadbug:{fr:[{r:'hip',x:130,y:196,th:178,sh:90,th2:178,sh2:90,t:-90,ua:180,fa:180,ua2:180,fa2:180},{r:'hip',x:130,y:196,th:178,sh:90,th2:110,sh2:110,f2:200,t:-90,ua:180,fa:180,ua2:-100,fa2:-95}]},
 birddog:{fr:[{r:'hip',x:140,y:150,th:0,sh:90,f:0,th2:0,sh2:90,f2:0,t:-90,ua:0,fa:0,ua2:0,fa2:0},{r:'hip',x:140,y:150,th:0,sh:90,f:0,th2:92,sh2:92,f2:180,t:-90,ua:0,fa:0,ua2:-92,fa2:-92}]},
 abwheel:{fr:[{r:'hip',x:125,y:162,th:-8,sh:90,f:0,t:-45,ua:-10,fa:-10},{r:'hip',x:118,y:172,th:-35,sh:90,f:0,t:-75,ua:-60,fa:-60}],ex:k=>`<circle cx="${k.h1[0].toFixed(1)}" cy="${(k.h1[1]).toFixed(1)}" r="9" fill="none" stroke="var(--eq2)" stroke-width="4"/>`},
 hangraise:{scene:L([70,26],[170,26],5,1,'var(--eq2)'),fr:[{r:'hip',x:120,y:142,th:0,sh:0,t:0,ua:180,fa:180},{r:'hip',x:120,y:142,th:-95,sh:-20,t:8,ua:178,fa:180}]},
 twist:{front:1,seq:true,fr:[{abs:1,sit:1,ua:60,fa:20},{abs:1,sit:1,ua:-60,fa:-20},{abs:1,sit:1,ua:60,fa:20}]},
 // Puente de glúteo / hip thrust: la cadera sube y baja con los pies en el suelo
 bridge:{fr:[{r:'hip',x:120,y:190,th:140,sh:20,f:90,t:-95,ua:-40,fa:-80},{r:'hip',x:122,y:164,th:110,sh:0,f:90,t:-110,ua:-40,fa:-80}],ex:k=>plate([k.hip[0],k.hip[1]-10],11)},
 pushup:{fr:[{r:'toe',x:40,y:204,f:0,th:-75,sh:-75,t:75,ua:0,fa:0},{r:'toe',x:40,y:204,f:0,th:-84,sh:-84,t:84,ua:-45,fa:50}]},
 dips:{scene:L([70,116],[175,116],6,1,'var(--eq2)')+rect(78,116,6,88)+rect(160,116,6,88),fr:[{r:'hip',x:120,y:108,th:20,sh:-70,f:20,t:5,ua:0,fa:0},{r:'hip',x:120,y:128,th:20,sh:-70,f:20,t:18,ua:-75,fa:45}]},
 pullup:{scene:L([60,32],[180,32],5,1,'var(--eq2)'),fr:[{r:'hip',x:120,y:142,th:8,sh:-15,t:0,ua:178,fa:178},{r:'hip',x:120,y:106,th:8,sh:-15,t:-4,ua:200,fa:100}]},
 // Saltos: del cuarto de sentadilla al aire
 jump:{seq:true,fr:[{r:'hip',x:118,y:122,th:0,sh:0,t:0,ua:0,fa:0},{r:'hip',x:118,y:150,th:80,sh:-30,t:40,ua:-50,fa:-50},{r:'hip',x:118,y:96,th:5,sh:5,f:60,t:0,ua:160,fa:165},{r:'hip',x:118,y:150,th:80,sh:-30,t:40,ua:30,fa:30},{r:'hip',x:118,y:122,th:0,sh:0,t:0,ua:0,fa:0}]},
 boxjump:{scene:rect(150,170,64,34,'var(--eq)',4),seq:true,fr:[{r:'hip',x:96,y:122,th:0,sh:0,t:0,ua:0,fa:0},{r:'hip',x:96,y:150,th:80,sh:-30,t:40,ua:-50,fa:-50},{r:'hip',x:140,y:96,th:60,sh:-20,f:90,t:20,ua:150,fa:150},{r:'hip',x:172,y:114,th:70,sh:-35,t:35,ua:60,fa:60},{r:'hip',x:172,y:88,th:0,sh:0,t:0,ua:0,fa:0}]},
 hop:{fr:[{r:'hip',x:118,y:120,th:12,sh:-8,th2:-30,sh2:-110,f2:0,t:6,ua:-30,fa:40,ua2:30,fa2:90},{r:'hip',x:122,y:96,th:5,sh:5,f:60,th2:-30,sh2:-110,f2:0,t:4,ua:30,fa:90,ua2:-30,fa2:40}]},
 run:{fr:[{r:'hip',x:118,y:116,th:-35,sh:-20,th2:40,sh2:-60,f2:20,t:10,ua:40,fa:120,ua2:-40,fa2:40},{r:'hip',x:118,y:112,th:70,sh:-10,th2:-30,sh2:-100,f2:0,t:10,ua:-40,fa:40,ua2:40,fa2:120}]},
 rope:{fr:[{r:'hip',x:118,y:118,th:2,sh:0,f:70,t:0,ua:20,fa:60},{r:'hip',x:118,y:106,th:2,sh:0,f:40,t:0,ua:25,fa:70}],ex:k=>`<path d="M${k.h1[0].toFixed(1)} ${k.h1[1].toFixed(1)} Q ${(k.h1[0]+40).toFixed(1)} ${(k.a1[1]+12).toFixed(1)} ${(k.h1[0]-20).toFixed(1)} ${(k.a1[1]+8).toFixed(1)}" fill="none" stroke="var(--eq2)" stroke-width="2"/>`},
 climber:{fr:[{r:'toe',x:40,y:204,f:0,th:-78,sh:-78,th2:-140,sh2:-40,f2:0,t:78,ua:0,fa:0},{r:'toe',x:40,y:204,f:0,th:-140,sh:-40,th2:-78,sh2:-78,f2:0,t:78,ua:0,fa:0}]},
 swing:{eq:'kb',fr:[{r:'hip',x:110,y:128,th:25,sh:-15,t:62,ua:-25,fa:-25},{r:'hip',x:116,y:118,th:2,sh:-2,t:0,ua:95,fa:95}]},
 thruster:{eq:'bar',fr:[{r:'hip',x:112,y:162,th:88,sh:-32,t:30,ua:155,fa:40},{r:'hip',x:116,y:122,th:2,sh:-2,t:0,ua:172,fa:175}]},
 // Hombro y trapecio
 frontraise:{eq:'db',fr:[{...SIDE,ua:-4,fa:-4},{...SIDE,t:-3,ua:92,fa:94}]},
 reardelt:{eq:'db',fr:[{...SIDE,th:22,sh:-6,t:68,ua:4,fa:4,ua2:-4,fa2:-4},{...SIDE,th:22,sh:-6,t:68,ua:48,fa:52,ua2:-48,fa2:-52}]},
 shrug:{front:1,eq:'db',fr:[{ua:4,fa:2,lift:0},{ua:4,fa:2,lift:8}]},
 uprow:{front:1,eq:'bar',fr:[{ua:4,fa:-6},{ua:105,fa:-120}]},
 // Máquinas de abductores y aductores (vista de frente, sentado)
 abduct:{front:1,sit:1,scene:rect(84,146,72,10)+rect(116,156,8,48),fr:[{sit:1,kx:16,ua:22,fa:8},{sit:1,kx:42,ua:22,fa:8}]},
 adduct:{front:1,sit:1,scene:rect(84,146,72,10)+rect(116,156,8,48),fr:[{sit:1,kx:42,ua:22,fa:8},{sit:1,kx:16,ua:22,fa:8}]},
 // Bici de aire: piernas pedaleando y brazos empujando
 airbike:{scene:rect(96,138,30,8,'var(--eq2)',3)+L([111,146],[124,204],6,1,'var(--eq)')+`<circle cx="186" cy="168" r="30" fill="none" stroke="var(--eq)" stroke-width="6"/>`+L([150,96],[186,168],6,1,'var(--eq)'),
   fr:[{r:'hip',x:110,y:132,th:50,sh:-5,f:90,th2:105,sh2:40,f2:90,t:18,ua:70,fa:62,ua2:40,fa2:90},{r:'hip',x:110,y:132,th:105,sh:40,f:90,th2:50,sh2:-5,f2:90,t:18,ua:40,fa:90,ua2:70,fa2:62}]},
 sideplank:{fr:[{r:'toe',x:40,y:204,f:0,th:-68,sh:-74,t:76,ua:0,fa:90,ua2:150,fa2:150},{r:'toe',x:40,y:204,f:0,th:-78,sh:-78,t:78,ua:0,fa:90,ua2:180,fa2:180}]},
 pullover:{eq:'db',scene:rect(38,156,104,9)+rect(50,165,6,39)+rect(126,165,6,39),
   fr:[{r:'hip',x:120,y:150,th:75,sh:10,t:-90,ua:178,fa:178},{r:'hip',x:120,y:150,th:75,sh:10,t:-90,ua:-100,fa:-100}]},
 // Remo invertido: cuerpo recto bajo la barra, sube el pecho hacia ella
 invrow:{scene:L([28,84],[112,84],5,1,'var(--eq2)')+rect(30,84,6,120)+rect(104,84,6,120),
   fr:[{r:'toe',x:200,y:204,f:180,th:65,sh:65,t:-65,ua:180,fa:180},{r:'toe',x:200,y:204,f:180,th:50,sh:50,t:-50,ua:-120,fa:160}]},
 // Cargada: del suelo a los hombros
 clean:{eq:'bar',seq:true,fr:[{...SIDE,th:80,sh:-25,t:60},{...SIDE,th:20,sh:-8,t:20},{...SIDE,r:'toe',x:132,y:203,f:55,th:0,sh:0,t:-4,ua:40,fa:120},{...SIDE,th:40,sh:-18,t:10,ua:100,fa:200},{...SIDE,ua:100,fa:205}]},
 pallof:{fr:[{...SIDE,x:126,ua:40,fa:160},{...SIDE,x:126,ua:90,fa:90}],ex:k=>cable([12,112],k.h1)},
 kickback:{fr:[{...SIDE,x:126,t:24,th2:0,sh2:0,f2:90,ua:60,fa:90},{...SIDE,x:126,t:30,th2:-48,sh2:-40,f2:30,ua:60,fa:90}],ex:k=>cable([14,196],k.a2)+rect(170,70,8,134,'var(--eq)',2)},
 ski:{scene:rect(170,14,10,190,'var(--eq)',3),
   fr:[{...SIDE,x:112,ua:170,fa:170},{...SIDE,x:112,th:40,sh:-20,t:45,ua:-25,fa:-25}],ex:k=>cable([175,24],k.h1)},
 sled:{scene:rect(198,150,38,48,'var(--eq)',4),
   fr:[{r:'hip',x:100,y:125,th:40,sh:-10,th2:-25,sh2:-60,f2:40,t:60,ua:75,fa:80},{r:'hip',x:100,y:125,th:-25,sh:-60,f:40,th2:40,sh2:-10,f2:90,t:60,ua:75,fa:80}],
   ex:k=>L([k.h1[0]+2,k.h1[1]],[210,152],6,1,'var(--eq2)')},
 farmer:{eq:'db',fr:[{r:'hip',x:115,y:116,th:20,sh:0,th2:-20,sh2:-35,t:0,ua:0,fa:0},{r:'hip',x:115,y:116,th:-20,sh:-35,th2:20,sh2:0,t:0,ua:0,fa:0}]},
 // Wall ball: sentadilla, lanza, el balón vuela a la diana y vuelve a las manos
 wallball:{seq:true,scene:rect(226,10,8,195,'var(--eq)',2)+`<circle cx="226" cy="40" r="9" fill="none" stroke="var(--accent)" stroke-width="3"/>`,
   fr:[{...SIDE,x:110,th:88,sh:-32,t:30,ua:40,fa:160,bt:0},{...SIDE,x:110,ua:150,fa:150,bt:0},{...SIDE,x:110,ua:150,fa:150,bt:1},{...SIDE,x:110,ua:150,fa:150,bt:0},{...SIDE,x:110,th:88,sh:-32,t:30,ua:40,fa:160,bt:0}],
   ex:(k,p)=>{const h=add(k.h1,dd(90),6),t=[214,40],u=p.bt||0;return C([h[0]+(t[0]-h[0])*u,h[1]+(t[1]-h[1])*u-Math.sin(u*Math.PI)*18],11,'var(--accent)')}},
 burpee:{seq:true,fr:[
   {r:'hip',x:90,y:116,th:0,sh:0,t:0,ua:0,fa:0},
   {r:'hip',x:80,y:175,th:100,sh:-40,t:55,ua:0,fa:0},
   {r:'hip',x:100,y:155,th:-70,sh:-70,f:0,t:80,ua:0,fa:0},
   {r:'hip',x:80,y:175,th:100,sh:-40,t:55,ua:0,fa:0},
   {r:'hip',x:140,y:78,th:-10,sh:-30,f:60,t:0,ua:170,fa:170},
   {r:'hip',x:150,y:116,th:0,sh:0,t:0,ua:0,fa:0}]},
 fly:{front:1,eq:'h',fr:[{ua:90,fa:90},{ua:40,fa:-80}]},
 lateral:{front:1,eq:'db',fr:[{ua:8,fa:8},{ua:88,fa:95}]},
 ohp:{front:1,eq:'db',fr:[{ua:95,fa:180},{ua:165,fa:175}]},
 pulldown:{front:1,eq:'bar',sit:1,fr:[{ua:155,fa:165,sit:1},{ua:40,fa:175,sit:1}],ex:k=>cable([120,6],[(k.arms[0][2][0]+k.arms[1][2][0])/2,k.arms[0][2][1]])},
 landmine:{front:1,seq:true,fr:[{abs:1,ua:35,fa:35},{abs:1,ua:140,fa:140},{abs:1,ua:220,fa:220},{abs:1,ua:325,fa:325},{abs:1,ua:220,fa:220},{abs:1,ua:140,fa:140},{abs:1,ua:35,fa:35}],
   ex:k=>L([120,204],[(k.arms[0][2][0]+k.arms[1][2][0])/2,(k.arms[0][2][1]+k.arms[1][2][1])/2],5,1,'var(--eq2)')}
};
const ease=x=>x<.5?2*x*x:1-((-2*x+2)**2)/2;
function poseAt(pt,ph){
  const fr=pt.fr;let a,b,u;
  if(pt.seq){const n=fr.length-1,pos=ph*n,i=Math.min(n-1,Math.floor(pos));a=fr[i];b=fr[i+1];u=ease(Math.min(1,(pos-i)*1.25))}
  else{const q=ph<.5?ph*2:2-ph*2;a=fr[0];b=fr[1];u=ease(Math.min(1,Math.max(0,(q-.1)/.8)))}
  const o={...a};for(const k in b){if(typeof b[k]==='number'&&typeof a[k]==='number')o[k]=a[k]+(b[k]-a[k])*u;else if(a[k]===undefined)o[k]=b[k]}
  for(const k in a)if(typeof a[k]==='number'&&b[k]===undefined&&o[k]===undefined)o[k]=a[k];
  return o;
}
export function figSVG(key,ph,eqOver){
  const pt=PAT[key]||PAT.curl,p=poseAt(pt,ph),eq=eqOver??pt.eq;
  const body=pt.front?drawFront(p,eq,pt.ex):drawSide({...p,root:p.r||p.root},eq,pt.ex);
  return `<svg viewBox="0 0 240 216" aria-hidden="true"><line x1="6" y1="205" x2="234" y2="205" stroke="var(--eq)" stroke-width="3" stroke-linecap="round"/>${pt.scene||''}${body}</svg>`;
}
