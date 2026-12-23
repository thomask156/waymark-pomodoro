// Draw on an integer grid. Both the road and its clearance use the timer's path.
function landscape(canvas,city,night,rain){
 const c=canvas.getContext('2d',{willReadFrequently:true})
 let seed=412
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const pick=a=>a[Math.floor(rand()*a.length)]
 const box=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h)}
 function oval(x,y,w,h,color){
  for(let dy=-h;dy<=h;dy++){
   const r=Math.round(w*Math.sqrt(1-(dy/h)**2))
   box(x-r,y+dy,2*r+1,1,color)
  }
 }
 const {sin,cos}=Math
 const coast=y=>375-y*.79+30*sin(y/37)+17*cos(y/18)+5*sin(y/6)
 function water(x,y){
  if(city)return Math.max((y<274?303:75)-x,Math.min(x-380,505-x,y-130,320-y))
  const lake=92-Math.hypot(x-443,(y-218)*1.23)+9*sin(x/17)+6*cos(y/12)
  return Math.max(coast(y)-x,lake)
 }
 const ground=city?'#9faead':'#88b65c'
 for(let y=0;y<470;y++){
  let prev='',start=0
  for(let x=0;x<=836;x++){
   const d=water(x,y)
   const color=x===836?'':d>95?'#21618a':d>54?'#24769a':d>27?'#238da8':d>12?'#36aab2':d>4?'#6acbc0':d>1?'#c2f3d7':d>-4?'#dfbf80':d>-8?'#ffe3a3':d>-12?'#b9ce70':ground
   if(color!==prev){if(prev)box(start,y,x-start,1,prev);start=x;prev=color}
  }
 }
 for(let i=0;i<16000;i++){
  const x=rand()*836,y=rand()*470,d=water(x,y)
  if(d>7)box(x,y,1+Math.floor(rand()**4*12),1,pick(['#d8ffff2e','#05295726','#ffffff19']))
  if(!city&&d<-16)box(x,y,1+Math.floor(rand()*6),pick([1,1,2]),pick(['#d2e4717a','#547d4677','#38694433']))
 }
 const road=new Path2D(routes[city][2])
 c.save();c.scale(.5,.5);c.lineCap='round'
 for(const [w,col] of city?[[44,'#dfe0c9'],[32,'#4b6072'],[3,'#ffdf92']]:[[27,'#749549'],[21,'#b78953'],[16,'#f8d68b']]){
  if(w===3)c.setLineDash([10,12])
  c.lineWidth=w;c.strokeStyle=col;c.stroke(road)
 }
 c.restore()
 // Raster mask for clear sight lines.
 const mask=document.createElement('canvas')
 mask.width=836;mask.height=470
 const m=mask.getContext('2d');m.scale(.5,.5);m.lineWidth=43;m.lineCap='round';m.stroke(road)
 const data=m.getImageData(0,0,836,470).data
 const blocked=(x,y)=>data[4*(Math.round(x)+836*Math.round(y))+3]
 const lamps=[]
 function tree(x,y,s,kind){
  const pine=['#123e41','#165747','#297953','#4b9953','#89bc5b']
  const leaves=kind===2?['#794133','#aa542f','#df7739','#f6a742','#ffda71']:['#164b40','#216645','#40874b','#71aa4d','#b3d25d']
  oval(x+3,y,s+2,3,'#173e394f')
  box(x-1,y-s,3,s,'#513a30')
  box(x-1,y-5,1,5,'#af7440')
  if(kind){
   for(const [dx,dy,r] of [[0,1,1],[-.48,1.28,.64],[.39,1.36,.63],[0,1.8,.72]]){
    const a=x+dx*s,b=y-dy*s,t=Math.round(r*s)
    oval(a,b,t,t,leaves[0]);oval(a,b-1,t-1,t-1,leaves[1])
    oval(a-1,b-2,t-2,t-2,leaves[2])
    oval(a-2,b-3,t-3,t-3,leaves[3]);box(a-3,b-t+1,3,1,leaves[4])
   }
  }else{
   for(let j=0;j<3;j++){
    const w=s-j*2,base=y-4-j*(s-1)
    for(let k=0;k<w*2;k++){
     const r=Math.round(w-k*.5)
     box(x-r,base-k,r*2+1,1,pine[0])
     if(k>1)box(x-r,base-k,r*2,1,pine[1])
     if(k>2)box(x-r,base-k,r+1,1,pine[2])
     if(k>3)box(x-r,base-k,Math.ceil(r*.59),1,pine[3])
     if(k%4===3)box(x-r,base-k,2,1,pine[4])
    }
   }
  }
 }
 function cabin(x,y){
  oval(x+6,y,31,5,'#163c3977')
  box(x-22,y-23,45,23,'#57372d')
  for(let k=0;k<7;k++)box(x-21,y-21+k*3,42,2,'#b76b3d')
  box(x-4,y-14,8,14,'#432e32')
  box(x+10,y-40,6,16,'#67464a')
  for(let j=0;j<18;j++){
   box(x-26+j*.6,y-20-j,53-Math.round(j*1.2),1,j<3?'#6b3230':j%4?'#c54532':'#f07040')
  }
  box(x-16,y-38,33,2,'#ffab59')
  for(const dx of [-15,10]){
   box(x+dx-1,y-15,8,9,'#502d29')
   box(x+dx,y-14,6,6,'#ffdd87');lamps.push([x+dx,y-14,6,6])
  }
 }
 function block(x,y,w,h){
  const face=pick(['#7397ad','#6389aa','#ad8276','#81959b','#b4a18a'])
  box(x+6,y-3,w+4,7,'#273c4b44')
  box(x,y-h,w,h,face);box(x+w-9,y-h,9,h,'#364e69')
  for(let j=7;j<h-4;j+=7){
   box(x+2,y-h+j,w-13,4,'#294b65')
   for(let i=3;i<w-12;i+=6){
    box(x+i,y-h+j,4,3,'#9ad4db')
    if(rand()<.38)lamps.push([x+i,y-h+j,4,3])
   }
   box(x+w-7,y-h+j,5,3,'#1c344e')
  }
  box(x-1,y-h-2,w+2,7,'#f0e7d4');box(x+2,y-h,w-4,3,'#a4b8be')
  box(x+4,y-h-5,9,6,'#577081');box(x+4,y-h-5,9,3,'#e2e6db')
  box(x+w/2-3,y-8,7,8,'#243952')
 }
 if(city){
  for(const x of [343,590,732,814]){
   box(x-8,0,16,470,'#526578')
   for(let y=0;y<470;y+=10)if(!blocked(x,y))box(x,y,1,5,'#e0d998')
  }
  for(const y of [75,185,278,401]){
   for(let x=76;x<836;x++)if(water(x,y)<-12&&!blocked(x,y)){
    box(x,y-6,1,13,'#526578');if(x%10<5)box(x,y,1,1,'#eee2bc')
   }
  }
  for(let y=10;y<470;y+=18)for(let x=80;x<836;x+=21){
   if([343,590,732,814].some(a=>Math.abs(a-x)<14)||[75,185,278,401].some(a=>Math.abs(a-y)<10))continue
   if(water(x,y)<-11&&!blocked(x,y)&&!blocked(x,y-13)&&rand()<.43)tree(x,y,6,1)
  }
  for(const [x,y,n,h] of [[362,60,4,52],[542,66,4,45],[640,63,4,60],[362,118,4,40],[542,155,2,75],[748,164,2,100],[750,263,2,78],[652,272,2,65],[554,310,2,52],[643,386,2,92],[748,390,2,108],[90,343,3,52],[246,398,2,53],[375,450,3,64],[555,438,2,100],[657,473,2,70],[754,480,2,56]]){
   for(let i=0;i<n;i++)block(x+i*37,y,32,Math.floor(h*(.55+rand()*.45)))
  }
  block(667,99,46,65);box(687,7,2,28,'#e6e4df');lamps.push([687,6,2,3])
 }else{
  for(let i=0;i<850;i++){
   const x=rand()*836,y=rand()*470
   if(water(x,y)>-13||blocked(x,y))continue
   box(x,y,1,3,'#47783f');box(x-1,y,3,2,pick(['#fff5b8','#ffc354','#f38851']))
  }
  const trees=[]
  for(let i=0;i<5600;i++){
   const x=rand()*858-10,y=rand()*510,s=6+Math.floor(rand()*7)
   if(water(x,y)>-15||Math.hypot(x-671,y-85)<52||Math.hypot(x-278,y-296)<45)continue
   if(sin(x/34)+cos(y/26)>1.1&&rand()<.97)continue
   let clear=true
   for(let j=0;j<s*4;j+=5)if(blocked(x,y-j)||blocked(x-s*.7,y-j)||blocked(x+s*.7,y-j))clear=false
   if(clear)trees.push([x,y,s,rand()<.74?0:rand()<.84?1:2])
  }
  trees.sort((a,b)=>a[1]-b[1]).forEach(t=>tree(...t))
  cabin(671,99);cabin(278,301)
  box(448,255,13,54,'#654733')
  for(let j=0;j<18;j++)box(448,306-j*3,13,2,'#b87b4a')
  for(let j=0;j<4;j++)box(447+j%2*13,254+Math.floor(j/2)*22,3,5,'#71432e')
 }
 for(const [x,y] of [[126,370],[city?715:699,105]]){
  box(x,y-24,2,24,'#623c31');box(x+1,y-24,1,24,'#ffeaba')
  for(let i=0;i<14;i++)box(x+2+i,y-24+Math.floor(i/4),1,9-Math.floor(i/2),'#ee5434')
 }
 // A skiff and its wake.
 const boat=city?46:103
 oval(boat,297,16,2,'#c7eee979')
 box(boat-10,294,21,3,'#9d4834');box(boat-12,292,25,2,'#ffe3a3')
 box(boat,269,1,23,'#382f3a')
 for(let i=0;i<18;i++)box(boat-1-i*.55,273+i,1+Math.floor(i*.55),1,'#fff2ce')
 if(rain)box(0,0,836,470,'#28446659')
 if(night){
  box(0,0,836,470,'#081237a8')
  for(const [x,y,w,h] of lamps){
   box(x,y,w,h,'#ffdf87')
   const g=c.createRadialGradient(x,y,0,x,y,city?7:25)
   g.addColorStop(0,'#ffba4766');g.addColorStop(1,'#ff9f3400')
   box(x-26,y-26,52,52,g)
  }
  for(let i=0;i<30;i++){
   const p=document.getElementById('trail').getPointAtLength(i*document.getElementById('trail').getTotalLength()/30)
   box(p.x/2,p.y/2,2,2,'#ffcf7d')
  }
 }
}

function animateWorld(){
 const c=$('life').getContext('2d')
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 const {sin,cos,floor}=Math
 let last=-100
 function frame(ms){
  requestAnimationFrame(frame)
  if(ms-last<50)return
  last=ms
  const t=reduced.matches?0:ms/1000
  c.clearRect(0,0,836,470)
  function pixel(x,y,w,h,col){c.fillStyle=col;c.fillRect(floor(x),floor(y),w,h)}
  for(let i=0;i<5;i++){
   const x=435+38*sin(t*.33+i*.28)+i*4,y=219+24*cos(t*.43+i*.13)+i*5
   const d=cos(t*.33+i*.28)>0?1:-1
   pixel(x,y,6,2,'#103b548f')
   pixel(x+(d>0?-2:6),y+sin(t*6+i),2,3,'#123a5399')
   pixel(x+2,y,3,1,'#ffc37a')
  }
  for(let i=0;i<46;i++){
   const x=i<22?400+i*71%85:i*59%175,y=i<22?175+i*17%87:71+i*19%190
   pixel(x+sin(t+i)*3,y,6,1,'rgba(200,255,255,'+(.2+.19*sin(2*t+i*7))+')')
  }
  if(cfg.rain){
   for(let i=0;i<680;i++){
    const x=(i*293.37+92000-t*71%900)%900-24,y=(i*109.48+t*(310+i%9*17))%490
    pixel(x,y,1,4,'#dcf4ff70');pixel(x-1,y+4,1,3,'#d2f4ff50')
    if(x>0&&x<205&&y<265&&i%4===0)pixel(x,y,4,1,'#ccefff7a')
   }
   for(let i=0;i<24;i++){
    const a=(t*1.4+i*.23)%1,x=400+i*33%84,y=154+i*17%110
    c.beginPath();c.ellipse(x,y,a*6,a*2,0,0,Math.PI*2)
    c.strokeStyle='rgba(205,238,255,'+(1-a)*.75+')';c.stroke()
   }
  }else if(!cfg.night){
   for(let i=0;i<6;i++){
    const x=(t*24+440)%1170-175+i*13,y=62+29*sin(t*.32)+Math.abs(3-i)*9+i*2
    const lift=sin(t*7+i*4)
    for(let j=-6;j<=6;j++)pixel(x+j,y-Math.abs(j)*lift*.65,1,2,'#fffbe5')
    pixel(x-1,y,3,2,'#253c4d')
   }
  }else if(!cfg.scene){
   for(let j=0;j<55;j++)pixel(324+j*23%510+6*sin(t+j),45+j*51%360+5*cos(t+j),2,2,'rgba(255,245,102,'+(.5+.5*sin(t*2+j))+')')
  }
 }
 requestAnimationFrame(frame)
}

// Layer filtered rain hiss with independent, pitched droplets in stereo.
function makeRain(ctx){
 const gain=ctx.createGain()
 gain.gain.value=0;gain.connect(ctx.destination)
 const rate=ctx.sampleRate
 const buf=ctx.createBuffer(2,rate*16,rate)
 for(let ch=0;ch<2;ch++){
  const a=buf.getChannelData(ch)
  let low=0,mid=0
  for(let i=0;i<a.length;i++){
   const n=Math.random()-.5
   low+=.035*(n-low);mid+=.46*(n-mid)
   a[i]=low*1.8+mid*.44+n*.065
  }
  for(let j=0;j<4200;j++){
   const pos=Math.floor(Math.random()*a.length)
   const freq=(450+Math.random()*2100)*6.283/rate
   const amp=.26*Math.random()**4
   for(let k=0;k<rate*.04;k++){
    const t=k/rate
    a[(pos+k)%a.length]+=amp*Math.sin(k*freq*(1+5*t))*Math.exp(-165*t)
   }
  }
 }
 const src=ctx.createBufferSource()
 src.buffer=buf;src.loop=true;src.connect(gain);src.start()
 return gain
}
