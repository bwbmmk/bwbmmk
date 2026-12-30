// Draw the profile artwork from scratch with Node.js. No fonts or packages needed.
// Run from the repository root with: node scripts/draw.mjs
import { writeFileSync } from 'node:fs'

let W,H,pixels,seed,styles,overlays
const floor = Math.floor, round = Math.round
const rand = () => (seed = (Math.imul(1664525,seed) + 1013904223) >>> 0) / 4294967296
const int = (a,b) => a + floor(rand()*(b-a+1))
const pick = items => items[int(0,items.length-1)]
const clamp = x => Math.max(0,Math.min(x,1))
function mix(a,b,t) {
  return [0,2,4].map(i=>round(parseInt(a.slice(i,i+2),16)*(1-clamp(t))+
    parseInt(b.slice(i,i+2),16)*clamp(t)).toString(16).padStart(2,'0')).join('')
}
function ramp(stops,y) {
  for(let i=1;i<stops.length;i++) {
    const [k,c]=stops[i-1], [j,d]=stops[i]
    if(y<=j) return mix(c,d,(y-k)/(j-k))
  }
  return stops.at(-1)[1]
}
function start(w,h) {
  W=w; H=h; seed=617; pixels=Array(w*h).fill('111631'); overlays=''; styles=''
}
function box(x,y,w,h,c) {
  x=round(x); y=round(y)
  for(let j=Math.max(y,0);j<Math.min(y+h,H);j++)
    if(x+w>0 && x<W) pixels.fill(c,j*W+Math.max(0,x),j*W+Math.min(x+w,W))
}
const dot=(x,y,c)=>box(x,y,1,1,c)
function line(x,y,u,v,c,n=1) {
  const steps=Math.max(1,Math.abs(u-x),Math.abs(v-y))
  for(let i=0;i<=steps;i++) box(x+(u-x)*i/steps,y+(v-y)*i/steps,n,n,c)
}
function oval(x,y,a,b,c) {
  for(let i=-b;i<=b;i++){
    const dx=floor(a*Math.sqrt(1-(i/(b+.12))**2))
    box(x-dx,y+i,2*dx+1,1,c)
  }
}
function star(x,y,c,r=2) {
  box(x-r+1,y,2*r-1,1,c);box(x,y-r,1,r*2+1,c)
  if(r>2)box(x-1,y-1,3,3,c)
}
function svg(name,title) {
  // Combine equal-colour horizontal pixel runs into compact paths.
  const paths=new Map()
  for(let y=0;y<H;y++) for(let x=0;x<W;){
    const c=pixels[y*W+x]
    let z=x+1
    while(z<W && pixels[y*W+z]===c)z++
    paths.set(c,(paths.get(c)||'')+'M'+x+' '+y+'h'+(z-x)+'v1H'+x+'z')
    x=z
  }
  const body=[...paths].map(([c,d])=>`<path fill="#${c}" d="${d}"/>`).join('\n')
  const css=styles?`<style>@media (prefers-reduced-motion:no-preference){${styles}}</style>`:''
  const src=`<svg xmlns="http://www.w3.org/2000/svg" width="${W*3}" height="${H*3}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${title}" shape-rendering="crispEdges">
<title>${title}</title>
${css}
${body}
${overlays}
</svg>\n`
  writeFileSync('art/'+name+'.svg',src)
}
function shimmer(x,y,r=1,delay=0,color='fff3bf') {
  overlays+=`<path class="glint" style="animation-delay:-${delay}s" fill="#${color}" d="M${x-r} ${y}h${2*r+1}v1h-${2*r+1}zM${x} ${y-r-1}v${2*r+3}h1v-${2*r+3}z"/>\n`
}
// A tiny custom bitmap alphabet for the signature.
const letters={
  M:['110000011','111000111','111101111','111111111','110111011','110010011','110000011','110000011','110000011','110000011'],
  u:['1100011','1100011','1100011','1100011','1100011','1110111','0111011'],
  k:['1100000','1100000','1100000','1100011','1100110','1101100','1111000','1101100','1100110','1100011'],
  o:['0111110','1110111','1100011','1100011','1100011','1110111','0111110']
}
function word(x,y,n,c) {
  for(const ch of 'Mukuuo'){
    const glyph=letters[ch]
    glyph.forEach((row,i)=>[...row].forEach((b,j)=>{
      if(b==='1')box(x+j*n,y+(10-glyph.length+i)*n,n,n,c)
    }))
    x+=(glyph[0].length+1)*n
  }
}
function sky(){
  const stops=[[0,'191d47'],[36,'414378'],[58,'9d628a'],[77,'f38a83'],[97,'ffcd8c'],[105,'ffe7aa']]
  for(let y=0;y<H;y++) for(let x=0;x<W;x++){
    const d=Math.hypot((x-339)*.63,(y-78)*1.14)
    const sun=clamp(1-d/122)
    const c=ramp(stops,y)
    const haze=mix(c,'ff9869',round(sun*sun*16)/16)
    const shade=clamp((272-x)/192)*clamp(1-Math.abs(y-56)/70)
    dot(x,y,mix(haze,'23254e',round(shade*16)/16))
  }
  for(let i=0;i<167;i++){
    const x=int(0,W),y=int(0,66)
    dot(x,y,mix(pixels[y*W+x],'ffefdb',rand()*.59+.14))
  }
  for(const [x,y,r] of [[19,37,1],[48,19,2],[154,26,1],[202,10,1],[239,31,2],[281,15,1],[315,34,2],[380,12,2],[441,30,1]])
    shimmer(x,y,r,int(0,38)/10)
  // Far cirrus, with the sunset catching their lower edges.
  for(let i=0;i<82;i++){
    const x=int(150,499),y=int(27,92)
    const c=mix(pixels[y*W+Math.min(x,W-1)],'ffbc99',.17)
    box(x,y,int(4,27),1,c)
  }
  for(let j=-26;j<=26;j++){
    const r=floor(Math.sqrt(26.2**2-j*j))
    box(339-r,76+j,2*r+1,1,mix('fff9c9','ffbe70',(j+20)/47))
  }
  for(const [x,y,w] of [[296,82,35],[319,86,27],[354,80,24],[325,92,59],[298,96,49]])
    box(x,y,w,1,'ffad78')
}
function cloud(x,y,w,h,top,mid,edge) {
  const peaks=Array.from({length:12},()=>[rand(),rand()*.24+.1,rand()*.92+.1])
  for(let i=0;i<w;i++){
    const u=i/w
    const height=Math.round(h*Math.sin(Math.PI*u)**.55*Math.max(0,...peaks.map(([p,r,s])=>s*Math.sqrt(Math.max(0,1-((u-p)/r)**2)))))
    if(!height)continue
    const lip=round(Math.sin(i*.16)+Math.sin(i*.35))
    box(x+i,y-height,1,height,top)
    box(x+i,y-height,1,1,edge)
    box(x+i,y-floor(height*.58)+lip,1,Math.max(0,floor(height*.58)-lip),mid)
  }
  for(let i=0;i<w/5;i++)box(x+int(-7,w),y+int(-3,4),int(1,11),1,pick([mid,top,edge]))
}
function ridge(points,c,rough=2) {
  let noise=0
  for(let i=1;i<points.length;i++){
    const [a,b]=points[i-1], [x,y]=points[i]
    for(let k=a;k<x;k++){
      noise=.8*noise+(rand()-.5)*rough
      const top=round(b+(k-a)/(x-a)*(y-b)+noise)
      box(k,top,1,H-top,c)
    }
  }
}
function ocean(){
  const water=[[97,'ed9992'],[107,'b26c8b'],[119,'645686'],[135,'31375e'],[150,'202842']]
  for(let y=97;y<H;y++)box(0,y,W,1,ramp(water,y))
  for(let i=0;i<750;i++){
    const x=int(0,W-1),y=int(97,H-1)
    const base=pixels[y*W+x]
    box(x,y,int(1,12),1,mix(base,pick(['191d49','ffba8c']),rand()*.4))
  }
  for(let i=0;i<202;i++){
    const y=int(97,139), xx=(rand()+rand()-1)*(29+(y-97)*.54)
    const x=round(338+xx)
    const c=mix('ffde90','ed807b',Math.abs(xx)/25+(y-97)/78)
    box(x,y,int(2,12),1,c)
  }
  for(let i=0;i<23;i++){
    const x=int(320,356),y=int(99,129)
    overlays+=`<path class="glint" style="animation-delay:-${i*.27}s" fill="#fff0a9" d="M${x} ${y}h${int(2,8)}v1h-9z"/>\n`
  }
}
function town(x,end,y,c){
  for(let p=x;p<end;){
    const w=int(4,11), h=int(2,8),t=y-h
    box(p,t,w,h,c)
    if(rand()<.33)box(p+2,t-2,1,3,c)
    if(rand()<.32)box(p+1,t-1,w-2,1,c)
    for(let i=p+1;i<p+w-1;i+=3)
      for(let j=t+1;j<y-1;j+=3)if(rand()<.47)box(i,j,int(1,2),1,pick(['ffaa63','fff1ac','e07470']))
    p+=w+int(0,1)
  }
}
function pine(x,y,h,c) {
  box(x,y-h,1,h,c)
  for(let j=2;j<h-1;j++){
    const w=floor(j*.21*(.65+.3*rand()+.1*(j%4)))
    box(x-w,y-h+j,w*2+1,1,c)
    if(rand()<.6)dot(x-w-1,y-h+j+1,c)
  }
}
function pole(x,y,bottom,c){
  box(x-1,y,3,bottom-y,c)
  box(x-11,y+6,23,2,c); box(x-6,y+17,13,1,c)
  line(x-7,y+8,x,y+14,c);line(x+7,y+8,x,y+14,c)
  for(let dx of [-9,-5,4,9]){box(x+dx,y+3,1,4,c);box(x+dx-1,y+3,3,1,c)}
  box(x-4,y+20,4,7,c)
  for(let j=0;j<3;j++)box(x+2,y+24+j*4,3,1,c)
}
function wire(x1,y1,x2,y2,sag,c){
  for(let x=x1;x<x2;x++){
    const t=(x-x1)/(x2-x1)
    dot(x,round(y1+t*(y2-y1)+sag*4*t*(1-t)),c)
  }
}
function cat(x,y){
  const ink='10152d', shade='252545',light='fcad78'
  const b=(i,j,w,h,c=ink)=>box(x+i,y+j,w,h,c)
  const l=(a,d,e,f,c=ink,n=1)=>line(x+a,y+d,x+e,y+f,c,n)
  oval(x+1,y-7,9,8,ink)
  oval(x+1,y-14,7,9,ink)
  oval(x,y-22,8,7,ink)
  for(let i=0;i<7;i++){
    b(-7,-32+i,i+1,1)
    b(7-i,-32+i,i+1,1)
  }
  b(-7,-32,1,6,light);b(-8,-25,1,5,light);b(-7,-20,1,2,light)
  l(-6,-31,-4,-29,light);b(-3,-29,7,1,light)
  l(-5,-17,-6,-10,light); l(-7,-9,-8,-7,light)
  b(-8,-6,1,4,light); b(-7,-2,2,1,light)
  l(5,-15,6,-10,shade);l(6,-9,8,-6,shade)
  b(-6,-17,13,2,'e65e5c');b(-5,-15,10,1,'ac344f')
  l(5,-17,11,-16,'e8594c',2);l(11,-16,17,-18,'ff9160',2)
  b(17,-19,3,1,'ffad62');b(-6,-17,4,1,'ffc36f')
  l(5,-4,12,-1,ink,3);l(12,-1,18,0,ink,3)
  l(18,0,21,3,ink,3);l(21,3,21,7,ink,3); l(21,7,19,9,ink,3)
  b(18,9,3,2);b(18,8,2,1)
}
function coast(){
  start(480,144)
  sky()
  cloud(373,57,121,24,'584b7d','685183','e08d94')
  cloud(397,69,97,12,'895982','995f81','ffad87')
  cloud(196,62,105,13,'865c86','9e698b','ff9b83')
  cloud(247,72,67,7,'b66d8d','c16d89','ffbe86')
  cloud(362,74,60,6,'d57685','db7f86','ffb580')
  cloud(-30,60,92,23,'343662','424174','8a6290')
  ridge([[0,72],[130,58],[170,75],[209,64],[257,84],[283,75],[323,97],[358,99],[399,75],[435,81],[480,64]],'965a83',1.2)
  ridge([[0,80],[117,71],[154,81],[195,73],[223,85],[240,77],[275,90],[289,87],[316,99],[359,100],[404,84],[425,87],[480,51]],'654d7e',1.3)
  ridge([[0,65],[101,80],[140,72],[195,88],[221,81],[257,91],[281,97],[376,99],[430,86],[480,74]],'474377')
  ocean()
  town(0,244,104,'343664');town(393,480,100,'39385f')
  box(0,103,259,2,'373662');box(394,99,86,2,'373662')
  for(let i=0;i<108;i++){
    const x=int(171,250)
    dot(x,105+int(0,9),pick(['e99782','8f739d','d27384']))
  }
  // The light at the end of the breakwater.
  box(265,98,33,2,'534071');box(278,96,9,3,'42355b')
  box(280,83,5,14,'47395e'); box(284,84,1,12,'ffb670')
  box(279,87,7,1,'433352');box(279,82,7,1,'463255')
  box(280,84,5,2,'fff9ab');dot(282,81,'372948');box(281,80,3,2,'372948')
  for(let [x,y] of [[359,57],[367,53],[371,59],[313,68]]){
    line(x-3,y-1,x,y+1,'593956');line(x,y+1,x+3,y-1,'593956')
  }
  ridge([[0,75],[59,79],[85,90],[146,92],[177,105],[228,109],[263,118],[278,122],[318,152],[369,148],[429,103],[480,91]],'24294e',1.7)
  town(66,178,111,'1f254a')
  for(let i=0;i<47;i++)pine(int(0,78),int(103,132),int(12,56),'1d2143')
  for(let i=0;i<41;i++)pine(int(443,480),int(107,136),int(20,57),'191e3b')
  for(let i=0;i<32;i++)pine(int(104,257),int(118,142),int(7,22),'161d39')
  for(let i=0;i<23;i++)pine(int(0,40),int(110,149),int(29,83),'111733')
  const ink='10152d'
  // Station roof, railings and overhead lines.
  for(let j=0;j<4;j++){
    const x=35+j*49
    const y=104+j*7
    box(x,y,51,43,ink);box(x,y,51,2,'3b345a');box(x+1,y+2,50,1,'79506a')
    for(let i=0;i<4;i++) {
      box(x+4+i*11,y+8,7,8,'2a2749')
      if(rand()<.58) {
        box(x+4+i*11,y+8,7,6,'ee8d60');box(x+4+i*11,y+8,7,2,'ffd083')
        box(x+7+i*11,y+8,1,7,'59364b')
      }
    }
  }
  pole(438,18,139,ink)
  wire(269,-9,429,21,24,ink);wire(298,-9,433,21,19,ink)
  wire(442,21,480,8,4,ink);wire(447,21,480,14,5,ink)
  wire(438,36,480,31,6,ink)
  pole(42,75,133,ink)
  wire(-10,55,33,78,5,ink);wire(46,78,174,107,16,ink)
  wire(51,78,176,109,11,ink);wire(172,109,255,121,5,ink)
  box(172,105,2,31,ink);box(166,109,14,1,ink)
  for(let x=3;x<W;x+=39){box(x,125,3,19,ink);box(x,125,1,18,'60415f')}
  box(0,132,W,2,ink);box(0,123,W,4,ink)
  box(0,122,W,1,'b76a75');box(264,122,141,1,'ffad73')
  box(365,121,76,4,ink);box(365,120,76,1,'d98577')
  cat(395,120)
  // Pixel signature with a warm offset print shadow.
  word(46,43,4,'1a1739');word(45,41,4,'c27077');word(45,39,4,'fff3d8')
  star(252,46,'ffba76',4);star(264,36,'ffdf9d',2)
  styles=`
    .glint{animation:twinkle 4s steps(6) infinite}
    @keyframes twinkle{0%,100%{opacity:.15}45%,60%{opacity:1}}
    .comet{animation:pass 11s linear infinite}
    @keyframes pass{0%,8%,100%{opacity:0}1.5%,5%{opacity:.95}0%{transform:translate(0,0)}8%,100%{transform:translate(-76px,33px)}}
  `
  overlays+='<g class="comet" opacity="0"><path d="M292 9l24 -10" stroke="#ffe3b8"/><path d="M292 9l-4 2" stroke="#fffeda" stroke-width="2"/></g>'
  svg('coast','Mukuuo • A cat at the seaside station at dusk')
}
coast()

// Three little scenes for the project links.
const night='10132d',cream='fff3ce',orange='ff996b',mint='92f1c8'
function background(a,b){
  start(160,84)
  for(let y=0;y<H;y++)box(0,y,W,1,mix(a,b,y/H))
  for(let i=0;i<80;i++)dot(int(0,W),int(0,H),pick(['5d6182','858294','dfbcad']))
}
function twinkles(){
  styles='.glint{animation:shine 3s steps(5) infinite}@keyframes shine{0%,100%{opacity:.25}50%{opacity:1}}'
}
function panel(x,y,w,h,c,r=2) {
  box(x+r,y,w-r*2,h,c)
  box(x,y+r,w,h-r*2,c)
  if(r>=2)box(x+1,y+1,w-2,h-2,c)
}
function vision(){
  background('242148','ad6480')
  // Evening light through the blinds.
  for(let x=0;x<160;x+=35)box(x,0,4,69,'332448')
  town(0,160,57,'423658')
  box(0,57,W,10,'302449')
  for(let j=0;j<4;j++)box(0,j*6,W,2,'221e42')
  box(0,66,W,18,'704460');box(0,66,W,2,'e78972')
  for(let j=0;j<55;j++)box(int(0,W),int(69,H),int(3,23),1,pick(['8f5267','563452']))
  oval(80,73,62,4,'412848')
  // Monitor, vents and parts of the workstation.
  panel(43,66,68,8,night)
  panel(46,65,62,7,'794767')
  panel(30,9,94,61,night,4)
  panel(32,10,90,56,'a36979',3)
  panel(32,10,88,54,'ffb982',3)
  panel(33,11,87,52,'d98778',3)
  panel(35,13,70,49,'734764')
  panel(37,14,67,46,night,3)
  panel(39,16,63,42,'16344c',3)
  for(let i=44;i<101;i+=6)box(i,17,1,40,'1f4656')
  for(let i=20;i<58;i+=6)box(40,i,61,1,'1f4656')
  for(let i=0;i<6;i++) box(108,18+i*3,9,1,'6d385a')
  for(let i=0;i<2;i++){
    oval(112,42+10*i,4,4,'633557');oval(112,41+10*i,3,3,'372744')
    line(112,41+10*i,114,39+10*i,'ed9c77')
  }
  box(109,58,3,2,mint);box(114,58,3,2,'ad4156')
  // A small portrait in the detector's viewfinder.
  oval(70,58,16,7,'4d9191');box(53,58,35,2,night);box(53,60,35,1,'734764')
  box(66,44,9,9,'df8164')
  oval(70,36,11,12,night)
  oval(70,38,10,10,'ffc084')
  for(let x of [59,80])box(x,36,3,5,'ed8c68')
  oval(70,29,11,6,'28223e')
  oval(63,32,5,5,'28223e');oval(79,32,4,4,'28223e')
  line(73,28,78,34,'28223e',2);line(61,27,65,24,'6b5260',2)
  for(let x of [65,74]){box(x,37,2,4,night);dot(x,37,cream)}
  box(63,41,3,1,'f08468');box(75,41,3,1,'f08468')
  box(69,43,4,1,'9a504c');box(70,44,2,1,'9a504c')
  for(let x of [53,86])for(let y of [20,51]){
    box(x,y===20?y:y-5,2,7,mint);box(x===53?x:x-5,y,7,2,mint)
  }
  for(let i=0;i<3;i++)box(93,52-i*2,5-i,1,'4db7af')
  panel(39,73,61,7,'2b223e')
  box(41,73,57,4,'d68c7c')
  for(let j=0;j<2;j++)for(let i=0;i<11;i++)box(42+i*5+j,73+j*2,4,1,'72435a')
  oval(111,76,7,3,'432c48');oval(111,74,6,3,'e99378')
  // Potted leaves and a mug.
  for(let i=0;i<12;i++){
    const u=int(2,28),v=int(33,55)
    line(16,60,u,v,'142b41',2);oval(u,v,int(2,4),int(3,7),'163047')
    line(u,v,u-1,v-3,'4a9290')
  }
  box(8,56,16,14,night);box(6,55,20,4,'2c2949');box(9,60,3,9,'493356')
  oval(144,63,6,6,'ffb377');oval(144,63,4,4,'473454')
  panel(129,55,15,16,'ec875f');box(129,55,15,2,cream);box(130,57,3,12,'ffb978')
  box(132,54,10,2,'532f47');box(133,54,8,1,'b36559')
  twinkles();shimmer(15,22,1,1);shimmer(137,32,1,2)
  styles+=' .scan{animation:sweep 5s linear infinite}@keyframes sweep{0%,100%{opacity:0}12%,85%{opacity:.72}0%{transform:translateY(0)}100%{transform:translateY(33px)}}'
  overlays+='<path class="scan" opacity="0" d="M50 20h41v1H50z" fill="#aaffdf"/>'
  svg('vision','Vision • Face detector on a retro monitor')
}
function maze(){
  background('202043','626183')
  oval(122,19,11,11,'ffd086');oval(117,15,10,10,'363052')
  ridge([[0,30],[23,23],[81,33],[118,28],[160,21]],'253859')
  for(let i=0;i<90;i++)pine(int(0,159),int(37,52),int(6,29),'16283f')
  for(let i=0;i<30;i++)pine(int(0,159),int(38,47),int(8,24),'121c37')
  // Carve a perfect maze, then walk the parent chain from the exit.
  const n=10,m=5,maze=Array.from({length:m*2+1},()=>Array(n*2+1).fill(1))
  const prev=new Map([[0,null]]),stack=[0]
  maze[1][1]=0
  while(stack.length){
    const k=stack.at(-1),x=k%n,y=floor(k/n)
    const options=[[1,0],[-1,0],[0,1],[0,-1]].filter(([a,b])=>
      x+a>=0&&x+a<n&&y+b>=0&&y+b<m&&!prev.has(k+a+b*n))
    if(!options.length){stack.pop();continue}
    const [a,b]=pick(options),to=k+a+b*n
    prev.set(to,k);stack.push(to)
    maze[2*y+1+b][2*x+1+a]=0
    maze[2*(y+b)+1][2*(x+a)+1]=0
  }
  const X=(x,y)=>round(17+6*x+(y-5)*1.6),Y=y=>19+y*5
  for(let j=0;j<11;j++)box(X(0,j),Y(j),126,11,'121b36')
  function route(x,y){return [X(1+x*2,1+y*2)+3,Y(1+2*y)+1]}
  for(let k=49; k!==0;k=prev.get(k)){
    const j=prev.get(k)
    const [xa,ya]=route(k%n,floor(k/n)),[xb,yb]=route(j%n,floor(j/n))
    line(xa,ya,xb,yb,'ffb56e',2)
    dot(xa,ya,cream)
  }
  for(let y=0;y<11;y++)for(let x=0;x<21;x++)if(maze[y][x]){
    const a=X(x,y),b=Y(y)
    box(a,b-3,6,8,'20546a');box(a,b+3,6,2,'172f4d')
    box(a,b-3,6,5,pick(['43938f','478b91','42858b']))
    box(a,b-3,6,1,'89c6a1')
    if(rand()<.6)box(a+int(0,4),b-2,2,1,'64aaa0')
    if(!maze[y][x+1])box(a+5,b-2,1,6,'28606b')
  }
  const [ex,ey]=route(9,4)
  box(ex,ey-15,1,16,cream);box(ex+1,ey-15,8,5,'fa6e51')
  box(ex+1,ey-15,6,1,'ffbe76')
  const [sx,sy]=route(0,0);oval(sx,sy-2,2,2,cream)
  for(let i=0;i<9;i++){
    const x=pick([int(0,13),int(150,160)])
    pine(x,84,int(16,45),night)
  }
  twinkles();shimmer(31,10,1,1.2);shimmer(80,8,1,2.1);shimmer(128,38,1,1.7)
  svg('maze','Maze Lab • Lantern trail through a mountain maze')
}
function arcade(){
  background('141947','b55f88')
  const x=113,y=31
  for(let j=-26;j<=26;j++){
    const r=floor(Math.sqrt(26.1**2-j*j))
    box(x-r,y+j,r*2+1,1,ramp([[-26,'ffe59a'],[-12,'ff9b6d'],[10,'da5378'],[26,'723872']],j))
  }
  for(let j=0;j<24;j++){
    const u=int(-21,21),r=floor(Math.sqrt(26**2-u*u))
    box(x-r+int(0,r),y+u,int(2,r),1,pick(['ed7477','ff9d6e','d65676']))
  }
  for(let j=0;j<5;j++)line(66,55+j,157,13+j,j===0?'ffdf92':j===4?'e15b6f':'f9a471')
  line(70,59,153,21,'ffc176')
  // Distant moons, parallax cliffs and a tiny orange scout.
  oval(39,24,8,8,'8e789d');oval(36,25,7,7,'514679')
  ridge([[0,48],[30,58],[61,51],[93,63],[131,52],[160,35]],'563669')
  ridge([[0,68],[34,53],[68,58],[91,70],[117,62],[152,47],[160,50]],'302756')
  for(let j=0;j<12;j++){
    let u=int(116,159),v=int(48,67)
    box(u,v,5,H-v,'27244c');box(u,v,1,H-v,'75416a')
  }
  box(0,65,72,20,night);box(0,63,74,3,'b74a63');box(0,62,74,2,'ffaf70')
  for(let i=0;i<50;i++)box(int(0,72),int(66,84),int(1,6),int(1,3),'252249')
  for(let i=0;i<8;i++)box(int(0,63),64,2,int(1,4),'ce5265')
  for(let i=0;i<6;i++)box(71-i,66+i*2,2,3,'39264d')
  // Pilot silhouette and blaster.
  line(49,52,44,61,night,3);line(51,52,56,61,night,3)
  box(43,60,6,2,night);box(56,60,6,2,night)
  panel(44,43,11,12,night);box(47,47,6,4,'cf4c55');box(51,47,3,3,orange)
  panel(43,35,14,12,night);panel(44,35,12,10,'fd895b')
  box(46,35,8,1,'ffcf79');box(49,38,9,5,night);box(51,39,6,2,mint)
  box(43,40,4,5,'a13f62');box(42,46,5,7,night);box(42,47,3,3,'725993')
  line(49,45,40,43,'ed4c5a',2);line(40,43,32,46,'ff7354',2)
  line(32,46,24,44,'ffae58',1)
  box(54,45,14,4,night);box(64,44,4,6,night);box(58,45,8,1,'84658c');box(56,48,3,3,orange)
  box(70,46,9,1,cream);box(87,46,5,1,'ffcc71')
  for(let i=0;i<24;i++)dot(int(74,160),int(64,83),pick(['ff9958','f26071']))
  for(let j=0;j<10;j++)box(int(124,161),int(65,78),10,19,night)
  twinkles();shimmer(18,16,2,1);shimmer(72,24,1,.4);shimmer(148,10,1,2)
  svg('arcade','Arcade • A traveller under a ringed planet')
}
vision()
maze()
arcade()
