// CIGO STUDIO Paint 6.2.7 — motore pennelli artistici (Canvas 2D, senza librerie).
// Le texture sono generate localmente, non usano immagini esterne.
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function hash(n){let x=Math.sin(n*127.1+78.233)*43758.5453;return x-Math.floor(x)}
export function strokeSegment(ctx,a,b,{tool,color,size,opacity,hardness,knifeShape='flat',knifeAngle=45,knifeLoad=.75,markerMode='opaque',markerAngle=45,inkMode='technical',inkAngle=45,impasto=.7,bristles=.65,water=.65,flow=.65,grain=.55,pressure=1,paper="medium",pastelType="soft",pastelContact="tip",tiltEffect=0,tiltX=0,tiltY=0,eraserMode="normal",graphiteGrade="HB",graphiteContact="tip",charcoalType="natural",charcoalContact="tip",waterTechnique="wash",oilTechnique="classic"}){
 const w=Math.max(.5,size*clamp(pressure,.1,1.8)*(tool==='pencil'?.34:tool==='marker'?1.4:1));
 ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle=color;ctx.fillStyle=color;ctx.lineWidth=w;
 if(tool==='knife'){
 const load=clamp(knifeLoad,0,1),r=w*.5,ang=knifeAngle*Math.PI/180,len=Math.hypot(b.x-a.x,b.y-a.y),n=Math.max(1,Math.ceil(len/Math.max(1,r*.35))),rgb=[1,3,5].map(i=>parseInt(color.slice(i,i+2),16));
 for(let i=0;i<=n;i++){const t=i/n,x=a.x+(b.x-a.x)*t,y=a.y+(b.y-a.y)*t,seed=Math.floor(x*17+y*31),jitter=(hash(seed)-.5)*r*.13;ctx.save();ctx.translate(x,y);ctx.rotate(ang);ctx.globalAlpha=opacity*(.12+.78*load);ctx.fillStyle=color;ctx.beginPath();
 if(knifeShape==='round')ctx.ellipse(0,0,r,r*.35,0,0,Math.PI*2);
 else if(knifeShape==='triangle'){ctx.moveTo(-r,-r*.32);ctx.lineTo(r+jitter,0);ctx.lineTo(-r,r*.32);ctx.closePath()}
 else{ctx.moveTo(-r,-r*.27);ctx.lineTo(r+jitter,-r*.22);ctx.lineTo(r,r*.25);ctx.lineTo(-r+jitter,r*.32);ctx.closePath()}
 ctx.fill();ctx.clip();for(let j=0;j<7;j++){const v=hash(seed+j*53),shade=(v-.5)*.45*load;ctx.strokeStyle='rgb('+rgb.map(k=>Math.round(clamp(shade>0?k+(255-k)*shade:k*(1+shade),0,255))).join(',')+')';ctx.globalAlpha=opacity*load*.5;ctx.lineWidth=Math.max(.4,r*.045);ctx.beginPath();ctx.moveTo(-r,r*(v-.5)*.7);ctx.lineTo(r,r*(v-.5)*.7+jitter);ctx.stroke()}ctx.restore();
 }ctx.globalAlpha=1;return;
 }
 if(tool==='marker'&&markerMode!=='opaque'){
 const flat=markerMode==='flat'||markerMode==='highlight',angle=markerAngle*Math.PI/180,r=w*.5,dx=Math.cos(angle)*r,dy=Math.sin(angle)*r;
 ctx.globalAlpha=opacity;ctx.fillStyle=color;ctx.strokeStyle=color;
 if(flat){ctx.beginPath();ctx.moveTo(a.x-dx,a.y-dy);ctx.lineTo(a.x+dx,a.y+dy);ctx.lineTo(b.x+dx,b.y+dy);ctx.lineTo(b.x-dx,b.y-dy);ctx.closePath();ctx.fill();ctx.lineCap='butt';ctx.lineWidth=Math.max(.6,w*.22);for(const p of [a,b]){ctx.beginPath();ctx.moveTo(p.x-dx,p.y-dy);ctx.lineTo(p.x+dx,p.y+dy);ctx.stroke()}}
 else{ctx.lineWidth=w;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();if(Math.hypot(b.x-a.x,b.y-a.y)<.5){ctx.beginPath();ctx.arc(b.x,b.y,r,0,Math.PI*2);ctx.fill()}}
 ctx.globalAlpha=1;return;
 }
 if(tool==='ink'){
  const width=Math.max(.5,size*(inkMode==='technical'?1:clamp(pressure,.1,1.8))),angle=inkAngle*Math.PI/180;
  ctx.globalAlpha=clamp(opacity,0,1);ctx.strokeStyle=color;ctx.fillStyle=color;
  if(inkMode==='calligraphic'){
   const dx=Math.cos(angle)*width/2,dy=Math.sin(angle)*width/2;
   ctx.beginPath();ctx.moveTo(a.x-dx,a.y-dy);ctx.lineTo(a.x+dx,a.y+dy);ctx.lineTo(b.x+dx,b.y+dy);ctx.lineTo(b.x-dx,b.y-dy);ctx.closePath();ctx.fill();
   ctx.lineWidth=Math.max(.5,width*.12);ctx.lineCap='butt';for(const p of [a,b]){ctx.beginPath();ctx.moveTo(p.x-dx,p.y-dy);ctx.lineTo(p.x+dx,p.y+dy);ctx.stroke()}
  }else{
   ctx.lineWidth=inkMode==='flexible'?width*(.25+.75*clamp(flow,0,1)):width;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();if(Math.hypot(b.x-a.x,b.y-a.y)<.5){ctx.beginPath();ctx.arc(b.x,b.y,ctx.lineWidth/2,0,Math.PI*2);ctx.fill()}
  }ctx.globalAlpha=1;return;
 }
 if(tool==='oil'){
  const glaze=oilTechnique==='glaze',thick=oilTechnique==='thick',load=clamp(impasto+(thick?.25:glaze?-.35:0),0,1),texture=clamp(bristles*(glaze?.45:1),0,1),f=clamp(flow,.01,1),dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy),tx=len>.01?dx/len:1,ty=len>.01?dy/len:0,nx=-ty,ny=tx;
  const count=Math.max(1,Math.min(48,Math.ceil(w*.85))),rgb=[1,3,5].map(i=>parseInt(color.slice(i,i+2),16));
  ctx.globalAlpha=opacity*(.18+.65*load)*(.4+.6*f)*(glaze?.35:1);ctx.lineWidth=w*.86;ctx.strokeStyle=color;ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();if(len<.5){ctx.beginPath();ctx.arc(a.x,a.y,w*.43,0,Math.PI*2);ctx.fill()}
  for(let j=0;j<count;j++){const u=(j+.5)/count-.5,off=u*w,noise=hash(j*91.7),shade=(noise-.48)*texture*load*(thick?.75:.48);
   ctx.strokeStyle='rgb('+rgb.map(v=>Math.round(clamp(shade>0?v+(255-v)*shade:v*(1+shade),0,255))).join(',')+')';
   ctx.globalAlpha=opacity*(.22+.68*load)*(.45+.55*f)*(glaze?.32:1)*(1-.55*texture*hash(j*41.3));ctx.lineWidth=Math.max(.35,w/count*(1.15-.6*texture*noise));ctx.beginPath();ctx.moveTo(a.x+nx*off,a.y+ny*off);ctx.lineTo(b.x+nx*off+(len<.5?tx*w*.15:0),b.y+ny*off+(len<.5?ty*w*.15:0));ctx.stroke();
  }ctx.globalAlpha=1;return;
 }
 if(tool==='watercolor'){
  const wet=clamp(water+(waterTechnique==='wet'?.25:waterTechnique==='dry'?-.55:0),0,1),f=clamp(flow,.01,1),g=clamp(grain,0,1),r=Math.max(.7,w*(.48+.22*wet)),d=Math.hypot(b.x-a.x,b.y-a.y),n=Math.max(1,Math.ceil(d/Math.max(1,r*.28)));
  for(let i=0;i<=n;i++){const t=i/n,x=a.x+(b.x-a.x)*t,y=a.y+(b.y-a.y)*t;
   const alpha=clamp(opacity*(.035+.13*f)*(1-.68*wet),.005,.18);
   const grad=ctx.createRadialGradient(x,y,0,x,y,r);grad.addColorStop(0,color);grad.addColorStop(waterTechnique==='wet'?.32:.65,color);grad.addColorStop(1,color+'00');
   ctx.globalAlpha=alpha;ctx.fillStyle=grad;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);if(waterTechnique!=='dry')ctx.fill();
   ctx.fillStyle=color;const scale=paper==='rough'?.7:paper==='fine'?1.7:1;
   for(let j=0;j<Math.min(waterTechnique==='dry'?350:100,Math.ceil(r*r*(waterTechnique==='dry'?1.5:.4)));j++){const seed=Math.floor(x*19+y*31+j*113),rr=Math.sqrt(hash(seed))*r,ang=hash(seed+11)*Math.PI*2,px=x+rr*Math.cos(ang),py=y+rr*Math.sin(ang);const tooth=hash(Math.floor(px*scale)*71+Math.floor(py*scale)*137);if(waterTechnique==='dry'&&tooth<.30+g*.25)continue;ctx.globalAlpha=waterTechnique==='dry'?Math.min(.65,alpha*3.2*tooth):alpha*g*tooth*.8;ctx.fillRect(px,py,waterTechnique==='dry'?1.5:1,waterTechnique==='dry'?1.5:1)}
  }ctx.globalAlpha=1;return;
 }
 if(tool==='eraser'){
  ctx.globalCompositeOperation='source-over';
  if(eraserMode==='normal'){
   ctx.globalAlpha=1;ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();
   if(Math.hypot(b.x-a.x,b.y-a.y)<.5){ctx.beginPath();ctx.arc(b.x,b.y,w/2,0,Math.PI*2);ctx.fill()}
  }else{
   // Maschera di cancellazione: la trasparenza diventa una cancellazione parziale
   // soltanto al momento della composizione sul livello attivo.
   const len=Math.hypot(b.x-a.x,b.y-a.y),step=Math.max(1,w*.14),n=Math.max(1,Math.ceil(len/step));
   const rings=eraserMode==='kneaded'?5:9;
   for(let i=0;i<=n;i++){
    const t=i/n,x=a.x+(b.x-a.x)*t,y=a.y+(b.y-a.y)*t;
    for(let j=rings;j>=1;j--){
     const frac=j/rings,rad=w*.5*frac;
     const strength=eraserMode==='kneaded'?.045:.12;
     const fade=eraserMode==='kneaded'?(.4+.6*(1-frac)):Math.pow(1-frac,1.3);
     ctx.globalAlpha=strength*fade;
     ctx.beginPath();ctx.arc(x,y,rad,0,Math.PI*2);ctx.fill();
    }
   }
  }
  ctx.globalAlpha=1;return;
 }
 if(tool==='pencil'){
  // Grafite: nessun nucleo opaco e uniforme (effetto pennarello).
  // Fibre longitudinali discontinue + microdepositi su una trama di carta stabile.
  const f=clamp(flow,.01,1),g=clamp(grain,0,1),h=clamp(hardness,0,1);
  const power=clamp(pressure,.1,1.8);
  const len=Math.hypot(b.x-a.x,b.y-a.y);
  const tx=len>0?(b.x-a.x)/len:1,ty=len>0?(b.y-a.y)/len:0;
  const nx=-ty,ny=tx;
  const grade=({'2H':[.65,.58],'HB':[1,.85],'2B':[1.15,1.05],'4B':[1.35,1.22],'6B':[1.55,1.4]})[graphiteGrade]||[1,.85];
  const side=graphiteContact==='side'?2.8:1,tilt=1+Math.min(1,Math.hypot(tiltX,tiltY)/65)*tiltEffect*.9;
  const width=Math.max(.65,w*(.9+.18*h)*grade[0]*side*tilt);
  const count=Math.max(1,Math.ceil(len/.55));
  // Molte fibre sottili: maggiore flusso = maggiore densità, non linea solida.
  const fibers=Math.min(35,Math.max(7,Math.round(width*(2.3+f*2))));
  const alpha=clamp(opacity,0,1);
  for(let i=0;i<=count;i++){
   const t=i/count,cx=a.x+(b.x-a.x)*t,cy=a.y+(b.y-a.y)*t;
   for(let j=0;j<fibers;j++){
    const offset=(j/(fibers-1)-.5)*width;
    const x=cx+nx*offset,y=cy+ny*offset;
    // Rumore legato alle coordinate del foglio, non al numero del segmento.
    const cellX=Math.floor(x*2.3),cellY=Math.floor(y*2.3);
    const paperNoise=hash(cellX*103.17+cellY*297.31);
    const fleck=hash(cellX*13.7+cellY*71.3+j*7.1);
    const edge=Math.pow(Math.max(0,1-Math.abs(offset)/(width*.55)),.6+.7*(1-h));
    const baseTooth=({fine:.58,medium:.24,rough:.10})[paper]??.24;const tooth=baseTooth+(1-baseTooth)*paperNoise;
    const coverage=clamp((.32+.64*f)*(.35+.65*power)*edge*(1-g*.60)+.08,0,1);
    if(fleck>coverage*tooth)continue;
    ctx.globalAlpha=clamp(alpha*(.16+.35*f)*grade[1]*Math.pow(power,1.5)*(.65+.35*paperNoise)/(side===1?1:1.6),0,.92);
    const strokeLen=.55+1.1*hash(cellX*5.1+cellY*17.9+j);
    ctx.fillRect(x-.23,y-.23,Math.max(.34,Math.abs(tx)*strokeLen+.25),Math.max(.34,Math.abs(ty)*strokeLen+.25));
   }
  }
  // Pochissime fibre scure intermittenti per una grafite decisa senza contorno netto.
  if(f>.58&&graphiteContact!=='side'){
   const tracks=Math.max(2,Math.round(width*.55));
   for(let k=0;k<tracks;k++){
    const off=(k/(tracks-1)-.5)*width*.75;
    const x1=a.x+nx*off,y1=a.y+ny*off,x2=b.x+nx*off,y2=b.y+ny*off;
    const noise=hash(Math.floor((x1+x2)*.7)*41+Math.floor((y1+y2)*.7)*53+k*19);
    if(noise<g*.38)continue;
    ctx.globalAlpha=alpha*(.035+.085*f)*(.6+.4*power);
    ctx.lineWidth=.32+.25*h;
    ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();
   }
  }
  ctx.globalAlpha=opacity;
  return;
 }
 if(tool==='pastel'){
  // Pastello spesso: pigmento cromaticamente pieno, bordi morbidi e grana visibile.
  // Il colore originale non viene schiarito o desaturato: è la copertura a variare.
  const f=clamp(flow,.01,1),g=clamp(grain,0,1),h=clamp(hardness,0,1);
  const dry=pastelType==='dry';
  const scale=paper==='rough'?.55:paper==='fine'?1.7:.95;
  const side=pastelContact==='side';
  // L'inclinazione e' disponibile solo con una penna grafica che trasmette tiltX/tiltY.
  const tiltAmount=clamp(Math.hypot(tiltX,tiltY)/75,0,1)*clamp(tiltEffect,0,1);
  const tiltAngle=Math.atan2(tiltY,tiltX);
  const tiltStretch=1+tiltAmount*(side?.8:1.15);
  const tiltSquash=1-tiltAmount*.22;
  const radius=Math.max(1,w*(side?.86:.5)*(1+tiltAmount*.22)),distance=Math.hypot(b.x-a.x,b.y-a.y);
  const steps=Math.max(1,Math.ceil(distance/Math.max(.8,radius*(side?.12:.17))));
  const press=clamp(pressure,.12,1.8);
  for(let i=0;i<=steps;i++){
   const t=i/steps,cx=a.x+(b.x-a.x)*t,cy=a.y+(b.y-a.y)*t;
   // Strato morbido e corposo: non crea una riga netta come il pennarello.
   const deposits=Math.min(850,Math.max(65,Math.round(radius*radius*(side?1.35:1.8)*(1+f*1.4)*(dry?.65:1.15))));
   for(let j=0;j<deposits;j++){
    const seed=Math.floor(cx*4.71+cy*9.83+i*193+j*127);
    const rad=Math.sqrt(hash(seed))*radius,ang=hash(seed+17)*Math.PI*2;
    const ux=Math.cos(ang)*rad,uy=Math.sin(ang)*rad;
    const ct=Math.cos(tiltAngle),st=Math.sin(tiltAngle);
    const x=cx+(ux*ct-uy*st)*tiltStretch*ct-(ux*st+uy*ct)*tiltSquash*st;
    const y=cy+(ux*ct-uy*st)*tiltStretch*st+(ux*st+uy*ct)*tiltSquash*ct;
    const px=Math.floor(x*scale),py=Math.floor(y*scale);
    const tooth=hash(px*73.17+py*113.81),fleck=hash(px*17.31+py*41.71+j*3.19);
    const edge=Math.pow(Math.max(0,1-rad/radius),.28+(1-h)*.6);
    // Parte della trama resta scoperta, soprattutto con grana ruvida.
    // Carta piu' evidente: micro-vuoti stabili nelle valli della trama.
    // La densita' complessiva resta alta, ma i granuli non si fondono in una pellicola liscia.
    const groove=hash(px*19.27+py*37.91+7.4);
    const pore=tooth*.65+groove*.35;
    const openPores=(paper==='rough'?.32:paper==='fine'?.14:.23)+g*.22+(dry?.16:0)+(side?.065:0);
    const cover=clamp(.94-g*.14+f*.09+edge*.08-(dry?.14:0),0,1);
    if(pore<openPores || fleck>cover)continue;
    ctx.globalAlpha=clamp(opacity*(dry?.15+.23*f:.29+.43*f)*(.65+.35*edge)*(.72+.28*tooth)*press,0,.92);
    // Granuli piu' piccoli e discontinui: superficie ruvida senza perdere brillantezza.
    const speck=Math.max(.65,Math.min(side?2.8:(dry?1.65:2.25),radius*(side?.043:(dry?.038:.050))))*(.65+.70*hash(seed+31));
    ctx.fillRect(x-speck/2,y-speck/2,speck,speck*(.8+.45*hash(seed+41)));
   }
  }
  ctx.globalAlpha=opacity;
  return;
 }
 if(tool==='charcoal'){
  // Deposito granulare sulla trama del foglio: il rumore dipende dalle
  // coordinate assolute, quindi non cambia casualmente a ogni passaggio.
  const isCharcoal=tool==='charcoal';
  const d=Math.hypot(b.x-a.x,b.y-a.y);
  const f=clamp(flow,.01,1),g=clamp(grain,0,1),h=clamp(hardness,0,1);
  const paperScale=paper==='rough'?0.56:paper==='fine'?2.1:1.05;
  const compressed=charcoalType==='compressed',side=charcoalContact==='side',tilt=1+Math.min(1,Math.hypot(tiltX,tiltY)/65)*tiltEffect*.6;
  const radius=Math.max(.6,w*.5*(side?1.65:1)*tilt),step=Math.max(.75,Math.min(3,radius*.24));
  const count=Math.max(1,Math.ceil(d/step));
  const cell=Math.max(.7,Math.min(2.5,radius/13));
  for(let i=0;i<=count;i++){
   const t=i/count,cx=a.x+(b.x-a.x)*t,cy=a.y+(b.y-a.y)*t;
   const particles=Math.min(compressed?260:180,Math.max(24,Math.ceil(radius*radius*(compressed?2.2:1.5)*(.45+.55*f))));
   for(let j=0;j<particles;j++){
    const seed=Math.floor(cx*3.7+cy*9.1+i*97+j*131);
    const rad=Math.sqrt(hash(seed))*radius,ang=hash(seed+13)*Math.PI*2;
    const dx=Math.cos(ang)*rad,dy=Math.sin(ang)*rad,angle=Math.atan2(b.y-a.y,b.x-a.x);const x=cx+dx*Math.cos(angle)-dy*(side?1:.75)*Math.sin(angle),y=cy+dx*Math.sin(angle)+dy*(side?1:.75)*Math.cos(angle);
    const px=Math.floor(x*paperScale),py=Math.floor(y*paperScale);
    const tooth=hash(px*71.13+py*131.71);
    const fiber=hash(px*23.71+py*39.37+11);
    // I solchi della carta restano più chiari; le creste raccolgono pigmento.
    const coverage=clamp((.68+.30*f)*(1-g*.43)+.12+(compressed?.12:-.06)+(paper==='rough'?-.09:paper==='fine'?.07:0),0,1);
    if(tooth>coverage||fiber<g*.20)continue;
    const edge=Math.pow(Math.max(0,1-rad/radius),.35+(1-h)*.85);
    const alpha=clamp(opacity*(.35+.65*f)*(compressed?1.15:.60)*(side?.85:1)*(.52+.48*tooth)*(.42+.58*edge)*Math.pow(pressure,1.55),0,.95);
    if(alpha<.006)continue;
    ctx.globalAlpha=alpha;
    const speck=cell*(compressed?1.15:1.2)*(.75+.65*hash(seed+37));
    ctx.fillRect(x-speck/2,y-speck/2,speck,speck*(isCharcoal?.70:1.05));
   }
  }
  ctx.globalAlpha=opacity;
  return;
 }
 if(tool==='air'){
  const d=Math.hypot(b.x-a.x,b.y-a.y),steps=Math.max(1,Math.ceil(d/3));
  for(let i=0;i<=steps;i++){const t=i/steps,x=a.x+(b.x-a.x)*t,y=a.y+(b.y-a.y)*t;
   for(let j=0;j<Math.min(70,Math.max(8,size));j++){const rad=Math.sqrt(Math.random())*size/2,ang=Math.random()*Math.PI*2;ctx.globalAlpha=opacity*.1*flow;ctx.fillRect(x+Math.cos(ang)*rad,y+Math.sin(ang)*rad,1.4,1.4)}}return;
 }
 ctx.globalAlpha=opacity*(tool==='marker'?1:flow);
 if(tool==='brush'&&hardness<.6){ctx.shadowColor=color;ctx.shadowBlur=(1-hardness)*w*.7}
 ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();
 if(Math.hypot(b.x-a.x,b.y-a.y)<.5){ctx.beginPath();ctx.arc(b.x,b.y,w/2,0,Math.PI*2);ctx.fill()}
}
