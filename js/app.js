
import {strokeSegment} from './brushes.js?v=665r1';
import {pigmentStroke} from './pigment.js?v=624';
import {validateProject} from './project.js?v=601';
(()=>{'use strict';
const $=id=>document.getElementById(id), stage=$('stage'),overlay=$('overlay'),ov=overlay.getContext('2d'),work=$('work');
const TOOLS=[['brush','🖌 Pennello'],['watercolor','💧 Acquerello'],['oil','🎨 Olio'],['knife','▰ Spatola'],['ink','✒ Inchiostro'],['pencil','✏️ Matita'],['marker','🖍 Pennarello'],['charcoal','⬛ Carboncino'],['pastel','🟣 Pastello'],['air','☁️ Aerografo'],['smudge','☝ Sfumino'],['mixer','🎨 Miscelatore'],['eraser','⌫ Gomma'],['line','／ Linea'],['arrow','➜ Freccia'],['rect','▭ Rettangolo'],['roundrect','▢ Angoli tondi'],['ellipse','◯ Ellisse'],['fill','▧ Secchiello'],['pick','◉ Contagocce'],['text','T Testo'],['select','▣ Seleziona'],['lasso','〰 Lazo libero'],['polygonLasso','⬠ Lazo poligonale'],['wand','✦ Bacchetta magica'],['move','✥ Sposta livello'],['hand','✋ Mano']];
let W=1200,H=900,layers=[],active=0,tool='brush',zoom=1,history=[],historyIndex=-1,selection=null,clipboard=null,gesture=null,dirty=false,projectName='Senza titolo',showGrid=false,mirrorPaint=false,mirrorAxis='vertical',radialSectors=6,symCenter={x:600,y:450},movingSymCenter=false;
let floating=null,floatDrag=null,polygonPoints=[],polygonHover=null;
const MAX_HISTORY=12;let uid=0;
function say(s){$('status').textContent=s}
function canvas(w=W,h=H){let c=document.createElement('canvas');c.width=w;c.height=h;return c}
function layer(name,c=canvas()){return {id:++uid,name,canvas:c,visible:true,locked:false,opacity:1,blend:'source-over'}}
function current(){return layers[active]}
function setupStage(){stage.style.width=Math.round(W*zoom)+'px';stage.style.height=Math.round(H*zoom)+'px';overlay.width=W;overlay.height=H;stage.style.zoom='1';$('zoomLabel').textContent=Math.round(zoom*100)+'%';$('width').value=W;$('height').value=H;$('docInfo').textContent=W+' × '+H+' px · '+layers.length+' livelli'}
function render(){stage.querySelectorAll('canvas.paintlayer').forEach(n=>n.remove());layers.forEach((l,i)=>{l.canvas.className='paintlayer';l.canvas.style.zIndex=i+1;l.canvas.style.display=l.visible?'block':'none';l.canvas.style.opacity=l.opacity;l.canvas.style.mixBlendMode=l.blend==='source-over'?'normal':l.blend;stage.insertBefore(l.canvas,overlay)});drawOverlay();$('docInfo').textContent=W+' × '+H+' px · '+layers.length+' livelli'}
function drawOverlay(rect){ov.clearRect(0,0,W,H);if(polygonPoints.length){ov.save();traceLasso(ov,polygonHover?[...polygonPoints,polygonHover]:polygonPoints,false);ov.strokeStyle='#1685d5';ov.lineWidth=2/zoom;ov.stroke();for(const p of polygonPoints){ov.fillStyle='#fff';ov.fillRect(p.x-3/zoom,p.y-3/zoom,6/zoom,6/zoom);ov.strokeRect(p.x-3/zoom,p.y-3/zoom,6/zoom,6/zoom)}ov.restore()}if(floating){const f=floating;ov.save();ov.translate(f.x+f.w/2,f.y+f.h/2);ov.rotate(f.angle);ov.drawImage(f.image,-f.w/2,-f.h/2,f.w,f.h);ov.strokeStyle='#1685d5';ov.lineWidth=2;ov.strokeRect(-f.w/2,-f.h/2,f.w,f.h);const hs=5/zoom;ov.fillStyle='#fff';for(const x of [-f.w/2,f.w/2])for(const y of [-f.h/2,f.h/2]){ov.fillRect(x-hs,y-hs,2*hs,2*hs);ov.strokeRect(x-hs,y-hs,2*hs,2*hs)}ov.beginPath();ov.moveTo(0,-f.h/2);ov.lineTo(0,-f.h/2-24/zoom);ov.stroke();ov.beginPath();ov.arc(0,-f.h/2-24/zoom,hs,0,Math.PI*2);ov.fill();ov.stroke();ov.restore();}if(showGrid){ov.save();ov.strokeStyle='rgba(25,72,110,.24)';ov.lineWidth=1;const step=gridStep();ov.beginPath();for(let x=step;x<W;x+=step){ov.moveTo(x+.5,0);ov.lineTo(x+.5,H)}for(let y=step;y<H;y+=step){ov.moveTo(0,y+.5);ov.lineTo(W,y+.5)}ov.stroke();ov.restore()}if(mirrorPaint){ov.save();ov.strokeStyle='rgba(210,55,90,.75)';ov.setLineDash([9,6]);ov.lineWidth=1.5;ov.beginPath();if(mirrorAxis==='radial'){const radius=Math.hypot(W,H);for(let i=0;i<radialSectors;i++){const ang=2*Math.PI*i/radialSectors;ov.moveTo(symCenter.x,symCenter.y);ov.lineTo(symCenter.x+Math.cos(ang)*radius,symCenter.y+Math.sin(ang)*radius)}}else{if(mirrorAxis!=='horizontal'){ov.moveTo(symCenter.x,0);ov.lineTo(symCenter.x,H)}if(mirrorAxis!=='vertical'){ov.moveTo(0,symCenter.y);ov.lineTo(W,symCenter.y)}}ov.stroke();ov.setLineDash([]);ov.strokeStyle=movingSymCenter?'#00a9c9':'#db3156';ov.lineWidth=2;ov.beginPath();ov.arc(symCenter.x,symCenter.y,8,0,Math.PI*2);ov.moveTo(symCenter.x-13,symCenter.y);ov.lineTo(symCenter.x+13,symCenter.y);ov.moveTo(symCenter.x,symCenter.y-13);ov.lineTo(symCenter.x,symCenter.y+13);ov.stroke();ov.restore()}if(selection?.mask){ov.drawImage(selection.edge,selection.x,selection.y)}else if(selection){ov.save();ov.setLineDash([7,5]);ov.strokeStyle='#111';ov.lineWidth=2;if(selection.points){traceLasso(ov,selection.points);ov.stroke()}else ov.strokeRect(selection.x+.5,selection.y+.5,selection.w,selection.h);ov.strokeStyle='#fff';ov.lineDashOffset=6;if(selection.points)ov.stroke();else ov.strokeRect(selection.x+.5,selection.y+.5,selection.w,selection.h);ov.restore()}if(rect){ov.save();ov.strokeStyle='#fff';ov.lineWidth=2;ov.setLineDash([7,5]);ov.strokeRect(rect.x,rect.y,rect.w,rect.h);ov.restore()}}
function layersUI(){$('layers').replaceChildren();for(let i=layers.length-1;i>=0;i--){let l=layers[i],el=document.createElement('div');el.className='layer'+(i===active?' selected':'');let row=document.createElement('div');row.className='layerhead';let eye=document.createElement('button');eye.textContent=l.visible?'👁':'○';eye.title='Mostra o nascondi';eye.onclick=()=>{l.visible=!l.visible;commit('Visibilità livello')};let lock=document.createElement('button');lock.textContent=l.locked?'🔒':'🔓';lock.title='Blocca o sblocca';lock.onclick=()=>{l.locked=!l.locked;commit('Blocco livello')};let title=document.createElement('strong');title.textContent=l.name;title.title='Clic per selezionare, doppio clic per rinominare';title.style.cursor='pointer';title.onclick=()=>{active=i;layersUI()};title.ondblclick=()=>{let name=prompt('Nome del livello',l.name);if(name&&name.trim()){l.name=name.trim().slice(0,80);commit('Nome livello')}};row.append(eye,lock,title);el.append(row);$('layers').append(el)}$('layerOpacity').value=Math.round(current().opacity*100);$('layerOpacityLabel').textContent=Math.round(current().opacity*100)+'%';$('blend').value=current().blend}
function snapshot(){return {W,H,active,selection:selection?{...selection}:null,layers:layers.map(l=>({name:l.name,visible:l.visible,locked:l.locked,opacity:l.opacity,blend:l.blend,png:l.canvas.toDataURL('image/png'),textData:l.textData?{...l.textData}:null}))}}
function commit(msg){history=history.slice(0,historyIndex+1);history.push(snapshot());if(history.length>MAX_HISTORY)history.shift();historyIndex=history.length-1;dirty=true;render();layersUI();say(msg||'Modifica salvata nella cronologia');updateUndo()}
function updateUndo(){$('undo').disabled=historyIndex<=0;$('redo').disabled=historyIndex>=history.length-1}
async function restore(s){W=s.W;H=s.H;let arr=[];for(let entry of s.layers){let c=canvas(W,H);await paintData(c,entry.png);arr.push({...entry,id:++uid,canvas:c,textData:entry.textData||null})}layers=arr;active=Math.min(s.active,layers.length-1);selection=s.selection||null;setupStage();render();layersUI();updateUndo()}
function paintData(c,url){return new Promise((resolve,reject)=>{let im=new Image();im.onload=()=>{c.getContext('2d').drawImage(im,0,0);resolve()};im.onerror=()=>reject(Error('Immagine non leggibile'));im.src=url})}
async function undoRedo(delta){let idx=historyIndex+delta;if(idx<0||idx>=history.length)return;historyIndex=idx;try{await restore(history[idx]);say('Cronologia aggiornata')}catch(e){say('Errore cronologia: '+e.message)}}
function newDoc(w=1200,h=900){W=w;H=h;symCenter={x:W/2,y:H/2};movingSymCenter=false;if($('moveSymCenter'))$('moveSymCenter').setAttribute('aria-pressed','false');layers=[layer('Sfondo')];layers[0].canvas.getContext('2d').fillStyle='#ffffff';layers[0].canvas.getContext('2d').fillRect(0,0,W,H);layers.push(layer('Disegno'));active=1;selection=null;history=[];historyIndex=-1;projectName='Senza titolo';zoom=1;setupStage();commit('Nuovo documento')}
function download(blob,name){let a=document.createElement('a'),url=URL.createObjectURL(blob);a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),3000)}
function baseName(){return projectName.replace(/[^\w\-À-ÿ ]/g,'').trim().replace(/\s+/g,'_')||'CIGO_Paint'}
function saveProject(){let data={format:'CIGO_STUDIO_PAINT',version:5,projectName,width:W,height:H,active,mode:$('mode').value,gridState:{show:showGrid,step:gridStep(),snap:$('gridSnap').checked},guideState:window.CIGO_GUIDES?.exportState?.()??null,layers:layers.map(l=>({name:l.name,visible:l.visible,locked:l.locked,opacity:l.opacity,blend:l.blend,png:l.canvas.toDataURL('image/png'),textData:l.textData?{...l.textData}:null}))};download(new Blob([JSON.stringify(data)],{type:'application/json'}),baseName()+'.cigopaint');dirty=false;say('Progetto .cigopaint scaricato')}
async function loadProject(file){if(!file)return;try{if(file.size>100*1024*1024)throw Error('File troppo grande');let d=JSON.parse(await file.text());validateProject(d);if(d.format!=='CIGO_STUDIO_PAINT'||!Array.isArray(d.layers)||!d.layers.length)throw Error('Formato progetto non valido');if(!Number.isInteger(d.width)||!Number.isInteger(d.height)||d.width<64||d.height<64||d.width>4096||d.height>4096||d.layers.length>80)throw Error('Dimensioni o livelli non validi');if(d.layers.some(l=>typeof l.png!=='string'||!l.png.startsWith('data:image/png;base64,')||l.png.length>40_000_000))throw Error('Immagini non valide');W=d.width;H=d.height;layers=[];for(let item of d.layers){let c=canvas();await paintData(c,item.png);layers.push({id:++uid,name:String(item.name||'Livello').slice(0,80),visible:item.visible!==false,locked:!!item.locked,opacity:Math.max(0,Math.min(1,Number(item.opacity??1))),blend:['source-over','multiply','screen','overlay','darken','lighten'].includes(item.blend)?item.blend:'source-over',canvas:c,textData:validTextData(item.textData)?item.textData:null})}active=Math.max(0,Math.min(layers.length-1,Number(d.active)||0));projectName=String(d.projectName||file.name.replace(/\.cigopaint$/i,''));selection=null;history=[];historyIndex=-1;zoom=1;setupStage();if(d.guideState)window.CIGO_GUIDES?.importState?.(d.guideState);showGrid=!!d.gridState?.show;$('showGrid').checked=showGrid;$('gridStep').value=d.gridState?.step??50;$('gridStep').value=gridStep();$('gridSnap').checked=!!d.gridState?.snap;commit('Progetto caricato');dirty=false;if(d.mode==='school')$('mode').value='school';else $('mode').value='studio';modeChange()}catch(e){alert('Impossibile aprire il progetto: '+e.message)}finally{$('fileProject').value=''}}
function flatten(){let c=canvas(),ctx=c.getContext('2d');layers.forEach(l=>{if(!l.visible)return;ctx.save();ctx.globalAlpha=l.opacity;ctx.globalCompositeOperation=l.blend;ctx.drawImage(l.canvas,0,0);ctx.restore()});return c}
function exportImage(type){let c=flatten();if(type==='image/jpeg'){let bg=canvas(),x=bg.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,W,H);x.drawImage(c,0,0);c=bg}c.toBlob(b=>{if(b)download(b,baseName()+(type==='image/png'?'.png':'.jpg'));else alert('Esportazione non riuscita')},type,.92)}
// Gruppi di strumenti: un pulsante per gruppo e un menu contestuale accessibile.
const TOOL_GROUPS=[
 {id:'paint',label:'🖌 Pittura',tools:['brush','watercolor','oil','knife','ink','pencil','charcoal','pastel','marker','air']},
 {id:'pigment',label:'🎨 Sfumature',tools:['smudge','mixer']},
 {id:'shapes',label:'▭ Forme',tools:['line','arrow','rect','roundrect','ellipse']},
 {id:'retouch',label:'◈ Ritocco',tools:['eraser','fill','pick']},
 {id:'graphics',label:'T Grafica',tools:['text']},
 {id:'selection',label:'▣ Selezione',tools:['select','lasso','polygonLasso','wand']},
 {id:'navigation',label:'✥ Navigazione',tools:['move','hand']}
];
const toolGroups=new Map(), toolButtons=new Map();
let openGroup=null;
function closeToolMenus(){for(const g of toolGroups.values()){g.menu.hidden=true;g.button.setAttribute('aria-expanded','false')}openGroup=null}
function setTool(t){$('pickOptions').hidden=t!=='pick';if($('knifeOptions'))$('knifeOptions').hidden=t!=='knife';if($('markerOptions'))$('markerOptions').hidden=t!=='marker';if($('inkOptions'))$('inkOptions').hidden=t!=='ink';if($('oilOptions'))$('oilOptions').hidden=t!=='oil';$('waterOptions').hidden=t!=='watercolor';$('wandOptions').hidden=t!=='wand';if(t!==tool){polygonPoints=[];polygonHover=null;drawOverlay()}
 if(gesture)finishGesture(gesture.prev);
 if(!TOOLS.some(x=>x[0]===t))return;
 tool=t;document.body.classList.toggle('text-tool-active',t==='text');document.body.classList.toggle('pigment-tool-active',['smudge','mixer'].includes(t));document.body.classList.toggle('shape-tool-active',['rect','roundrect','ellipse'].includes(t));
 for(const [id,b] of toolButtons)b.classList.toggle('active',id===t);
 for(const g of TOOL_GROUPS){const ui=toolGroups.get(g.id),active=g.tools.includes(t);ui.button.classList.toggle('active',active);if(active){ui.selected.textContent=TOOLS.find(x=>x[0]===t)[1];ui.button.title='Strumento attivo: '+ui.selected.textContent+' — clicca per cambiare'}}
 closeToolMenus();
 overlay.style.cursor=t==='hand'?'grab':t==='move'?'move':t==='text'?'text':'crosshair';
 say('Strumento: '+TOOLS.find(x=>x[0]===t)?.[1]);
}
for(const g of TOOL_GROUPS){
 const container=document.createElement('div');container.className='tool-group';
 const b=document.createElement('button');b.type='button';b.className='tool-group-button';b.setAttribute('aria-haspopup','true');b.setAttribute('aria-expanded','false');
 const heading=document.createElement('span');heading.className='tool-group-title';heading.textContent=g.label;
 const selected=document.createElement('span');selected.className='tool-group-current';
 const arrow=document.createElement('span');arrow.className='tool-group-arrow';arrow.textContent='▾';
 b.append(heading,selected,arrow);
 const menu=document.createElement('div');menu.className='tool-flyout';menu.hidden=true;menu.setAttribute('role','group');menu.setAttribute('aria-label',g.label);
 for(const id of g.tools){const name=TOOLS.find(x=>x[0]===id)[1];const item=document.createElement('button');item.type='button';item.dataset.tool=id;item.textContent=name;item.onclick=()=>setTool(id);menu.append(item);toolButtons.set(id,item)}
 b.onclick=()=>{const willOpen=menu.hidden;closeToolMenus();if(willOpen){menu.hidden=false;b.setAttribute('aria-expanded','true');openGroup=g.id}};
 container.append(b,menu);$('tools').append(container);toolGroups.set(g.id,{container,button:b,menu,selected});
}
document.addEventListener('pointerdown',e=>{if(!e.target.closest('#tools'))closeToolMenus()});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeToolMenus()});
setTool('brush');
$('fillActivate')?.addEventListener('click',()=>setTool('fill'));
function gridStep(){return Math.max(10,Math.min(500,Math.round(Number($('gridStep').value)||50)))}
function pos(e){let r=overlay.getBoundingClientRect();const p={x:Math.max(0,Math.min(W,(e.clientX-r.left)*W/r.width)),y:Math.max(0,Math.min(H,(e.clientY-r.top)*H/r.height))};const q=window.CIGO_GUIDES?.snap(p,tool)||p;if(showGrid&&$('gridSnap').checked&&['line','arrow','rect','roundrect','ellipse'].includes(tool)){const step=gridStep();for(const axis of ['x','y'])if(q[axis]===p[axis])q[axis]=Math.max(0,Math.min(axis==='x'?W:H,Math.round(p[axis]/step)*step))}return q}
function rect(a,b){let x=Math.round(Math.min(a.x,b.x)),y=Math.round(Math.min(a.y,b.y));return{x,y,w:Math.round(Math.abs(a.x-b.x)),h:Math.round(Math.abs(a.y-b.y))}}
function clipping(ctx){if(selection){if(selection.points)traceLasso(ctx,selection.points);else{ctx.beginPath();ctx.rect(selection.x,selection.y,selection.w,selection.h)}ctx.clip()}}
function effectivePressure(e){
 if(e?.pointerType==='pen')return Math.max(.12,1-(+$('penPressure').value/100)*(1-Math.max(0,Math.min(1,e.pressure))));
 const amount=+$('mousePressure').value/100;
 if(!amount||!['pencil','charcoal','pastel'].includes(tool)||e?.pointerType!=='mouse')return 1;
 // La velocità è filtrata nel gesto: il mouse non trasmette una pressione reale.
 const speed=gesture?.mouseSpeed??0;
 // Velocità in pixel della tela per millisecondo: risposta ampia e percepibile.
 // Curva morbida tra 0.06 (lento) e 1.05 (veloce), senza salti improvvisi.
 const t=Math.max(0,Math.min(1,(speed-.08)/1.55));
 const eased=t*t*(3-2*t);
 const simulated=1.8-1.65*eased; // lento 1.80, veloce 0.15
 return 1+(simulated-1)*amount;
}
function paintStroke(ctx,a,b,e){
 ctx.save();
 clipping(ctx);
 const options={tool,knifeShape:$('knifeShape')?.value??'flat',knifeAngle:Number($('knifeAngle')?.value??45),knifeLoad:Number($('knifeLoad')?.value??75)/100,markerMode:$('markerMode')?.value??'opaque',markerAngle:Number($('markerAngle')?.value??45),inkMode:$('inkMode')?.value??'technical',inkAngle:Number($('inkAngle')?.value??45),impasto:Number($('oilImpasto')?.value??70)/100,bristles:Number($('oilBristles')?.value??65)/100,water:+$('waterAmount').value/100,color:$('color').value,size:+$('size').value,opacity:gesture?.strokeCanvas?1:+$('opacity').value/100,hardness:+$('hardness').value/100,flow:+$('paintFlow').value/100,grain:+$('paintGrain').value/100,paper:$('paperTexture').value,pastelType:$('pastelType').value,pastelContact:$('pastelContact').value,tiltEffect:+$('penTilt').value/100,tiltX:e?.pointerType==='pen'?e.tiltX||0:0,eraserMode:$('eraserMode').value,tiltY:e?.pointerType==='pen'?e.tiltY||0:0,pressure:effectivePressure(e)};
 // Ogni trasformazione deve RIPETERE il deposito del pigmento: nella 6.3.3
 // veniva applicata la trasformazione ma non il disegno.
 const stamp=(flipX,flipY)=>{
  ctx.save();
  ctx.translate(flipX?W:0,flipY?H:0);
  ctx.scale(flipX?-1:1,flipY?-1:1);
  strokeSegment(ctx,a,b,options);
  ctx.restore();
 };
 stamp(false,false);
 if(mirrorPaint&&['brush','watercolor','oil','knife','ink','pencil','charcoal','pastel','marker','air','eraser'].includes(tool)){
  if(mirrorAxis==='vertical'||mirrorAxis==='both')stamp(true,false);
  if(mirrorAxis==='horizontal'||mirrorAxis==='both')stamp(false,true);
  if(mirrorAxis==='both')stamp(true,true);
  if(mirrorAxis==='radial'){for(let i=1;i<radialSectors;i++){ctx.save();ctx.translate(symCenter.x,symCenter.y);ctx.rotate(2*Math.PI*i/radialSectors);ctx.translate(-symCenter.x,-symCenter.y);strokeSegment(ctx,a,b,options);ctx.restore()}}
 }
 ctx.restore();
}
function pigmentMove(a,b){
 const ctx=current().canvas.getContext('2d',{willReadFrequently:true});
 pigmentStroke(ctx,a,b,{kind:tool,size:+$('size').value,strength:+$('pigmentStrength').value/100,softness:+$('pigmentSoftness').value/100,color:$('color').value,selection,state:gesture?.smudgeState,grainPreserve:+$('smudgeGrain').value/100,pickupAmount:+$('smudgePickup').value/100});
}
function maskedStroke(source){if(!selection?.mask)return source;const m=canvas(),ctx=m.getContext('2d');ctx.drawImage(source,0,0);ctx.globalCompositeOperation='destination-in';ctx.drawImage(selection.mask,selection.x,selection.y);return m}
function supportStroke(source,kind){const strength=+$('supportInteraction').value/100,weight=({pencil:.9,charcoal:1,pastel:.85,watercolor:.55,oil:.35,knife:.18,brush:.45,ink:.25,marker:.2,air:.12})[kind]||0;if(!strength||!weight)return maskedStroke(source);const support=layers.slice(0,active).reverse().find(l=>l.visible&&l.name.startsWith('Supporto — '));if(!support)return maskedStroke(source);const out=canvas(),ctx=out.getContext('2d');ctx.drawImage(maskedStroke(source),0,0);const im=ctx.getImageData(0,0,W,H),p=im.data,s=support.canvas.getContext('2d').getImageData(0,0,W,H).data;let mean=0,n=0;for(let i=0;i<s.length;i+=256){if(s[i+3]){mean+=(s[i]+s[i+1]+s[i+2])/3;n++}}mean=n?mean/n:128;for(let i=0;i<p.length;i+=4){if(!p[i+3]||!s[i+3])continue;const lum=(s[i]+s[i+1]+s[i+2])/3,rough=Math.min(1,Math.max(0,(mean-lum)/22));p[i+3]=Math.round(p[i+3]*(1-rough*strength*weight*.85))}ctx.putImageData(im,0,0);return out}
function previewStroke(){drawOverlay();if(gesture?.strokeCanvas){ov.save();ov.globalAlpha=gesture.kind==='eraser'?.3:gesture.strokeOpacity;ov.drawImage(maskedStroke(gesture.strokeCanvas),0,0);ov.restore()}}
function closePolygon(){if(polygonPoints.length<3){say('Servono almeno tre punti');return}const pts=polygonPoints.slice();const x=Math.floor(Math.min(...pts.map(p=>p.x))),y=Math.floor(Math.min(...pts.map(p=>p.y))),w=Math.ceil(Math.max(...pts.map(p=>p.x)))-x,h=Math.ceil(Math.max(...pts.map(p=>p.y)))-y;polygonPoints=[];polygonHover=null;selection=w>2&&h>2?{x,y,w,h,points:pts}:null;drawOverlay();say(selection?'Lazo poligonale: copia o taglia':'Selezione troppo piccola')}
function traceLasso(ctx,pts,close=true){ctx.beginPath();ctx.moveTo(pts[0].x,pts[0].y);for(const q of pts.slice(1))ctx.lineTo(q.x,q.y);if(close)ctx.closePath()}
function finishGesture(p){if(!gesture)return;const g=gesture;gesture=null;if(g.kind==='lasso'){const pts=[...g.points,p];let x=W,y=H,X=0,Y=0;for(const q of pts){x=Math.min(x,q.x);y=Math.min(y,q.y);X=Math.max(X,q.x);Y=Math.max(Y,q.y)}x=Math.floor(x);y=Math.floor(y);const w=Math.ceil(X)-x,h=Math.ceil(Y)-y;selection=pts.length>3&&w>2&&h>2?{x,y,w,h,points:pts}:null;drawOverlay();say(selection?'Lazo selezionato: copia o taglia':'Selezione rimossa')}else if(g.kind==='select'){let r=rect(g.start,p);selection=r.w>2&&r.h>2?r:null;drawOverlay();say(selection?'Area selezionata':'Selezione rimossa')}else if(['line','arrow','rect','roundrect','ellipse'].includes(g.kind)){if(Math.hypot(p.x-g.start.x,p.y-g.start.y)>1){const old=tool;tool=g.kind;drawShape(current().canvas.getContext('2d'),g.start,p);tool=old;drawOverlay();commit('Forma disegnata')}else drawOverlay()}else if(g.strokeCanvas){const ctx=current().canvas.getContext('2d');ctx.save();const overlayMode=g.kind==='pastel'?(g.pastelOverlay||'normal'):'normal';ctx.globalAlpha=g.strokeOpacity*(overlayMode==='glaze'?.42:overlayMode==='mix'?.68:1);ctx.globalCompositeOperation=g.kind==='eraser'?'destination-out':overlayMode==='mix'?'multiply':'source-over';ctx.drawImage(g.kind==='eraser'?maskedStroke(g.strokeCanvas):supportStroke(g.strokeCanvas,g.kind),0,0);ctx.restore();drawOverlay();commit('Tratto disegnato')}else if(['smudge','mixer'].includes(g.kind)){drawOverlay();commit(g.kind==='smudge'?'Sfumatura pigmento':'Colori miscelati')}else if(g.kind==='move'){commit('Livello spostato')}else drawOverlay()}

function constrainedEnd(a,b,kind,shift){
 if(!shift)return b;
 let dx=b.x-a.x,dy=b.y-a.y;
 if(kind==='line'||kind==='arrow'){
  let length=Math.hypot(dx,dy),angle=Math.round(Math.atan2(dy,dx)/(Math.PI/4))*(Math.PI/4);
  return {x:a.x+Math.cos(angle)*length,y:a.y+Math.sin(angle)*length};
 }
 let d=Math.max(Math.abs(dx),Math.abs(dy));
 return {x:a.x+Math.sign(dx||1)*d,y:a.y+Math.sign(dy||1)*d};
}
function drawShape(ctx,a,b,kind=tool){
 ctx.save();clipping(ctx);ctx.globalAlpha=+$('opacity').value/100;
 ctx.strokeStyle=$('color').value;ctx.fillStyle=$('color').value;
 ctx.lineWidth=+$('size').value;ctx.lineCap='round';ctx.lineJoin='round';
 const r=rect(a,b);ctx.beginPath();
 if(kind==='line'||kind==='arrow'){
  ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();
  if(kind==='arrow'){
   const angle=Math.atan2(b.y-a.y,b.x-a.x),head=Math.max(12,Math.min(65,ctx.lineWidth*3));
   ctx.beginPath();ctx.moveTo(b.x,b.y);
   ctx.lineTo(b.x-head*Math.cos(angle-Math.PI/6),b.y-head*Math.sin(angle-Math.PI/6));
   ctx.moveTo(b.x,b.y);
   ctx.lineTo(b.x-head*Math.cos(angle+Math.PI/6),b.y-head*Math.sin(angle+Math.PI/6));ctx.stroke();
  }
 }else{
  if(kind==='rect')ctx.rect(r.x,r.y,r.w,r.h);
  if(kind==='roundrect')ctx.roundRect(r.x,r.y,r.w,r.h,Math.min(24,r.w/4,r.h/4));
  if(kind==='ellipse')ctx.ellipse(r.x+r.w/2,r.y+r.h/2,Math.max(.01,r.w/2),Math.max(.01,r.h/2),0,0,Math.PI*2);
  if($('fillShape').checked)ctx.fill();else ctx.stroke();
 }
 ctx.restore();
}
function floodFill(c,x,y,color){x=Math.floor(x);y=Math.floor(y);if(x<0||y<0||x>=W||y>=H)return false;const tolerance=Math.max(0,Math.min(255,Number($('fillTolerance')?.value??8)));let ctx=c.getContext('2d'),im=ctx.getImageData(0,0,W,H),d=im.data,source=$('fillReference')?.checked?flatten().getContext('2d').getImageData(0,0,W,H).data:d,idx=(y*W+x)*4,old=[...source.slice(idx,idx+4)],newc=[parseInt(color.slice(1,3),16),parseInt(color.slice(3,5),16),parseInt(color.slice(5,7),16),255];if(source===d&&old.every((v,i)=>v===newc[i]))return false;let stack=[Math.floor(y)*W+Math.floor(x)],seen=new Uint8Array(W*H),count=0;while(stack.length){let p=stack.pop();if(seen[p])continue;seen[p]=1;let px=p%W,py=(p/W)|0;if(selection&&(px<selection.x||py<selection.y||px>=selection.x+selection.w||py>=selection.y+selection.h))continue;let j=p*4;if(Math.abs(source[j]-old[0])>tolerance||Math.abs(source[j+1]-old[1])>tolerance||Math.abs(source[j+2]-old[2])>tolerance||Math.abs(source[j+3]-old[3])>tolerance)continue;d.set(newc,j);count++;if(px>0)stack.push(p-1);if(px<W-1)stack.push(p+1);if(py>0)stack.push(p-W);if(py<H-1)stack.push(p+W)}if(count)ctx.putImageData(im,0,0);return count>0}
function validTextData(d){return !!d&&typeof d==='object'&&typeof d.text==='string'&&d.text.length<=4000&&Number.isFinite(d.x)&&Number.isFinite(d.y)&&Number.isFinite(d.size)&&d.size>=8&&d.size<=240&&['left','center','right'].includes(d.align)&&['Arial','Verdana','Georgia','Times New Roman','Trebuchet MS','Courier New','Comic Sans MS','Tahoma'].includes(d.family)&&/^#[0-9a-fA-F]{6}$/.test(d.color)}
function textSettings(){return {family:$('fontFamily').value,size:Math.max(8,Math.min(240,Number($('fontSize').value)||48)),bold:$('textBold').checked,italic:$('textItalic').checked,underline:$('textUnderline').checked,align:$('textAlign').value,lineHeight:Math.max(.8,Math.min(2.2,Number($('textLineHeight').value)/100)),color:$('color').value,opacity:Number($('opacity').value)/100}}
function drawTextLayer(l){if(!l.textData)return;const d=l.textData,ctx=l.canvas.getContext('2d');ctx.clearRect(0,0,W,H);ctx.save();ctx.globalAlpha=d.opacity??1;ctx.fillStyle=d.color;ctx.strokeStyle=d.color;ctx.font=`${d.italic?'italic ':''}${d.bold?'bold ':''}${d.size}px "${d.family}"`;ctx.textAlign=d.align;ctx.textBaseline='top';const lines=d.text.split('\n'),lh=d.size*(d.lineHeight||1.25);lines.forEach((line,i)=>{const y=d.y+i*lh;ctx.fillText(line,d.x,y);if(d.underline){const width=ctx.measureText(line).width;let x=d.x;if(d.align==='center')x-=width/2;if(d.align==='right')x-=width;ctx.lineWidth=Math.max(1,d.size/20);ctx.beginPath();ctx.moveTo(x,y+d.size*1.04);ctx.lineTo(x+width,y+d.size*1.04);ctx.stroke()}});ctx.restore()}
function setTextControls(d){$('fontFamily').value=d.family;$('fontSize').value=d.size;$('textBold').checked=!!d.bold;$('textItalic').checked=!!d.italic;$('textUnderline').checked=!!d.underline;$('textAlign').value=d.align;$('textLineHeight').value=Math.round((d.lineHeight||1.25)*100);$('textLineHeightLabel').textContent=$('textLineHeight').value+'%';$('color').value=d.color}
function editText(){const l=current();if(l.locked){say('Sblocca il livello per modificare il testo');return}if(!l.textData){say('Seleziona un livello di testo creato con la versione 5.8');return}setTextControls(l.textData);const text=prompt('Modifica il testo (Invio per confermare)',l.textData.text);if(text===null)return;if(!text.trim()){say('Testo vuoto: modifica annullata');return}l.textData={...l.textData,...textSettings(),text:text.slice(0,4000)};drawTextLayer(l);commit('Testo modificato')}
// Riconoscimento del testo visibile sotto il puntatore, dal livello superiore a quello inferiore.
function textLayerAt(p){
 for(let i=layers.length-1;i>=0;i--){const l=layers[i];if(!l.visible||!l.textData)continue;
  const x=Math.max(0,Math.min(W-1,Math.floor(p.x))),y=Math.max(0,Math.min(H-1,Math.floor(p.y)));
  const d=l.canvas.getContext('2d',{willReadFrequently:true}).getImageData(x,y,1,1).data;
  if(d[3]>8)return i;
  // Consente di selezionare anche negli spazi interni delle lettere.
  const t=l.textData,ctx=l.canvas.getContext('2d');ctx.save();ctx.font=`${t.italic?'italic ':''}${t.bold?'bold ':''}${t.size}px "${t.family}"`;
  const lines=t.text.split('\n'),width=Math.max(0,...lines.map(v=>ctx.measureText(v).width));ctx.restore();
  let left=t.x;if(t.align==='center')left-=width/2;if(t.align==='right')left-=width;
  if(p.x>=left&&p.x<=left+width&&p.y>=t.y&&p.y<=t.y+lines.length*t.size*(t.lineHeight||1.25))return i;
 }
 return -1;
}
function editTextInline(){const l=current();if(!l.textData||l.locked){say('Seleziona un livello di testo sbloccato');return}
 setTextControls(l.textData);const d=l.textData;
 const area=document.createElement('textarea');area.className='canvas-text-editor';area.value=d.text;
 area.setAttribute('aria-label','Modifica testo direttamente sulla tela');
 const r=overlay.getBoundingClientRect(),sx=r.width/W,sy=r.height/H;
 area.style.left=(d.x*sx)+'px';area.style.top=(d.y*sy)+'px';
 area.style.font=`${d.italic?'italic ':''}${d.bold?'bold ':''}${Math.max(12,d.size*sy)}px "${d.family}"`;
 area.style.color=d.color;area.style.textAlign=d.align;
 area.style.lineHeight=String(d.lineHeight||1.25);
 area.style.width=Math.max(170,Math.min(r.width-d.x*sx-8,420))+'px';
 area.style.height=Math.max(70,d.text.split('\n').length*d.size*sy*(d.lineHeight||1.25)+22)+'px';
 const actions=document.createElement('div');actions.className='canvas-text-actions';
 actions.style.left=area.style.left;actions.style.top=(d.y*sy+parseFloat(area.style.height)+5)+'px';
 const ok=document.createElement('button');ok.textContent='✓ Applica';ok.type='button';
 const cancel=document.createElement('button');cancel.textContent='✕ Annulla';cancel.type='button';actions.append(ok,cancel);
 stage.append(area,actions);area.focus();area.select();
 const close=()=>{area.remove();actions.remove()};
 ok.onclick=()=>{if(!area.value.trim()){say('Il testo non può essere vuoto');return}l.textData={...l.textData,...textSettings(),text:area.value.slice(0,4000)};drawTextLayer(l);close();commit('Testo modificato sulla tela')};
 cancel.onclick=close;area.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();close()}if((e.ctrlKey||e.metaKey)&&e.key==='Enter'){e.preventDefault();ok.click()}});
}
overlay.addEventListener('dblclick',e=>{if(tool!=='text')return;const i=textLayerAt(pos(e));if(i<0)return;active=i;layersUI();editTextInline()});
$('editText').onclick=()=>current().textData?editTextInline():editText();
$('textLineHeight').oninput=e=>$('textLineHeightLabel').textContent=e.target.value+'%';
$('mousePressure').addEventListener('input',e=>$('mousePressureLabel').textContent=e.target.value+'%');
// Profili rapidi: non alterano il motore, impostano il controllo già collaudato.
const pressureButtons=[...document.querySelectorAll('[data-mouse-pressure]')];
function updateMousePressurePreset(){
 const value=Number($('mousePressure').value);
 for(const b of pressureButtons){const selected=Number(b.dataset.mousePressure)===value;b.setAttribute('aria-pressed',String(selected));b.classList.toggle('selected',selected)}
}
for(const b of pressureButtons)b.addEventListener('click',()=>{
 $('mousePressure').value=b.dataset.mousePressure;
 $('mousePressure').dispatchEvent(new Event('input',{bubbles:true}));
});
$('mousePressure').addEventListener('input',updateMousePressurePreset);
updateMousePressurePreset();
function pointerDown(e){if(tool==='polygonLasso'&&!movingSymCenter){if(e.button!==0)return;const p=pos(e);if(polygonPoints.length>=3&&(e.detail>=2||Math.hypot(p.x-polygonPoints[0].x,p.y-polygonPoints[0].y)<10/zoom)){closePolygon();return}if(!polygonPoints.length)selection=null;polygonPoints.push(p);polygonHover=p;drawOverlay();say('Lazo poligonale: aggiungi punti; Invio o clic sul primo punto per chiudere');return}if(movingSymCenter){if(e.button!==0&&e.pointerType==='mouse')return;overlay.setPointerCapture(e.pointerId);let q=pos(e);symCenter={x:Math.max(0,Math.min(W,q.x)),y:Math.max(0,Math.min(H,q.y))};gesture={kind:'sym-center',pointerId:e.pointerId};drawOverlay();return}if(e.button!==0&&e.pointerType==='mouse')return;let p=pos(e);if(tool==='wand'){magicSelect(p);return}if(tool==='pick'){const src=flatten(),ctx=src.getContext('2d'),x=Math.max(0,Math.min(W-1,p.x|0)),y=Math.max(0,Math.min(H-1,p.y|0)),r=(+$('pickArea').value-1)/2,x0=Math.max(0,x-r),y0=Math.max(0,y-r),d=ctx.getImageData(x0,y0,Math.min(W,x+r+1)-x0,Math.min(H,y+r+1)-y0).data,s=[0,0,0];let n=0;for(let i=0;i<d.length;i+=4){const a=d[i+3]/255;n+=a;for(let k=0;k<3;k++)s[k]+=d[i+k]*a}if(!n){say('Area trasparente');return}const hex='#'+s.map(v=>Math.round(v/n).toString(16).padStart(2,'0')).join('');$('color').value=hex;$('color').dispatchEvent(new Event('input',{bubbles:true}));const preview=$('pickPreview'),pc=preview.getContext('2d');pc.clearRect(0,0,110,110);pc.imageSmoothingEnabled=false;pc.drawImage(src,x-5,y-5,11,11,0,0,110,110);pc.strokeStyle='#fff';pc.strokeRect(50,50,10,10);$('pickCode').textContent=hex.toUpperCase()+' · RGB '+s.map(v=>Math.round(v/n)).join(', ');say('Colore prelevato');return}if(tool==='text'){const hit=textLayerAt(p);if(hit>=0){active=hit;layersUI();setTextControls(current().textData);say('Testo selezionato: doppio clic per modificarlo');return}if(current().locked){say('Livello bloccato');return}const t=prompt('Scrivi il testo (puoi modificarlo in seguito)');if(t&&t.trim()){const l=layer('Testo: '+t.trim().slice(0,25));l.textData={...textSettings(),text:t.slice(0,4000),x:p.x,y:p.y};drawTextLayer(l);layers.splice(active+1,0,l);active++;commit('Livello di testo aggiunto')}return}if(tool==='fill'){if(current().locked){say('Livello bloccato');return}try{if(floodFill(current().canvas,p.x,p.y,$('color').value))commit('Riempimento')}catch(err){alert('Riempimento non disponibile: '+err.message)}return}if(tool!=='hand'&&tool!=='select'&&tool!=='lasso'&&current().locked){say('Sblocca il livello per modificarlo');return}overlay.setPointerCapture(e.pointerId);gesture={kind:tool,pointerId:e.pointerId,strokeCanvas:null,strokeOpacity:1,pastelOverlay:$('pastelOverlay').value,start:p,prev:p,originX:work.scrollLeft,originY:work.scrollTop,clientX:e.clientX,clientY:e.clientY,base:null,moved:false,smudgeState:{pickup:null},mouseSpeed:0,mouseLastTime:e.timeStamp};if(tool==='lasso'){selection=null;gesture.points=[p];drawOverlay()}if(['smudge','mixer'].includes(tool)){pigmentMove(p,p)}if(tool==='move'){gesture.base=canvas();gesture.base.getContext('2d').drawImage(current().canvas,0,0)}if(['brush','watercolor','oil','knife','ink','pencil','charcoal','pastel','marker','air','eraser'].includes(tool)){gesture.strokeCanvas=canvas();gesture.strokeOpacity=tool==='eraser'&&$('eraserMode').value==='normal'?1:+$('opacity').value/100;if(tool==='marker'){const m=$('markerMode')?.value;gesture.strokeOpacity*=m==='highlight'?.28:m==='alcohol'?.55:1;}paintStroke(gesture.strokeCanvas.getContext('2d'),p,p,e);previewStroke()}}
function pointerMove(e){if(tool==='polygonLasso'&&polygonPoints.length&&!floating){polygonHover=pos(e);drawOverlay();return}if(!gesture||e.pointerId!==gesture.pointerId)return;let p=pos(e),g=gesture;g.moved=true;
 if(e.pointerType==='mouse'&&['pencil','charcoal','pastel'].includes(tool)){
  const dt=Math.max(1,Math.min(100,e.timeStamp-(g.mouseLastTime??e.timeStamp)));
  const instantaneous=Math.min(5,Math.hypot(p.x-g.prev.x,p.y-g.prev.y)/dt);
  g.mouseSpeed=(g.mouseSpeed??0)*.48+instantaneous*.52;
  g.mouseLastTime=e.timeStamp;
 }
 if(g.kind==='sym-center'){symCenter={x:Math.max(0,Math.min(W,p.x)),y:Math.max(0,Math.min(H,p.y))};drawOverlay();return}if(tool==='hand'){work.scrollLeft=g.originX-(e.clientX-g.clientX);work.scrollTop=g.originY-(e.clientY-g.clientY)}else if(['brush','watercolor','oil','knife','ink','pencil','charcoal','pastel','marker','air','eraser'].includes(tool)){
 const strength=+ $('strokeStabilizer').value/100;
 // Smussa solo gli eventi intermedi. Il punto finale viene raggiunto al rilascio.
 const target=strength?{x:g.prev.x+(p.x-g.prev.x)*(1-strength*.82),y:g.prev.y+(p.y-g.prev.y)*(1-strength*.82)}:p;
 paintStroke(g.strokeCanvas.getContext('2d'),g.prev,target,e);
 p=target;previewStroke()
}else if(['smudge','mixer'].includes(tool)){pigmentMove(g.prev,p)}else if(tool==='lasso'){g.points.push(p);drawOverlay();traceLasso(ov,g.points,false);ov.save();ov.strokeStyle='#1685d5';ov.lineWidth=2;ov.stroke();ov.restore()}else if(tool==='select'){drawOverlay(rect(g.start,p))}else if(tool==='move'){let ctx=current().canvas.getContext('2d');ctx.clearRect(0,0,W,H);ctx.drawImage(g.base,p.x-g.start.x,p.y-g.start.y);if(current().textData){current().textData.x+=p.x-g.prev.x;current().textData.y+=p.y-g.prev.y}}else if(['line','arrow','rect','roundrect','ellipse'].includes(tool)){drawOverlay();ov.save();drawShape(ov,g.start,constrainedEnd(g.start,p,tool,e.shiftKey),tool);ov.restore()}g.prev=['line','arrow','rect','roundrect','ellipse'].includes(tool)?constrainedEnd(g.start,p,tool,e.shiftKey):p}
function pointerUp(e){if(!gesture||e.pointerId!==gesture.pointerId)return;const id=gesture.pointerId;if(gesture.kind==='sym-center'){gesture=null;try{if(overlay.hasPointerCapture(id))overlay.releasePointerCapture(id)}catch{}drawOverlay();say('Centro di simmetria posizionato');return}
 if(['brush','watercolor','oil','knife','ink','pencil','charcoal','pastel','marker','air','eraser'].includes(gesture.kind)&&gesture.strokeCanvas){
  const end=pos(e);if(Math.hypot(end.x-gesture.prev.x,end.y-gesture.prev.y)>0.1){paintStroke(gesture.strokeCanvas.getContext('2d'),gesture.prev,end,e);previewStroke()}
 }
 finishGesture(constrainedEnd(gesture.start,pos(e),gesture.kind,e.shiftKey));try{if(overlay.hasPointerCapture(id))overlay.releasePointerCapture(id)}catch{}}
overlay.addEventListener('pointerdown',pointerDown);overlay.addEventListener('pointermove',pointerMove);overlay.addEventListener('pointerup',pointerUp);overlay.addEventListener('pointercancel',pointerUp);window.addEventListener('pointerup',pointerUp);window.addEventListener('blur',()=>{if(gesture)finishGesture(gesture.prev)});
function addLayer(name='Nuovo livello'){layers.splice(active+1,0,layer(name));active++;commit('Livello aggiunto')}
function magicSelect(p){const data=current().canvas.getContext('2d').getImageData(0,0,W,H).data,n=W*H,s=Math.min(H-1,Math.floor(p.y))*W+Math.min(W-1,Math.floor(p.x)),t=+$('wandTolerance').value,base=s*4,mask=new Uint8Array(n);let x=W,y=H,X=-1,Y=-1,count=0;function match(i){const j=i*4;return Math.abs(data[j]-data[base])<=t&&Math.abs(data[j+1]-data[base+1])<=t&&Math.abs(data[j+2]-data[base+2])<=t&&Math.abs(data[j+3]-data[base+3])<=t}function mark(i){mask[i]=1;const a=i%W,b=Math.floor(i/W);x=Math.min(x,a);y=Math.min(y,b);X=Math.max(X,a);Y=Math.max(Y,b);count++}if($('wandContiguous').checked){const q=new Int32Array(n);let head=0,tail=0;mark(s);q[tail++]=s;while(head<tail){const i=q[head++],a=i%W;for(const j of [a>0?i-1:-1,a<W-1?i+1:-1,i-W,i+W])if(j>=0&&j<n&&!mask[j]&&match(j)){mark(j);q[tail++]=j}}}else for(let i=0;i<n;i++)if(match(i))mark(i);const w=X-x+1,h=Y-y+1,m=canvas(w,h),ctx=m.getContext('2d'),im=ctx.createImageData(w,h),edge=canvas(w,h),ec=edge.getContext('2d'),ei=ec.createImageData(w,h);for(let b=0;b<h;b++)for(let a=0;a<w;a++){const i=(y+b)*W+x+a,j=(b*w+a)*4;if(!mask[i])continue;im.data[j+3]=255;if(a===0||b===0||a===w-1||b===h-1||!mask[i-1]||!mask[i+1]||!mask[i-W]||!mask[i+W]){ei.data[j]=ei.data[j+1]=ei.data[j+2]=(a+b)%8<4?255:0;ei.data[j+3]=255}}ctx.putImageData(im,0,0);ec.putImageData(ei,0,0);selection={x,y,w,h,mask:m,edge};drawOverlay();say('Bacchetta magica: '+count+' pixel selezionati')}
function selectionCopy(cut){if(floating)return;if(!selection){say('Seleziona prima un’area');return}if(cut&&current().locked){say('Livello bloccato');return}const r={...selection},copy=canvas(r.w,r.h);const cc=copy.getContext('2d');if(r.points){traceLasso(cc,r.points.map(p=>({x:p.x-r.x,y:p.y-r.y})));cc.clip()}cc.drawImage(current().canvas,r.x,r.y,r.w,r.h,0,0,r.w,r.h);if(r.mask){cc.globalCompositeOperation='destination-in';cc.drawImage(r.mask,0,0);cc.globalCompositeOperation='source-over'}clipboard=copy;if(cut)startFloat(copy,r,{layer:current(),rect:r});else say('Selezione copiata — usa Incolla')}
function startFloat(image,p,cut=null){if(floating)return;floating={image,x:p.x,y:p.y,w:image.width,h:image.height,angle:0,cut,target:current(),previous:selection};selection=null;$('floatBar').hidden=false;$('floatScale').value=100;$('floatAngle').value=0;overlay.style.cursor='move';drawOverlay();say('Trascina la selezione; Invio conferma, Esc annulla')}
function paste(){if(!clipboard){say('Niente da incollare');return}startFloat(clipboard,selection||{x:Math.round((W-clipboard.width)/2),y:Math.round((H-clipboard.height)/2)})}
function finishFloat(apply,merge=false){const f=floating;if(!f)return;if(apply&&merge&&f.target.locked){say('Livello bloccato: usa Nuovo livello');return}if(apply){if(f.cut){const r=f.cut.rect;const sc=f.cut.layer.canvas.getContext('2d');sc.save();if(r.points){traceLasso(sc,r.points);sc.clip()}if(r.mask){sc.globalCompositeOperation='destination-out';sc.drawImage(r.mask,r.x,r.y)}else sc.clearRect(r.x,r.y,r.w,r.h);sc.restore();f.cut.layer.textData=null}const dest=merge?f.target:layer('Selezione fluttuante');const ctx=dest.canvas.getContext('2d');ctx.save();ctx.translate(f.x+f.w/2,f.y+f.h/2);ctx.rotate(f.angle);ctx.drawImage(f.image,-f.w/2,-f.h/2,f.w,f.h);ctx.restore();dest.textData=null;if(!merge){layers.splice(active+1,0,dest);active++}}floating=null;floatDrag=null;$('floatBar').hidden=true;selection=apply?null:f.previous;overlay.style.cursor='crosshair';if(apply)commit('Selezione confermata');else{drawOverlay();say('Selezione fluttuante annullata')}}
$('floatConfirm').onclick=()=>finishFloat(true);$('floatMerge').onclick=()=>finishFloat(true,true);$('floatCancel').onclick=()=>finishFloat(false);
$('floatScale').oninput=e=>{if(!floating)return;const f=floating,s=+e.target.value/100,cx=f.x+f.w/2,cy=f.y+f.h/2;f.w=f.image.width*s;f.h=f.image.height*s;f.x=cx-f.w/2;f.y=cy-f.h/2;drawOverlay()};
$('floatAngle').oninput=e=>{if(floating){floating.angle=+e.target.value*Math.PI/180;drawOverlay()}};
overlay.addEventListener('pointerdown',e=>{if(!floating)return;e.stopImmediatePropagation();if(e.button!==0)return;const p=pos(e);const f=floating,cx=f.x+f.w/2,cy=f.y+f.h/2,dx=p.x-cx,dy=p.y-cy,co=Math.cos(f.angle),si=Math.sin(f.angle),lx=dx*co+dy*si,ly=-dx*si+dy*co,t=12/zoom;let kind='move';if(Math.hypot(lx,ly+f.h/2+24/zoom)<t)kind='rotate';else if(Math.abs(Math.abs(lx)-f.w/2)<t&&Math.abs(Math.abs(ly)-f.h/2)<t)kind='scale';else if(Math.abs(lx)>f.w/2||Math.abs(ly)>f.h/2)return;floatDrag={id:e.pointerId,kind,x:p.x-f.x,y:p.y-f.y,cx,cy,dist:Math.max(1,Math.hypot(dx,dy)),w:f.w,h:f.h,angle:f.angle,startAngle:Math.atan2(dy,dx)};overlay.setPointerCapture(e.pointerId)},true);
overlay.addEventListener('pointermove',e=>{if(!floating)return;e.stopImmediatePropagation();if(floatDrag?.id===e.pointerId){const p=pos(e);const f=floating,d=floatDrag;if(d.kind==='rotate'){f.angle=d.angle+Math.atan2(p.y-d.cy,p.x-d.cx)-d.startAngle;f.angle=Math.atan2(Math.sin(f.angle),Math.cos(f.angle));$('floatAngle').value=Math.round(f.angle*180/Math.PI)}else if(d.kind==='scale'){const s=Math.max(.1,Math.min(2,d.w/f.image.width*Math.hypot(p.x-d.cx,p.y-d.cy)/d.dist));f.w=f.image.width*s;f.h=f.image.height*s;f.x=d.cx-f.w/2;f.y=d.cy-f.h/2;$('floatScale').value=Math.round(s*100)}else{f.x=p.x-d.x;f.y=p.y-d.y}drawOverlay()}},true);
for(const type of ['pointerup','pointercancel'])overlay.addEventListener(type,e=>{if(!floating)return;e.stopImmediatePropagation();floatDrag=null;if(overlay.hasPointerCapture(e.pointerId))overlay.releasePointerCapture(e.pointerId)},true);
document.addEventListener('click',e=>{if(floating&&!e.target.closest('#floatBar')&&e.target!==overlay){e.preventDefault();e.stopImmediatePropagation();say('Conferma o annulla prima la selezione fluttuante')}},true);
document.addEventListener('keydown',e=>{if(!floating&&polygonPoints.length&&!e.target.matches('input,textarea,select')&&!document.querySelector('dialog[open]')){if(['Enter','Escape','Backspace'].includes(e.key)){e.preventDefault();e.stopImmediatePropagation();if(e.key==='Enter')closePolygon();else if(e.key==='Escape'){polygonPoints=[];polygonHover=null;drawOverlay();say('Lazo annullato')}else{polygonPoints.pop();drawOverlay()}return}}if(floating){if(e.target.closest('#floatBar')&&e.key!=='Escape'&&e.key!=='Enter')return;e.stopImmediatePropagation();e.preventDefault();if(e.key==='Escape')finishFloat(false);if(e.key==='Enter')finishFloat(true);return}if(e.target.matches('input,textarea,select,[contenteditable=true]')||document.querySelector('dialog[open]'))return;if(e.ctrlKey||e.metaKey){const k=e.key.toLowerCase();if(['c','x','v'].includes(k)){e.preventDefault();e.stopImmediatePropagation();if(k==='v')paste();else selectionCopy(k==='x')}}},true);
// Trasformazioni raster non distruttive per gli altri livelli: operano solo sul livello attivo.
function transformSelection(kind){if(selection?.points||selection?.mask){say('Per il lazo usa Copia/Incolla o Taglia e la selezione fluttuante');return}
 if(!selection){say('Prima seleziona un’area rettangolare');return}
 if(current().locked){say('Sblocca il livello prima di trasformare');return}
 const r={x:Math.max(0,Math.floor(selection.x)),y:Math.max(0,Math.floor(selection.y)),w:Math.floor(selection.w),h:Math.floor(selection.h)};
 r.w=Math.min(r.w,W-r.x);r.h=Math.min(r.h,H-r.y);
 if(r.w<1||r.h<1)return;
 const source=canvas(r.w,r.h),sc=source.getContext('2d');
 sc.drawImage(current().canvas,r.x,r.y,r.w,r.h,0,0,r.w,r.h);
 if(kind==='extract'){
  const cut=canvas(W,H);cut.getContext('2d').drawImage(source,r.x,r.y);
  current().canvas.getContext('2d').clearRect(r.x,r.y,r.w,r.h);
  layers.splice(active+1,0,layer('Ritaglio trasformabile',cut));active++;
  commit('Selezione estratta in un livello');return;
 }
 let tw=r.w,th=r.h;
 if(kind==='left'||kind==='right'){tw=r.h;th=r.w}
 if(kind==='small'){tw=Math.max(1,Math.round(r.w*.5));th=Math.max(1,Math.round(r.h*.5))}
 if(kind==='large'){tw=Math.max(1,Math.round(r.w*1.5));th=Math.max(1,Math.round(r.h*1.5))}
 const transformed=canvas(tw,th),tc=transformed.getContext('2d');
 if(kind==='left'){tc.translate(0,th);tc.rotate(-Math.PI/2);tc.drawImage(source,0,0)}
 else if(kind==='right'){tc.translate(tw,0);tc.rotate(Math.PI/2);tc.drawImage(source,0,0)}
 else if(kind==='flipH'){tc.translate(tw,0);tc.scale(-1,1);tc.drawImage(source,0,0)}
 else if(kind==='flipV'){tc.translate(0,th);tc.scale(1,-1);tc.drawImage(source,0,0)}
 else tc.drawImage(source,0,0,tw,th);
 const x=Math.round(r.x+r.w/2-tw/2),y=Math.round(r.y+r.h/2-th/2);
 const ctx=current().canvas.getContext('2d');ctx.clearRect(r.x,r.y,r.w,r.h);ctx.drawImage(transformed,x,y);
 selection={x:Math.max(0,x),y:Math.max(0,y),w:Math.min(tw,W-Math.max(0,x)),h:Math.min(th,H-Math.max(0,y))};
 if(selection.w<=0||selection.h<=0)selection=null;
 commit('Trasformazione: '+kind);
}
let filterOriginal=null,filterResults=[];
function filterLayer(){const src=current();if(src.locked){say('Livello bloccato');return}const filters={grayscale:'grayscale(1)',sepia:'sepia(1)',invert:'invert(1)',brightness:'brightness(1.2)',contrast:'contrast(1.25)',saturate:'saturate(1.4)',blur:'blur(3px)'},out=canvas(),ctx=out.getContext('2d'),filtered=canvas(),fc=filtered.getContext('2d');ctx.drawImage(src.canvas,0,0);fc.filter=filters[$('filter').value];fc.drawImage(src.canvas,0,0);if(selection){const mask=selectionMask();fc.filter='none';fc.globalCompositeOperation='destination-in';fc.drawImage(mask,0,0);ctx.globalCompositeOperation='destination-out';ctx.drawImage(mask,0,0);ctx.globalCompositeOperation='source-over';ctx.drawImage(filtered,0,0)}else{ctx.clearRect(0,0,W,H);ctx.drawImage(filtered,0,0)}if(!filterResults.includes(src)||!layers.includes(filterOriginal)){filterOriginal=src;filterResults=[]}const l=layer('Filtro — '+$('filter').selectedOptions[0].textContent,out);l.opacity=src.opacity;l.blend=src.blend;src.visible=false;layers.splice(active+1,0,l);active++;filterResults.push(l);commit('Filtro applicato su nuovo livello')}
function returnFilterOriginal(){if(!filterOriginal||!layers.includes(filterOriginal)){say('Nessun originale disponibile in questa sessione: usa i livelli o Annulla');return}for(const l of filterResults)if(layers.includes(l))l.visible=false;filterOriginal.visible=true;active=layers.indexOf(filterOriginal);commit('Originale ripristinato')}
function modeChange(){let school=$('mode').value==='school';$('app').classList.toggle('school',school);$('schoolHint').classList.toggle('hide',!school);document.querySelectorAll('[data-tool]').forEach(b=>b.classList.toggle('advanced',school&&!['brush','pencil','charcoal','pastel','marker','eraser','line','rect','ellipse','fill','pick','text'].includes(b.dataset.tool)));if(school&&!['brush','pencil','charcoal','pastel','marker','eraser','line','rect','ellipse','fill','pick','text'].includes(tool))setTool('brush');closeToolMenus()}
function resizeDoc(){let w=+$('width').value,h=+$('height').value;if(!Number.isInteger(w)||!Number.isInteger(h)||w<64||h<64||w>4096||h>4096){alert('Dimensioni consentite: 64–4096 pixel');return}if(w===W&&h===H)return;if(!confirm('Ridimensionare la tela? I pixel fuori dai nuovi margini verranno tagliati.'))return;layers=layers.map(l=>{let c=canvas(w,h);c.getContext('2d').drawImage(l.canvas,0,0);return{...l,canvas:c}});W=w;H=h;symCenter={x:W/2,y:H/2};selection=null;setupStage();commit('Tela ridimensionata')}
function fit(){let avail=Math.max(180,work.clientWidth-70);zoom=Math.max(.1,Math.min(2,avail/W,(work.clientHeight-70)/H));setupStage();render()}
$('new').onclick=()=>{if(!dirty||confirm('Creare un nuovo documento? Salva prima il lavoro corrente.'))newDoc()};$('save').onclick=saveProject;$('open').onclick=()=>$('fileProject').click();$('fileProject').onchange=e=>loadProject(e.target.files[0]);$('png').onclick=()=>exportImage('image/png');$('jpg').onclick=()=>exportImage('image/jpeg');$('undo').onclick=()=>undoRedo(-1);$('redo').onclick=()=>undoRedo(1);$('import').onclick=()=>$('fileImage').click();$('fileImage').onchange=async e=>{let f=e.target.files[0];if(!f)return;try{if(f.size>25*1024*1024)throw Error('Immagine troppo grande');let u=URL.createObjectURL(f),im=new Image();try{await new Promise((resolve,reject)=>{im.onload=resolve;im.onerror=()=>reject(Error('Immagine non valida'));im.src=u});let c=canvas(),ctx=c.getContext('2d'),scale=Math.min(1,W/im.width,H/im.height);ctx.drawImage(im,0,0,im.width*scale,im.height*scale);layers.splice(active+1,0,layer(f.name.slice(0,80),c));active++;commit('Immagine importata')}finally{URL.revokeObjectURL(u)}}catch(err){alert(err.message)}e.target.value=''};
$('addLayer').onclick=()=>addLayer();$('duplicate').onclick=()=>{let l=current(),c=canvas();c.getContext('2d').drawImage(l.canvas,0,0);layers.splice(active+1,0,{...l,id:++uid,name:l.name+' copia',canvas:c,locked:false});active++;commit('Livello duplicato')};$('deleteLayer').onclick=()=>{if(layers.length===1){say('Deve restare almeno un livello');return}if(!confirm('Eliminare il livello selezionato?'))return;layers.splice(active,1);active=Math.min(active,layers.length-1);commit('Livello eliminato')};$('up').onclick=()=>{if(active>=layers.length-1)return;[layers[active],layers[active+1]]=[layers[active+1],layers[active]];active++;commit('Livello spostato')};$('down').onclick=()=>{if(active<=0)return;[layers[active],layers[active-1]]=[layers[active-1],layers[active]];active--;commit('Livello spostato')};
$('gridStep').addEventListener('input',()=>drawOverlay());$('gridStep').addEventListener('change',()=>{$('gridStep').value=gridStep();drawOverlay()});
$('showGrid').addEventListener('change',e=>{showGrid=e.target.checked;drawOverlay();say(showGrid?'Griglia attiva (non esportata)':'Griglia nascosta')});
$('mirrorAxis').addEventListener('change',e=>{mirrorAxis=e.target.value;$('radialSettings').hidden=mirrorAxis!=='radial';drawOverlay();say(mirrorAxis==='radial'?'Simmetria radiale: '+radialSectors+' settori':'Asse di simmetria aggiornato')});
$('radialSectors').addEventListener('change',e=>{radialSectors=Number(e.target.value);drawOverlay();say('Simmetria radiale: '+radialSectors+' settori')});
$('moveSymCenter').addEventListener('click',()=>{movingSymCenter=!movingSymCenter;$('moveSymCenter').setAttribute('aria-pressed',String(movingSymCenter));$('moveSymCenter').textContent=movingSymCenter?'✓ Posiziona centro: attivo':'✥ Sposta centro';overlay.style.cursor=movingSymCenter?'crosshair':'';drawOverlay();say(movingSymCenter?'Trascina sulla tela per spostare il centro':'Spostamento centro disattivato')});
$('resetSymCenter').addEventListener('click',()=>{symCenter={x:W/2,y:H/2};movingSymCenter=false;$('moveSymCenter').setAttribute('aria-pressed','false');$('moveSymCenter').textContent='✥ Sposta centro';overlay.style.cursor='';drawOverlay();say('Centro di simmetria ripristinato')});
$('mirrorPaint').addEventListener('change',e=>{mirrorPaint=e.target.checked;drawOverlay();say(mirrorPaint?'Disegno simmetrico attivo':'Disegno simmetrico disattivato')});
$('layerOpacity').oninput=e=>{current().opacity=+e.target.value/100;$('layerOpacityLabel').textContent=e.target.value+'%';current().canvas.style.opacity=current().opacity};$('layerOpacity').onchange=()=>commit('Opacità livello');$('blend').onchange=e=>{current().blend=e.target.value;commit('Fusione livello')};$('applyFilter').onclick=filterLayer;$('returnOriginal').onclick=returnFilterOriginal;$('resize').onclick=resizeDoc;$('selectAll').onclick=()=>{selection={x:0,y:0,w:W,h:H};drawOverlay()};$('clearSelection').onclick=()=>{selection=null;drawOverlay()};$('copySelection').onclick=()=>selectionCopy(false);$('cutSelection').onclick=()=>selectionCopy(true);$('pasteSelection').onclick=paste;
function selectionMask(){const r=selection,m=canvas(),ctx=m.getContext('2d');if(r.mask)ctx.drawImage(r.mask,r.x,r.y);else if(r.points){traceLasso(ctx,r.points);ctx.fill()}else ctx.fillRect(r.x,r.y,r.w,r.h);return m}
$('featherSelection').onclick=()=>{if(!selection||floating){say('Seleziona prima un’area');return}const radius=+$('featherRadius').value;if(!radius)return;const original=selectionMask(),m=canvas(),ctx=m.getContext('2d');ctx.filter='blur('+radius+'px)';ctx.drawImage(original,0,0);ctx.filter='none';const data=ctx.getImageData(0,0,W,H).data,edge=canvas(),ec=edge.getContext('2d'),im=ec.createImageData(W,H);for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=(y*W+x)*4;if(data[i+3]>=128&&(x===0||y===0||x===W-1||y===H-1||data[i-1]<128||data[i+7]<128||data[i-W*4+3]<128||data[i+W*4+3]<128)){im.data[i]=im.data[i+1]=im.data[i+2]=(x+y)%8<4?255:0;im.data[i+3]=255}}ec.putImageData(im,0,0);selection={x:0,y:0,w:W,h:H,mask:m,edge};drawOverlay();say('Bordi sfumati: '+radius+' px — copia o taglia per vedere il risultato')};
$('invertSelection').onclick=()=>{if(!selection||floating){say('Seleziona prima un’area');return}const old=selectionMask(),m=canvas(),ctx=m.getContext('2d');ctx.fillRect(0,0,W,H);ctx.globalCompositeOperation='destination-out';ctx.drawImage(old,0,0);ctx.globalCompositeOperation='source-over';const data=ctx.getImageData(0,0,W,H).data,edge=canvas(),ec=edge.getContext('2d'),im=ec.createImageData(W,H);for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=(y*W+x)*4;if(data[i+3]&&(x===0||y===0||x===W-1||y===H-1||!data[i-1]||!data[i+7]||!data[i-W*4+3]||!data[i+W*4+3])){im.data[i]=im.data[i+1]=im.data[i+2]=(x+y)%8<4?255:0;im.data[i+3]=255}}ec.putImageData(im,0,0);selection={x:0,y:0,w:W,h:H,mask:m,edge};drawOverlay();say('Selezione invertita')};
$('deleteSelected').onclick=()=>{if(!selection||floating||current().locked){say('Seleziona un’area su un livello sbloccato');return}if(!confirm('Eliminare i pixel selezionati dal livello attivo?'))return;const ctx=current().canvas.getContext('2d');ctx.save();ctx.globalCompositeOperation='destination-out';ctx.drawImage(selectionMask(),0,0);ctx.restore();current().textData=null;selection=null;commit('Area selezionata eliminata')};
$('extractSelection').onclick=()=>{if(!selection||floating){say('Seleziona prima il soggetto');return}selectionCopy(false);paste()};
if($('cropSelection'))$('cropSelection').onclick=()=>{if(!selection){say('Seleziona prima un rettangolo con Grafica → Seleziona');return}const x=Math.max(0,Math.floor(selection.x)),y=Math.max(0,Math.floor(selection.y)),w=Math.min(W-x,Math.floor(selection.w)),h=Math.min(H-y,Math.floor(selection.h));if(w<64||h<64){say('Ritaglio minimo: 64 × 64 pixel');return}if(!confirm('Ritagliare tutti i livelli alla selezione? Puoi annullare la modifica.'))return;layers=layers.map(l=>{const c=canvas(w,h);c.getContext('2d').drawImage(l.canvas,-x,-y);return {...l,canvas:c,textData:null}});W=w;H=h;selection=null;symCenter={x:W/2,y:H/2};setupStage();commit('Tela ritagliata alla selezione')};

$('rotateLeft').onclick=()=>transformSelection('left');
$('rotateRight').onclick=()=>transformSelection('right');
$('flipH').onclick=()=>transformSelection('flipH');
$('flipV').onclick=()=>transformSelection('flipV');
$('scaleDown').onclick=()=>transformSelection('small');
$('scaleUp').onclick=()=>transformSelection('large');
const fillOption=$('fillShape').closest('.field');fillOption.classList.remove('advanced');fillOption.classList.add('shape-options');$('tools').insertAdjacentElement('afterend',fillOption);
for(const id of ['pigmentStrength','pigmentSoftness','smudgeGrain','smudgePickup']){const input=$(id),output=$(id+'Label');input.addEventListener('input',()=>{output.textContent=input.value+'%'});output.textContent=input.value+'%'}
const graphiteGrades={
 '2H':{flow:34,grain:64,hardness:95,opacity:75},
 'HB':{flow:64,grain:52,hardness:80,opacity:95},
 '2B':{flow:82,grain:44,hardness:65,opacity:100},
 '4B':{flow:92,grain:39,hardness:55,opacity:100},
 '6B':{flow:100,grain:34,hardness:45,opacity:100}
};
$('graphiteGrade').addEventListener('change',e=>{
 const p=graphiteGrades[e.target.value];if(!p)return;
 setTool('pencil');
 for(const [id,value] of [['paintFlow',p.flow],['paintGrain',p.grain],['hardness',p.hardness],['opacity',p.opacity]]){
  $(id).value=value;$(id+'Label').textContent=value+'%';
 }
 say('Matita '+e.target.value+' · grafite regolata');
});
for(const id of ['strokeStabilizer','penPressure']){$(id).addEventListener('input',e=>$(id+'Label').textContent=e.target.value+'%')}
$('mode').onchange=modeChange;$('fit').onclick=fit;$('zoomIn').onclick=()=>{zoom=Math.min(3,zoom*1.25);setupStage();render()};$('zoomOut').onclick=()=>{zoom=Math.max(.1,zoom/1.25);setupStage();render()};for(let id of ['size','opacity','hardness','paintFlow','paintGrain','penTilt'])$(id).oninput=e=>{$(id+'Label').textContent=e.target.value+(id==='size'?' px':'%')};document.querySelectorAll('[data-preset]').forEach(b=>b.addEventListener('click',()=>{document.querySelectorAll('[data-preset]').forEach(x=>x.classList.remove('active'));b.classList.add('active');const p=b.dataset.preset;setTool(p==='charcoal'?'charcoal':p==='soft'?'brush':p==='spray'?'air':p==='pastel'?'pastel':'marker');$('size').value=p==='charcoal'?24:p==='pastel'?44:p==='soft'?38:p==='spray'?52:18;$('hardness').value=p==='soft'?15:p==='charcoal'?55:p==='pastel'?42:75;$('opacity').value=p==='soft'?42:p==='charcoal'?90:p==='pastel'?100:85;$('paintFlow').value=p==='charcoal'?72:p==='pastel'?92:p==='soft'?55:80;$('paintGrain').value=p==='charcoal'?82:p==='pastel'?48:25;for(const id of ['paintFlow','paintGrain'])$(id+'Label').textContent=$(id).value+'%';for(const id of ['size','hardness','opacity'])$(id+'Label').textContent=$(id).value+(id==='size'?' px':'%');say('Preset '+b.textContent) }));$('help').onclick=()=>window.openCigoGuide?.();
document.addEventListener('keydown',e=>{if($('privacyDialog').open)return;if(['INPUT','SELECT','TEXTAREA'].includes(document.activeElement.tagName))return;let ctrl=e.ctrlKey||e.metaKey;if(ctrl&&e.key.toLowerCase()==='s'){e.preventDefault();saveProject()}else if(ctrl&&e.key.toLowerCase()==='z'){e.preventDefault();undoRedo(e.shiftKey?1:-1)}else if(ctrl&&e.key.toLowerCase()==='y'){e.preventDefault();undoRedo(1)}else if(!ctrl&&e.key.toLowerCase()==='b')setTool('brush');else if(!ctrl&&e.key.toLowerCase()==='e')setTool('eraser');else if(!ctrl&&e.key.toLowerCase()==='v')setTool('move')});window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=''}});
const faceDialog=$('facePrivacyDialog'),faceCanvas=$('facePrivacyPreview'),faceCtx=faceCanvas.getContext('2d');let faceSession=null,faceBusy=false,faceToken=0;
const faceOval=[10,338,297,332,284,251,389,356,454,323,361,288,397,365,379,378,400,377,152,148,176,149,150,136,172,58,132,93,234,127,162,21,54,103,67,109];
function faceClear(){faceStart=null;faceToken++;faceSession=null;faceCanvas.width=1;faceCanvas.height=1;$('faceList').replaceChildren();$('faceApply').disabled=true;$('faceDetect').disabled=false;faceBusy=false}
function openFacePrivacy(){if(faceDialog.open)return;faceClear();const src=flatten();faceSession={src,faces:[],signature:JSON.stringify(snapshot()),manual:false};$('faceMessage').textContent='Premi Rileva volti oppure aggiungi un volto manualmente.';faceDialog.showModal();faceDraw()}
function faceBounds(points){const xs=points.map(p=>p.x),ys=points.map(p=>p.y);return {x:Math.min(...xs),y:Math.min(...ys),w:Math.max(...xs)-Math.min(...xs),h:Math.max(...ys)-Math.min(...ys)}}
function faceAdd(points){faceSession.faces.push({points,enabled:true,pixel:+$('facePixel').value});faceList();faceDraw()}
function faceList(){const list=$('faceList');list.replaceChildren();faceSession.faces.forEach((f,i)=>{const row=document.createElement('div'),check=document.createElement('input'),label=document.createElement('label'),size=document.createElement('input'),out=document.createElement('output'),del=document.createElement('button');check.type='checkbox';check.checked=f.enabled;label.append(check,' Volto '+(i+1));size.type='range';size.min=4;size.max=100;size.value=f.pixel;size.setAttribute('aria-label','Dimensione pixel volto '+(i+1));out.textContent=f.pixel+' px';del.textContent='Rimuovi';del.type='button';check.onchange=()=>{f.enabled=check.checked;faceDraw()};size.oninput=()=>{f.pixel=+size.value;out.textContent=f.pixel+' px';faceDraw()};del.onclick=()=>{faceSession.faces.splice(i,1);faceList();faceDraw()};row.append(label,size,out,del);list.append(row)});$('faceApply').disabled=!faceSession.faces.some(f=>f.enabled)}
function faceMask(ctx,f){const b=faceBounds(f.points),cx=b.x+b.w/2,cy=b.y+b.h/2,m=1+(+$('faceMargin').value)/100,shape=$('faceShape').value;ctx.beginPath();if(shape==='rect')ctx.rect(cx-b.w*m/2,cy-b.h*m/2,b.w*m,b.h*m);else if(shape==='oval')ctx.ellipse(cx,cy,b.w*m/2,b.h*m/2,0,0,Math.PI*2);else{f.points.forEach((p,i)=>{const x=cx+(p.x-cx)*m,y=cy+(p.y-cy)*m;i?ctx.lineTo(x,y):ctx.moveTo(x,y)});ctx.closePath()}return {x:Math.max(0,Math.floor(cx-b.w*m/2)),y:Math.max(0,Math.floor(cy-b.h*m/2)),right:Math.min(W,Math.ceil(cx+b.w*m/2)),bottom:Math.min(H,Math.ceil(cy+b.h*m/2))}}
function faceOutput(){const out=canvas(),ctx=out.getContext('2d'),src=faceSession.src;for(const f of faceSession.faces){if(!f.enabled)continue;ctx.save();const b=faceMask(ctx,f);ctx.clip();const w=b.right-b.x,h=b.bottom-b.y;if(w>0&&h>0){const method=$('faceMethod').value;if(method==='solid'){ctx.fillStyle=$('faceColor').value;ctx.fillRect(b.x,b.y,w,h)}else if(method==='blur'){ctx.filter='blur('+Math.max(4,f.pixel)+'px)';ctx.drawImage(src,0,0);ctx.filter='none'}else{const s=canvas(Math.max(1,Math.ceil(w/f.pixel)),Math.max(1,Math.ceil(h/f.pixel)));s.getContext('2d').drawImage(src,b.x,b.y,w,h,0,0,s.width,s.height);ctx.imageSmoothingEnabled=false;ctx.drawImage(s,b.x,b.y,w,h)}}ctx.restore()}return out}
function faceDraw(){if(!faceSession)return;const s=Math.min(1,720/W,480/H);faceCanvas.width=Math.max(1,Math.round(W*s));faceCanvas.height=Math.max(1,Math.round(H*s));faceCtx.drawImage(faceSession.src,0,0,faceCanvas.width,faceCanvas.height);if(!$('faceBefore').checked)faceCtx.drawImage(faceOutput(),0,0,faceCanvas.width,faceCanvas.height);faceCtx.save();faceCtx.scale(faceCanvas.width/W,faceCanvas.height/H);for(const f of faceSession.faces){faceMask(faceCtx,f);faceCtx.strokeStyle=f.enabled?'#29d879':'#e0a52e';faceCtx.lineWidth=2/s;faceCtx.stroke()}faceCtx.restore();$('faceApply').disabled=!faceSession.faces.some(f=>f.enabled)}
$('faceOpen').onclick=openFacePrivacy;$('faceClose').onclick=()=>faceDialog.close();faceDialog.addEventListener('close',faceClear);
$('faceDetect').onclick=async()=>{if(faceBusy||!faceSession)return;faceBusy=true;$('faceDetect').disabled=true;const token=++faceToken,session=faceSession;let detector;try{$('faceMessage').textContent='Caricamento del modello locale nel browser…';const base='https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21';const {FaceLandmarker,FilesetResolver}=await import(base+'/vision_bundle.mjs');const vision=await FilesetResolver.forVisionTasks(base+'/wasm');detector=await FaceLandmarker.createFromOptions(vision,{baseOptions:{modelAssetPath:'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task',delegate:'CPU'},runningMode:'IMAGE',numFaces:30,minFaceDetectionConfidence:.35,minFacePresenceConfidence:.35});if(token!==faceToken)return;const result=detector.detect(session.src);session.faces=result.faceLandmarks.map(l=>({points:faceOval.map(i=>({x:l[i].x*W,y:l[i].y*H})),enabled:true,pixel:+$('facePixel').value}));faceList();faceDraw();$('faceMessage').textContent=session.faces.length+' volti rilevati. Controlla tutta la foto e aggiungi quelli mancanti.'}catch(e){if(token===faceToken)$('faceMessage').textContent='Rilevamento non disponibile. Verifica la connessione o aggiungi i volti manualmente.'}finally{detector?.close();if(token===faceToken){faceBusy=false;$('faceDetect').disabled=false}}};
$('faceManual').onclick=()=>{if(faceSession){faceSession.manual=true;$('faceMessage').textContent='Trascina un rettangolo attorno al volto mancante.'}};let faceStart=null;faceCanvas.onpointerdown=e=>{if(!faceSession?.manual)return;const b=faceCanvas.getBoundingClientRect();faceStart={x:(e.clientX-b.left)*W/b.width,y:(e.clientY-b.top)*H/b.height};faceCanvas.setPointerCapture(e.pointerId)};faceCanvas.onpointerup=e=>{if(!faceStart||!faceSession?.manual)return;const b=faceCanvas.getBoundingClientRect(),x=(e.clientX-b.left)*W/b.width,y=(e.clientY-b.top)*H/b.height,cx=(x+faceStart.x)/2,cy=(y+faceStart.y)/2,rx=Math.abs(x-faceStart.x)/2,ry=Math.abs(y-faceStart.y)/2;faceStart=null;if(rx<2||ry<2)return;faceAdd(Array.from({length:48},(_,i)=>({x:cx+rx*Math.cos(i*Math.PI/24),y:cy+ry*Math.sin(i*Math.PI/24)})));faceSession.manual=false;$('faceMessage').textContent='Volto manuale aggiunto con contorno ovale.'};faceCanvas.onpointercancel=()=>{faceStart=null};
$('facePixel').oninput=()=>{if(!faceSession)return;for(const f of faceSession.faces)f.pixel=+$('facePixel').value;faceList();faceDraw()};for(const id of ['faceShape','faceMargin','faceMethod','faceColor','faceBefore'])$(id).oninput=faceDraw;
$('faceApply').onclick=()=>{if(!faceSession||!faceSession.faces.some(f=>f.enabled))return;if(JSON.stringify(snapshot())!==faceSession.signature){$('faceMessage').textContent='Documento modificato: chiudi e ripeti il rilevamento.';return}const l=layer('Privacy volti',faceOutput());layers.push(l);active=layers.length-1;faceDialog.close();faceClear();commit('Privacy volti: nuovo livello')};


$('extractColors').onclick=()=>{const src=flatten(),small=canvas(128,128),ctx=small.getContext('2d');ctx.drawImage(src,0,0,128,128);const d=ctx.getImageData(0,0,128,128).data,bins=new Map();for(let i=0;i<d.length;i+=4){if(d[i+3]<128)continue;const key=(d[i]>>5)*64+(d[i+1]>>5)*8+(d[i+2]>>5),b=bins.get(key)||[0,0,0,0];b[0]++;for(let k=0;k<3;k++)b[k+1]+=d[i+k];bins.set(key,b)}const colors=[...bins.values()].sort((a,b)=>b[0]-a[0]).slice(0,+$('extractCount').value).map(b=>'#'+b.slice(1).map(v=>Math.round(v/b[0]).toString(16).padStart(2,'0')).join(''));if(!colors.length){say('Nessun colore opaco disponibile');return}window.CIGO_addPalette?.(colors)};

$('gradientApply').onclick=()=>{const out=canvas(),ctx=out.getContext('2d'),angle=+$('gradientAngle').value*Math.PI/180,dx=Math.cos(angle),dy=Math.sin(angle),extent=(Math.abs(dx)*W+Math.abs(dy)*H)/2,radial=$('gradientType').value==='radial',g=radial?ctx.createRadialGradient(W/2,H/2,0,W/2,H/2,Math.hypot(W,H)/2):ctx.createLinearGradient(W/2-dx*extent,H/2-dy*extent,W/2+dx*extent,H/2+dy*extent);const color=(id,alpha)=>{const s=$(id).value;return 'rgba('+[1,3,5].map(i=>parseInt(s.slice(i,i+2),16)).join(',')+','+(+$(alpha).value/100)+')'};g.addColorStop(0,color('gradientStart','gradientAlphaStart'));g.addColorStop(1,color('gradientEnd','gradientAlphaEnd'));ctx.fillStyle=g;ctx.fillRect(0,0,W,H);if(selection){ctx.globalCompositeOperation='destination-in';ctx.drawImage(selectionMask(),0,0);ctx.globalCompositeOperation='source-over'}const l=layer('Gradiente '+(radial?'radiale':'lineare'),out);layers.splice(active+1,0,l);active++;$('gradientDialog').close();commit('Gradiente su nuovo livello')};

$('paperApply').onclick=()=>{const type=$('paperType').value,n=$('paperType').selectedOptions[0].textContent,out=window.CIGO_paperTexture(W,H,type,$('paperColor').value,+$('paperStrength').value/100,+$('paperGrain').value,+$('clothWeft').value,+$('clothWarp').value),l=layer('Supporto — '+n,out);l.locked=true;layers.unshift(l);active++;$('paperDialog').close();commit('Supporto pittorico aggiunto sotto i livelli');say('Supporto aggiunto in fondo: se coperto da uno sfondo opaco, nascondi lo sfondo precedente.')};

newDoc();fit();dirty=false;say('Pronto · salva spesso il progetto .cigopaint');
})();
