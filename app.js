const $ = id => document.getElementById(id)
const icons = {
 settings:'M3 6h7m4 0h7M3 18h12m4 0h2M3 12h2m4 0h12 M14 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0 M9 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0 M19 18a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
 full:'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5',
 reset:'M4 10a8 8 0 1 1 1 7M4 4v6h6',
 skip:'M5 5v14l11-7zM19 5v14',
 play:'M6 4v16l13-8z',pause:'M6 5h4v14H6zM14 5h4v14h-4z',
 close:'M6 6l12 12M6 18 18 6',
 scene:'M3 19l7-12 4 7 3-5 6 10zM19 5a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
 up:'M6 15l6-6 6 6',wave:'M3 10v4m4-8v12m5-15v18m5-14v10m4-7v4',
 mute:'M3 9h4l5-5v16l-5-5H3zM16 10l5 5m0-5-5 5'
}
function icon(k){return '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="'+(['play','pause'].includes(k)?'currentColor':'none')+'" d="'+icons[k]+'"/></svg>'}
document.querySelectorAll('[data-icon]').forEach(b=>{
 b.innerHTML=icon(b.dataset.icon)
 b.title=b.ariaLabel
 if(b.classList.contains('close')) b.onclick=()=>b.parentElement.close()
})
let cfg={focus:50,rest:10,count:3,light:true,chime:true,scene:0,noise:true,volume:35}
try{Object.assign(cfg,JSON.parse(localStorage.waymark))}catch{}
function save(){try{localStorage.waymark=JSON.stringify(cfg)}catch{}}
let step=0,left=cfg.focus*60000,end=0,length=0,active=false
const running=()=>end!==0, done=()=>step>=cfg.count*2
const duration=()=>60000*(step%2?cfg.rest:cfg.focus)
const trail=$('trail')
function scene(i){
 cfg.scene=i
 $('map').src='maps/'+i+'.webp'
 $('scene').innerHTML=icon('scene')+routes[i][0]+icon('up')
 $('scene').title='Change scenery'
 trail.setAttribute('d',routes[i][2])
 length=trail.getTotalLength()
 $('marks').innerHTML=''
 $('progress').innerHTML=''
 for(let j=1;j<=cfg.count;j++){
  const p=trail.getPointAtLength(length*j/cfg.count)
  $('marks').innerHTML+='<circle cx="'+p.x+'" cy="'+p.y+'" r="7" fill="#172636" stroke="#ffe6ad" stroke-width="3"/>'
  $('progress').innerHTML+='<i><em></em></i>'
 }
 Array.from($('choices').children).forEach((b,n)=>b.ariaPressed=String(n===i))
 render()
}
routes.forEach(([name,theme],i)=>{
 const b=document.createElement('button')
 b.innerHTML='<img alt="" src="maps/'+i+'.webp"><span>'+name+'<small>'+theme+'</small></span>'
 b.onclick=()=>{scene(i);save();$('places').close()}
 $('choices').append(b)
})
$('scene').onclick=()=>$('places').showModal()
$('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()
$('full').hidden=!document.fullscreenEnabled
let ctx,gain
function audio(){
 if(!ctx){
  ctx=new AudioContext()
  const buf=ctx.createBuffer(1,ctx.sampleRate*20,ctx.sampleRate)
  const samples=buf.getChannelData(0)
  let x=0
  for(let i=0;i<samples.length;i++){
   x=.995*x+.034*(Math.random()*2-1)
   samples[i]=x
  }
  // Match the loop endpoints with a short blend.
  const delta=samples.at(-1)-samples[0]
  for(let i=0;i<1024;i++) samples[i]+=delta*(1-i/1024)
  const src=ctx.createBufferSource()
  src.buffer=buf
  src.loop=true
  gain=ctx.createGain()
  gain.gain.value=0
  src.connect(gain).connect(ctx.destination)
  src.start()
 }
 ctx.resume()
}
function sound(){
 $('sound').ariaPressed=String(cfg.noise)
 $('sound').innerHTML=icon(cfg.noise?'wave':'mute')+'Brown noise'
 $('sound').title=cfg.noise?'Mute brown noise':'Enable brown noise'
 $('volume').value=cfg.volume
 if(gain)gain.gain.setTargetAtTime(cfg.noise&&running()?cfg.volume/120:0,ctx.currentTime,.06)
}
$('sound').onclick=()=>{cfg.noise=!cfg.noise;if(!cfg.volume)cfg.volume=35;sound();save()}
$('volume').oninput=e=>{cfg.volume=Number(e.target.value);cfg.noise=cfg.volume>0;sound();save()}
function cue(){
 if(!ctx||!cfg.chime)return
 const t=ctx.currentTime
 for(const f of [392,494,587]){
  const osc=ctx.createOscillator(),g=ctx.createGain()
  osc.frequency.value=f
  g.gain.setValueAtTime(0,t).linearRampToValueAtTime(.045,t+.12).exponentialRampToValueAtTime(.0001,t+2)
  osc.connect(g).connect(ctx.destination)
  osc.start();osc.stop(t+2)
 }
}
function controls(){
 const label=done()?'Start again':running()?'Pause':active?'Resume':'Start'
 $('start').innerHTML=icon(running()?'pause':'play')+label
 $('skip').disabled=done()
 sound()
 render()
}
function render(){
 const aspect=$('world').clientWidth/1672/($('world').clientHeight/941)
 for(const dot of $('marks').children){
  const y=dot.cy.baseVal.value
  dot.setAttribute('transform','translate(0 '+y*(1-aspect)+') scale(1 '+aspect+')')
 }
 const round=Math.floor(step/2)
 const progress=(round+(step%2?1:done()?0:1-left/duration()))/cfg.count
 const pos=trail.getPointAtLength(length*progress)
 $('spark').setAttribute('transform','translate('+pos.x+' '+pos.y+') scale('+(innerWidth<600?2:1)+' '+aspect*(innerWidth<600?2:1)+')')
 trail.style.strokeDasharray=length*progress+' '+(length+1)
 $('night').style.opacity=cfg.light?.06+.62*Math.sin(Math.PI*progress)**2:0
 const secs=Math.ceil(left/1000)
 const str=String(Math.floor(secs/60)).padStart(2,'0')+':'+String(secs%60).padStart(2,'0')
 $('time').textContent=str
 $('time').classList.toggle('long',str.length>5)
 const phase=done()?'Complete':step%2?'Break':'Focus'
 if($('phase').textContent!==phase)$('phase').textContent=phase
 const label='Round '+Math.min(round+1,cfg.count)+' of '+cfg.count
 if($('round').textContent!==label)$('round').textContent=label
 document.title=str+' · '+phase+' · Waymark'
 document.querySelectorAll('em').forEach((el,i)=>el.style.width=Math.max(0,Math.min(100,(progress*cfg.count-i)*100))+'%')
}
function reset(){
 end=step=0;active=false;left=duration();controls()
}
function advance(){
 step++
 left=done()?0:duration()
 if(done())end=0
}
function tick(){
 if(!running())return
 const now=Date.now()
 if(now>=end){
  do{advance();end+=left}while(running()&&now>=end)
  cue();controls()
 }
 left=Math.max(0,end-now)
 render()
}
$('start').onclick=()=>{
 if(done())reset()
 if(running()){tick();end=0}
 else{audio();active=true;end=Date.now()+left}
 controls()
}
$('skip').onclick=()=>{advance();if(running())end=Date.now()+left;controls()}
$('reset').onclick=()=>{if(step||active)$('confirmReset').showModal();else reset()}
$('restart').onclick=()=>{reset();$('confirmReset').close()}
const fields=['focus','rest','count']
function changed(){return fields.some(k=>cfg[k]!==Number($(k).value))}
const form=document.querySelector('form')
form.oninput=()=>{
 const mins=(+$('focus').value + +$('rest').value)*$('count').value
 $('total').textContent=mins+' minutes including the final break'
 $('save').textContent=changed()&&(active||step)?'Save and restart':'Save settings'
}
$('settings').onclick=()=>{
 fields.forEach(k=>$(k).value=cfg[k])
 for(const k of ['chime','light'])$(k).checked=cfg[k]
 form.oninput()
 $('options').showModal()
}
form.onsubmit=e=>{
 e.preventDefault()
 const restart=changed()
 fields.forEach(k=>cfg[k]=Number($(k).value))
 for(const k of ['chime','light'])cfg[k]=$(k).checked
 if(restart)reset()
 scene(cfg.scene);save();$('options').close()
}
// Small moving reflections in the lake and off the coast.
const shimmer=document.createElement('div')
shimmer.id='shimmer'
for(let j=0;j<54;j++){
 const glint=document.createElement('span')
 const lake=j<30
 glint.style.cssText='left:'+((lake?46:1)+Math.random()*(lake?6:8))+'%;top:'+((lake?52:64)+Math.random()*(lake?4:7))+'%;animation-delay:-'+Math.random()*7+'s'
 shimmer.append(glint)
}
$('world').insertBefore(shimmer,$('night'))
scene(cfg.scene);controls()
setInterval(tick,250)
document.addEventListener('visibilitychange',tick)
window.onresize=render
document.onkeydown=e=>{
 if(e.code==='Space'&&!e.repeat&&!document.querySelector('dialog[open]')&&e.target===document.body){
  e.preventDefault();$('start').click()
 }
}


