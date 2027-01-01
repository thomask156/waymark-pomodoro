// Ambient layers use independent gain nodes. The route can add water sounds.
const names={brown:'Brown noise',rain:'Rain',wind:'Wind',birds:'Birds',river:'River',waves:'Waves'}
const layers={},buffers={}
let preview=false,routePoint={x:0,y:0},cueSource
function initMixer(){
 cfg.mix??={brown:cfg.rain?0:80,rain:cfg.rain?80:0,wind:0,birds:0,river:0,waves:0}
 cfg.weather??=1
 cfg.tone??=cfg.chime?'bell':'silent'
 for(const [key,name] of Object.entries(names)){
  const label=document.createElement('label')
  label.innerHTML=name+'<input id="level-'+key+'" type="range" value="'+cfg.mix[key]+'"><output>'+cfg.mix[key]+'</output>'
  label.querySelector('input').oninput=e=>{
   cfg.mix[key]=+e.target.value
   label.lastChild.value=e.target.value
   cfg.rain=cfg.mix.rain>0
   if(key==='rain')paint()
   sound();save()
  }
  $('mix').append(label)
 }
 $('weather').selectedIndex=cfg.weather
 $('weather').onchange=()=>{
  cfg.weather=$('weather').selectedIndex
  if(!cfg.rain){
   $('level-rain').value=60
   $('level-rain').dispatchEvent(new Event('input'))
  }
  sound();save()
 }
 $('spatial').checked=!!cfg.spatial
 $('spatial').onchange=()=>{cfg.spatial=$('spatial').checked;sound();save()}
 $('tone').value=cfg.tone
 $('tone').onchange=()=>{cfg.tone=$('tone').value;save();audio();playCue()}
 $('listen').onclick=()=>{
  if(!running()){audio();preview=!preview;sound()}
  else $('sounds').close()
 }
 $('sounds').onclose=()=>{preview=false;sound()}
 $('sound').onclick=()=>{sound();$('sounds').showModal()}
}
function loadLayers(){
 layers.brown=gain
 for(const key of ['rain','drizzle','downpour','wind','birds','river','waves','thunder','bell','chimes']){
  buffers[key]=fetch('audio/'+key+'.wav?v=7').then(r=>{
   if(!r.ok)throw Error()
   return r.arrayBuffer()
  }).then(data=>ctx.decodeAudioData(data)).then(buffer=>{
   if(key==='bell'||key==='chimes')return buffer
   const source=ctx.createBufferSource()
   source.buffer=buffer;source.loop=true
   const level=layers[key]=ctx.createGain()
   level.gain.value=0;source.connect(level).connect(ctx.destination)
   source.start(0,Math.random()*buffer.duration);updateMix()
  }).catch(()=>{$('audioMessage').textContent='Some sounds could not load. Reconnect and refresh.'})
 }
}
function updateMix(){
 if(!ctx)return
 const volume=(running()||preview)&&cfg.noise?cfg.volume/120:0
 const mix={...cfg.mix}
 const {x,y}=routePoint
 if(cfg.spatial){
  mix.waves+=60*Math.exp(-Math.hypot(x-230,y-820)/220)
  const dist=cfg.scene?Math.hypot(x-1000,y-550):Math.hypot(x-862,y-525)
  mix.river+=65*Math.exp(-Math.pow(dist/245,2))
 }
 // Crossfade independent stereo loops so intensity changes the texture.
 const rain=mix.rain
 mix.drizzle=rain*[.62,.27,.11,.08][cfg.weather]
 mix.rain=rain*[.16,.79,.48,.40][cfg.weather]
 mix.downpour=rain*[0,.22,1.08,1.25][cfg.weather]
 mix.thunder=cfg.weather===3?rain*.49:0
 const divisor=Math.sqrt(80**2+Math.hypot(...Object.values(mix))**2*.55)
 for(const [key,node] of Object.entries(layers)){
  const target=volume*mix[key]/divisor*(key==='birds'?.55:1)
  if(node.lastTarget===target)continue
  node.lastTarget=target
  node.gain.setTargetAtTime(target,ctx.currentTime,volume&&['rain','drizzle','downpour','thunder'].includes(key)?.42:.12)
 }
}
function sound(){
 const activeKeys=Object.keys(names).filter(k=>cfg.mix[k])
 const title=cfg.spatial||activeKeys.length>1?'Mixer':names[activeKeys[0]]||'Silent'
 $('sound').innerHTML=icon(cfg.rain?'rain':'wave')+title+icon('up')
 $('sound').title='Sound mixer'
 $('mute').innerHTML=icon(cfg.noise?'speaker':'mute')
 $('mute').title=$('mute').ariaLabel=cfg.noise?'Mute ambience':'Unmute ambience'
 $('volume').value=cfg.volume
 $('listen').textContent=running()?'Done':preview?'Stop preview':'Preview mix'
 if(!cfg.noise)$('audioMessage').textContent='Ambience is muted. Use the speaker button to unmute.'
 else if($('audioMessage').textContent.startsWith('Ambience'))$('audioMessage').textContent=''
 updateMix()
}
async function playCue(){
 if(cueSource){cueSource.stop();cueSource=null}
 const key=cfg.tone
 if(!ctx||key==='silent')return
 const buffer=await buffers[key]
 if(!buffer||key!==cfg.tone)return
 const src=cueSource=ctx.createBufferSource(),level=ctx.createGain()
 src.buffer=buffer;level.gain.value=.16
 src.connect(level).connect(ctx.destination);src.start()
}
function cue(){
 playCue()
 if(cfg.alerts&&window.Notification?.permission==='granted'){
  const title=done()?'Journey complete':step%2?'Time for a break':running()?'Focus time':'Ready for another round?'
  const options={body:done()?'Your final break has ended.':(step%2?cfg.rest:cfg.focus)+' minutes · Waymark',tag:'waymark-timer',icon:'icon-192.png'}
  if(navigator.serviceWorker?.controller)navigator.serviceWorker.ready.then(reg=>reg.showNotification(title,options)).catch(()=>{})
  else try{new Notification(title,options)}catch{}
 }
}

// Each completed focus block is a journal entry, dated at its actual deadline.
let tasks=[],entries=[],selected='',miniWindow,installPrompt
try{tasks=JSON.parse(localStorage.waymarkTasks||'[]');entries=JSON.parse(localStorage.waymarkLog||'[]')}catch{}
function storeJournal(){
 try{
  localStorage.waymarkTasks=JSON.stringify(tasks)
  localStorage.waymarkLog=JSON.stringify(entries)
 }catch{$('notice').textContent='Browser storage unavailable. Changes may not persist.'}
 refreshJournal()
}
function currentTask(){return tasks.find(t=>t.id===selected&&!t.done)}
function recordRound(at){
 const task=currentTask()
 entries.push({at,minutes:cfg.focus,task:task?.name||'',id:task?.id})
 storeJournal()
}
function dayKey(time,offset=0){
 const d=new Date(time)
 d.setDate(d.getDate()+offset)
 return d.toDateString()
}
function item(tag,text,parent){
 const el=document.createElement(tag)
 el.textContent=text;parent.append(el);return el
}
function refreshJournal(){
 const now=Date.now(),days={}
 for(const e of entries){
  const key=dayKey(e.at)
  days[key]=(days[key]||0)+e.minutes
 }
 const today=days[dayKey(now)]||0
 $('goalRing').style.setProperty('--amount',Math.min(100,today/cfg.goal*100)+'%')
 $('summary').textContent=currentTask()?.name||'Today · '+today+' / '+cfg.goal+' min'
 $('journal').title='Focus journal · '+today+' of '+cfg.goal+' min today'
 $('daily').max=cfg.goal;$('daily').value=today
 $('daySummary').textContent=today+' of '+cfg.goal+' min today'+(today>=cfg.goal?' · Goal reached':'')
 const list=$('taskList');list.replaceChildren()
 for(const t of tasks){
  const row=item('div','',list);row.className='task'
  const check=item('input','',row);check.type='checkbox';check.checked=t.done
  check.ariaLabel='Complete '+t.name
  check.onchange=()=>{t.done=check.checked;if(selected===t.id)selectTask('');storeJournal()}
  const name=item('button',t.name,row)
  name.disabled=t.done;name.ariaPressed=String(selected===t.id)
  name.title='Select or deselect task'
  name.onclick=()=>selectTask(selected===t.id?'':t.id)
  item('small',entries.filter(e=>e.id===t.id).length+' / '+t.estimate,row)
  const del=item('button','×',row);del.ariaLabel='Remove '+t.name
  del.onclick=()=>{tasks=tasks.filter(other=>other!==t);if(selected===t.id)selectTask('');storeJournal()}
 }
 if(tasks.length)item('small','Select a task to credit it when a focus round ends.',list)
 const n=+$('period').value
 const dates=Array.from({length:n},(_,i)=>dayKey(now,i-n+1))
 const period=entries.filter(e=>dates.includes(dayKey(e.at))).reverse()
 let streak=0
 while(days[dayKey(now,-streak-(today?0:1))])streak++
 const minutes=period.reduce((a,e)=>a+e.minutes,0)
 $('totals').textContent=minutes+' min · '+period.length+(period.length===1?' round':' rounds')+' · '+streak+'-day streak'
 const peak=Math.max(1,...dates.map(k=>days[k]||0))
 $('chart').replaceChildren()
 for(const d of dates){
  const bar=item('button','',$('chart'))
  bar.style.height=Math.max(5,100*(days[d]||0)/peak)+'%'
  if(!days[d])bar.style.background='#496075'
  bar.title=bar.ariaLabel=d+' · '+(days[d]||0)+' min'
  bar.onclick=()=>$('chartInfo').textContent=bar.title
 }
 $('chartInfo').textContent=dates[0].slice(4,10)+' – Today · Select a bar for details'
 $('badges').replaceChildren()
 const all=entries.reduce((a,e)=>a+e.minutes,0)
 for(const [title,earned] of [['First round',entries.length],['10 rounds',entries.length>=10],['5 hours',all>=300],['25 hours',all>=1500],['100 rounds',entries.length>=100]]){
  item('span',title,$('badges')).className=earned?'earned':''
 }
 $('history').replaceChildren()
 if(!period.length)item('small','Your first finished round will appear here.',$('history'))
 for(const e of period){
  const date=new Date(e.at).toLocaleString(undefined,{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})
  item('p',date+' · '+e.minutes+' min'+(e.task?' · '+e.task:''),$('history'))
 }
}
function selectTask(id){
 selected=cfg.task=id;save();refreshJournal()
}
function initJournal(){
 window.addEventListener('storage',e=>{
  if(e.key==='waymarkTasks')tasks=JSON.parse(e.newValue||'[]')
  else if(e.key==='waymarkLog')entries=JSON.parse(e.newValue||'[]')
  else return
  refreshJournal()
 })
 cfg.goal??=120
 selected=cfg.task||''
 $('goal').value=cfg.goal
 $('goal').onchange=()=>{
  if($('goal').checkValidity()&&+$('goal').value>0)cfg.goal=+$('goal').value
  $('goal').value=cfg.goal;save();refreshJournal()
 }
 $('journal').onclick=()=>{refreshJournal();$('planner').showModal()}
 for(const tab of ['tasks','stats']){
  $(tab+'Tab').onclick=()=>{
   for(const k of ['tasks','stats']){
    $(k+'Tab').ariaPressed=String(k===tab)
    $(k+'Panel').hidden=k!==tab
   }
  }
 }
 $('tasksTab').click()
 $('period').onchange=refreshJournal
 $('addTask').onsubmit=e=>{
  e.preventDefault()
  const name=$('taskName').value.trim()
  if(!name)return
  const id=Date.now().toString()
  tasks.push({id,name,estimate:+$('estimate').value,done:false})
  if(!currentTask())selectTask(id)
  $('taskName').value='';$('estimate').value=1
  storeJournal()
 }
 refreshJournal()
 let today=dayKey(Date.now())
 setInterval(()=>{if(today!==dayKey(Date.now())){today=dayKey(Date.now());refreshJournal()}},15000)
}

function updateMini(){
 if(!miniWindow||miniWindow.closed)return
 const doc=miniWindow.document
 doc.title=document.title
 doc.querySelector('strong').textContent=$('time').textContent
 doc.querySelector('span').textContent=$('phase').textContent+' · '+$('round').textContent
 doc.querySelector('button').textContent=$('start').textContent
}
async function openMini(){
 if(miniWindow&&!miniWindow.closed){miniWindow.focus();return}
 try{
  if(window.documentPictureInPicture)miniWindow=await documentPictureInPicture.requestWindow({width:290,height:204})
 }catch{}
 if(!miniWindow||miniWindow.closed)miniWindow=window.open('','_blank','popup,width=300,height=210')
 if(!miniWindow){$('notice').textContent='Allow pop-ups for the mini timer.';return}
 const doc=miniWindow.document
 doc.body.innerHTML='<style>body{background:#0b2137;color:#fff7e4;font:15px system-ui;display:grid;place-content:center;text-align:center;height:100vh;margin:0}strong{font-size:clamp(25px,18vw,62px);font-weight:300}button{border:none;border-radius:30px;background:#ffdc94;color:#102236;padding:10px;font:bold 15px system-ui;cursor:pointer;margin-top:8px}</style><span></span><strong></strong><button></button>'
 doc.querySelector('button').onclick=()=>$('start').click()
 doc.querySelector('strong').onclick=()=>$('clockToggle').click()
 updateMini()
}
function initDevice(){
 $('mini').onclick=openMini
 window.addEventListener('pagehide',()=>miniWindow?.close())
 const status=()=>{
  const permission=window.Notification?.permission
  $('alerts').disabled=!permission||permission==='denied'
  $('alerts').checked=!!cfg.alerts&&permission==='granted'
  $('permission').textContent=!permission?'Notifications unavailable in this browser.':permission==='denied'?'Allow notifications in browser settings to enable alerts.':''
 }
 $('alerts').onchange=async()=>{
  if($('alerts').checked&&Notification.permission==='default'){
   try{await Notification.requestPermission()}catch{}
  }
  cfg.alerts=$('alerts').checked&&Notification.permission==='granted'
  status();save()
 }
 status()
 $('install').onclick=async()=>{
  if(installPrompt){await installPrompt.prompt();installPrompt=null}
  else $('installHint').textContent='Use Install app in the browser menu, or Share → Add to Home Screen on iPhone and iPad.'
 }
 window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e})
 window.addEventListener('appinstalled',()=>{$('install').hidden=true})
 if(matchMedia('(display-mode: standalone)').matches)$('install').hidden=true
 if('serviceWorker' in navigator&&location.protocol!=='file:'){
  navigator.serviceWorker.register('./sw.js').then(()=>navigator.serviceWorker.ready).then(()=>{
   $('installHint').textContent='Ready for offline use on this device.'
  }).catch(()=>{$('installHint').textContent='Offline setup failed. Reload when connected.'})
 }
}
