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

const paintings=['forest.webp','harbor.webp'].map(src=>{
 const img=new Image()
 img.onload=()=>{if(img===paintings[cfg.scene])paint()}
 img.src=src
 return img
})
function landscape(canvas,city,night,rain){
 const img=paintings[city]
 if(!img.naturalWidth)return
 const c=canvas.getContext('2d',{willReadFrequently:true})
 c.drawImage(img,0,0)
 if(rain){
  c.fillStyle='rgba(42,62,85,.32)'
  c.fillRect(0,0,1672,941)
 }
 if(!night)return
 // Local file previews cannot sample image pixels in some browsers.
 if(location.protocol==='file:'){
  c.fillStyle='#08123799'
  c.fillRect(0,0,1672,941)
  return
 }
 // Preserve the original warm window reflections while cooling the shadows.
 const pixels=c.getImageData(0,0,1672,941),a=pixels.data
 for(let j=0;j<a.length;j+=4){
  const r=a[j],g=a[j+1],b=a[j+2]
  const light=city?Math.min(1,Math.max(0,(r-b-20)/50)*Math.max(0,(r-121)/65)):0
  a[j]=r*(.32+light*.92)
  a[j+1]=g*(.4+light*.79)
  a[j+2]=b*(.64+light*.14)+9
 }
 c.putImageData(pixels,0,0)
 if(city){
  const glow=c.createRadialGradient(1480,115,0,1480,115,69)
  glow.addColorStop(0,'#ffc57855');glow.addColorStop(1,'#ffb35200')
  c.fillStyle=glow;c.fillRect(1400,45,160,140)
 }
}

function animateWorld(){
 const c=$('life').getContext('2d')
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 const {sin,cos,PI}=Math
 function ellipse(x,y,w,h,color){
  c.beginPath();c.ellipse(x,y,w,h,0,0,2*PI);c.fillStyle=color;c.fill()
 }
 let last=-100
 function frame(ms){
  requestAnimationFrame(frame)
  if(ms-last<40)return
  last=ms
  const t=reduced.matches?0:ms/1000
  const x0=cfg.scene?997:862,y0=cfg.scene?552:525
  c.clearRect(0,0,1672,941)
  for(let i=0;i<4;i++){
   const a=t*.25+i*.23
   c.save()
   c.translate(x0+52*sin(a)+i*5,y0+17*cos(a)+i*4)
   c.rotate(Math.atan2(-17*sin(a),52*cos(a)))
   ellipse(0,0,6,1.65,'#10294190')
   ellipse(1,-.7,3,.6,'#dfc2936b')
   c.beginPath();c.moveTo(-4,0);c.lineTo(-9,2+sin(t*6+i));c.lineTo(-9,-2+sin(t*6+i));c.fillStyle='#10294180';c.fill()
   c.restore()
  }
  for(let i=0;i<85;i++){
   const x=i<38?x0+sin(i*16)*83:20+i*59%252,y=i<38?y0+cos(i*17)*24:40+i*19%383
   ellipse(x+sin(t+i)*4,y,2+i%6,.7,'rgba(215,234,246,'+(.15+.14*sin(2*t+i*7))+')')
  }
  if(cfg.rain){
   c.beginPath()
   for(let i=0;i<[300,950,1450,1800][cfg.weather];i++){
    const x=((i*293.37-t*120)%1740+1740)%1740-30,y=(i*109.48+t*(570+i%9*34))%980
    c.moveTo(x,y);c.lineTo(x-3,y+8+i%12)
   }
   c.strokeStyle='#d2e3fa50';c.lineWidth=1.15;c.stroke()
   for(let i=0;i<[15,40,58,72][cfg.weather];i++){
    const a=(t*1.4+i*.23)%1,x=i<22?x0+sin(i*33)*74:30+i*47%220,y=i<22?y0+cos(i*17)*23:71+i*19%330
    c.beginPath();c.ellipse(x,y,a*10,a*3,0,0,PI*2)
    c.strokeStyle='rgba(205,238,255,'+(1-a)*.54+')';c.stroke()
   }
  }else if(!cfg.night){
   for(let i=0;i<5;i++){
    const x=(t*42+590)%2120-175+i*28,y=227+89*sin(t*.23)+Math.abs(2-i)*17
    const lift=sin(t*5+i*4)*5
    c.beginPath();c.moveTo(x-12,y-lift);c.quadraticCurveTo(x-5,y-lift-2,x,y+1)
    c.quadraticCurveTo(x+5,y-lift-2,x+12,y-lift)
    c.strokeStyle='#fff3d7ce';c.lineWidth=1.8;c.stroke()
   }
  }else if(!cfg.scene){
   for(let j=0;j<34;j++)ellipse(365+j*51%1010+9*sin(t+j),650+j*81%240+8*cos(t+j),1.7,1.7,'rgba(255,227,140,'+(.45+.43*sin(t*2+j))+')')
  }
 }
 requestAnimationFrame(frame)
}
