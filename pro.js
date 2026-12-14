/* AirDraw Pro upgrade — layers, symmetry, brushes, auto-shapes, text/stickers,
   templates, history timeline, PNG/SVG/GIF export, voice, tutorial, theme.
   Hooks existing globals (state, drawingCanvas, drawCtx, drawStroke...). */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const toast=m=>{try{showToast(m)}catch(e){console.log(m)}};
const W=()=>drawingCanvas.width,H=()=>drawingCanvas.height;
const pro={symmetry:'off',brush:'neon',autoShape:false,armed:null,bg:null,recording:false,frames:[],recTimer:null};
window.AirDrawPro=pro;

/* ---------- panel ---------- */
const btn=document.createElement('button');btn.id='proBtn';btn.textContent='✨ PRO';btn.setAttribute('aria-label','Open AirDraw Pro tools');
const panel=document.createElement('div');panel.id='proPanel';panel.setAttribute('role','dialog');panel.setAttribute('aria-label','AirDraw Pro tools');
panel.innerHTML=`
<h3>🗂️ Layers</h3><div id="proLayers"></div>
<div class="row"><button id="proAddLayer">+ Layer</button><button id="proMerge">Merge all</button></div>
<h3>🪞 Symmetry / Mirror</h3><div class="row" id="proSym">
${['off','vertical','horizontal','quad','kaleido'].map(s=>`<button data-sym="${s}">${s}</button>`).join('')}</div>
<h3>🖌️ Brush style + Neon glow</h3><div class="row" id="proBrush">
${['neon','marker','spray','chalk','calligraphy'].map(s=>`<button data-brush="${s}">${s}</button>`).join('')}</div>
<label>Glow <input type="range" id="proGlow" min="0" max="30" value="10"></label>
<h3>🔷 Auto shape recognize</h3><div class="row"><button id="proAuto">OFF — draw circle/rect/triangle/line</button></div>
<h3>✍️ Text & stickers (then tap canvas)</h3>
<div class="row"><input type="text" id="proText" placeholder="Type text" style="flex:1"><button id="proPlaceText">Place text</button></div>
<div class="row" id="proStickers">${['⭐','❤️','🔥','🌈','🦋','🚀','🎨','👑','🌸','⚡','😀','🐱'].map(s=>`<button data-st="${s}" style="font-size:20px">${s}</button>`).join('')}</div>
<h3>🖼️ Background templates</h3><div class="row" id="proBgs">
${['galaxy','sunset','grid','dots','ruled','ocean','none'].map(s=>`<button data-bg="${s}">${s}</button>`).join('')}</div>
<h3>⏳ History timeline</h3><div class="pro-hist" id="proHist"></div>
<h3>📥 Export & record</h3><div class="row">
<button id="proPng">PNG</button><button id="proSvg">SVG</button>
<button id="proGif">● Record GIF</button><button id="proGallery">Save gallery</button></div>
<h3>🎤 Voice commands</h3><div class="row"><button id="proVoice">Start voice</button>
<span style="font-size:12px">say: red, blue, undo, redo, clear, save, eraser, pen, bigger, smaller</span></div>
<h3>⚙️ More</h3><div class="row">
<button id="proTheme">☀️ Light / 🌙 Dark</button><button id="proTut">🎓 Tutorial</button>
<button id="proPinch">🤏 Pinch-draw: ON</button></div>
<p style="font-size:11px;opacity:.8">Pinch (thumb+index) draws • Fist ✊ erases • Touch/mouse always works.
<br>made by nikith padmanabhuni · <a href="https://nikithpadmanabhuni.vercel.app/" style="color:#00e5ff">Portfolio</a></p>`;
document.body.append(btn,panel);
btn.onclick=()=>{panel.classList.toggle('open');renderLayers();renderHist();};

/* ---------- layers ---------- */
let layers=[{name:'Layer 1',canvas:null,visible:true,opacity:1}],active=0;
function snap(){const c=document.createElement('canvas');c.width=W();c.height=H();c.getContext('2d').drawImage(drawingCanvas,0,0);return c;}
function saveActive(){layers[active].canvas=snap();}
function loadLayer(i){saveActive();active=i;drawCtx.clearRect(0,0,W(),H());
  const c=layers[i].canvas;if(c)drawCtx.drawImage(c,0,0);try{pushCanvasState()}catch(e){}renderLayers();}
function renderLayers(){const el=$('proLayers');if(!el)return;saveActive();
  el.innerHTML=layers.map((l,i)=>`<div class="pro-layer ${i===active?'active':''}">
   <img data-load="${i}" alt="${l.name}"><span style="flex:1">${l.name}</span>
   <button data-eye="${i}" title="Show/hide in export">${l.visible?'👁️':'🙈'}</button>
   <button data-del="${i}" title="Delete layer">🗑️</button></div>`).join('');
  el.querySelectorAll('img').forEach((im,i)=>{if(layers[i].canvas)im.src=layers[i].canvas.toDataURL('image/png');});
  el.querySelectorAll('[data-load]').forEach(b=>b.onclick=()=>loadLayer(+b.dataset.load));
  el.querySelectorAll('[data-eye]').forEach(b=>b.onclick=()=>{layers[+b.dataset.eye].visible=!layers[+b.dataset.eye].visible;renderLayers();});
  el.querySelectorAll('[data-del]').forEach(b=>b.onclick=()=>{if(layers.length<2)return toast('Need 1 layer');
    const i=+b.dataset.del;layers.splice(i,1);active=Math.max(0,active-(i<=active?1:0));
    drawCtx.clearRect(0,0,W(),H());if(layers[active].canvas)drawCtx.drawImage(layers[active].canvas,0,0);renderLayers();});}
$('proAddLayer').onclick=()=>{saveActive();layers.push({name:'Layer '+(layers.length+1),canvas:null,visible:true,opacity:1});
  active=layers.length-1;drawCtx.clearRect(0,0,W(),H());try{pushCanvasState()}catch(e){}renderLayers();toast('🗂️ New layer');};
$('proMerge').onclick=()=>{const c=composite(false);drawCtx.clearRect(0,0,W(),H());drawCtx.drawImage(c,0,0);
  layers=[{name:'Layer 1',canvas:snap(),visible:true,opacity:1}];active=0;try{pushCanvasState()}catch(e){}renderLayers();toast('🗂️ Layers merged');};
function composite(withBg=true){saveActive();const c=document.createElement('canvas');c.width=W();c.height=H();const x=c.getContext('2d');
  if(withBg)paintBg(x,c.width,c.height);
  layers.forEach(l=>{if(l.visible&&l.canvas){x.globalAlpha=l.opacity;x.drawImage(l.canvas,0,0);}});x.globalAlpha=1;return c;}

/* ---------- backgrounds ---------- */
function paintBg(x,w,h){const b=pro.bg;
  if(b==='galaxy'){const g=x.createLinearGradient(0,0,w,h);g.addColorStop(0,'#0b0033');g.addColorStop(1,'#1a0533');x.fillStyle=g;x.fillRect(0,0,w,h);
    x.fillStyle='#fff';for(let i=0;i<220;i++){x.globalAlpha=Math.random();x.fillRect(Math.random()*w,Math.random()*h,2,2);}x.globalAlpha=1;}
  else if(b==='sunset'){const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,'#ff7e5f');g.addColorStop(1,'#feb47b');x.fillStyle=g;x.fillRect(0,0,w,h);}
  else if(b==='ocean'){const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,'#0077b6');g.addColorStop(1,'#00b4d8');x.fillStyle=g;x.fillRect(0,0,w,h);}
  else if(b==='grid'||b==='ruled'){x.fillStyle='#ffffff';x.fillRect(0,0,w,h);x.strokeStyle='#bcd3f5';x.lineWidth=1;
    for(let y=0;y<h;y+=32){x.beginPath();x.moveTo(0,y);x.lineTo(w,y);x.stroke();}
    if(b==='grid')for(let xx=0;xx<w;xx+=32){x.beginPath();x.moveTo(xx,0);x.lineTo(xx,h);x.stroke();}}
  else if(b==='dots'){x.fillStyle='#101828';x.fillRect(0,0,w,h);x.fillStyle='#3b5bdb';
    for(let y=16;y<h;y+=32)for(let xx=16;xx<w;xx+=32){x.beginPath();x.arc(xx,y,2,0,7);x.fill();}}
  else{x.fillStyle='#07080d';x.fillRect(0,0,w,h);}}
const bgCss={galaxy:'linear-gradient(135deg,#0b0033,#1a0533)',sunset:'linear-gradient(#ff7e5f,#feb47b)',
 ocean:'linear-gradient(#0077b6,#00b4d8)',grid:'repeating-linear-gradient(#fff 0 31px,#bcd3f5 32px),repeating-linear-gradient(90deg,#fff 0 31px,#bcd3f5 32px)',
 ruled:'repeating-linear-gradient(#fff 0 31px,#bcd3f5 32px)',dots:'radial-gradient(#3b5bdb 2px,#101828 2px)'};
$('proBgs').querySelectorAll('[data-bg]').forEach(b=>b.onclick=()=>{const v=b.dataset.bg;pro.bg=v==='none'?null:v;
  const vp=$('appViewport');if(vp)vp.style.background=pro.bg?(bgCss[v]||'#07080d')+(v==='dots'?'':''):'#06070a';
  if(vp&&v==='dots')vp.style.backgroundSize='32px 32px';
  try{video.style.opacity=pro.bg?'0':'1';state.backgroundMode=pro.bg?'dark':'camera';}catch(e){}
  mark($('proBgs'),b);toast('🖼️ Background: '+v);});
function mark(container,btnEl){container.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===btnEl));}

/* ---------- symmetry + brush styles (wrap drawStroke) ---------- */
const origStroke=drawStroke;
function seg(x1,y1,x2,y2,color,size,op,hl){
  if(pro.brush==='spray'&&!hl){drawCtx.save();drawCtx.fillStyle=color;drawCtx.globalAlpha=op*.7;
    for(let i=0;i<size*2;i++){const a=Math.random()*7,r=Math.random()*size*1.6;
      drawCtx.fillRect(x2+Math.cos(a)*r,y2+Math.sin(a)*r,1.6,1.6);}drawCtx.restore();return;}
  if(pro.brush==='chalk'&&!hl){origStroke(x1,y1,x2,y2,color,size,op*.55,hl);
    origStroke(x1+2,y1-1,x2+2,y2-1,color,size*.6,op*.3,hl);return;}
  if(pro.brush==='marker'&&!hl){origStroke(x1,y1,x2,y2,color,size*1.8,op*.85,true);return;}
  if(pro.brush==='calligraphy'&&!hl){const d=Math.hypot(x2-x1,y2-y1);
    origStroke(x1,y1,x2,y2,color,Math.max(1.5,size*2.2/(1+d/8)),op,hl);return;}
  origStroke(x1,y1,x2,y2,color,size,op,hl);}
drawStroke=function(x1,y1,x2,y2,color,size,opacity=1,hl=false){
  seg(x1,y1,x2,y2,color,size,opacity,hl);
  const w=W(),h=H(),s=pro.symmetry;if(s==='off')return;
  const mir=(ax,ay,bx,by)=>seg(ax,ay,bx,by,color,size,opacity,hl);
  if(s==='vertical'||s==='quad'||s==='kaleido')mir(w-x1,y1,w-x2,y2);
  if(s==='horizontal'||s==='quad'||s==='kaleido')mir(x1,h-y1,x2,h-y2);
  if(s==='quad'||s==='kaleido')mir(w-x1,h-y1,w-x2,h-y2);
  if(s==='kaleido'){const cx=w/2,cy=h/2,rot=(x,y,a)=>[cx+(x-cx)*Math.cos(a)-(y-cy)*Math.sin(a),cy+(x-cx)*Math.sin(a)+(y-cy)*Math.cos(a)];
    [Math.PI/2,Math.PI,3*Math.PI/2].forEach(a=>{const p=rot(x1,y1,a),q=rot(x2,y2,a);mir(p[0],p[1],q[0],q[1]);});}};
$('proSym').querySelectorAll('[data-sym]').forEach(b=>b.onclick=()=>{pro.symmetry=b.dataset.sym;mark($('proSym'),b);toast('🪞 Symmetry: '+pro.symmetry);});
$('proBrush').querySelectorAll('[data-brush]').forEach(b=>b.onclick=()=>{pro.brush=b.dataset.brush;mark($('proBrush'),b);
  try{setTool('pen')}catch(e){}toast('🖌️ Brush: '+pro.brush);});
$('proGlow').oninput=e=>{try{CONFIG.glowIntensity=e.target.value/10}catch(err){}};
mark($('proSym'),$('proSym').firstElementChild);mark($('proBrush'),$('proBrush').firstElementChild);

/* ---------- auto shape recognize ---------- */
function recognize(pts){if(pts.length<8)return null;
  const xs=pts.map(p=>p.x),ys=pts.map(p=>p.y);
  const minX=Math.min(...xs),maxX=Math.max(...xs),minY=Math.min(...ys),maxY=Math.max(...ys);
  const w=maxX-minX,h=maxY-minY;if(w<24&&h<24)return null;
  const start=pts[0],end=pts[pts.length-1],closed=Math.hypot(end.x-start.x,end.y-start.y)<Math.max(w,h)*.35;
  let len=0;for(let i=1;i<pts.length;i++)len+=Math.hypot(pts[i].x-pts[i-1].x,pts[i].y-pts[i-1].y);
  if(!closed){const straight=Math.hypot(end.x-start.x,end.y-start.y);
    return straight/len>.92?{type:'line',p1:start,p2:end}:null;}
  const cx=(minX+maxX)/2,cy=(minY+maxY)/2;
  const radii=pts.map(p=>Math.hypot(p.x-cx,p.y-cy));const rAvg=radii.reduce((a,b)=>a+b,0)/radii.length;
  const rVar=Math.sqrt(radii.reduce((a,r)=>a+(r-rAvg)**2,0)/radii.length)/rAvg;
  // corner count via direction changes
  let corners=0;for(let i=4;i<pts.length-4;i+=4){
    const a=Math.atan2(pts[i].y-pts[i-4].y,pts[i].x-pts[i-4].x);
    const b=Math.atan2(pts[i+4].y-pts[i].y,pts[i+4].x-pts[i].x);
    let d=Math.abs(b-a);if(d>Math.PI)d=2*Math.PI-d;if(d>.9)corners++;}
  const edge=pts.filter(p=>Math.min(p.x-minX,maxX-p.x,p.y-minY,maxY-p.y)<Math.max(w,h)*.08).length/pts.length;
  if(edge>.75&&corners>=3)return{type:'rect',x:minX,y:minY,w,h};
  if(rVar<.16&&Math.abs(w-h)/Math.max(w,h)<.35)return{type:'circle',cx,cy,r:rAvg};
  if(corners<=5)return{type:'triangle',pts:[{x:cx,y:minY},{x:minX,y:maxY},{x:maxX,y:maxY}]};
  return{type:'rect',x:minX,y:minY,w,h};}
pro.recognize=recognize;
function drawRecognized(sh){drawCtx.save();drawCtx.strokeStyle=state.currentColor;drawCtx.lineWidth=state.brushSize;
  drawCtx.lineCap='round';drawCtx.lineJoin='round';drawCtx.shadowColor=state.currentColor;drawCtx.shadowBlur=12*CONFIG.glowIntensity;
  drawCtx.beginPath();
  if(sh.type==='line'){drawCtx.moveTo(sh.p1.x,sh.p1.y);drawCtx.lineTo(sh.p2.x,sh.p2.y);}
  else if(sh.type==='circle')drawCtx.arc(sh.cx,sh.cy,sh.r,0,7);
  else if(sh.type==='rect')drawCtx.rect(sh.x,sh.y,sh.w,sh.h);
  else{drawCtx.moveTo(sh.pts[0].x,sh.pts[0].y);drawCtx.lineTo(sh.pts[1].x,sh.pts[1].y);drawCtx.lineTo(sh.pts[2].x,sh.pts[2].y);drawCtx.closePath();}
  drawCtx.stroke();drawCtx.restore();}
let strokePts=[],preSnap=null,wasDrawing=false;
setInterval(()=>{const d=!!state.isDrawing&&state.currentTool==='pen';
  if(d&&!wasDrawing){strokePts=[];preSnap=snap();}
  if(d&&state.smoothedPoint&&(state.smoothedPoint.x||state.smoothedPoint.y))strokePts.push({...state.smoothedPoint});
  if(!d&&wasDrawing&&pro.autoShape&&preSnap){const sh=recognize(strokePts);
    if(sh){drawCtx.clearRect(0,0,W(),H());drawCtx.drawImage(preSnap,0,0);drawRecognized(sh);
      try{pushCanvasState()}catch(e){}toast('🔷 Auto shape: '+sh.type);}}
  wasDrawing=d;},40);
drawingCanvas.addEventListener('pointerdown',e=>{if(pro.autoShape){strokePts=[];preSnap=snap();}},true);
window.addEventListener('pointermove',e=>{if(pro.autoShape&&state.isMouseDown){try{strokePts.push(getCanvasPoint(e))}catch(err){}}},true);
$('proAuto').onclick=()=>{pro.autoShape=!pro.autoShape;
  $('proAuto').textContent=(pro.autoShape?'ON':'OFF')+' — draw circle/rect/triangle/line';
  $('proAuto').classList.toggle('on',pro.autoShape);};

/* ---------- text / stickers placement ---------- */
$('proPlaceText').onclick=()=>{const t=$('proText').value.trim();if(!t)return toast('Type text first');
  pro.armed={kind:'text',value:t};toast('👆 Tap canvas to place text');panel.classList.remove('open');};
$('proStickers').querySelectorAll('[data-st]').forEach(b=>b.onclick=()=>{
  pro.armed={kind:'sticker',value:b.dataset.st};toast('👆 Tap canvas to place '+b.dataset.st);panel.classList.remove('open');});
drawingCanvas.addEventListener('pointerdown',e=>{if(!pro.armed)return;
  e.stopPropagation();e.preventDefault();const pt=getCanvasPoint(e);
  drawCtx.save();drawCtx.textAlign='center';drawCtx.textBaseline='middle';
  if(pro.armed.kind==='text'){drawCtx.font='800 '+Math.max(28,state.brushSize*7)+'px system-ui';
    drawCtx.fillStyle=state.currentColor;drawCtx.shadowColor=state.currentColor;drawCtx.shadowBlur=14;
    drawCtx.fillText(pro.armed.value,pt.x,pt.y);}
  else{drawCtx.font='72px system-ui';drawCtx.fillText(pro.armed.value,pt.x,pt.y);}
  drawCtx.restore();try{pushCanvasState()}catch(err){}pro.armed=null;state.isMouseDown=false;state.isDrawing=false;
},true);

/* ---------- history timeline ---------- */
function renderHist(){const el=$('proHist');if(!el||!state.history)return;
  el.innerHTML=state.history.map((s,i)=>`<figure class="${i===state.historyIndex?'cur':''}">
   <img data-h="${i}" alt="Step ${i+1}"><figcaption>${i+1}</figcaption></figure>`).join('')||'<span style="font-size:12px">Draw something first</span>';
  el.querySelectorAll('img').forEach((im,i)=>{try{im.src=state.history[i].toDataURL('image/png')}catch(e){}});
  el.querySelectorAll('[data-h]').forEach(im=>im.onclick=()=>{const i=+im.dataset.h;state.historyIndex=i;
    drawCtx.clearRect(0,0,W(),H());drawCtx.drawImage(state.history[i],0,0);
    try{updateHistoryControls()}catch(e){}renderHist();toast('⏳ Step '+(i+1));});}
setInterval(()=>{if(panel.classList.contains('open'))renderHist();},2500);

/* ---------- export PNG / SVG / GIF / gallery ---------- */
function download(url,name){const a=document.createElement('a');a.href=url;a.download=name;a.click();}
$('proPng').onclick=()=>download(composite(true).toDataURL('image/png'),'airdraw-'+Date.now()+'.png');
$('proSvg').onclick=()=>{const c=composite(true);
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${c.width}" height="${c.height}"><image width="${c.width}" height="${c.height}" href="${c.toDataURL('image/png')}"/></svg>`;
  download(URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'})),'airdraw-'+Date.now()+'.svg');};
$('proGallery').onclick=()=>{try{saveDrawing()}catch(e){toast('Gallery save failed')}};
$('proGif').onclick=async()=>{const b=$('proGif');
  if(!pro.recording){pro.recording=true;pro.frames=[];b.textContent='⏹ Stop GIF ('+0+' frames)';b.classList.add('on');
    pro.recTimer=setInterval(()=>{const c=composite(true);const t=document.createElement('canvas');
      t.width=480;t.height=Math.round(480*c.height/c.width);t.getContext('2d').drawImage(c,0,0,t.width,t.height);
      pro.frames.push(t);b.textContent='⏹ Stop GIF ('+pro.frames.length+' frames)';
      if(pro.frames.length>=60)$('proGif').click();},200);toast('🎬 Recording… draw now!');return;}
  pro.recording=false;clearInterval(pro.recTimer);b.classList.remove('on');b.textContent='● Record GIF';
  if(pro.frames.length<2)return toast('Record longer');
  toast('🎬 Making GIF…');
  try{
    if(!window.GIF){await new Promise((res,rej)=>{const s=document.createElement('script');
      s.src='https://cdn.jsdelivr.net/npm/gif.js@0.2.0/dist/gif.js';s.onload=res;s.onerror=rej;document.head.appendChild(s);});}
    const workerUrl=URL.createObjectURL(await (await fetch('https://cdn.jsdelivr.net/npm/gif.js@0.2.0/dist/gif.worker.js')).blob());
    const gif=new GIF({workers:2,quality:12,width:pro.frames[0].width,height:pro.frames[0].height,workerScript:workerUrl});
    pro.frames.forEach(f=>gif.addFrame(f,{delay:200,copy:true}));
    gif.on('finished',blob=>{download(URL.createObjectURL(blob),'airdraw-'+Date.now()+'.gif');toast('🎬 GIF saved!');});
    gif.render();
  }catch(e){ // fallback: WebM video of frames
    try{const c=document.createElement('canvas');c.width=pro.frames[0].width;c.height=pro.frames[0].height;
      const rec=new MediaRecorder(c.captureStream(5));const chunks=[];
      rec.ondataavailable=e2=>chunks.push(e2.data);
      rec.onstop=()=>download(URL.createObjectURL(new Blob(chunks,{type:'video/webm'})),'airdraw-'+Date.now()+'.webm');
      rec.start();let i=0;const iv=setInterval(()=>{c.getContext('2d').drawImage(pro.frames[i++],0,0);
        if(i>=pro.frames.length){clearInterval(iv);rec.stop();}},200);
      toast('🎬 Saved as video (GIF engine blocked)');}catch(e2){toast('GIF failed — try PNG');}}};

/* ---------- voice commands ---------- */
let recog=null;
$('proVoice').onclick=()=>{const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!SR)return toast('🎤 Voice not supported in this browser (use Chrome)');
  if(recog){recog.stop();recog=null;$('proVoice').textContent='Start voice';return;}
  recog=new SR();recog.lang='en-IN';recog.continuous=true;recog.interimResults=false;
  recog.onresult=e=>{const t=e.results[e.results.length-1][0].transcript.toLowerCase();toast('🎤 '+t);
    const colors={red:'#ff3355',green:'#00f076',blue:'#00e5ff',cyan:'#00e5ff',yellow:'#ffe600',pink:'#ff007f',purple:'#9d4edd',white:'#ffffff',orange:'#ff7700'};
    for(const k in colors)if(t.includes(k))return setColor(colors[k]);
    if(t.includes('undo'))undo();else if(t.includes('redo'))redo();
    else if(t.includes('clear'))confirmClearAction();
    else if(t.includes('save'))saveDrawing();
    else if(t.includes('eraser')||t.includes('erase'))setTool('eraser');
    else if(t.includes('pen')||t.includes('draw'))setTool('pen');
    else if(t.includes('bigger')){state.brushSize=Math.min(40,state.brushSize+4);$('brushSize').value=state.brushSize;}
    else if(t.includes('smaller')){state.brushSize=Math.max(2,state.brushSize-4);$('brushSize').value=state.brushSize;}
    else if(t.includes('download'))$('proPng').click();};
  recog.onerror=()=>toast('🎤 Mic blocked — allow microphone');
  recog.onend=()=>{if(recog)try{recog.start()}catch(e){}};
  recog.start();$('proVoice').textContent='⏹ Stop voice';toast('🎤 Listening… say red / undo / save');};

/* ---------- pinch draw + fist erase ---------- */
let pinchOn=true;const origGesture=window.__proGestureHook;
$('proPinch').onclick=()=>{pinchOn=!pinchOn;$('proPinch').textContent='🤏 Pinch-draw: '+(pinchOn?'ON':'OFF');};
// Poll gesture state: pinch draws at smoothed point, fist erases there.
let lastPinch=null;
setInterval(()=>{try{const g=state.stableGesture||state.currentGesture;const p=state.smoothedPoint;
  if(!p||(!p.x&&!p.y))return;
  if(pinchOn&&g==='pinch'){if(lastPinch)drawStroke(lastPinch.x,lastPinch.y,p.x,p.y,state.currentColor,state.brushSize,state.opacity,false);
    lastPinch={...p};}
  else if(g==='fist'){eraseAt(p.x,p.y,CONFIG.eraserRadius);lastPinch=null;}
  else lastPinch=null;}catch(e){}},50);

/* ---------- theme + tutorial ---------- */
if(localStorage.getItem('airdraw_theme')==='light')document.body.classList.add('pro-light');
$('proTheme').onclick=()=>{const l=document.body.classList.toggle('pro-light');
  localStorage.setItem('airdraw_theme',l?'light':'dark');
  try{setBackgroundMode(l?'white':'dark');$('backgroundSelect').value=l?'white':'dark';}catch(e){}};
const tut=document.createElement('div');tut.id='proTutorial';
const steps=[['☝️ Draw in air','Allow camera, point index finger and move. Pinch 🤏 also draws, fist ✊ erases.'],
 ['🖌️ Brushes & symmetry','Tap ✨ PRO: neon/spray/chalk/calligraphy, mirror & kaleidoscope symmetry, glow slider.'],
 ['🗂️ Layers & shapes','Add layers, draw rough circle/rect — auto-shape makes it perfect. Add text & stickers by tapping.'],
 ['🎬 Export','PNG, SVG, animated GIF recording, gallery save. Voice commands: say “red”, “undo”, “save”.']];
let ti=0;
function showTut(){tut.innerHTML=`<div class="card"><h2>🎓 AirDraw Tutorial ${ti+1}/${steps.length}</h2>
 <h3>${steps[ti][0]}</h3><p>${steps[ti][1]}</p>
 <button id="tutPrev">Back</button><button id="tutNext">${ti===steps.length-1?'Start drawing 🎨':'Next'}</button>
 <button id="tutSkip">Skip</button><p style="font-size:11px">made by nikith padmanabhuni</p></div>`;
 tut.classList.add('open');
 $('tutPrev').onclick=()=>{ti=Math.max(0,ti-1);showTut();};
 $('tutNext').onclick=()=>{if(ti===steps.length-1){tut.classList.remove('open');localStorage.setItem('airdraw_tut','1');}else{ti++;showTut();}};
 $('tutSkip').onclick=()=>{tut.classList.remove('open');localStorage.setItem('airdraw_tut','1');};}
document.body.appendChild(tut);
$('proTut').onclick=()=>{ti=0;showTut();};
if(!localStorage.getItem('airdraw_tut'))setTimeout(showTut,2500);
renderLayers();
})();
