/*
 * Felt — app.js: reads a moving body (synthetic, BVH file or live feed) as wool,
 * through the stages of wet felting, on a desktop, a phone or the Igloo walls.
 * Controls come from settings.js (same panel as Spot).
 */
{

const $=s=>document.querySelector(s);
const art=$('#art'),ov=$('#ov'),stage=$('#stage');
const ax=art.getContext('2d'),ox=ov.getContext('2d');
const PAL={undyed:{bg:'#14120f',c:['#f1ebdd','#cbbfa9','#9a8a74','#6d5f50']},indigo:{bg:'#0a0f1f',c:['#e4e9f6','#7d93d4','#3b5bb0','#b9c6e6']},madder:{bg:'#190d0b',c:['#f5e6da','#d2513f','#9a2f25','#e7ab92']},weld:{bg:'#12110a',c:['#f4ecc8','#d9b437','#8f7a1e','#e8d58a']},cochineal:{bg:'#170a10',c:['#f7e1ea','#c8285a','#8a1238','#ee9ab4']},walnut:{bg:'#100c09',c:['#eadccb','#9b7653','#6b4c33','#c9ab8a']},logwood:{bg:'#110b18',c:['#ece2f4','#7b4fa3','#4e2c70','#bfa0d8']},onion:{bg:'#160e07',c:['#fbe9d2','#e08a2c','#a8561a','#f2bd7c']},lichen:{bg:'#120a14',c:['#f3e1f0','#b0558f','#7a2f63','#dda3cb']},oakgall:{bg:'#0d0e0e',c:['#e6e6e1','#8d918f','#5a5f5f','#b9bcb7']},fleece:{bg:'#ebe5d7',c:['#26211b','#5a4d40','#8b7a65','#3b3a55']}};
const S={mode:'felt',paused:false};
let W=1,H=1,dpr=1,T=0;
const TAU=Math.PI*2;
let dyeK=null,cyLen=12;const DYES=['undyed','madder','onion','weld','walnut','cochineal','lichen','logwood','indigo','oakgall'],dye=()=>PAL[dyeK||S.pal].c;
const msg=t=>{const el=$('#cpBvhStatus');if(el)el.textContent=t;const w=$('#diagWarning');if(w){w.textContent=t;w.classList.toggle('hidden',!/Could not/.test(t))}};

function clearArt(){ax.globalAlpha=1;ax.fillStyle=PAL[S.pal].bg;ax.fillRect(0,0,W,H);parts=[];if(DN)DN.fill(0);OD=[];if(WT)WT.fill(0);WD=[];wStat=[0,0];SHP=null;SHF=[];}
/* ---------- stage profiles (as Spot): desktop fits the window; phone and igloo are fixed sizes ---------- */
const Q=new URLSearchParams(location.search);
const TOUCH=matchMedia('(pointer: coarse)').matches;
const PROFILES={phone:{w:1080,h:1920,label:'Phone 1080 × 1920'},igloo:{w:11520,h:1038,walls:6,label:'Igloo walls 11520 × 1038'},desktop:{label:'Desktop, fits the window'}};
const PROFILE_KEY=PROFILES[Q.get('stage')]?Q.get('stage'):(TOUCH&&Math.min(innerWidth,innerHeight)<600?'phone':'desktop');
const PROFILE=PROFILES[PROFILE_KEY],PREVIEW=PROFILE_KEY==='igloo'&&Q.has('preview');
function resize(){
 let w,h;
 if(PROFILE.w){w=PROFILE.w;h=PROFILE.h}else{const r=Math.min(2,devicePixelRatio||1);w=Math.max(2,Math.round(stage.clientWidth*r));h=Math.max(2,Math.round(stage.clientHeight*r))}
 dpr=Math.max(1,Math.min(3,Math.min(w,h)/700));
 if(w===W&&h===H)return;
 const old=document.createElement('canvas');old.width=W;old.height=H;old.getContext('2d').drawImage(art,0,0);
 art.width=ov.width=W=w;art.height=ov.height=H=h;
 document.body.style.setProperty('--stage-aspect',W/H);
 clearArt();ax.drawImage(old,0,0,W,H);initField();prevS=null;
}

/* ---------- vectors ---------- */
const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],mul=(a,s)=>[a[0]*s,a[1]*s,a[2]*s];
const norm=a=>{const l=Math.hypot(a[0],a[1],a[2])||1;return mul(a,1/l)};
const mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];

/* ---------- synthetic walker (guess at plausible movement, not capture) ---------- */
const SYN={parent:[-1,0,1,2,2,4,5,2,7,8,0,10,11,0,13,14],group:[0,0,0,0,1,1,1,1,1,1,2,2,2,2,2,2],weight:[.1,.2,.3,.4,.3,.6,1,.3,.6,1,.2,.5,.9,.2,.5,.9],names:['hips','spine','neck','head','l shoulder','l elbow','l hand','r shoulder','r elbow','r hand','l hip','l knee','l foot','r hip','r knee','r foot']};
// each load starts somewhere new in the cycles, and tempo and facing drift on a slow random walk, so no two runs match
let syn={t:Math.random()*3000,psi:Math.random()*Math.PI*2,ph:0,r:1,rv:0,hw:0,hv:0};
function synDrift(dt){syn.rv+=(Math.random()-.5)*dt*.4-(syn.r-1)*dt*.15;syn.rv*=Math.pow(.6,dt);syn.r=Math.max(.65,Math.min(1.35,syn.r+syn.rv*dt));
 syn.hv+=(Math.random()-.5)*dt*.6-syn.hw*dt*.04;syn.hv*=Math.pow(.7,dt);syn.hw+=syn.hv*dt;return dt*syn.r}
function synth(dt){
 const t=(syn.t+=synDrift(dt));
 const w=Math.max(0,Math.min(1,.6+.8*Math.sin(t*.23)));
 const R=S.dist*(1+.15*Math.sin(t*.11));
 syn.psi+=w*1.1*dt/R;syn.ph+=dt*5.6*(.35+.65*w);
 const p=syn.ph,amp=.15+.85*w,hy=.95+.03*Math.cos(2*p)*amp;
 const lift=[Math.max(0,Math.sin(t*.37))**3,Math.max(0,Math.sin(t*.29+2))**3];
 const L=[[0,hy,0],[0,hy+.3,.02],[0,hy+.55,.03],[0,hy+.75,.05]];
 const arm=(sx,ph,lf)=>{const sh=[sx*.19,hy+.5,.02],sw=-.4*amp*Math.sin(ph);
  const d1=norm(mix([0,-Math.cos(sw),Math.sin(sw)],[sx*.8,.55,.25],lf)),el=add(sh,mul(d1,.3));
  const e=sw+.35+.25*amp,d2=norm(mix([0,-Math.cos(e),Math.sin(e)],[sx*.5,.85,.2],lf));return[sh,el,add(el,mul(d2,.28))]};
 const leg=(sx,ph)=>{const a=.45*amp*Math.sin(ph),b=(.2+.7*Math.max(0,Math.sin(ph+1.2)))*amp+.05,hip=[sx*.1,hy-.05,0];
  const kn=[hip[0],hip[1]-.45*Math.cos(a),hip[2]+.45*Math.sin(a)];return[hip,kn,[kn[0],kn[1]-.45*Math.cos(a-b),kn[2]+.45*Math.sin(a-b)]]};
 L.push(...arm(1,p+Math.PI,lift[0]),...arm(-1,p,lift[1]),...leg(1,p),...leg(-1,p+Math.PI));
 const h=-syn.psi+.9*Math.sin(t*.17)*(1-w)+syn.hw*.5,c=Math.cos(h),s=Math.sin(h),pos=[R*Math.cos(syn.psi),0,R*Math.sin(syn.psi)];
 const pts=L.map(q=>[pos[0]+q[0]*c+q[2]*s,q[1],pos[2]-q[0]*s+q[2]*c]);
 return{pts,parent:SYN.parent,group:SYN.group,weight:SYN.weight,heading:h,root:0,info:'Synthetic walker · 16 joints + 8 hem points'};
}

/* ---------- performer in place: steps, sway, arm gestures (scripted guess, not capture) ---------- */
function perform(dt){
 const t=(syn.t+=synDrift(dt)),st=.5+.5*Math.sin(t*.19),ph=t*2.4,crouch=Math.max(0,Math.sin(t*.13))**4;
 const sway=.08*Math.sin(ph/2)*st+.05*Math.sin(t*.4);
 const hy=.95-.04*st+.02*Math.sin(t*.9)-.15*crouch;
 const bx=.12*Math.sin(t*.5),bz=.1*Math.sin(t*.37)+.12*crouch,tw=.45*Math.sin(t*.31);
 const L=[[sway,hy,0],[sway+bx*.4,hy+.3,bz*.4],[sway+bx,hy+.55,bz],[sway+bx*1.3,hy+.75,bz*1.3+.03]];
 const arm=(sx,o)=>{const nk=L[2],sh=[nk[0]+sx*.19*Math.cos(tw),nk[1]-.05,nk[2]-sx*.19*Math.sin(tw)];
  const w1=.5+.5*Math.sin(t*.43+o),w2=.5+.5*Math.sin(t*.29+o*2),w3=.5+.5*Math.sin(t*.53+o*.5),wc=.5+.5*Math.sin(t*.21+o);
  let d1=[0,0,0];[[[sx*.2,1,0],w1*w1],[[0,.1,1],w2*w2],[[sx,.1,0],w3*w3],[[sx*.1,-1,.1],1.3*(1-w1)],[[sx*.6*Math.cos(t*1.3+o),.6*Math.sin(t*1.3+o),.3],wc*wc]].forEach(([d,w])=>{d1=add(d1,mul(d,w))});
  d1=norm(d1);const el=add(sh,mul(d1,.3)),bend=.3*(.5+.5*Math.sin(t*.7+o));
  return[sh,el,add(el,mul(norm(mix(d1,[0,.6,1],bend)),.28))]};
 const leg=(sx,k)=>{const a=k*1.1,b=k*2,hip=[L[0][0]+sx*.1,hy-.05,0];
  const kn=[hip[0],hip[1]-.45*Math.cos(a),hip[2]+.45*Math.sin(a)];return[hip,kn,[kn[0],kn[1]-.45*Math.cos(a-b),kn[2]+.45*Math.sin(a-b)]]};
 L.push(...arm(1,0),...arm(-1,1.7),...leg(1,Math.max(0,Math.sin(ph))*st*.6),...leg(-1,Math.max(0,-Math.sin(ph))*st*.6));
 const h=1.2*Math.sin(t*.05)+.3*tw+syn.hw,c=Math.cos(h),s=Math.sin(h),pos=[0,0,-S.dist];
 const pts=L.map(q=>[pos[0]+q[0]*c+q[2]*s,q[1],pos[2]-q[0]*s+q[2]*c]);
 return{pts,parent:SYN.parent,group:SYN.group,weight:SYN.weight,heading:h,root:0,info:'Performer in place · 16 joints + 8 hem points'};
}

/* ---------- BVH ---------- */
let B=null,bt=0;
function parseBVH(txt){
 const tk=txt.split(/\s+/).filter(Boolean);let i=0;const J=[];
 function node(name,parent,end){
  const j={name,parent,off:[0,0,0],ch:[],end},id=J.push(j)-1;
  if(tk[i++]!=='{')throw Error('hierarchy is malformed');
  while(i<tk.length&&tk[i]!=='}'){const w=tk[i++];
   if(w==='OFFSET'){j.off=[+tk[i],+tk[i+1],+tk[i+2]];i+=3}
   else if(w==='CHANNELS'){const n=+tk[i++];j.ch=tk.slice(i,i+n);i+=n}
   else if(w==='JOINT')node(tk[i++],id,false);
   else if(w==='End'){i++;node(name+'_end',id,true)}}
  i++;
 }
 while(i<tk.length&&tk[i]!=='ROOT')i++;
 if(i>=tk.length)throw Error('no ROOT joint found');
 i++;node(tk[i++],-1,false);
 while(i<tk.length&&tk[i]!=='MOTION')i++;
 if(i>=tk.length)throw Error('no MOTION section');
 i+=3;const ft=+tk[i+2];i+=3;
 const nc=J.reduce((a,j)=>a+j.ch.length,0),nF=Math.floor((tk.length-i)/nc);
 if(!nF)throw Error('no frames');
 const data=new Float32Array(nF*nc);for(let k=0;k<data.length;k++)data[k]=+tk[i++];
 return{J,nF,ft:ft>0?ft:1/30,nc,data};
}
const rotM=(a,deg)=>{const r=deg*Math.PI/180,c=Math.cos(r),s=Math.sin(r);return a==='X'?[1,0,0,0,c,-s,0,s,c]:a==='Y'?[c,0,s,0,1,0,-s,0,c]:[c,-s,0,s,c,0,0,0,1]};
function mm(a,b){const r=[];for(let i=0;i<3;i++)for(let j=0;j<3;j++)r.push(a[i*3]*b[j]+a[i*3+1]*b[3+j]+a[i*3+2]*b[6+j]);return r}
const mv=(m,v)=>[m[0]*v[0]+m[1]*v[1]+m[2]*v[2],m[3]*v[0]+m[4]*v[1]+m[5]*v[2],m[6]*v[0]+m[7]*v[1]+m[8]*v[2]];
function fk(f){
 const P=[],R=[];let c=f*B.nc;
 B.J.forEach((j,k)=>{let p=j.off.slice(),m=[1,0,0,0,1,0,0,0,1];
  for(const ch of j.ch){const v=B.data[c++];if(/position/i.test(ch))p['XYZ'.indexOf(ch[0].toUpperCase())]+=v;else m=mm(m,rotM(ch[0].toUpperCase(),v))}
  if(j.parent<0){P[k]=p;R[k]=m}else{P[k]=add(P[j.parent],mv(R[j.parent],p));R[k]=mm(R[j.parent],m)}});
 return P;
}
function loadBVH(txt,name){
 const nb=parseBVH(txt),prev=B;B=nb;
 try{const P0=fk(0);let lo=1e9,hi=-1e9;P0.forEach(p=>{lo=Math.min(lo,p[1]);hi=Math.max(hi,p[1])});
  B.s=1.7/((hi-lo)||1);B.c=[P0[0][0],lo,P0[0][2]];}catch(e){B=prev;throw e}
 B.name=name||'BVH';
 B.parent=B.J.map(j=>j.parent);
 B.group=B.J.map((j,k)=>k===0?0:/hand|arm|shoulder|elbow|wrist|finger|thumb|clav|collar/i.test(j.name)?1:/leg|thigh|knee|foot|toe|ankle|hip/i.test(j.name)?2:0);
 B.weight=B.J.map(j=>/hand|wrist|finger|thumb|foot|toe|ankle|_end/i.test(j.name)?.9:/fore|elbow|knee|leg|arm/i.test(j.name)?.6:.2);
 bt=0;
 setSrc('bvh');msg(`Loaded ${B.name}: ${B.J.length} joints, ${B.nF} frames at ${Math.round(1/B.ft)} fps.`);
}
function bvh(dt){
 bt+=dt;const f=Math.floor(bt/B.ft)%B.nF,P=fk(f);
 return{pts:P.map(p=>[(p[0]-B.c[0])*B.s,(p[1]-B.c[1])*B.s,(p[2]-B.c[2])*B.s-S.dist]),parent:B.parent,group:B.group,weight:B.weight,heading:0,root:0,info:`${B.name} · frame ${f+1}/${B.nF} · ${B.J.length} joints`};
}

/* ---------- live hook ---------- */
let live=null;
window.felt={
 push(points,parent){if(!Array.isArray(points)||!points.length)return;const n=points.length;
  live={pts:points.map(p=>[+p[0]||0,+p[1]||0,+p[2]||0]),parent:parent||new Array(n).fill(-1),group:points.map((_,i)=>i%3),weight:new Array(n).fill(.6),heading:0,root:0,info:`Live feed · ${n} points`};
  if(S.src!=='live')setSrc('live')},
 loadBVH
};
function getFrame(dt){const F=S.src==='camera'&&CAM.on?camFrame(dt):S.src==='bvh'&&B?bvh(dt):S.src==='live'&&live?live:S.src==='synth'?synth(dt):perform(dt);
 if(S.spread!==1){const r=F.pts[F.root];F.pts=F.pts.map(p=>[r[0]+(p[0]-r[0])*S.spread,r[1]+(p[1]-r[1])*S.spread,r[2]+(p[2]-r[2])*S.spread])}
 return F}

/* ---------- device camera: body and hand tracking in the browser (MediaPipe, self-hosted in vendor/; nothing leaves the device) ---------- */
const CAM={on:false,video:null,pose:null,hands:null,stream:null,loading:false,lastT:-1,last:null,nHands:0};
const CAM_PARENT=[-1,0,1,1,3,4,5,1,7,8,9,0,11,12,0,14,15,5,5,5,5,5,9,9,9,9,9];
const CAM_GROUP=[0,0,0,1,1,1,1,1,1,1,1,2,2,2,2,2,2,1,1,1,1,1,1,1,1,1,1];
const CAM_WEIGHT=[.1,.2,.4,.3,.6,1,1,.3,.6,1,1,.2,.5,.9,.2,.5,.9,1,1,1,1,1,1,1,1,1,1];
const TIPS=[4,8,12,16,20];
function camFrame(dt){
 const v=CAM.video;
 if(v&&v.readyState>=2&&v.currentTime!==CAM.lastT){
  CAM.lastT=v.currentTime;const now=performance.now();
  const r=CAM.pose.detectForVideo(v,now),wl=r.worldLandmarks&&r.worldLandmarks[0],il=r.landmarks&&r.landmarks[0];
  if(wl){
   const c=l=>[-l.x,.95-l.y,-S.dist-l.z],m=(a,b)=>mix(c(wl[a]),c(wl[b]),.5);
   const P=[m(23,24),m(11,12),c(wl[0]),c(wl[11]),c(wl[13]),c(wl[15]),c(wl[19]),c(wl[12]),c(wl[14]),c(wl[16]),c(wl[20]),c(wl[23]),c(wl[25]),c(wl[27]),c(wl[24]),c(wl[26]),c(wl[28])];
   const tips=[[],[]];CAM.nHands=0;
   if(CAM.hands){const h=CAM.hands.detectForVideo(v,now);
    (h.worldLandmarks||[]).forEach((hw,k)=>{const hi=h.landmarks[k];if(!hi||!il)return;
     const side=Math.abs(hi[0].x-il[15].x)<Math.abs(hi[0].x-il[16].x)?0:1;if(tips[side].length)return;CAM.nHands++;
     const w=P[side?9:5];tips[side]=TIPS.map(t=>[w[0]-(hw[t].x-hw[0].x),w[1]-(hw[t].y-hw[0].y),w[2]-(hw[t].z-hw[0].z)])})}
   for(const sd of [0,1])if(!tips[sd].length)tips[sd]=TIPS.map(()=>P[sd?9:5].slice());
   if(S.camBody==='upper'){P[12]=P[13]=P[11].slice();P[15]=P[16]=P[14].slice()} // upper body only: the legs fold into the hips
   CAM.last=P.concat(tips[0],tips[1]);
  }
 }
 if(!CAM.last){const F=perform(dt);F.info='Camera on · looking for a body (showing the performer)';return F}
 return{pts:CAM.last.map(p=>p.slice()),parent:CAM_PARENT,group:CAM_GROUP,weight:CAM_WEIGHT,heading:0,root:0,info:`Camera · 17 body points + fingertips · ${CAM.nHands} hand${CAM.nHands===1?'':'s'} found`};
}
async function mkTask(mp,cls,fs,model,extra){
 try{return await cls.createFromOptions(fs,{baseOptions:{modelAssetPath:model,delegate:'GPU'},runningMode:'VIDEO',...extra})}
 catch(e){return await cls.createFromOptions(fs,{baseOptions:{modelAssetPath:model,delegate:'CPU'},runningMode:'VIDEO',...extra})}
}
async function startCamera(){
 if(CAM.loading||CAM.on)return;CAM.loading=true;msg('Starting the camera…');
 try{
  if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia)throw Error('this browser has no camera access here (it needs https)');
  // widest picture the camera gives: 16:9 at 720p (most webcams crop the sides at 4:3), no browser crop, and the zoom at its minimum
  CAM.stream=await navigator.mediaDevices.getUserMedia({video:{width:{ideal:1280},height:{ideal:720},aspectRatio:{ideal:16/9},resizeMode:{ideal:'none'},facingMode:'user'},audio:false}).catch(()=>navigator.mediaDevices.getUserMedia({video:{facingMode:'user'},audio:false}));
  try{const tr=CAM.stream.getVideoTracks()[0],cp=tr.getCapabilities?tr.getCapabilities():{};if(cp.zoom)await tr.applyConstraints({advanced:[{zoom:cp.zoom.min}]})}catch(e){}
  if(!CAM.video){const v=document.createElement('video');v.id='camPreview';v.muted=true;v.playsInline=true;v.setAttribute('aria-label','Camera picture: click to switch between upper body and full body');v.title='Click: upper body (landscape) / full body (portrait)';v.addEventListener('click',()=>{const u=S.camBody!=='upper';setInput('ctrlCamBody',u?'upper':'full');msg(u?'Upper body, landscape.':'Full body, portrait.')});document.body.appendChild(v);CAM.video=v}
  CAM.video.srcObject=CAM.stream;await CAM.video.play();
  if(!CAM.pose){msg('Loading body and hand tracking (about 35 MB, once)…');
   const mp=await import(new URL('vendor/mediapipe/vision_bundle.mjs',location.href).href);
   const fs=await mp.FilesetResolver.forVisionTasks(new URL('vendor/mediapipe/wasm',location.href).href);
   // the full model holds on to a body framed close or cut off by the edge better than lite; low thresholds keep part-seen limbs
   const pt={numPoses:1,minPoseDetectionConfidence:.3,minPosePresenceConfidence:.3,minTrackingConfidence:.3};
   CAM.pose=await mkTask(mp,mp.PoseLandmarker,fs,'vendor/mediapipe/pose_landmarker_full.task',pt).catch(()=>mkTask(mp,mp.PoseLandmarker,fs,'vendor/mediapipe/pose_landmarker_lite.task',pt));
   CAM.hands=await mkTask(mp,mp.HandLandmarker,fs,'vendor/mediapipe/hand_landmarker.task',{numHands:2,minHandDetectionConfidence:.35,minHandPresenceConfidence:.35,minTrackingConfidence:.35}).catch(()=>null)}
  CAM.on=true;CAM.last=null;setSrc('camera');camPreview();
  msg('Camera on. Tracking runs on this device: nothing is recorded or sent. Move your arms and hands.');
 }catch(err){msg('Could not start the camera: '+(err.message||err));stopCamera()}
 CAM.loading=false;updBar();
}
function stopCamera(){CAM.on=false;if(CAM.stream)CAM.stream.getTracks().forEach(t=>t.stop());CAM.stream=null;if(CAM.video)CAM.video.srcObject=null;camPreview();if(S.src==='camera')setSrc('perform');updBar()}
function camPreview(){if(CAM.video){CAM.video.hidden=!(CAM.on&&S.campv);CAM.video.classList.toggle('portrait',S.camBody!=='upper')}}
const toggleCamera=()=>CAM.on?stopCamera():startCamera();

/* ---------- robe hem: lagging ring hung from the hips ---------- */
const HEM=8;let hem=null;
function updHem(root,heading){
 const k=.09*(1-S.drag*.85),A=[];
 for(let i=0;i<HEM;i++){const a=i/HEM*TAU+heading;A.push([root[0]+Math.cos(a)*.3,root[1]-(S.src==='camera'&&S.camBody==='upper'?.12:.55),root[2]+Math.sin(a)*.3])}
 if(!hem)hem=A.map(a=>({p:a.slice(),v:[0,0,0]}));
 hem.forEach((h,i)=>{for(let d=0;d<3;d++){h.v[d]=h.v[d]*.88+(A[i][d]-h.p[d])*k;h.p[d]+=h.v[d]}});
}

/* ---------- projection ---------- */
let yOff=0;const camFr=()=>S.src==='camera'&&CAM.on&&!!CAM.last;const wrapY=y=>S.wander>0&&!camFr()?((y+yOff)%H+H)%H:y;
/* With the camera on the figure is framed, not panned: no height wander or 360° drift, and the view widens at
   once if a limb would leave the screen, then eases back in slowly, so nothing bleeds off the edge. */
let CF=null;
function camFit(pts){let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(const p of pts){x0=Math.min(x0,p[0]);x1=Math.max(x1,p[0]);y0=Math.min(y0,p[1]);y1=Math.max(y1,p[1])}
 const m=.12;x0-=m;x1+=m;y0-=m;y1+=m;if(!CF){CF={x0,x1,y0,y1};return}
 const e=(a,b,out)=>out?b:a+(b-a)*.01;CF.x0=e(CF.x0,x0,x0<CF.x0);CF.y0=e(CF.y0,y0,y0<CF.y0);CF.x1=e(CF.x1,x1,x1>CF.x1);CF.y1=e(CF.y1,y1,y1>CF.y1)}
// Upper body: a fixed frame set by the body's own reach, centred on the shoulders. Arms straight out to the
// side touch the side edges, straight up the top, hanging down the bottom (the frame stretches to the canvas).
let CU=null;
function camUpper(pts){const d=(a,b)=>Math.hypot(pts[a][0]-pts[b][0],pts[a][1]-pts[b][1],pts[a][2]-pts[b][2]);
 const arm=((d(3,4)+d(4,5)+d(5,6))+(d(7,8)+d(8,9)+d(9,10)))/2,sh=d(3,7)/2,cx=(pts[3][0]+pts[7][0])/2,cy=(pts[3][1]+pts[7][1])/2;
 if(!CU)CU={arm,sh,cx,cy};else{CU.arm+=(arm-CU.arm)*.02;CU.sh+=(sh-CU.sh)*.02;CU.cx+=(cx-CU.cx)*.03;CU.cy+=(cy-CU.cy)*.03}}
function projCam(p){
 if(CU&&S.camBody==='upper'){const rx=(CU.sh+CU.arm)*.92,ry=CU.arm*.92,m=2*dpr;
  return[Math.max(m,Math.min(W-m,W/2+(p[0]-CU.cx)/rx*W/2)),Math.max(m,Math.min(H-m,H/2-(p[1]-CU.cy)/ry*H/2))]}const w=Math.max(.6,CF.x1-CF.x0),h=Math.max(.6,CF.y1-CF.y0),s=Math.min(W*.9/w,H*.9/h);return[W/2+(p[0]-(CF.x0+CF.x1)/2)*s,H/2-(p[1]-(CF.y0+CF.y1)/2)*s]} // height wander: the whole figure drifts up and down, wrapping top to bottom
function proj(p){
 if(CF&&camFr())return projCam(p);
 if(S.proj==='wrap'){const th=(Math.atan2(p[0],-p[2])+T*S.drift*Math.PI/180+Math.PI)%TAU-Math.PI,el=Math.atan2(p[1]-1.2,Math.hypot(p[0],p[2]));return[(th/TAU+.5)*W,wrapY(H/2-el/(S.vfov*Math.PI/180)*H)]}
 const s=Math.min(H/(2.4*S.spread),W/2/(S.dist*1.3+.6));return[W/2+p[0]*s,wrapY(H*.46-(p[1]-.95)*s)];
}
const ok=(a,b)=>Math.abs(a[0]-b[0])<W*.4&&Math.abs(a[1]-b[1])<H*.4;

/* ---------- interpretations ---------- */
let parts=[];
function feltMode(sp,pp,grp,sc=1,rec=false){
 if(pp)for(let i=0;i<sp.length;i++){const a=pp[i],b=sp[i];if(!ok(a,b))continue;
  const vx=b[0]-a[0],vy=b[1]-a[1];let n=Math.min(8,Math.hypot(vx,vy)/dpr*S.dens*.5+.04);
  while(n>0){if(n<1&&Math.random()>n)break;n--;parts.push({x:b[0],y:b[1],a:Math.atan2(vy,vx)+(Math.random()-.5)*2,l:40+Math.random()*90,g:grp[i]})}}
 if(parts.length>7000)parts.splice(0,parts.length-7000);
 const P=dye(),paths=[0,1,2,3].map(()=>new Path2D()),st=1.6*dpr*sc;
 for(const p of parts){const x0=p.x,y0=p.y;p.a+=(Math.random()-.5)*.9;p.x+=Math.cos(p.a)*st;p.y+=Math.sin(p.a)*st;p.l--;
  if(p.x<0||p.x>=W){if(S.proj==='wrap'){p.x=(p.x+W)%W}else p.l=0;continue}
  paths[p.g].moveTo(x0,y0);paths[p.g].lineTo(p.x,p.y);if(DN&&(S.resK||S.resL))DN[cellAt(p.x,p.y)]+=.03}
 parts=parts.filter(p=>p.l>0);
 ax.lineWidth=.6*dpr;ax.globalAlpha=.2;paths.forEach((pa,g)=>{ax.strokeStyle=P[g];ax.stroke(pa)});ax.globalAlpha=1;
}
let FX,FY,cols,rows,cell,fp=[];
function initField(){cell=22*dpr;cols=Math.ceil(W/cell)+1;rows=Math.ceil(H/cell)+1;FX=new Float32Array(cols*rows);FY=new Float32Array(cols*rows);fp=[]}
/* Moving joints push the air: their screen velocity is spread into a grid that decays. Used by Field and Keratin. */
function stir(sp,pp,decay){
 for(let i=0;i<FX.length;i++){FX[i]*=decay;FY[i]*=decay}
 if(pp)for(let i=0;i<sp.length;i++){const a=pp[i],b=sp[i];if(!ok(a,b))continue;
  const vx=(b[0]-a[0])/dpr,vy=(b[1]-a[1])/dpr,cx=Math.floor(b[0]/cell),cy=Math.floor(b[1]/cell);
  for(let dy=-4;dy<=4;dy++){const y=cy+dy;if(y<0||y>=rows)continue;
   for(let dx=-4;dx<=4;dx++){const x=((cx+dx)%cols+cols)%cols,f=Math.exp(-(dx*dx+dy*dy)/6)*.18;FX[y*cols+x]+=vx*f;FY[y*cols+x]+=vy*f}}}
}
function field(sp,pp){
 const N=1200+Math.round(S.dens*4800);
 while(fp.length<N)fp.push({x:Math.random()*W,y:Math.random()*H,l:Math.random()*200});
 if(fp.length>N)fp.length=N;
 stir(sp,pp,.96);
 const P=dye(),paths=[0,1,2,3].map(()=>new Path2D());
 for(const p of fp){
  const c=Math.min(rows-1,Math.max(0,p.y/cell|0))*cols+Math.min(cols-1,Math.max(0,p.x/cell|0));
  const n=Math.sin(p.x/dpr*.004+T*.15)+Math.cos(p.y/dpr*.006-T*.2);
  let vx=FX[c]+Math.cos(n*2)*.35,vy=FY[c]+Math.sin(n*2)*.35;const m=Math.hypot(vx,vy);if(m>8){vx*=8/m;vy*=8/m}
  const x0=p.x,y0=p.y;p.x+=vx*dpr;p.y+=vy*dpr;p.l--;
  if(p.l<0||p.y<0||p.y>H||(S.proj!=='wrap'&&(p.x<0||p.x>W))){p.x=Math.random()*W;p.y=Math.random()*H;p.l=100+Math.random()*200;continue}
  if(p.x<0||p.x>=W){p.x=(p.x+W)%W;continue}
  const g=m<.6?3:m<1.5?2:m<3?1:0;paths[g].moveTo(x0,y0);paths[g].lineTo(p.x,p.y)}
 ax.lineWidth=.8*dpr;paths.forEach((pa,g)=>{ax.globalAlpha=g===3?.05:.25;ax.strokeStyle=P[g];ax.stroke(pa)});ax.globalAlpha=1;
}
/* Flock: loose short fibres herd round the body like sheep. They drift together while the body
   is still, scatter from a big gesture, run with smooth movement and tumble with jerky movement,
   follow a leading hand a little behind it, then settle and mat into felt where they come to rest.
   Colour only shows how settled a fibre is: pale while loose, the full dye once it has matted. */
let flDraw=null;function drawFlock(){if(!flDraw||!S.flk)return;
 ox.lineWidth=.8*dpr;ox.lineCap='round';flDraw.cols.forEach(([col,al],g)=>{ox.globalAlpha=al;ox.strokeStyle=col;ox.stroke(flDraw.loose[g])});ox.globalAlpha=1;ox.lineCap='butt'}
let FL=[],flE=0,flJ=0,flLead=-1,flL=null,flPrevV=0;
function flock(sp,pp){
 const N=260+Math.round(S.dens*560),wrap=S.proj==='wrap';
 const spawn=(edge)=>{const y=H*(.15+Math.random()*.75),x=edge?(Math.random()<.5?-10:W+10):Math.random()*W;
  const q=Math.random()*TAU,rr=Math.sqrt(Math.random());return {x,y:edge?y:Math.random()*H,vx:0,vy:0,s:0,a:Math.random()*TAU,c:.6+Math.random()*.8,o:Math.random()*TAU,hx:Math.cos(q)*rr,hy:Math.sin(q)*rr}};
 while(FL.length<N)FL.push(spawn(false));if(FL.length>N)FL.length=N;
 if(!sp.length)return;
 // the body: where it is, how much it is moving, how jerky, and which hand is leading
 let cx=0,cy=0,E=0,best=-1,bv=0,y0=1e9,y1=-1e9;const sv=[];
 for(let i=0;i<sp.length;i++){cx+=sp[i][0];cy+=sp[i][1];let v=0;if(pp&&pp[i]&&ok(pp[i],sp[i]))v=Math.hypot(sp[i][0]-pp[i][0],sp[i][1]-pp[i][1])/dpr;sv.push(v);E+=v;y0=Math.min(y0,sp[i][1]);y1=Math.max(y1,sp[i][1]);if(v>bv){bv=v;best=i}}
 cx/=sp.length;cy/=sp.length;E/=sp.length;
 flJ=flJ*.92+Math.abs(E-flPrevV)*.08;flPrevV=E;flE=flE*.93+E*.07;
 if(best>=0&&(flLead<0||!sv[flLead]||bv>sv[flLead]*1.6))flLead=best;
 const lead=sp[flLead]||[cx,cy];if(!flL)flL=[lead[0],lead[1]];
 flL[0]+=(lead[0]-flL[0])*.035;flL[1]+=(lead[1]-flL[1])*.035; // the flock follows a little behind
 const pull=Math.min(1,flE/3),tx=cx+(flL[0]-cx)*pull,ty=cy+(flL[1]-cy)*pull,bh=Math.max(120*dpr,y1-y0)*.62;
 // neighbours through the grid: average heading and crowding per cell
 const n=cols*rows,AX=new Float32Array(n),AY=new Float32Array(n),CN=new Float32Array(n);
 for(const f of FL){const c=cellAt(f.x,f.y);AX[c]+=f.vx;AY[c]+=f.vy;CN[c]++}
 const P=dye(),loose=[new Path2D(),new Path2D(),new Path2D()],mat=new Path2D(),jit=Math.min(1,flJ*1.5),r0=110*dpr;
 const curl=(path,f,len)=>{const ca=Math.cos(f.a),sa=Math.sin(f.a),k=f.c;path.moveTo(f.x-ca*len,f.y-sa*len);
  path.quadraticCurveTo(f.x-sa*len*k,f.y+ca*len*k,f.x+ca*len,f.y+sa*len)};
 for(const f of FL){
  const c=cellAt(f.x,f.y);let dx=tx+f.hx*bh*.55-f.x,dy=ty+f.hy*bh-f.y; // each fibre keeps its own place in the herd round the body
 if(wrap&&Math.abs(dx)>W/2)dx-=Math.sign(dx)*W;
  const d=Math.hypot(dx,dy)||1,still=1-Math.min(1,flE/2.5);
  // cohesion: a gentle pull to the herd, firmer when the body is still
  const co=(.006+.018*still)*Math.min(1,d/r0);let ax_=dx/d*co*dpr*6,ay_=dy/d*co*dpr*6;
  // alignment with neighbours, which smooth movement strengthens
  if(CN[c]>1){ax_+=(AX[c]/CN[c]-f.vx)*.05*(1-jit);ay_+=(AY[c]/CN[c]-f.vy)*.05*(1-jit)}
  // crowding pushes apart a little, so the herd keeps some air in it
  if(CN[c]>6){ax_+=(Math.random()-.5)*.08*CN[c]/6;ay_+=(Math.random()-.5)*.08*CN[c]/6}
  // a moving joint startles fibres near it: the faster the gesture, the wider the scatter
  for(let i=0;i<sp.length;i++){const v=sv[i];if(v<1.2)continue;let jx=f.x-sp[i][0],jy=f.y-sp[i][1];if(wrap&&Math.abs(jx)>W/2)jx-=Math.sign(jx)*W;
   const R=(20+v*9)*dpr,q=jx*jx+jy*jy;if(q<R*R){const m=Math.sqrt(q)||1,k=(1-m/R)*Math.min(v,14)*.05;ax_+=jx/m*k;ay_+=jy/m*k;f.s*=.97}}
  // jerky movement tumbles them
  f.a+=(Math.random()-.5)*(.02+jit*.25);
  ax_+=Math.cos(f.o+T*.7)*.01*(1+jit*4);ay_+=Math.sin(f.o*1.3+T*.6)*.01*(1+jit*4);
  f.vx=(f.vx+ax_)*.95;f.vy=(f.vy+ay_)*.95;const m=Math.hypot(f.vx,f.vy),lim=2.4;if(m>lim){f.vx*=lim/m;f.vy*=lim/m}
  f.x+=f.vx*dpr;f.y+=f.vy*dpr;
  if(wrap)f.x=(f.x+W)%W;else if(f.x<-20||f.x>W+20){Object.assign(f,spawn(true));continue}
  if(f.y<-20||f.y>H+20){Object.assign(f,spawn(true));continue}
  // settling: slow, crowded fibres come to rest and begin to mat
  const calm=m<.35&&CN[c]>1;f.s=Math.min(1.2,Math.max(0,f.s+(calm?.0012+.0004*Math.min(CN[c],12):-.0012)));
  if(f.s>=1){curl(mat,f,(3+Math.random()*4)*dpr);if(DN&&DN.length===n)DN[c]+=.15;Object.assign(f,spawn(true));continue}
  curl(loose[f.s<.33?0:f.s<.66?1:2],f,3.2*dpr)}
 ax.lineWidth=.7*dpr;ax.globalAlpha=.32;ax.strokeStyle=P[1];ax.stroke(mat);ax.globalAlpha=1;
 flDraw={loose,cols:[[P[3],.32],[P[2],.42],[P[1],.55]]};
}
/* ---------- felting stages ---------- */
const STAGES={card:['Card','Sweeping movement combs the fleece: each place takes the direction it was last combed, and fibre builds into parallel drifts.'],lay:['Lay out','Fibres are laid in thin batts, each layer crossing the last.'],wet:['Wet','Warm soapy water: fibres soften, spread and darken.'],rub:['Rub','Agitation: fibres migrate, curl and begin to tangle.'],full:['Full','Rolling and throwing: the piece shrinks and compacts around the body.'],fibres:['Fibres','Free mode: each joint trails a bundle of strands that layer like batts.'],felt:['Felt','Free mode: moving joints shed fibres that curl and tangle.'],field:['Field','Free mode: the body stirs a loose field of fibre.'], staple:['Staple','Explore: smooth movement draws out long fibre; jerky movement leaves short tufts.'],
 crimp:['Crimp','Explore: the wave in wool; the slower the movement, the tighter the kink.'],
 carding:['Carding','Explore: sweeps comb loose fibre into parallel drifts.'],
 batt:['Batt','Explore: steady movement lays soft translucent sheets of roving.'],
 agitate:['Agitation','Explore: vigorous shaking knots the fibre fastest.'],
 fulling:['Fulling','Explore: gestures that keep returning to one spot draw the felt in and shrink it.'],
 migrate:['Migration','Explore: each part of the body lays its own dye, and movement bleeds them together.'],
 nuno:['Nuno','Explore: the body outline is a fine cloth; drifting fibres that touch it grip.'],
 shear:['Shear','Explore: each limb is a broad nib held at a set angle; what it cuts falls, tumbles and piles up at the foot of the page.'],
 resist:['Resist','Explore: a held pose blocks felting, leaving a void.'],
 year:['Flock year','the Graze flock through the year: two flocks meet, lambs join, the felt grows, and the flock crops it back.'],
 sheep:['Sheep','tupping, lambing, growing and shearing; the cycle clears and begins again.']};
const PROC=['card','lay','wet','rub','full'];
const hexA=(h,a)=>`rgba(${parseInt(h.slice(1,3),16)},${parseInt(h.slice(3,5),16)},${parseInt(h.slice(5,7),16)},${a})`;
function card(sp,pp,grp){
 if(!pp)return;const P=dye(),K=4+Math.round(S.dens*10);
 ax.lineWidth=.7*dpr;ax.globalAlpha=.28;
 for(let g=0;g<4;g++){ax.strokeStyle=P[g];ax.beginPath();
  for(let i=0;i<sp.length;i++){if(grp[i]!==g)continue;const a=pp[i],b=sp[i];if(!ok(a,b))continue;
   const dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy);if(l<.3*dpr)continue;
   const nx=-dy/l,ny=dx/l,w=Math.min(40*dpr,3*dpr+l*.8);
   for(let k=0;k<K;k++){const o=(k/(K-1)-.5)*w;ax.moveTo(a[0]-dx*.8+nx*o,a[1]-dy*.8+ny*o);ax.lineTo(b[0]+nx*o,b[1]+ny*o)}}
  ax.stroke()}
 ax.globalAlpha=1;
}
function lay(sp,pp){
 if(!pp)return;const P=dye(),L=Math.floor(T/6),th=(L%2?Math.PI/2:0)+.12*Math.sin(L*1.7),cx=Math.cos(th),cy=Math.sin(th);
 ax.lineWidth=.7*dpr;ax.globalAlpha=.22;ax.strokeStyle=P[L%4];ax.beginPath();
 for(let i=0;i<sp.length;i++){const a=pp[i],b=sp[i];if(!ok(a,b))continue;
  const v=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.min(10,Math.round(v/dpr*S.dens*.6+S.dens*1.5));
  for(let k=0;k<n;k++){const t=Math.random(),x=a[0]+(b[0]-a[0])*t+(Math.random()-.5)*24*dpr,y=a[1]+(b[1]-a[1])*t+(Math.random()-.5)*24*dpr,h=(8+Math.random()*22)*dpr;
   ax.moveTo(x-cx*h,y-cy*h);ax.lineTo(x+cx*h,y+cy*h)}}
 ax.stroke();ax.globalAlpha=1;
}
let wf=0;
function wet(sp,pp){
 const col=hexA(dye()[1],.05);ax.globalAlpha=1;
 for(let i=0;i<sp.length;i++){const b=sp[i],a=pp&&pp[i],v=a&&ok(a,b)?Math.hypot(b[0]-a[0],b[1]-a[1]):0,r=Math.min(70*dpr,18*dpr+v*1.5);
  const g=ax.createRadialGradient(b[0],b[1],0,b[0],b[1],r);g.addColorStop(0,col);g.addColorStop(1,'rgba(0,0,0,0)');ax.fillStyle=g;ax.fillRect(b[0]-r,b[1]-r,2*r,2*r)}
 if(++wf%5===0){ax.filter=`blur(${1.2*dpr}px)`;ax.drawImage(art,0,0);ax.filter='none'}
}
const tmp=document.createElement('canvas');let ff=0;
function full(sp,pp,grp){
 if(++ff%2===0&&sp.length){let cx=0,cy=0;sp.forEach(p=>{cx+=p[0];cy+=p[1]});cx/=sp.length;cy/=sp.length;
  if(tmp.width!==W||tmp.height!==H){tmp.width=W;tmp.height=H}
  const t=tmp.getContext('2d');t.clearRect(0,0,W,H);t.drawImage(art,0,0);
  const k=.996;ax.globalAlpha=1;ax.fillStyle=PAL[S.pal].bg;ax.fillRect(0,0,W,H);
  ax.setTransform(k,0,0,k,cx*(1-k),cy*(1-k));ax.drawImage(tmp,0,0);ax.setTransform(1,0,0,1,0,0)}
 feltMode(sp,pp,grp,.5);
}
const OFF=Array.from({length:768},()=>[Math.random()*2-1,Math.random()*2-1]);
function fibres(sp,pp,grp){
 if(!pp)return;const P=dye(),K=3+Math.round(S.dens*7);
 ax.lineWidth=.8*dpr;ax.globalAlpha=.3;
 for(let g=0;g<4;g++){ax.strokeStyle=P[g];ax.beginPath();
  for(let i=0;i<sp.length;i++){if(grp[i]!==g)continue;const a=pp[i],b=sp[i];if(!ok(a,b))continue;
   const r=Math.min(30*dpr,2*dpr+Math.hypot(b[0]-a[0],b[1]-a[1])*.6),th=T*.4+i,c=Math.cos(th),s=Math.sin(th);
   for(let k=0;k<K;k++){const o=OFF[(i*12+k)%OFF.length],x=(o[0]*c-o[1]*s)*r,y=(o[0]*s+o[1]*c)*r;
    ax.moveTo(a[0]+x,a[1]+y);ax.quadraticCurveTo((a[0]+b[0])/2+x+(Math.random()-.5)*r,(a[1]+b[1])/2+y+(Math.random()-.5)*r,b[0]+x,b[1]+y)}}
  ax.stroke()}
 ax.globalAlpha=1;
}
/* Keratin: odour drifts through the room; wool's keratin binds it. The fibre the
   body lays down (as in Felt) pulls odour in and locks it into the piece, so the
   denser the felt, the cleaner the air. Moving limbs waft the odour (stir()). Another form of resistance. */
let DN=null,OD=[],odT=0,odN=0,baN=0,odStat=[0,0];
const cellAt=(x,y)=>Math.min(rows-1,Math.max(0,y/cell|0))*cols+Math.min(cols-1,Math.max(0,x/cell|0));
const odSpawn=(b,x,y)=>({x:x??Math.random()*W,y:y??Math.random()*H,vx:0,vy:0,b,a:Math.random()*TAU});
/* Two kinds in the air. Odour: fine, quick, carried far by every gesture, and bound
   readily by keratin; it seeps back in from the room. Bacteria: larger, slow, barely
   wafted, harder to trap, and they multiply in open air but not inside the felt. */
/* Resistances run on top of any mode: the moving body lays fibre density into DN
   (plus Felt/Rub fibres, recorded in feltMode), and the air particles react to it. */
function layDN(sp,pp){
 if(!DN||DN.length!==cols*rows)DN=new Float32Array(cols*rows);
 if(pp)for(let i=0;i<sp.length;i++){const a=pp[i],b=sp[i];if(!ok(a,b))continue;
  const v=Math.hypot(b[0]-a[0],b[1]-a[1])/dpr,amt=.02*(1+v*.5)*(.5+S.dens),cx=Math.floor(b[0]/cell),cy=Math.floor(b[1]/cell);
  for(let dy=-2;dy<=2;dy++){const y=cy+dy;if(y<0||y>=rows)continue;for(let dx=-2;dx<=2;dx++){const x=((cx+dx)%cols+cols)%cols;DN[y*cols+x]+=amt*Math.exp(-(dx*dx+dy*dy)/3)}}}
 if(S.mode!=='field')stir(sp,pp,.93);
 if(!S.keep)for(let i=0;i<DN.length;i++)DN[i]*=.998;
}
function airStep(sp,pp,useO,useB){
 odN=300+Math.round(S.dens*1200);baN=Math.round(odN*.35);
 OD=OD.filter(o=>o.b?useB:useO);
 if(!OD.length){if(useO)for(let i=0;i<odN;i++)OD.push(odSpawn(false));if(useB)for(let i=0;i<baN;i++)OD.push(odSpawn(true))}
 let nO=0,nB=0;for(const o of OD)o.b?nB++:nO++;
 if(useO&&nO<odN&&++odT%4===0)OD.push(odSpawn(false));
 if(useB&&nB<3)OD.push(odSpawn(true));
 const lockO=new Path2D(),lockB=new Path2D(),r=1.3*dpr,D=k=>DN[k]||0,born=[];
 for(const o of OD){
  const c=cellAt(o.x,o.y),gx=D(c+1)-D(c-1),gy=D(c+cols)-D(c-cols),d=D(c);
  if(o.b){o.vx=o.vx*.9+(Math.random()-.5)*.12+gx*.25+FX[c]*.03;o.vy=o.vy*.9+(Math.random()-.5)*.12+gy*.25+FY[c]*.03;o.a+=(Math.random()-.5)*.2}
  else{o.vx=o.vx*.94+(Math.random()-.5)*.35+gx*.6+FX[c]*.12;o.vy=o.vy*.94+(Math.random()-.5)*.35+gy*.6+FY[c]*.12-.01}
  o.x+=o.vx*dpr;o.y+=o.vy*dpr;
  if(o.x<0||o.x>=W){if(S.proj==='wrap')o.x=(o.x+W)%W;else{o.vx*=-1;o.x=Math.min(W-1,Math.max(0,o.x))}}
  if(o.y<0||o.y>=H){o.vy*=-1;o.y=Math.min(H-1,Math.max(0,o.y))}
  if(Math.random()<Math.min(o.b?.2:.5,d*(o.b?.02:.06))){o.dead=true;if(o.b){lockB.moveTo(o.x+1.4*dpr,o.y);lockB.arc(o.x,o.y,1.4*dpr,0,TAU)}else lockO.rect(o.x-r/2,o.y-r/2,r,r)}
  else if(o.b&&nB+born.length<baN*1.6&&Math.random()<.0025/(1+d*20))born.push(odSpawn(true,o.x+(Math.random()-.5)*4*dpr,o.y+(Math.random()-.5)*4*dpr));
 }
 OD=OD.filter(o=>!o.dead).concat(born);
 nO=0;nB=0;for(const o of OD)o.b?nB++:nO++;
 odStat=[nO/odN,nB/baN];
 const P=dye();ax.globalAlpha=.9;ax.fillStyle=P[1];ax.fill(lockO);ax.globalAlpha=.55;ax.strokeStyle=P[3];ax.lineWidth=.7*dpr;ax.stroke(lockB);ax.globalAlpha=1;
}
/* Shed: water. Felt resists water but is not waterproof. Rain falls through the room
   under gravity. Where it lands on dense felt it beads and runs downhill over the felt's
   surface, following the density contours: it keeps to the felt, curving round thin
   gaps, and drops join into rivulets. Where the felt ends below it, water gathers at
   the lip and drips off the lowest edge, falling free again. Thin felt, or felt that is
   already wet, drinks the water instead and the wool darkens. */
let WD=[],WT=null,wStat=[0,0];
const WET=.3;
function dAt(x,y){ // bilinear density, so runs curve smoothly between grid cells
 const fx=Math.max(0,Math.min(cols-1.001,x/cell-.5)),fy=Math.max(0,Math.min(rows-1.001,y/cell-.5)),i=fx|0,j=fy|0,u=fx-i,v=fy-j,k=j*cols+i;
 return (DN[k]||0)*(1-u)*(1-v)+(DN[k+1]||0)*u*(1-v)+(DN[k+cols]||0)*(1-u)*v+(DN[k+cols+1]||0)*u*v}
function dGrad(x,y){const h=.5*cell;return [dAt(x+h,y)-dAt(x-h,y),dAt(x,y+h)-dAt(x,y-h)]}
// Probe directions, as angles from straight down. Past 90° the water is wrapping round under an edge.
const RUNDIR=[0,-.3,.3,-.6,.6,-.9,.9,-1.2,1.2,-1.5,1.5,-1.85,1.85,-2.2,2.2];
function rain(){
 if(!WT||WT.length!==cols*rows)WT=new Float32Array(cols*rows);
 const n=1+Math.round(S.dens*3);for(let i=0;i<n;i++)if(Math.random()<.6)WD.push({x:Math.random()*W,y:-5,vx:0,vy:2.6+Math.random()*.6,st:0,vol:1,tr:[]});
 const soak=new Path2D(),bg=PAL[S.pal].bg,step=.5*cell,own=new Map();let sh=0,so=0;
 for(const w of WD){
  const c=cellAt(w.x,w.y),d=dAt(w.x,w.y),px=w.x,py=w.y;
  if(w.st!==1){ // in the air: gravity plus the air moved by the body
   w.vx=w.vx*.95+FX[c]*.03;w.vy+=(3.2-w.vy)*.04; // a steady, unhurried fall
   if(d>WET&&!w.drip){ // lands: it sticks where it hits, no bounce, no sideways skid
    const wet=WT[c]/10,dA=Math.max(d,dAt(w.x,w.y+cell),dAt(w.x,w.y+2*cell),dAt(w.x,w.y+3*cell));
    if(Math.random()<Math.min(.95,dA/1.2)*Math.max(0,1-wet)){w.st=1;w.vx=0;w.vy=.3}
    else{w.dead=1;so++;WT[c]+=.3;soak.moveTo(w.x+3*dpr,w.y);soak.arc(w.x,w.y,(2+Math.random()*3)*dpr,0,TAU)}}
   if(w.drip&&d<WET*.5)w.drip=0; // clear of the felt it fell from: can land again lower down
  }else{
   // On the felt. Surface tension keeps water on the wool: it goes the most downhill way that
   // stays on felt, carrying on round an edge (sideways, then back under) rather than leaving it.
   const sp=1.1,vm=Math.hypot(w.vx,w.vy)||1;let best=null,bs=-9;
   for(const a of RUNDIR){const dx=Math.sin(a),dy=Math.cos(a),q=dAt(w.x+dx*step,w.y+dy*step);
    if(q<WET)continue;const sc=dy*1.5+(dx*w.vx+dy*w.vy)/vm*.7+Math.min(q,4)*.05;if(sc>bs){bs=sc;best=[dx,dy]}}
   if(d<WET){ // slipped onto the fuzzy fringe: wicked back towards the wool, never flung off
    const g=dGrad(w.x,w.y),gm=Math.hypot(g[0],g[1]);
    if(gm>1e-3){w.vx=w.vx*.85+g[0]/gm*.15;w.vy=w.vy*.85+(g[1]/gm+.1)*.15}else{w.st=0;w.drip=1;w.vx=0;w.vy=.3;sh++;w.tr=[]}}
   else if(best&&best[1]>-.35&&!(w.hold>0&&best[1]<.2)){w.vx=w.vx*.88+best[0]*sp*.12;w.vy=w.vy*.88+best[1]*sp*.12;w.hold=0}
   else{ // the lowest point it can reach: it hangs there as a pendant drop, wicking into the
         // wool and growing as other water joins it. Only a heavy drop breaks free and falls.
    w.vx*=.9;w.vy*=.9;w.hold=(w.hold||0)+1;
    if(w.vol>3.2||(w.vol>1.8&&w.hold>400)){w.st=0;w.drip=1;w.vx=0;w.vy=.3;sh++;w.tr=[]}}
   // the wool drinks: a lot where it is thin, a little where it is thick, more once it is wet
   const take=(.01*Math.max(0,1.6-d)+.0015+WT[c]*.0015)*(w.hold?1.6:1);w.vol-=take;WT[c]+=take;
   if(w.st===1&&w.vol<.12){w.dead=1;so++;soak.moveTo(w.x+2*dpr,w.y);soak.arc(w.x,w.y,2*dpr,0,TAU)}
   // drops meeting in the same cell join into a rivulet or a bigger pendant drop
   if(!w.dead&&w.st===1){const o=own.get(c);if(o&&!o.dead){o.vol+=w.vol;w.dead=1}else own.set(c,w)}
  }
  w.x+=w.vx*dpr;w.y+=w.vy*dpr;
  
  if(w.x<0||w.x>=W){if(S.proj==='wrap')w.x=(w.x+W)%W;else w.dead=1}
  if(w.y>H){if(w.st===1)sh++;w.dead=1}
 }
 wStat=[wStat[0]*.99+sh,wStat[1]*.99+so];
 WD=WD.filter(w=>!w.dead);if(WD.length>3000)WD.splice(0,WD.length-3000);
 for(let i=0;i<WT.length;i++)WT[i]*=.999;
 ax.globalAlpha=.12;ax.fillStyle=bg;ax.fill(soak);
 ax.globalAlpha=1;
}
/* Moths: clothes moths live on wool. Adults flutter about, drawn to the thickest felt, and lay eggs
   there; the larvae eat, leaving holes and thinning the felt, then become moths and breed again.
   Breeding sets how fast the colony grows; Amount sets how many there can be. */
let moG=0,moPv=null,MO=[],moStat=[0,0],LAY=[],ED=null,layT=0;
// The felt is built in layers (each dye, or every 20 s). A copy of the piece is kept as each new layer
// begins, so a larva eats the top layer first and then down through the older ones to the ground.
function snapLayer(){if(!(S.moth||S.carve||S.graze||S.mode==='year')||(S.carve&&cvOn)||GZ.length)return;const k=Math.min(1,2400/Math.max(W,H)),c=document.createElement('canvas');c.width=Math.round(W*k);c.height=Math.round(H*k);
 c.getContext('2d').drawImage(art,0,0,c.width,c.height);LAY.push(c);if(LAY.length>5)LAY.shift();layT=0}
function moths(){
 const cap=Math.round(4+S.mothAmt*220),D=(x,y)=>dAt(x,y),bg=PAL[S.pal].bg;
 if(!MO.length){const n=Math.round(2+S.mothAmt*8);let gx=0,gy=0;for(let i=0;i<n;i++){gx=Math.random()*W;gy=Math.random()*H*.8;MO.push({g:moG,x:gx+(Math.random()-.5)*40*dpr,y:gy+(Math.random()-.5)*40*dpr,vx:0,vy:0,ad:1,age:Math.random()*300,ph:Math.random()*TAU,food:0})}}

 if(!ED||ED.length!==cols*rows)ED=new Float32Array(cols*rows);for(let i=0;i<ED.length;i++)ED[i]*=.9995; // new felt slowly closes old holes
 
 const moDist=[];if(lastF){const sp=lastF.sp;if(moPv&&moPv.length===sp.length)for(let k=0;k<sp.length;k++)if(Math.hypot(sp[k][0]-moPv[k][0],sp[k][1]-moPv[k][1])>3*dpr)moDist.push(sp[k]);moPv=sp.map(q=>[q[0],q[1]])}
 const bites=[0,1,2,3,4,5].map(()=>new Path2D()),nb=[0,0,0,0,0,0],born=[];let na=0,nl=0;
 for(const m of MO){m.age++;
  if(m.ad){na++; // adult: flutters, wafted by the air, drawn up the felt's gradient
   const h=8*dpr,gx=D(m.x+h,m.y)-D(m.x-h,m.y),gy=D(m.x,m.y+h)-D(m.x,m.y-h),c=cellAt(m.x,m.y);
   m.vx=m.vx*.92+(Math.random()-.5)*.9+Math.max(-.15,Math.min(.15,gx*.05))+(FX?FX[c]*.04:0);m.vy=m.vy*.92+(Math.random()-.5)*.9+Math.max(-.15,Math.min(.15,gy*.05))+(FY?FY[c]*.04:0)-.01;
   for(const b of moDist){const dx=m.x-b[0],dy=m.y-b[1],d=Math.hypot(dx,dy)||1,R=50*dpr;if(d<R){m.vx+=dx/d*(1-d/R)*.5;m.vy+=dy/d*(1-d/R)*.5}} // a fast-moving limb disturbs them; they settle where the felt is left alone
   const s=Math.hypot(m.vx,m.vy);if(s>2.2){m.vx*=2.2/s;m.vy*=2.2/s}
   m.x+=m.vx*dpr;m.y+=m.vy*dpr;
   if(D(m.x,m.y)>1.2&&MO.length+born.length<cap&&Math.random()<S.mothBreed*.012)born.push({g:m.g,x:m.x,y:m.y,vx:0,vy:0,ad:0,age:0,ph:Math.random()*TAU,food:0,a:Math.random()*TAU});
   if(m.age>900+Math.random()*600)m.dead=1}
  else{nl++; // larva: creeps towards food and eats
   const d=D(m.x,m.y);m.a+=(Math.random()-.5)*.6;
   const ahead=D(m.x+Math.cos(m.a)*6*dpr,m.y+Math.sin(m.a)*6*dpr);if(ahead<d*.7)m.a+=Math.PI*(.5+Math.random()*.5);
   m.x+=Math.cos(m.a)*.25*dpr;m.y+=Math.sin(m.a)*.25*dpr;
   if(d>.15){const r=(1.4+Math.random()*1.6)*dpr,c=cellAt(m.x,m.y);ED[c]+=.012;const lv=Math.min(LAY.length,Math.floor(ED[c]/2.5)),q=bites[Math.min(5,lv)];nb[Math.min(5,lv)]++;q.moveTo(m.x+r,m.y);q.arc(m.x,m.y,r,0,TAU);DN[c]=Math.max(0,DN[c]*(lv>=LAY.length?.97:.995)-.03);m.food+=.01}
   else if(m.age>500)m.dead=1; // starved
   if(m.food>3){m.ad=1;m.age=0;m.vy=-1}}
  if(m.x<-20||m.x>W+20||m.y<-20||m.y>H+20){if(S.proj==='wrap'&&m.y>=0&&m.y<=H)m.x=(m.x+W)%W;else m.dead=1}}
 MO=MO.filter(m=>!m.dead).concat(born);
 if(!MO.length&&S.mothBreed>0)MO.push({g:++moG,x:Math.random()<.5?-10:W+10,y:Math.random()*H*.6,vx:0,vy:0,ad:1,age:0,ph:0,food:0}); // a new moth finds its way in
 moStat=[na,nl];
 // each bite shows the layer below the one already eaten there; past the oldest, the ground
 for(let lv=0;lv<bites.length;lv++){if(!nb[lv])continue;const src=LAY[LAY.length-1-lv];ax.save();ax.clip(bites[lv]);ax.globalAlpha=.5;
  if(src)ax.drawImage(src,0,0,W,H);else{ax.fillStyle=bg;ax.fillRect(0,0,W,H)}ax.restore()}
 ax.globalAlpha=1;
}
// moths as triangles, shown like the sheep: each stays where it was seen, fades there once it has moved on
// and fades in again where it now is (larvae small and slow to shift, adults larger and quicker)
let MOF=[];
function drawMoths(){
 if(!S.moth||(!MO.length&&!MOF.length)){MOF=[];return}
 const tri=(x,y,h,r,a)=>{if(a<.01)return;ox.globalAlpha=a;ox.beginPath();for(let k=0;k<3;k++){const t=h+k*TAU/3;k?ox.lineTo(x+Math.cos(t)*r,y+Math.sin(t)*r):ox.moveTo(x+Math.cos(t)*r,y+Math.sin(t)*r)}ox.closePath();ox.fill()};
 ox.fillStyle='#e6dcc6';
 for(const m of MO){const r=(m.ad?6:2.8)*dpr,h=m.ad?Math.atan2(m.vy,m.vx):m.a,step=(m.ad?16:5)*dpr;
  if(m.px==null||m.pad!==m.ad||Math.hypot(m.x-m.px,m.y-m.py)>step*m.th){if(m.px!=null)MOF.push({x:m.px,y:m.py,h:m.ph2,r:m.pr,a:m.pa*m.pA});
   m.px=m.x;m.py=m.y;m.ph2=h;m.pr=r;m.pad=m.ad;m.pA=m.ad?.6:.75;m.pa=0;m.th=.7+Math.random()*.9}
  m.pa+=(1-m.pa)*(m.ad?.08:.04);tri(m.px,m.py,m.ph2,m.pr,m.pa*m.pA)}
 for(const g of MOF){g.a*=.93;tri(g.x,g.y,g.h,g.r,g.a)}MOF=MOF.filter(g=>g.a>.01);
 ox.globalAlpha=1;
}
/* Carve: once the canvas is felted past a set share, the moving body (joints and the robe's hem) starts to
   take the felt away again, back to the ground, until it falls well below the threshold (15 points under). With
   Random on, a new threshold is drawn each time, between 30% and 95%. */
let cvOn=false,cvAt=null,cvF=0,cvCov=0,cvT=0,CD=null;
function carve(sp,pp){
 if(cvAt==null)cvAt=S.carveRand?.3+Math.random()*.65:S.carveAt;if(!S.carveRand)cvAt=S.carveAt;
 if(++cvF%15===0&&DN){let m=0;for(let i=0;i<DN.length;i++)m+=Math.min(1,DN[i]/3);cvCov=m/DN.length;
  if(!cvOn&&cvCov>cvAt){cvOn=true;cvT=0}else if(cvOn&&(cvCov<cvAt-.08||(cvT+=15)>60*20)){cvOn=false;if(S.carveRand)cvAt=.3+Math.random()*.65}}
 if(!CD||CD.length!==cols*rows)CD=new Float32Array(cols*rows);
 if(!cvOn){if(cvF%60===0)for(let i=0;i<CD.length;i++)CD[i]*=.97;return} // new felt closes old carving
 if(!pp)return;
 // carving peels layer by layer: each place remembers how deep it has been carved, and the brush there shows
 // the layer below that (the newest copy first, then older dyes), and only past the oldest the ground
 const bites=[0,1,2,3,4,5].map(()=>new Path2D()),nb=[0,0,0,0,0,0];
 const brush=(x,y,r,amt)=>{const c=cellAt(x,y);CD[c]+=amt;const lv=Math.min(5,Math.min(LAY.length,Math.floor(CD[c]/1.5)));
  const p=bites[lv];p.moveTo(x+r,y);p.arc(x,y,r,0,TAU);nb[lv]++;
  const c0=Math.floor((x-r)/cell),c1=Math.floor((x+r)/cell),r0=Math.floor((y-r)/cell),r1=Math.floor((y+r)/cell);
  for(let yy=Math.max(0,r0);yy<=Math.min(rows-1,r1);yy++)for(let xx=Math.max(0,c0);xx<=Math.min(cols-1,c1);xx++)DN[yy*cols+xx]*=lv>=LAY.length?.9:.98};
 for(let i=0;i<sp.length;i++){const a=pp[i],b=sp[i];if(!a||!ok(a,b))continue;const v=Math.hypot(b[0]-a[0],b[1]-a[1])/dpr;if(v<.4)continue;
  const r=Math.min(60,12+v*2.5)*dpr;brush(b[0],b[1],r,.03+v*.01);brush(b[0]+(Math.random()-.5)*r,b[1]+(Math.random()-.5)*r,r*.6,.02)}
 if(S.robe&&RB.V&&RB.vel){const C=RB.C,R=RB.R;for(let c=0;c<=C;c++){const i=R*(C+1)+c,v=RB.V[i],w=RB.vel[i],s=Math.hypot(w[0],w[1])/dpr;if(s<.4)continue;brush(v[0],v[1],Math.min(40,8+s*3)*dpr,.02+s*.01)}}
 const bg=PAL[S.pal].bg;
 for(let lv=0;lv<6;lv++){if(!nb[lv])continue;const src=LAY[LAY.length-1-lv];ax.save();ax.clip(bites[lv]);ax.globalAlpha=.3;
  if(src)ax.drawImage(src,0,0,W,H);else{ax.fillStyle=bg;ax.fillRect(0,0,W,H)}ax.restore()}
 ax.globalAlpha=1;
}
/* Graze: when the felt is full, a flock comes in and eats it like grass. The sheep are soft forms, not pictures;
   what reads is the flock. Grazing, they spread out slowly with heads down, each drifting towards thicker felt;
   then one sets off and the rest follow in a close run to fresh felt (sheep alternate like this, spreading as
   they eat and packing as they move). A fast gesture startles the nearest and the alarm runs through them:
   they bunch and run, then settle. Their bites crop the felt layer by layer. Once it is cropped back, or after
   a minute, they leave by the nearest edge. */
let gzYr=false,gzEat=1,gzGW=[],GZ=[],gzOn=false,gzAt=null,gzF=0,gzCov=0,gzT=0,GD=null,gzPh='graze',gzPT=0,gzGoal=null,gzOut=false,gzRest=0,gzLead=0;
const gzL=()=>Math.max(14,Math.min(W,H)/dpr/30)*dpr;
function gzFind(){let b=null,bv=-1;for(let k=0;k<60;k++){const x=W*(.1+Math.random()*.8),y=H*(.12+Math.random()*.76),v=dAt(x,y);if(v>bv){bv=v;b=[x,y]}}return b}
function gzEnter(){const L=gzL(),n=Math.round(S.grazeN),e=Math.floor(Math.random()*4),c=e===0?[-4*L,H*(.3+Math.random()*.4)]:e===1?[W+4*L,H*(.3+Math.random()*.4)]:e===2?[W*(.2+Math.random()*.6),-4*L]:[W*(.2+Math.random()*.6),H+4*L];
 const g=gzFind(),a=Math.atan2(g[1]-c[1],g[0]-c[0]);GZ=[];
 let gi=-1,left=0,ew=0;gzGW=[];for(let i=0;i<n;i++){if(left<=0){gi++;left=2+Math.floor(Math.random()*4);ew=i;gzGW.push(Math.random()*TAU)}left--;const lamb=i!==ew&&Math.random()<.5;const r=L*Math.sqrt(Math.random())*Math.sqrt(n)*.9,t=Math.random()*TAU;GZ.push({g:gi,e:ew,lamb,x:c[0]+Math.cos(t)*r-Math.cos(a)*r,y:c[1]+Math.sin(t)*r-Math.sin(a)*r,vx:Math.cos(a)*dpr,vy:Math.sin(a)*dpr,h:a,f:0,fx:0,fy:0,eat:0,hd:0,al:0,s:lamb?.6+Math.random()*.12:i===ew?1+Math.random()*.15:.85+Math.random()*.15,w:Math.random()*TAU})}
 gzPh='pack';gzPT=0;gzGoal=g;gzLead=0;gzOut=false}
function gzLeave(){if(!GZ.length)return;let cx=0,cy=0;for(const s of GZ){cx+=s.x;cy+=s.y}cx/=GZ.length;cy/=GZ.length;const L=gzL(),d=[cx,W-cx,cy,H-cy],e=d.indexOf(Math.min(...d));
 gzGoal=e===0?[-12*L,cy]:e===1?[W+12*L,cy]:e===2?[cx,-12*L]:[cx,H+12*L];gzPh='pack';gzOut=true;gzLead=GZ.reduce((b,s,i)=>Math.hypot(s.x-gzGoal[0],s.y-gzGoal[1])<Math.hypot(GZ[b].x-gzGoal[0],GZ[b].y-gzGoal[1])?i:b,0)}
function graze(sp,pp){
 if(gzAt==null)gzAt=S.grazeRand?.5+Math.random()*.45:S.grazeAt;if(!S.grazeRand)gzAt=S.grazeAt;
 if(++gzF%15===0&&DN&&!gzYr){let m=0;for(let i=0;i<DN.length;i++)m+=Math.min(1,DN[i]/3);gzCov=m/DN.length;
  if(gzRest>0)gzRest-=15;else if(!gzOn&&!GZ.length&&gzCov>gzAt){gzOn=true;gzT=0;gzEnter()}
  else if(gzOn&&(gzCov<gzAt-.12||(gzT+=15)>60*60)){gzOn=false;gzLeave()}}
 if(!GD||GD.length!==cols*rows)GD=new Float32Array(cols*rows);
 if(!GZ.length){if(gzF%60===0)for(let i=0;i<GD.length;i++)GD[i]*=.97;return} // the felt grows back over old cropping
 const L=gzL(),n=GZ.length,R=L*Math.sqrt(n)*.75;let cx=0,cy=0;for(const s of GZ){cx+=s.x;cy+=s.y}cx/=n;cy/=n;
 const GC=gzGW.map(()=>[0,0,0]);for(const s of GZ){const q=GC[s.g];q[0]+=s.x;q[1]+=s.y;q[2]++}for(let k=0;k<GC.length;k++){if(GC[k][2]){GC[k][0]/=GC[k][2];GC[k][1]/=GC[k][2]}gzGW[k]+=(Math.random()-.5)*.08}
 const apart=gzPh==='graze'?1-Math.min(1,GZ.reduce((m,s)=>Math.max(m,s.f),0)*2):0;
 // phases: grazing spreads them; after a while, or when the felt under them is thin, one sets off and they pack and follow
 gzPT++;if(!gzOut){if(gzPh==='graze'&&(gzPT>60*(7+Math.random()*9)||(gzPT>120&&dAt(cx,cy)<.5))){gzPh='pack';gzPT=0;gzGoal=gzFind();
   gzLead=GZ.reduce((b,s,i)=>Math.hypot(s.x-gzGoal[0],s.y-gzGoal[1])<Math.hypot(GZ[b].x-gzGoal[0],GZ[b].y-gzGoal[1])?i:b,0)}
  else if(gzPh==='pack'&&(Math.hypot(cx-gzGoal[0],cy-gzGoal[1])<R*.8||gzPT>60*12)){gzPh='graze';gzPT=0}}
 // startle: a fast joint near a sheep frightens it; fear spreads to neighbours a little weaker
 if(pp)for(let k=0;k<sp.length;k++){const a=pp[k],b=sp[k];if(!a||!ok(a,b))continue;const v=Math.hypot(b[0]-a[0],b[1]-a[1])/dpr;if(v<7)continue;
  for(const s of GZ){const d=Math.hypot(s.x-b[0],s.y-b[1]);if(d<L*5&&s.f<.95){s.f=Math.max(s.f,1-d/(L*5)*.5);s.fx=b[0];s.fy=b[1]}}}
 const bites=[0,1,2,3,4,5].map(()=>new Path2D()),nb=[0,0,0,0,0,0];
 for(let i=0;i<n;i++){const s=GZ[i];s.ap=(s.ap??0)+((gzPh==='graze'&&s.f<.2?1:0)-(s.ap??0))*.01;let ax_=0,ay_=0,al=0,ax2=0,ay2=0,nn=0;
  for(let j=0;j<n;j++){if(j===i)continue;const o=GZ[j],dx=s.x-o.x,dy=s.y-o.y,d=Math.hypot(dx,dy)||1;
   const sr=o.g===s.g?L*1.15:L*(1.25+2.6*apart*s.ap),sw=o.g===s.g?1:.5+.3*apart;if(d<sr){const k=(sr-d)/sr*sw;ax_+=dx/d*k;ay_+=dy/d*k}
   if(d<L*4){ax2+=o.vx;ay2+=o.vy;nn++;if(o.f>s.f+.05&&d<L*3){s.f=o.f*.9;s.fx=o.fx;s.fy=o.fy}}}
  const pack=gzPh==='pack',fr=s.f,lead=pack&&i===gzLead;
  let dx=0,dy=0,sp0;
  if(pack){const tx=gzGoal[0]-s.x,ty=gzGoal[1]-s.y,td=Math.hypot(tx,ty)||1,qx=cx-s.x,qy=cy-s.y,qd=Math.hypot(qx,qy)||1;
   dx=tx/td*(lead?1.4:.45)+qx/qd*Math.min(1.2,qd/R)+(nn?ax2/nn/dpr*.5:0)+ax_*1.6;dy=ty/td*(lead?1.4:.45)+qy/qd*Math.min(1.2,qd/R)+(nn?ay2/nn/dpr*.5:0)+ay_*1.6;sp0=1.5*s.s}
  else{// grazing: a slow wander up the felt, loosely tied to the flock, often standing to eat
   s.w+=(Math.random()-.5)*.25;const hx=Math.cos(s.h),hy=Math.sin(s.h),gl=dAt(s.x+hx*L+hy*L*.6,s.y+hy*L-hx*L*.6),gr=dAt(s.x+hx*L-hy*L*.6,s.y+hy*L+hx*L*.6);
   const G=GC[s.g],tg=s.lamb&&GZ[s.e]?GZ[s.e]:{x:G[0],y:G[1]},Rg=s.lamb?L*1.1:L*1.05*Math.sqrt(G[2]),qx=tg.x-s.x,qy=tg.y-s.y,qd=Math.hypot(qx,qy)||1,fx_=cx-s.x,fy_=cy-s.y,fd=Math.hypot(fx_,fy_)||1,fc=fd>R*1.8?(fd-R*1.8)/R*.6:0,c=qd>Rg?Math.min(1.5,(qd-Rg)/Rg*1.2):0,gw=gzGW[s.g];
   dx=fx_/fd*fc+Math.cos(gw)*.35+hx*.25+Math.cos(s.w)*.3+(-hy)*(gl-gr)*.3+qx/qd*c+ax_*1.2;dy=fy_/fd*fc+Math.sin(gw)*.35+hy*.25+Math.sin(s.w)*.3+hx*(gl-gr)*.3+qy/qd*c+ay_*1.2;
   {const m=L*4;if(s.x<m)dx+=(m-s.x)/m*1.5;if(s.x>W-m)dx-=(s.x-W+m)/m*1.5;if(s.y<m)dy+=(m-s.y)/m*1.5;if(s.y>H-m)dy-=(s.y-H+m)/m*1.5;const k=s.g;if(G[0]<m||G[0]>W-m||G[1]<m||G[1]>H-m)gzGW[k]=Math.atan2(H/2-G[1],W/2-G[0])+(Math.random()-.5)} // the field has edges: groups turn back in
   if(s.eat>0)s.eat--;else if(Math.random()<.01)s.eat=60+Math.random()*180;sp0=s.eat>0?.06:.32}
  if(fr>.05){const fx=s.x-s.fx,fy=s.y-s.fy,fd=Math.hypot(fx,fy)||1,qx=cx-s.x,qy=cy-s.y,qd=Math.hypot(qx,qy)||1;
   dx+=fx/fd*fr*2.2+qx/qd*fr*.8+(nn?ax2/nn/dpr*fr:0);dy+=fy/fd*fr*2.2+qy/qd*fr*.8+(nn?ay2/nn/dpr*fr:0);sp0=Math.max(sp0,sp0+fr*2.6);s.eat=0}
  s.f*=.985;const dd=Math.hypot(dx,dy)||1,tv=sp0*dpr;
  s.vx+=(dx/dd*tv-s.vx)*.05;s.vy+=(dy/dd*tv-s.vy)*.05;s.x+=s.vx;s.y+=s.vy;
  const v=Math.hypot(s.vx,s.vy);if(v>.05*dpr){let a=Math.atan2(s.vy,s.vx)-s.h;a=Math.atan2(Math.sin(a),Math.cos(a));s.h+=a*Math.min(.08,v/dpr*.1)}
  const down=!pack&&fr<.3&&v<.4*dpr;s.hd+=((down?1:0)-s.hd)*.05;s.al+=((gzOut&&(s.x<-2*L||s.x>W+2*L||s.y<-2*L||s.y>H+2*L)?0:1)-s.al)*.03;
  // a grazing sheep crops a hexagon of its own shape and size where it stands, down through the layers
  if(s.hd>.6){const mx=s.px??s.x,my=s.py??s.y,mh=s.ph??s.h;if(mx>0&&my>0&&mx<W&&my<H&&dAt(mx,my)>.2){const c=cellAt(mx,my);if(GD[c]<.55){ // grass bitten to the base: each bite thins the felt a little, and a faint stubble always stays
   GD[c]=1-(1-GD[c])*(1-.004*Math.min(4,gzEat));DN[c]=Math.max(DN[c]*(1-.004*gzEat),.4);
   const lv=0,r=L*s.s*.4,p=bites[lv];for(let q=0;q<6;q++){const a=mh+q*Math.PI/3,px=mx+Math.cos(a)*r,py=my+Math.sin(a)*r;q?p.lineTo(px,py):p.moveTo(px,py)}p.closePath();nb[lv]++}}}}
 if(gzOut){GZ=GZ.filter(s=>s.x>-10*L&&s.x<W+10*L&&s.y>-10*L&&s.y<H+10*L&&!(s.al<.02&&(s.x<0||s.x>W||s.y<0||s.y>H)));if(!GZ.length){gzOut=false;gzRest=60*8;if(S.grazeRand)gzAt=.5+Math.random()*.45}}
 const bg=PAL[S.pal].bg;
 if(nb[0]){ax.save();ax.clip(bites[0]);ax.globalAlpha=.004*Math.min(4,gzEat);ax.fillStyle=bg;ax.fillRect(0,0,W,H);ax.restore()}
 ax.globalAlpha=1;
}
// sheep as geometry: a soft pale hexagon each. They are not drawn travelling: each stays where it was seen,
// and once the sheep has moved on it fades there and fades in again where it now is, so the flock's
// movement, groups and cohesion come through as shifting presence rather than motion.
const HEX=[0,1,2,3,4,5].map(k=>[Math.cos(k*Math.PI/3),Math.sin(k*Math.PI/3)]);let GZF=[];
function drawGraze(){if(!(S.graze||S.mode==='year')||(!GZ.length&&!GZF.length)){GZF=[];return}const L=gzL();ox.save();ox.fillStyle='#f4efe4';
 const hex=r=>{ox.beginPath();for(let k=0;k<6;k++)ox.lineTo(HEX[k][0]*r,HEX[k][1]*r);ox.closePath();ox.fill()};
 const one=(x,y,h,b,a,hd)=>{a*=1-S.grazeClear;if(a<.01)return;const c=Math.cos(h),sn=Math.sin(h);ox.setTransform(c,sn,-sn,c,x,y);ox.globalAlpha=.07*a;hex(b*.7);ox.globalAlpha=(.34-.08*hd)*a;hex(b*.4)};
 for(const s of GZ){if(s.px==null||Math.hypot(s.x-s.px,s.y-s.py)>L*s.th){if(s.px!=null)GZF.push({x:s.px,y:s.py,h:s.ph,b:L*s.s,a:s.pa*s.al,hd:s.hd});
   s.px=s.x;s.py=s.y;s.ph=s.h;s.pa=0;s.th=S.grazeStep*(.6+Math.random()*.8)}
  s.pa+=(1-s.pa)*Math.min(.2,.035/Math.min(1,S.grazeStep));one(s.px,s.py,s.ph,L*s.s,s.pa*s.al,s.hd)}
 for(const g of GZF){g.a*=1-Math.min(.2,.045/Math.min(1,S.grazeStep));one(g.x,g.y,g.h,g.b,g.a,g.hd)}GZF=GZF.filter(g=>g.a>.01);
 ox.restore()}
/* Sound: threads make noise as they are laid down (brushed noise and plucked
   tones from moving joints, Web Audio, no files). As the felt builds, the sound
   muffles: each voice is filtered and quietened by the density where it is laid,
   and the whole mix loses brightness and reverb as the piece thickens. */
let AC=null,AU=null,sndM=0,sndF=0,sndBudget=0;
function audioOn(){
 try{
  if(!AC){AC=new (window.AudioContext||window.webkitAudioContext)();
   const bus=AC.createGain(),lp=AC.createBiquadFilter(),verb=AC.createConvolver(),wet=AC.createGain(),master=AC.createGain();
   lp.type='lowpass';lp.frequency.value=12000;wet.gain.value=.35;master.gain.value=1;
   const comp=AC.createDynamicsCompressor(),out=AC.createGain();comp.threshold.value=-24;comp.ratio.value=4;out.gain.value=2.4*S.vol;
   const len=AC.sampleRate*2.5,ir=AC.createBuffer(2,len,AC.sampleRate);
   for(let ch=0;ch<2;ch++){const d=ir.getChannelData(ch);for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/len,3)}
   verb.buffer=ir;bus.connect(lp);lp.connect(master);lp.connect(verb);verb.connect(wet);wet.connect(master);master.connect(comp);comp.connect(out);out.connect(AC.destination);
   const nz=AC.createBuffer(1,AC.sampleRate,AC.sampleRate),nd=nz.getChannelData(0);for(let i=0;i<nd.length;i++)nd[i]=Math.random()*2-1;
   AU={bus,lp,wet,master,out,noise:nz}}
  // iPhone/iPad: play through the silent switch (Safari 17+), like media rather than a ringtone.
  try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch(e){}
  AC.resume().then(()=>{voice(W/2,H*.35,6,0);msg('Sound on. Move to lay threads; the felt muffles them as it thickens.')});
 }catch(e){msg('Sound is not available in this browser.')}
}
function audioOff(){if(AC)AC.suspend()}
const PENTA=[0,2,4,7,9];
const PLK=new Map();
function pluckBuf(note,lvl){const key=note+':'+lvl;if(PLK.has(key))return PLK.get(key);
 const sr=AC.sampleRate,f=Math.min(1200,98*2**(note/12)),N=Math.max(2,Math.round(sr/f)),dur=.4+lvl*1.1,L=Math.round(sr*dur),b=AC.createBuffer(1,L,sr),o=b.getChannelData(0);
 const ring=new Float32Array(N);for(let i=0;i<N;i++)ring[i]=Math.random()*2-1;
 const keep=.985+lvl*.004,bright=.5-lvl*.05; // thick felt (lvl 0) damps fast and dull; open air rings longer
 let j=0,prev=0;for(let i=0;i<L;i++){const cur=ring[j],nx=ring[(j+1)%N],v=(cur*(1-bright)+nx*bright)*keep;ring[j]=v;o[i]=cur*.5*Math.min(1,(L-i)/(sr*.05));j=(j+1)%N}
 PLK.set(key,b);return b}
function voice(x,y,v,d){
 // sustain follows the felt under the thread: open or thin felt lets it ring on, thick felt stops it short
 const sat=Math.min(1,d/14*S.sndMuf),open=Math.pow(1-sat,1.4)*S.sndSus,t=AC.currentTime,dur=.06+(.12+.9*open)*(.5+Math.random()*.5),pd=.25+2.8*open*(.7+Math.random()*.3),muf=300+8700*Math.pow(1-sat,1.6); // local felt dulls a thread only once it is thick
 const lp=AC.createBiquadFilter();lp.type='lowpass';lp.frequency.value=muf;
 const g=AC.createGain(),amp=Math.min(.55,.14+v*.03)*(1-.5*sat);
 g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(amp,t+.004);g.gain.exponentialRampToValueAtTime(.0001,t+dur);
 lp.connect(g);g.connect(AU.bus);
 const k=Math.floor((1-y/H)*15),note=PENTA[k%5]+12*Math.floor(k/5)+S.sndPitch;
 if(S.inst==='bowed'){ // bowed string: two slightly detuned saws, a soft bow attack, vibrato, and a sustain the felt cuts short
  const f=98*2**(note/12),atk=.06+.25*Math.random(),rel=Math.max(.3,pd*1.2);g.gain.cancelScheduledValues(t);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(amp*.55,t+atk);g.gain.setTargetAtTime(0,t+atk+.15*open,rel/4);
  const vib=AC.createOscillator(),vg=AC.createGain();vib.frequency.value=4.8+Math.random();vg.gain.value=f*.004;vib.connect(vg);
  const body=AC.createBiquadFilter();body.type='lowpass';body.frequency.value=Math.min(muf,2200+f*3);body.Q.value=.7;body.connect(lp);
  for(const det of [-4,4]){const o=AC.createOscillator();o.type='sawtooth';o.frequency.value=f;o.detune.value=det+(Math.random()-.5)*4;vg.connect(o.frequency);o.connect(body);o.start(t);o.stop(t+atk+rel*1.4+.3)}
  vib.start(t);vib.stop(t+atk+rel*1.4+.3);return}
 if(S.inst==='plucked'){ // plucked string (Karplus-Strong), rendered once per note and damping into a buffer: no live feedback loop to run away
  const lvl=Math.max(0,Math.min(3,Math.round(Math.min(1,open)*3))),buf=pluckBuf(note,lvl),src=AC.createBufferSource();src.buffer=buf;
  g.gain.cancelScheduledValues(t);g.gain.setValueAtTime(amp*1.4,t);src.connect(lp);src.start(t);return}
 const src=AC.createBufferSource(),bp=AC.createBiquadFilter();src.buffer=AU.noise;src.loop=true;src.playbackRate.value=.6+Math.random()*.8;
 bp.type='bandpass';bp.frequency.value=600+(1-y/H)*4200;bp.Q.value=.8+Math.random()*2.5;
 src.connect(bp);bp.connect(lp);src.start(t,Math.random()*.5,dur+.05);
 if(Math.random()<S.sndPluck){ // a plucked thread: pitch from height, pan-free
  const o=AC.createOscillator(),og=AC.createGain(),k=Math.floor((1-y/H)*15),f=196*2**((PENTA[k%5]+12*Math.floor(k/5)+S.sndPitch)/12);
  o.type='triangle';o.frequency.value=f;og.gain.setValueAtTime(0,t);og.gain.linearRampToValueAtTime(amp*.8,t+.003);og.gain.exponentialRampToValueAtTime(.0001,t+pd);
  o.connect(og);og.connect(lp);o.start(t);o.stop(t+pd+.05)}
}
function sound(sp,pp){
 if(!AC||AC.state!=='running'||!pp)return;
 if(++sndF%20===0){ // how much of the canvas is felted: the muffle follows the piece's completion, not its thickest spot
  let m=0;const E=S.moth&&ED&&ED.length===DN.length?ED:null;for(let i=0;i<DN.length;i++)m+=Math.min(1,DN[i]/3)*(E?Math.max(0,1-E[i]*.5):1);sndM=m/DN.length;/* moth holes let the sound back out */const mu=Math.min(1,sndM*S.sndMuf),q=mu*mu;
  const t=AC.currentTime;AU.lp.frequency.setTargetAtTime(280+13700*Math.pow(1-mu,2.2),t,.6);AU.wet.gain.setTargetAtTime(S.sndVerb*(1-mu),t,.6);AU.master.gain.setTargetAtTime(1-.8*q,t,.6);AU.out.gain.setTargetAtTime(2.4*S.vol,t,.1)}
 sndBudget=Math.min(3,sndBudget+.25*Math.max(1,S.sndRate));
 for(let i=0;i<sp.length&&sndBudget>=1;i++){const a=pp[i],b=sp[i];if(!ok(a,b))continue;const v=Math.hypot(b[0]-a[0],b[1]-a[1])/dpr;
  if(v>.5&&Math.random()<v*.035*(.4+S.dens)*S.sndRate){sndBudget--;voice(b[0],b[1],v,DN[cellAt(b[0],b[1])]||0)}}
}
// Water is drawn as plain beads: a soft, translucent glow, no trails or marks of direction.
let BEAD=null;
function beadSprite(){const c=document.createElement('canvas'),R=32;c.width=c.height=R*2;const g=c.getContext('2d'),rg=g.createRadialGradient(R,R,0,R,R,R);
 rg.addColorStop(0,'rgba(240,248,252,.95)');rg.addColorStop(.28,'rgba(214,232,242,.55)');rg.addColorStop(.6,'rgba(190,214,230,.14)');rg.addColorStop(1,'rgba(190,214,230,0)');
 g.fillStyle=rg;g.fillRect(0,0,R*2,R*2);return c}
function drawRain(){
 if(!S.resW||!WD.length)return;
 if(!BEAD)BEAD=beadSprite();
 for(const w of WD){
  const big=Math.min(2.4,Math.sqrt(w.vol||1)),r=(w.st===1?3.4:2.6)*dpr*big;
  ox.globalAlpha=w.st===1?.7:.45;ox.drawImage(BEAD,w.x-r,w.y-r,r*2,r*2)}
 ox.globalAlpha=1;
}
function drawOdour(){
 if(!(S.resK||S.resL)||!OD.length)return;
 const r=1.6*dpr,rods=new Path2D();ox.globalAlpha=.55;ox.fillStyle='#b5c27a';
 for(const o of OD){if(!o.b){ox.fillRect(o.x-r/2,o.y-r/2,r,r);continue}
  const cx=Math.cos(o.a)*1.3*dpr,cy=Math.sin(o.a)*1.3*dpr;rods.moveTo(o.x-cx,o.y-cy);rods.lineTo(o.x+cx,o.y+cy)}
 ox.globalAlpha=.5;ox.strokeStyle='#9c8494';ox.lineCap='round';ox.lineWidth=1.2*dpr;ox.stroke(rods);ox.lineCap='butt';ox.globalAlpha=1;
}
/* ---------- explore: further readings of wool and felting ---------- */
/* Shared joint state: speed, jerk (change of velocity) and how long each joint has been held still. */
let MP=null,JS={v:[],j:[],h:[],vx:[],vy:[]};
function joints(sp,pp){
 const n=sp.length;for(const k in JS)if(JS[k].length!==n)JS[k]=new Array(n).fill(0);
 for(let i=0;i<n;i++){const a=pp&&pp[i],b=sp[i];let vx=0,vy=0;if(a&&ok(a,b)){vx=(b[0]-a[0])/dpr;vy=(b[1]-a[1])/dpr}
  JS.j[i]=JS.j[i]*.8+Math.hypot(vx-JS.vx[i],vy-JS.vy[i])*.2;JS.vx[i]=vx;JS.vy[i]=vy;const v=Math.hypot(vx,vy);JS.v[i]=v;JS.h[i]=v<.6?JS.h[i]+1:0}
}
const fibre=(path,x,y,a,len,k)=>{const c=Math.cos(a),s=Math.sin(a);path.moveTo(x-c*len,y-s*len);path.quadraticCurveTo(x-s*len*k,y+c*len*k,x+c*len,y+s*len)};
const strokeG=(paths,al,lw)=>{const P=dye();ax.lineWidth=lw*dpr;ax.globalAlpha=al;paths.forEach((pa,g)=>{ax.strokeStyle=P[g];ax.stroke(pa)});ax.globalAlpha=1};
const G4=()=>[0,1,2,3].map(()=>new Path2D());
/* Staple: the length of a fibre. Smooth, flowing movement draws out long staple; jerky movement leaves short, jittery tufts. */
function staple(sp,pp,grp){joints(sp,pp);if(!pp)return;const g4=G4();
 for(let i=0;i<sp.length;i++){const v=JS.v[i];if(v<.4)continue;const b=sp[i],sm=1/(1+JS.j[i]*.8),a=Math.atan2(JS.vy[i],JS.vx[i]),n=Math.min(4,1+v*S.dens*.4);
  for(let k=0;k<n;k++){const x=b[0]+(Math.random()-.5)*14*dpr,y=b[1]+(Math.random()-.5)*14*dpr;
   if(Math.random()<sm)fibre(g4[grp[i]],x,y,a+(Math.random()-.5)*.3,(8+v*4*sm)*dpr,.15+Math.random()*.2);
   else fibre(g4[grp[i]],x,y,Math.random()*TAU,(1.5+Math.random()*2.5)*dpr,.8)}}
 strokeG(g4,.22,.6)}
/* Crimp: the natural wave in wool. As movement slows, the fibre it lays kinks more tightly. */
function crimp(sp,pp,grp){joints(sp,pp);if(!pp)return;const g4=G4();
 for(let i=0;i<sp.length;i++){const a=pp[i],b=sp[i];if(!ok(a,b))continue;const v=JS.v[i];if(v<.25)continue;
  const dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1,nx=-dy/l,ny=dx/l,amp=Math.min(4,1/(v*.3+.2))*dpr,f=(8+22/(v+.5));
  for(let r=0;r<2;r++){const o=(Math.random()-.5)*16*dpr,ph=Math.random()*TAU,pa=g4[grp[i]];
   const ex=dx*3,ey=dy*3;if(Math.random()>.35)continue;for(let s=0;s<=40;s++){const t=s/40,w=Math.sin(ph+t*f)*amp,x=a[0]-ex*.5+ex*t+nx*(o+w),y=a[1]-ey*.5+ey*t+ny*(o+w);s?pa.lineTo(x,y):pa.moveTo(x,y)}}}
 strokeG(g4,.1,.5)}
/* Carding: sweeps comb loose fibre into parallel drifts. Every patch of the room holds a direction; a
   sweep through it turns the fibres there to lie with the stroke, and combed patches show as drifts. */
let CO=null,CS=null;
function carding(sp,pp){joints(sp,pp);const n=cols*rows;if(!CO||CO.length!==n){CO=new Float32Array(n).map(()=>Math.random()*Math.PI);CS=new Float32Array(n)}
 for(let i=0;i<sp.length;i++){const v=JS.v[i];if(v<1.5)continue;const th=Math.atan2(JS.vy[i],JS.vx[i]),cx=sp[i][0]/cell|0,cy=sp[i][1]/cell|0;
  for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){const x=cx+dx,y=cy+dy;if(x<0||y<0||x>=cols||y>=rows)continue;const c=y*cols+x,w=Math.min(1,v*.06)*Math.exp(-(dx*dx+dy*dy)/3);
   let d=th-CO[c];d=Math.atan2(Math.sin(2*d),Math.cos(2*d))/2;CO[c]+=d*w;CS[c]=Math.min(1,CS[c]+w*.3)}}
 const P=dye(),pa=[new Path2D(),new Path2D()],m=80+S.dens*220;
 for(let k=0;k<m;k++){const c=Math.random()*n|0;if(CS[c]<.05)continue;const x=(c%cols+Math.random())*cell,y=((c/cols|0)+Math.random())*cell,l=(10+CS[c]*26)*dpr,a=CO[c]+(Math.random()-.5)*.1*(1.2-CS[c]);
  const q=pa[CS[c]>.5?1:0];q.moveTo(x-Math.cos(a)*l,y-Math.sin(a)*l);q.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l);CS[c]*=.999}
 ax.lineWidth=.5*dpr;ax.globalAlpha=.08;ax.strokeStyle=P[3];ax.stroke(pa[0]);ax.globalAlpha=.14;ax.strokeStyle=P[1];ax.stroke(pa[1]);ax.globalAlpha=1}
/* Batt: steady, even movement lays soft sheets of roving, like batts laid out on the table. The bones sweep
   out translucent bands; uneven movement lays nothing. */
function batt(sp,pp,grp){joints(sp,pp);if(!pp||!MP)return;const P=dye();
 for(let i=0;i<MP.length&&i<sp.length;i++){const p=MP[i];if(p<0)continue;const a0=pp[p],a1=pp[i],b0=sp[p],b1=sp[i];if(!ok(a0,b0)||!ok(a1,b1))continue;
  const v=(JS.v[i]+JS.v[p])/2,st=1/(1+(JS.j[i]+JS.j[p])*1.5);if(v<.4||st<.3)continue;
  ax.globalAlpha=.07*st*(.5+S.dens);ax.fillStyle=P[grp[i]];ax.beginPath();ax.moveTo(a0[0],a0[1]);ax.lineTo(a1[0],a1[1]);ax.lineTo(b1[0],b1[1]);ax.lineTo(b0[0],b0[1]);ax.closePath();ax.fill()}
 ax.globalAlpha=1}
/* Agitation: vigorous shaking makes felt. The harder a joint shakes, the faster fibres knot where it is. */
function agitate(sp,pp,grp){joints(sp,pp);if(!pp)return;const g4=G4();
 for(let i=0;i<sp.length;i++){const j=JS.j[i]*8+Math.max(0,JS.v[i]-.8)*.6;if(j<.2)continue;const b=sp[i],n=Math.min(10,j*S.dens*3);
  for(let k=0;k<n;k++){const r=(4+Math.random()*10+j*2)*dpr,q=Math.random()*TAU,x=b[0]+Math.cos(q)*r,y=b[1]+Math.sin(q)*r,pa=g4[grp[i]];
   let a=Math.random()*TAU,px=x,py=y;if(Math.random()>.5)continue;pa.moveTo(px,py);for(let s=0;s<5;s++){a+=(Math.random()-.5)*2.4;px+=Math.cos(a)*1.6*dpr;py+=Math.sin(a)*1.6*dpr;pa.lineTo(px,py)}
   if(DN&&DN.length===cols*rows)DN[cellAt(x,y)]+=.02}}
 strokeG(g4,.18,.55)}
/* Fulling: working the same spot again and again tightens it. Where gestures keep returning, the felt there
   draws in and shrinks towards the spot. */
let VI=null,vf=0;
function fulling(sp,pp,grp){joints(sp,pp);const n=cols*rows;if(!VI||VI.length!==n)VI=new Float32Array(n);
 for(let i=0;i<n;i++)VI[i]*=.995;
 for(let i=0;i<sp.length;i++)if(JS.v[i]>.8)VI[cellAt(sp[i][0],sp[i][1])]+=JS.v[i]*.05;
 feltMode(sp,pp,grp,.6);
 if(++vf%3)return;let m=0,c=-1;for(let i=0;i<n;i++)if(VI[i]>m){m=VI[i];c=i}if(m<2)return;
 const x=(c%cols+.5)*cell,y=((c/cols|0)+.5)*cell,r=Math.min(220,60+m*6)*dpr,k=1-Math.min(.012,m*.0006);
 if(tmp.width!==W||tmp.height!==H){tmp.width=W;tmp.height=H}const t=tmp.getContext('2d');t.clearRect(0,0,W,H);t.drawImage(art,0,0);
 ax.save();ax.beginPath();ax.arc(x,y,r,0,TAU);ax.clip();ax.setTransform(k,0,0,k,x*(1-k),y*(1-k));ax.drawImage(tmp,0,0);ax.restore()}
/* Migration: dyed fibres travel. Each part of the body lays its own colour, and movement carries colour into
   colour so neighbouring dyes bleed together. */
let mf=0;
function migrate(sp,pp,grp){joints(sp,pp);const P=dye();
 for(let i=0;i<sp.length;i++){const v=JS.v[i];if(v<.5)continue;const b=sp[i],r=Math.min(60,10+v*3)*dpr,g=ax.createRadialGradient(b[0],b[1],0,b[0],b[1],r);
  g.addColorStop(0,hexA(P[grp[i]],.05+Math.min(.06,v*.006)));g.addColorStop(1,hexA(P[grp[i]],0));ax.fillStyle=g;ax.fillRect(b[0]-r,b[1]-r,2*r,2*r)}
 if(++mf%6)return;let vx=0,vy=0;for(let i=0;i<sp.length;i++){vx+=JS.vx[i];vy+=JS.vy[i]}vx/=sp.length||1;vy/=sp.length||1;
 if(tmp.width!==W||tmp.height!==H){tmp.width=W;tmp.height=H}const t=tmp.getContext('2d');t.globalAlpha=1;t.drawImage(art,0,0);
 const o=1.5*dpr,sx=Math.max(-1,Math.min(1,vx*.3))*dpr,sy=Math.max(-1,Math.min(1,vy*.3))*dpr;ax.globalAlpha=.12;for(const [dx,dy] of [[o,0],[-o,0],[0,o],[0,-o]])ax.drawImage(tmp,dx+sx,dy+sy);ax.filter='none';ax.globalAlpha=1}
/* Nuno: felting loose wool through a fine open cloth. The body's outline is the gauze; drifting fibres that
   touch it are caught and grip, so the felt grows along the cloth. */
let NF=[];
function nuno(sp,pp,grp){joints(sp,pp);if(!MP)return;const P=dye(),N=300+S.dens*700;
 while(NF.length<N)NF.push({x:Math.random()*W,y:Math.random()*H,a:Math.random()*TAU});
 const gauze=new Path2D(),caught=G4(),R=(10+S.dens*8)*dpr,segs=[];
 for(let i=0;i<MP.length&&i<sp.length;i++){const p=MP[i];if(p<0||!ok(sp[p],sp[i]))continue;segs.push([sp[p],sp[i],grp[i]]);gauze.moveTo(sp[p][0],sp[p][1]);gauze.lineTo(sp[i][0],sp[i][1])}
 for(const f of NF){f.a+=(Math.random()-.5)*.4;f.x+=Math.cos(f.a)*1.4*dpr;f.y+=Math.sin(f.a)*1.4*dpr;
  if(f.x<0||f.x>W||f.y<0||f.y>H){f.x=Math.random()*W;f.y=Math.random()*H;continue}
  for(const [a,b,g] of segs){const dx=b[0]-a[0],dy=b[1]-a[1],l2=dx*dx+dy*dy||1,t=Math.max(0,Math.min(1,((f.x-a[0])*dx+(f.y-a[1])*dy)/l2)),qx=a[0]+dx*t-f.x,qy=a[1]+dy*t-f.y;
   if(qx*qx+qy*qy<R*R){fibre(caught[g],f.x,f.y,Math.atan2(dy,dx)+(Math.random()-.5)*1.6,(3+Math.random()*5)*dpr,.5);f.x=Math.random()*W;f.y=Math.random()*H;break}}}
 ax.lineWidth=.4*dpr;ax.globalAlpha=.05;ax.strokeStyle=P[3];ax.stroke(gauze);ax.globalAlpha=1;strokeG(caught,.3,.6)}
/* Resist: in felting a resist is a sheet that stops fibres joining, leaving a pocket or hole. Here a held pose
   is the resist: wherever a joint is kept still, felting is blocked and a void opens there. */
function resist(sp,pp,grp){joints(sp,pp);feltMode(sp,pp,grp);const bg=PAL[S.pal].bg;
 for(let i=0;i<sp.length;i++){const h=JS.h[i];if(h<40)continue;const b=sp[i],r=Math.min(70,10+(h-40)*.25)*dpr,g=ax.createRadialGradient(b[0],b[1],r*.3,b[0],b[1],r);
  g.addColorStop(0,hexA(bg,.18));g.addColorStop(1,hexA(bg,0));ax.fillStyle=g;ax.fillRect(b[0]-r,b[1]-r,2*r,2*r);
  for(let k=parts.length-1;k>=0&&k>parts.length-400;k--){const p=parts[k];if((p.x-b[0])**2+(p.y-b[1])**2<r*r*.5)p.l=0}}}
/* Sheep cycle: the year that frames the wool. Tupping, two flocks meet; lambing, new fleece is born at the body;
   growing, the fleece lengthens; shearing, a blade passes and the piece is cleared to begin again. */
const SHEEP=[['Tupping',10],['Lambing',10],['Growing',16],['Shearing',6]];let shT=0,shB=[];
function sheep(sp,pp,grp){joints(sp,pp);if(!sp.length)return;const dt=1/60*S.speed;shT=(shT+dt)%46;
 let t=shT,ph=0;while(t>SHEEP[ph][1]){t-=SHEEP[ph][1];ph++}const u=t/SHEEP[ph][1];STAGES.sheep[0]='Sheep · '+SHEEP[ph][0];
 let cx=0,cy=0;for(const p of sp){cx+=p[0];cy+=p[1]}cx/=sp.length;cy/=sp.length;const g4=G4();
 if(ph===0){for(let k=0;k<6;k++){const side=k%2?1:-1,x=cx+side*(1-u)*W*.35+(Math.random()-.5)*60*dpr,y=cy+(Math.random()-.5)*160*dpr;fibre(g4[k%2?1:2],x,y,Math.random()*TAU,3*dpr,.8)}strokeG(g4,.2,.6)}
 else if(ph===1){for(let k=0;k<4;k++){const b=sp[Math.random()*sp.length|0],x=b[0]+(Math.random()-.5)*30*dpr,y=b[1]+(Math.random()-.5)*30*dpr;fibre(g4[3],x,y,Math.random()*TAU,(1.5+Math.random()*2)*dpr,.9)}strokeG(g4,.35,.7);feltMode(sp,pp,grp,.4)}
 else if(ph===2)feltMode(sp,pp,grp,.6+u*1.4);
 else{const x0=W*Math.max(0,u-.08),x1=W*Math.min(1,u+.02);ax.globalAlpha=.5;ax.fillStyle=PAL[S.pal].bg;ax.fillRect(x0,0,x1-x0,H);ax.globalAlpha=1;
  if(u>.97){parts=[];if(DN)DN.fill(0)}}}
/* Flock year: the sheep cycle told with the Graze flock. Tupping, two flocks come in from either side and meet
   at the body; lambing, small lambs fade in beside the ewes; growing, the flock grazes lightly while the felt
   thickens; cropping, the flock eats the piece back down to the ground, leaves, and the year begins again. */
const YEAR=[['Tupping',12],['Lambing',10],['Growing',18],['Cropping',16]];let yrT=0,yrP=-1;
function year(sp,pp,grp){if(!sp.length||!DN)return;gzYr=true;yrT=(yrT+1/60*S.speed)%56;let t=yrT,ph=0;while(t>YEAR[ph][1]){t-=YEAR[ph][1];ph++}const u=t/YEAR[ph][1];
 STAGES.year[0]='Flock year · '+YEAR[ph][0];let cx=0,cy=0;for(const p of sp){cx+=p[0];cy+=p[1]}cx/=sp.length;cy/=sp.length;const L=gzL();
 if(ph!==yrP){yrP=ph;
  if(ph===0){// two flocks, from the left and the right
   const n=Math.max(4,Math.round(S.grazeN*.6));GZ=[];gzGW=[];let gi=-1,left=0,ew=0;
   for(let i=0;i<n;i++){const side=i<n/2?-1:1;if(left<=0||(i>=n/2&&GZ.length&&GZ[GZ.length-1].x<W/2)){gi++;left=2+Math.floor(Math.random()*3);ew=i;gzGW.push(side<0?0:Math.PI)}left--;
    const x=side<0?-3*L-Math.random()*4*L:W+3*L+Math.random()*4*L,y=cy+(Math.random()-.5)*H*.35;GZ.push({g:gi,e:ew,lamb:false,x,y,vx:-side*dpr,vy:0,h:side<0?0:Math.PI,f:0,fx:0,fy:0,eat:0,hd:0,al:0,s:.9+Math.random()*.25,w:Math.random()*TAU})}
   gzPh='pack';gzPT=0;gzGoal=[cx,cy];gzLead=0;gzOut=false;gzEat=.3}
  else if(ph===1){const ewes=GZ.filter(o=>o.e===GZ.indexOf(o));for(const e of ewes){const k=1+(Math.random()<.5?1:0);for(let j=0;j<k;j++)GZ.push({g:e.g,e:GZ.indexOf(e),lamb:true,x:e.x+(Math.random()-.5)*L,y:e.y+(Math.random()-.5)*L,vx:0,vy:0,h:e.h,f:0,fx:0,fy:0,eat:0,hd:0,al:0,s:.55+Math.random()*.12,w:Math.random()*TAU})}gzPh='graze';gzPT=0;gzEat=.2}
  else if(ph===2){gzPh='graze';gzEat=.3}
  else{gzPh='graze';gzPT=0;gzEat=4}}
 if(ph===0){gzGoal=[cx,cy];feltMode(sp,pp,grp,.3)}
 else if(ph===1)feltMode(sp,pp,grp,.5);
 else if(ph===2)feltMode(sp,pp,grp,.6+u*1.4);
 else{if(DN)for(let i=0;i<DN.length;i++)DN[i]=Math.max(.4,DN[i]*.997);
  if(u>.8&&!gzOut)gzLeave();if(u>.985)parts=[]}
 graze(sp,pp)}
/* Shear: the fast-moving limbs are blades. Where one passes over felt, a lock is cut away there (the felt thins to
   the ground) and its fibre falls: weighted, swaying, turning as it drops, and settles at the foot of the page,
   where the fallen wool builds into a soft heap that slumps sideways as it grows. */
let SHF=[],SHP=null,shC=0;
let SHDIR=[],SHPEN=[],shOn=false,shAt=null,shCov=0,shK=0,shF=0;
function shear(sp,pp,grp){joints(sp,pp);
 // like Graze, shearing waits for a full fleece: below the threshold the body felts as usual; past it the nib
 // starts to cut (easing in), and it stops again once the felt falls 12 points under
 if(shAt==null||!S.shearRand)shAt=S.shearRand?(shAt??.5+Math.random()*.45):S.shearAt;
 if(++shF%15===0&&DN){let m=0;for(let i=0;i<DN.length;i++)m+=Math.min(1,DN[i]/3);shCov=m/DN.length;
  if(!shOn&&shCov>shAt)shOn=true;else if(shOn&&shCov<shAt-.12){shOn=false;if(S.shearRand)shAt=.5+Math.random()*.45}}
 shK+=((shOn?1:0)-shK)*.02;if(shK<.5&&grp)feltMode(sp,pp,grp);const bg=PAL[S.pal].bg,bgc=parseInt(bg.slice(1),16),bs=(bgc>>16)+(bgc>>8&255)+(bgc&255),cw=4*dpr,nc=Math.ceil(W/cw)+1;if(!SHP||SHP.length!==nc)SHP=new Float32Array(nc);
 const cut=new Path2D();let nc0=0,reads=0;
 // each limb is a broad-edged nib held at a set angle: it cuts the full nib width moving across it and only a
 // hairline moving along it, as an italic pen does; the cut is the band the nib sweeps between frames
 const na=-S.nibA*Math.PI/180,nx=Math.cos(na)*S.nibW*dpr/2,ny=Math.sin(na)*S.nibW*dpr/2;
 for(let i=0;shK>.05&&i<sp.length;i++){const v=JS.v[i];let b=sp[i],a=pp&&pp[i],arc=null;
  // Fraktur: the pen goes point to point. It waits until the limb is a segment's length away, then cuts one
  // straight stroke there, its direction snapped to the nearest 45 degrees, so curves come out broken and faceted
  if(S.shStroke==='fraktur'){const A=SHPEN[i],sg=S.shSeg*dpr;if(!A||Math.hypot(b[0]-A[0],b[1]-A[1])>W*.4){SHPEN[i]=b.slice();continue}
   const dx=b[0]-A[0],dy=b[1]-A[1],dd=Math.hypot(dx,dy);if(dd<sg)continue;let q=Math.round(Math.atan2(dy,dx)/(Math.PI/4))*(Math.PI/4);
   a=A;b=[A[0]+Math.cos(q)*dd,A[1]+Math.sin(q)*dd];
   // where the stroke turns, the pen may instead cut a compass arc: a fixed radius, turning from the old
   // heading by 45 or 90 degrees, so the bowl is round but constructed, and meets the straights at a break
   const h0=SHDIR[i];let d=h0==null?0:Math.atan2(Math.sin(q-h0),Math.cos(q-h0));
   if(Math.abs(d)>.1&&Math.random()<S.shArc){d=Math.sign(d)*Math.min(Math.PI/2,Math.abs(d));const R=dd/Math.abs(d)*.9,sg2=Math.sign(d),
     nx_=-Math.sin(h0)*sg2,ny_=Math.cos(h0)*sg2,C=[A[0]+nx_*R,A[1]+ny_*R],vx0=A[0]-C[0],vy0=A[1]-C[1];arc=[];
     for(let t=0;t<=6;t++){const ph=d*t/6,c=Math.cos(ph),s_=Math.sin(ph);arc.push([C[0]+vx0*c-vy0*s_,C[1]+vx0*s_+vy0*c])}
     b=arc[6];q=h0+d}
   SHDIR[i]=q;SHPEN[i]=b}
  else if(v<1.2)continue;if(!a||!ok(a,b))continue;if(DN&&dAt(b[0],b[1])<.4)continue;
  const mx=b[0]-a[0],my=b[1]-a[1],wide=Math.abs(mx*ny-my*nx)/(Math.hypot(mx,my)*Math.hypot(nx,ny)||1);
  const seg=(p,q2)=>{cut.moveTo(p[0]-nx,p[1]-ny);cut.lineTo(p[0]+nx,p[1]+ny);cut.lineTo(q2[0]+nx,q2[1]+ny);cut.lineTo(q2[0]-nx,q2[1]-ny);cut.closePath()};
  if(arc)for(let t=0;t<arc.length-1;t++)seg(arc[t],arc[t+1]);else seg(a,b);nc0++;if(DN){const c=cellAt(b[0],b[1]);DN[c]*=1-.06*wide}
  const r=Math.max(2*dpr,S.nibW*dpr/2*wide);let k=Math.min(6,v*.45*(.2+wide)*Math.min(2,S.nibW/18));if(Math.random()<k%1)k++;for(let j=0;j<(k|0)&&SHF.length<900;j++){const x=b[0]+(Math.random()-.5)*r*1.6,y=b[1]+(Math.random()-.5)*r*1.6;let col=dye()[Math.random()*4|0];
   if(reads<8&&x>0&&y>0&&x<W&&y<H){reads++;const d=ax.getImageData(x|0,y|0,1,1).data;if(d[0]+d[1]+d[2]<bs+60)continue;col=`rgb(${Math.min(255,d[0]*1.2)|0},${Math.min(255,d[1]*1.2)|0},${Math.min(255,d[2]*1.2)|0})`}
   SHF.push({x,y,vx:JS.vx[i]*.15+(Math.random()-.5)*dpr,vy:JS.vy[i]*.1-Math.random()*dpr,a:Math.random()*TAU,va:(Math.random()-.5)*.08,l:(8+Math.random()*22)*dpr,cu:(Math.random()-.5)*1.4,col,ph:Math.random()*TAU})}}
 // the fleece also comes away on its own, a lock at a time, wherever the felt is thick
 let fell=0;
 for(let t=0;S.shLoose&&shOn&&t<14&&fell<3&&SHF.length<900;t++){const x=Math.random()*W,y=Math.random()*H*.85;const d=ax.getImageData(x|0,y|0,1,1).data;if(d[0]+d[1]+d[2]<bs+60)continue;fell++;
  const r=(5+Math.random()*7)*dpr;cut.moveTo(x+r,y);cut.arc(x,y,r,0,TAU);nc0++;if(DN)DN[cellAt(x,y)]*=.97;
  SHF.push({x,y,vx:(Math.random()-.5)*.4*dpr,vy:0,a:Math.random()*TAU,va:(Math.random()-.5)*.05,l:(10+Math.random()*24)*dpr,cu:(Math.random()-.5)*1.4,col:`rgb(${Math.min(255,d[0]*1.2)|0},${Math.min(255,d[1]*1.2)|0},${Math.min(255,d[2]*1.2)|0})`,ph:Math.random()*TAU})}
 if(nc0){ax.save();ax.clip(cut);ax.globalAlpha=.4*Math.max(shK,S.shLoose?1:0);ax.fillStyle=bg;ax.fillRect(0,0,W,H);ax.restore()}
 // falling locks: gravity, air resistance and a slow sway. On landing a lock does not lie down flat: it lands on
 // whatever is already there at the angle it fell, and if the heap is steeper there than wool will stand, it slides
 // and tumbles down the slope, turning as it goes, until it lodges. Only then is it laid into the heap, at the
 // angle it came to rest, and the heap rises under it by the height it stands up.
 const g=.045*dpr,rep=1.1; // angle of repose: about 48 degrees
 const hAt=x=>{const j=Math.min(nc-1,Math.max(0,x/cw|0));return SHP[j]};
 for(const f of SHF){
  if(!f.land){f.vy+=g;f.vx+=Math.sin(T*1.3+f.ph)*.02*dpr;f.vx*=.985;f.vy*=.985;f.x+=f.vx;f.y+=f.vy;f.a+=f.va+f.vx*.004;
   if(f.x<0)f.x+=W;if(f.x>=W)f.x-=W;if(f.y>=H-hAt(f.x)-2*dpr){f.land=1;f.t=0;f.vx*=.5;f.va=(Math.random()-.5)*.06}continue}
  // on the heap: feel the slope a lock's length either side and slide or tumble down the steeper way
  const d=Math.max(cw,f.l*.5),hl=hAt(f.x-d),hr=hAt(f.x+d),h0=hAt(f.x),sl=(hl-h0)/d,sr=(hr-h0)/d,down=h0-hl>h0-hr?-1:1,drop=Math.max(h0-hl,h0-hr)/d;
  if(drop>1/rep&&f.t<160){f.vx+=down*g*.6*Math.min(2,drop);f.va+=down*.004}else{f.vx*=.7;f.va*=.85}
  f.vx*=.9;f.x+=f.vx;f.a+=f.va;f.y=H-hAt(f.x)-Math.abs(Math.sin(f.a))*f.l*.25;f.t++;
  if(f.x<0)f.x+=W;if(f.x>=W)f.x-=W;
  if((Math.abs(f.vx)<.05*dpr&&Math.abs(f.va)<.004&&f.t>12)||f.t>200){f.dead=1;
   const c=Math.cos(f.a),sn=Math.sin(f.a),h=f.l/2;ax.globalAlpha=.75;ax.lineWidth=.6*dpr;ax.strokeStyle=f.col;ax.beginPath();
   ax.moveTo(f.x-c*h,f.y-sn*h);ax.quadraticCurveTo(f.x-sn*f.cu*5*dpr,f.y+c*f.cu*5*dpr,f.x+c*h,f.y+sn*h);ax.stroke();
   // the heap rises under the lock: by how tall it stands, spread over how wide it lies
   const ci=Math.min(nc-1,Math.max(0,f.x/cw|0)),w=Math.max(1,Math.abs(c)*h/cw|0),up=(1.2*dpr+Math.abs(sn)*f.l*.35)/(w+1);
   for(let k=-w;k<=w;k++){const j=ci+k;if(j>=0&&j<nc)SHP[j]=Math.min(H*.35,SHP[j]+up*(1-Math.abs(k)/(w+1))*(.6+Math.random()*.8))}}}
 SHF=SHF.filter(f=>!f.dead);ax.globalAlpha=1;
}
function drawShear(){if(S.mode!=='shear'||!SHF.length){if(S.mode!=='shear')SHF=[];return}ox.lineWidth=.7*dpr;ox.globalAlpha=.8;
 for(const f of SHF){const c=Math.cos(f.a),s=Math.sin(f.a),h=f.l/2;ox.strokeStyle=f.col;ox.beginPath();ox.moveTo(f.x-c*h,f.y-s*h);ox.quadraticCurveTo(f.x-s*f.cu*5*dpr,f.y+c*f.cu*5*dpr,f.x+c*h,f.y+s*h);ox.stroke()}ox.globalAlpha=1}
const MODES={card:carding,lay,wet,rub:feltMode,full,fibres,felt:feltMode,field,staple,crimp,carding,batt,agitate,fulling,migrate,nuno,resist,shear,sheep,year};
const EXPLORE=['staple','crimp','batt','agitate','fulling','migrate','nuno','resist','shear'];
// what each Explore reading is about, in terms of the wool and the craft, not the app
const FELT_NOTE={
 staple:'A staple is a single lock of fleece: the length the wool grows in the year between shearings. Long staples spin into smooth, strong yarn; short ones tangle quickly and felt into dense cloth. Cheviot grows a springy staple of middling length.',
 crimp:'Crimp is the natural wave along each fibre. It gives wool its spring and loft, holds air for warmth, and helps the fibres catch on one another. Fine wools carry many small waves, coarse wools a few broad ones.',
 carding:'Before felting, the washed fleece is opened between toothed cards, by hand or on a drum, until the locks come apart and the fibres lie loose and roughly parallel, ready to be laid out.',
 batt:'Carded wool comes off the cards as a batt, a thin, even sheet of fibre. A feltmaker lays several, each at right angles to the one before, so the fibres can lock together in every direction.',
 agitate:'Each wool fibre is covered in tiny overlapping scales, like roof tiles. Warm water and soap lift them, and rubbing makes the fibres creep past one another, root end first. They cannot creep back. That one-way ratchet is how loose wool becomes felt.',
 fulling:'Once the felt has formed it is fulled: thrown, rolled and pounded until it shrinks, often by a third or more, and turns firm. In Scotland cloth was once waulked by hand around a table, to the rhythm of waulking songs.',
 migrate:'During felting the fibres travel through the layers. Colours laid separately bleed into one another at their edges, and the surface carries fibre from the layers beneath.',
 nuno:'Nuno (Japanese for cloth) felting works wool fibres through a fine open fabric such as silk gauze. As the wool shrinks it gathers the cloth into ripples. The technique was developed in Australia in the early 1990s by Polly Stirling and Sachiko Kotaka.',
 shear:'Shearing takes the year\'s fleece off in one piece, close to the skin, so that it falls away whole. The shorn fleece lands on the boards, is skirted of its dirty edges and rolled, and the loose locks that fall are swept into a pile at the shearer\'s feet.',
 resist:'A resist is a sheet the wool cannot grip, laid between layers. The wool felts around it without joining, and when it is taken out it leaves a hollow. This is how seamless hats, bags, slippers and garments, a robe among them, are made.',
 year:'A flock is never one crowd: it is made of small groups, a ewe with her lambs, companions who keep together. Through the year they meet at tupping, grow at lambing, graze the summer through, and crop the pasture back to the ground before it grows again.',
 sheep:'Felt begins and ends with the flock. Ewes are put to the tup in autumn and lamb in spring; the fleece grows all year and is shorn in early summer. Each fleece is one year of a sheep\'s life.'};

/* ---------- overlay ---------- */
let lastF=null;
function overlay(){
 art.style.visibility=S.hideFelt?'hidden':'';
 ox.clearRect(0,0,W,H);drawFlock();drawGraze();drawShear();drawMoths();drawOdour();drawRain();if(!S.skel||!lastF)return;
 const{F,sp}=lastF,P=dye(),n=F.pts.length;
 ox.strokeStyle=P[1];ox.fillStyle=P[1];ox.globalAlpha=.75;ox.lineWidth=1.2*dpr;ox.beginPath();
 // a bone that crosses an edge that wraps (top and bottom with height wander, the sides in the 360° view) is drawn
 // through it: out of one edge and back in at the other, so the body bleeds across rather than losing a limb
 const seg=(a,b)=>{let dx=b[0]-a[0],dy=b[1]-a[1];if(S.wander>0&&Math.abs(dy)>H/2)dy-=Math.sign(dy)*H;if(S.proj==='wrap'&&Math.abs(dx)>W/2)dx-=Math.sign(dx)*W;
  if(Math.abs(dx)>W*.4||Math.abs(dy)>H*.4)return;ox.moveTo(a[0],a[1]);ox.lineTo(a[0]+dx,a[1]+dy);if(a[0]+dx!==b[0]||a[1]+dy!==b[1]){ox.moveTo(b[0]-dx,b[1]-dy);ox.lineTo(b[0],b[1])}};
 for(let i=0;i<n;i++){const j=F.parent[i];if(j>=0)seg(sp[j],sp[i])}
 if(S.hemRing)for(let k=0;k<HEM;k++)seg(sp[n+k],sp[n+(k+1)%HEM]);
 ox.stroke();(S.hemRing?sp:sp.slice(0,n)).forEach(p=>{ox.beginPath();ox.arc(p[0],p[1],2.2*dpr,0,TAU);ox.fill()});
 if(S.proj==='wrap'){ox.globalAlpha=.35;ox.font=`italic ${11*dpr}px 'IBM Plex Mono',monospace`;ox.lineWidth=dpr;ox.beginPath();
  const nW=PROFILE.walls||4;Array.from({length:nW+1},(_,i)=>Math.round(-180+i*360/nW)+'°').forEach((l,i)=>{const x=i*W/nW;ox.moveTo(x,0);ox.lineTo(x,8*dpr);ox.fillText(l,Math.min(W-30*dpr,Math.max(4*dpr,x+4*dpr)),20*dpr)});
  ox.moveTo(0,H/2);ox.lineTo(10*dpr,H/2);ox.stroke()}
 ox.globalAlpha=1;
}

/* ---------- zoom: magnifies the view around the body (follows it smoothly). Display only; the piece itself is unchanged. ---------- */
let zf=[.5,.5],zs=1;
function zoomTo(p){
 zs+=(S.zoom-zs)*.08;if(p){zf[0]+=(p[0]/W-zf[0])*.05;zf[1]+=(p[1]/H-zf[1])*.05}
 const t=zs>1.001?`scale(${zs.toFixed(3)})`:'',o=`${(zf[0]*100).toFixed(2)}% ${(zf[1]*100).toFixed(2)}%`;
 for(const c of [art,robeC,ov]){c.style.transformOrigin=o;c.style.transform=t}
}

/* ---------- robe: a faceted felt robe that follows the body and acts as a lens ----------
   As on Spot's 3D forms: each facet looks at the felt just behind it, drawn in towards the facet's
   centre (magnify) and pushed along its slope (bend), with a bright rim where it turns away and an
   optional colour fringe. The robe hangs from the shoulders to the hem, takes in the arms like a
   cape, lags behind the body like heavy cloth, and its facets tilt as it swings. WebGL, no library. */
const robeC=document.createElement('canvas');robeC.id='robe';robeC.style.visibility='hidden';art.after(robeC);
const RB={gl:null,prog:null,buf:null,tex:null,loc:null,V:null,vel:null,jit:null,tilt:null,R:0,C:0,on:false,fail:false};
const ROBE_VS=`attribute vec2 aPos;attribute vec3 aN;attribute vec2 aC;uniform vec2 res;varying vec2 vPx;varying vec3 vN;varying vec2 vC;
void main(){vPx=aPos;vN=aN;vC=aC;gl_Position=vec4(aPos.x/res.x*2.0-1.0,1.0-aPos.y/res.y*2.0,0.0,1.0);}`;
const ROBE_FS=`#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform sampler2D tex;uniform vec2 res;uniform float magnify,bend,rimAmt,alpha;uniform int fringe;
varying vec2 vPx;varying vec3 vN;varying vec2 vC;
void main(){vec3 n=normalize(vN);vec2 p=vC+(vPx-vC)/(1.0+magnify*2.5);vec2 off=-n.xy*bend*0.12*res.y;vec3 col;
 if(fringe==1){col.r=texture2D(tex,clamp((p+off*0.9)/res,0.0,1.0)).r;col.g=texture2D(tex,clamp((p+off)/res,0.0,1.0)).g;col.b=texture2D(tex,clamp((p+off*1.12)/res,0.0,1.0)).b;}
 else col=texture2D(tex,clamp((p+off)/res,0.0,1.0)).rgb;
 float facing=max(n.z,0.0),rim=pow(1.0-facing,2.5),spec=pow(max(dot(n,normalize(vec3(-0.35,-0.55,0.75))),0.0),60.0);
 float lit=dot(n,normalize(vec3(0.45,-0.5,0.75)));col*=mix(1.0,0.7+0.6*max(lit,0.0),rimAmt); // each facet catches the light its own way
 col=mix(col,vec3(1.0),clamp(rim*rimAmt*0.9+spec*rimAmt,0.0,1.0));col+=vec3(0.06*rimAmt*(1.0-facing));
 gl_FragColor=vec4(col*alpha,alpha);}`;
function robeInit(){
 if(RB.gl||RB.fail)return !!RB.gl;
 const gl=robeC.getContext('webgl',{premultipliedAlpha:true,alpha:true,antialias:true,preserveDrawingBuffer:true});
 if(!gl){RB.fail=true;msg('The robe needs WebGL, which this browser has turned off.');return false}
 const sh=(t,src)=>{const s=gl.createShader(t);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s));return s};
 const pr=gl.createProgram();gl.attachShader(pr,sh(gl.VERTEX_SHADER,ROBE_VS));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,ROBE_FS));gl.linkProgram(pr);if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(pr));gl.useProgram(pr);
 RB.loc={};for(const a of ['aPos','aN','aC'])RB.loc[a]=gl.getAttribLocation(pr,a);for(const u of ['res','tex','magnify','bend','rimAmt','alpha','fringe'])RB.loc[u]=gl.getUniformLocation(pr,u);
 RB.buf=gl.createBuffer();RB.tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,RB.tex);
 for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);
 gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);RB.gl=gl;RB.prog=pr;return true}
const hrand=(i,k)=>{const x=Math.sin(i*127.1+k*311.7)*43758.5453;return x-Math.floor(x)};
function robeOff(){if(RB.gl){RB.gl.clearColor(0,0,0,0);RB.gl.clear(RB.gl.COLOR_BUFFER_BIT)}RB.V=null;robeC.style.visibility='hidden'}
function robe(sp,grp){
 if(!MP||!sp.length||!robeInit())return;robeC.style.visibility='';
 if(robeC.width!==W||robeC.height!==H){robeC.width=W;robeC.height=H}
 const gl=RB.gl,C=Math.max(3,Math.round(S.robeFacets)),R=Math.round(C*1.5);
 if(RB.R!==R||RB.C!==C||!RB.V){RB.R=R;RB.C=C;RB.V=null}
 // which bones the robe takes in: all but the head (a body-group leaf at the top of the spine)
 const n=MP.length,kids=new Array(n).fill(0);for(let i=0;i<n;i++)if(MP[i]>=0)kids[MP[i]]++;
 let head=-1;for(let i=0;i<n;i++)if(MP[i]>=0&&!kids[i]&&grp[i]===0&&(head<0||sp[i][1]<sp[head][1]))head=i;
 const neck=head>=0?MP[head]:0,root=sp[0],unw=x=>x-W*Math.round((x-root[0])/W)*(S.proj==='wrap'?1:0),unwy=y=>y-H*Math.round((y-root[1])/H);
 if(RB.ry!=null&&Math.abs(root[1]-RB.ry)>H/2)RB.V=null;RB.ry=root[1]; // the figure wrapped top to bottom: hang the robe afresh
 const pts=[];for(let i=0;i<n;i++){const p=MP[i];if(p<0||i===head||!ok(sp[p],sp[i]))continue;for(let s=0;s<=6;s++){const t=s/6;pts.push([unw(sp[p][0]+(sp[i][0]-sp[p][0])*t),unwy(sp[p][1]+(sp[i][1]-sp[p][1])*t)])}}
 const hemP=[];for(let i=n;i<sp.length;i++)hemP.push([unw(sp[i][0]),unwy(sp[i][1])]);
 if(pts.length<4)return;
 const yTop=unwy(sp[neck][1])+6*dpr;let yBot=-1e9;for(const h of hemP)yBot=Math.max(yBot,h[1]);if(yBot<yTop+40*dpr)yBot=Math.max(...pts.map(p=>p[1]))+20*dpr;
 const pad=Math.max(14*dpr,(yBot-yTop)*(.08+S.robeFull*.16)),bh=(yBot-yTop)/R;
 // target outline row by row: the widest the body reaches in that band, plus some cloth
 const T2=[];let last=null;
 for(let r=0;r<=R;r++){const y=yTop+r*bh;let lo=1e9,hi=-1e9;for(const p of pts)if(Math.abs(p[1]-y)<bh*1.2){lo=Math.min(lo,p[0]);hi=Math.max(hi,p[0])}
  if(lo>hi){if(last){lo=last[0];hi=last[1]}else{lo=root[0]-pad;hi=root[0]+pad}}
  const fl=1+r/R*S.robeFull*.6,cx=(lo+hi)/2,hw=((hi-lo)/2+pad)*fl;last=[lo,hi];T2.push([cx-hw,cx+hw,y])}
 const k=.08+.5*(1-S.drag);
 if(!RB.V){RB.V=[];RB.vel=[];for(let r=0;r<=R;r++)for(let c=0;c<=C;c++){const t=T2[r],u=c/C;RB.V.push([t[0]+(t[1]-t[0])*u,t[2]]);RB.vel.push([0,0])}}
 for(let r=0;r<=R;r++)for(let c=0;c<=C;c++){const i=r*(C+1)+c,t=T2[r],u=c/C,v=RB.V[i],w=RB.vel[i];
  const jx=(c>0&&c<C?(hrand(i,1)-.5)*.5:0)*(t[1]-t[0])/C,jy=(r>0&&r<R?(hrand(i,2)-.5)*.5:0)*bh;
  const tx=t[0]+(t[1]-t[0])*u+jx,ty=t[2]+jy,kk=k*(1-.5*r/R); // the hem lags more than the shoulders
  w[0]=w[0]*.82+(tx-v[0])*kk;w[1]=w[1]*.82+(ty-v[1])*kk;v[0]+=w[0];v[1]+=w[1]}
 // facets: two triangles per cell, each with its own tilt, swung by the cloth's movement
 const data=[],push=(a,nx,ny,nz,cx,cy)=>{let x=a[0];if(S.proj==='wrap')x=(x%W+W)%W;data.push(x,a[1],nx,ny,nz,cx,cy)};
 let tri=0;
 for(let r=0;r<R;r++)for(let c=0;c<C;c++){const i0=r*(C+1)+c,i1=i0+1,i2=i0+C+1,i3=i2+1;
  for(const [a,b,d] of [[i0,i1,i2],[i1,i3,i2]]){tri++;const A=RB.V[a],B=RB.V[b],D=RB.V[d],cx=(A[0]+B[0]+D[0])/3,cy=(A[1]+B[1]+D[1])/3;
   const u=(c+.5)/C*2-1,sw=(RB.vel[a][0]+RB.vel[b][0]+RB.vel[d][0])/3/dpr;
   let nx=u*.85+(hrand(tri,3)-.5)*S.robeFacet*1.4+sw*.06,ny=-.12+(r/R)*.25+(hrand(tri,4)-.5)*S.robeFacet*1.4,nz=Math.sqrt(Math.max(.05,1-u*u*.7));
   const m=Math.hypot(nx,ny,nz);nx/=m;ny/=m;nz/=m;
   if(S.proj==='wrap'&&Math.abs(A[0]-B[0])>W/2)continue;
   push(A,nx,ny,nz,cx,cy);push(B,nx,ny,nz,cx,cy);push(D,nx,ny,nz,cx,cy)}}
 gl.viewport(0,0,W,H);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
 gl.bindTexture(gl.TEXTURE_2D,RB.tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,art);
 gl.bindBuffer(gl.ARRAY_BUFFER,RB.buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.DYNAMIC_DRAW);
 const st=28;gl.enableVertexAttribArray(RB.loc.aPos);gl.vertexAttribPointer(RB.loc.aPos,2,gl.FLOAT,false,st,0);
 gl.enableVertexAttribArray(RB.loc.aN);gl.vertexAttribPointer(RB.loc.aN,3,gl.FLOAT,false,st,8);
 gl.enableVertexAttribArray(RB.loc.aC);gl.vertexAttribPointer(RB.loc.aC,2,gl.FLOAT,false,st,20);
 const liquid=S.robeLens;gl.uniform2f(RB.loc.res,W,H);gl.uniform1i(RB.loc.tex,0);gl.uniform1f(RB.loc.magnify,.8-.65*liquid);gl.uniform1f(RB.loc.bend,.15+.85*liquid);
 gl.uniform1f(RB.loc.rimAmt,S.robeRim);gl.uniform1f(RB.loc.alpha,S.robeAlpha);gl.uniform1i(RB.loc.fringe,S.robeFringe?1:0);
 gl.drawArrays(gl.TRIANGLES,0,data.length/7);
}

/* ---------- drag the synthetic body: grab a joint and pull. The pull spreads along the skeleton (the whole
   figure from the hips, less the further a joint is from the one held); let go and it carries on with the
   speed and direction of the throw, then swings back into its own movement on a soft spring. ---------- */
const PB={x:0,y:0,vx:0,vy:0,gx:0,gy:0}; // the whole body's own drift: thrown by the pelvis node, slowed by friction, never pulled back
const PULL={i:-1,x:0,y:0,O:null,V:null,hops:null,last:null,vx:0,vy:0};
const canPull=()=>S.src==='perform'||S.src==='synth';
function pullXY(e){const r=ov.getBoundingClientRect();return[(e.clientX-r.left)/r.width*W,(e.clientY-r.top)/r.height*H]}
function pullHops(par,n,i){const adj=[...Array(n)].map(()=>[]);par.forEach((p,k)=>{if(p>=0){adj[k].push(p);adj[p].push(k)}});const h=Array(n).fill(99);h[i]=0;const q=[i];while(q.length){const a=q.shift();for(const b of adj[a])if(h[b]>h[a]+1){h[b]=h[a]+1;q.push(b)}}return h}
ov.addEventListener('pointerdown',e=>{if(!canPull()||!lastF)return;const[x,y]=pullXY(e),sp=lastF.sp,n=lastF.F.parent.length;let bi=-1,bd=40*dpr;
 for(let k=1;k<n;k++){const d=Math.hypot(sp[k][0]-x,sp[k][1]-y);if(d<bd){bd=d;bi=k}}if(bi<0)bi=0; // away from a joint, the drag takes the whole body
 PULL.i=bi;PULL.x=x;PULL.y=y;if(bi===0){PB.gx=x-PB.x;PB.gy=y-PB.y;PB.vx=PB.vy=0}PULL.vx=PULL.vy=0;PULL.last=performance.now();PULL.hops=pullHops(lastF.F.parent,n,bi);ov.setPointerCapture(e.pointerId);ov.style.cursor='grabbing';e.preventDefault()});
ov.addEventListener('pointermove',e=>{const[x,y]=pullXY(e);if(PULL.i<0){if(canPull()&&lastF){const sp=lastF.sp,n=lastF.F.parent.length;let near=false;for(let k=0;k<n&&!near;k++)near=Math.hypot(sp[k][0]-x,sp[k][1]-y)<40*dpr;ov.style.cursor=near?'grab':'move'}return}
 const now=performance.now(),dt=Math.max(1,now-PULL.last)/16.7;PULL.vx=PULL.vx*.6+(x-PULL.x)/dt*.4;PULL.vy=PULL.vy*.6+(y-PULL.y)/dt*.4;PULL.x=x;PULL.y=y;PULL.last=now});
const pullF=(k)=>{const h=PULL.hops;return PULL.i===0?1:k<h.length?Math.pow(.55,h[k]):Math.pow(.55,h[0]+1)}; // the pelvis node carries the whole body
const pullEnd=()=>{if(PULL.i<0)return;if(PULL.i===0){PB.vx=PULL.vx;PB.vy=PULL.vy;syn.hv+=PULL.vx/dpr*.004;PULL.i=-1;ov.style.cursor='';return}PULL.V=PULL.O.map((o,k)=>{const f=pullF(k);return[PULL.vx*f,PULL.vy*f]});
 syn.hv+=PULL.vx/dpr*.004; // a sideways throw turns the figure as it lets go
 PULL.i=-1;ov.style.cursor=''};
ov.addEventListener('pointerup',pullEnd);ov.addEventListener('pointercancel',pullEnd);
function pull(sp){const n=sp.length;if(!PULL.O||PULL.O.length!==n){PULL.O=sp.map(()=>[0,0]);PULL.V=sp.map(()=>[0,0])}
 if(!canPull()){PULL.i=-1;PULL.O.forEach(o=>{o[0]=o[1]=0});return}
 const O=PULL.O,V=PULL.V;
 if(PULL.i===0){PB.x=PULL.x-PB.gx;PB.y=PULL.y-PB.gy}else{PB.vx*=.975;PB.vy*=.975;PB.x+=PB.vx;PB.y+=PB.vy}
 if(PULL.i>0){const h=PULL.hops,g=PULL.i,tx=PULL.x-(sp[g][0]),ty=PULL.y-(sp[g][1]);
  for(let k=0;k<n;k++){const f=pullF(k);
   const ox=O[k][0],oy=O[k][1];O[k][0]+=(tx*f-O[k][0])*.35;O[k][1]+=(ty*f-O[k][1])*.35;V[k][0]=O[k][0]-ox;V[k][1]=O[k][1]-oy}}
 else for(let k=0;k<n;k++){const o=O[k],v=V[k];v[0]=v[0]*.95-o[0]*.012;v[1]=v[1]*.95-o[1]*.012;o[0]+=v[0];o[1]+=v[1]}
 const wr=(v,m)=>((v%m)+m)%m; // carried past an edge, the body comes back in at the other
 for(let k=0;k<n;k++){sp[k][0]=wr(sp[k][0]+O[k][0]+PB.x,W);sp[k][1]=wr(sp[k][1]+O[k][1]+PB.y,H)}}

/* ---------- loop ---------- */
let last=performance.now(),disp=null,prevS=null,infoT=0,stT=0,cyT=0;
function loop(now){
 const raw=Math.min(.05,(now-last)/1000);last=now;
 if(!S.paused){
  const dt=raw*S.speed;T+=dt;
  if(S.cycle&&(cyT+=dt)>(S.cycleRand?cyLen:S.cycleSec)){cyT=0;snapLayer();cyLen=3+Math.random()*Math.max(1,S.cycleSec*2-3);dyeK=DYES[(DYES.indexOf(dyeK||S.pal)+1)%DYES.length]} // random: each dye lasts anywhere from 3 s to twice the set time
  if(S.auto&&(stT+=dt)>S.stageSec){stT=0;const i=PROC.indexOf(S.mode);if(i===PROC.length-1&&!S.keep)clearArt();setMode(PROC[(i+1)%PROC.length])}
  if(S.wander>0)yOff+=dt*S.wander*H*.06*(Math.sin(T*.11+.7)+.7*Math.sin(T*.29+2.1)+.4*Math.sin(T*.67+4.3)); // slow, wandering, either way
  const F=getFrame(dt);
  if(!disp||disp.length!==F.pts.length){disp=F.pts.map(p=>p.slice());prevS=null;hem=null}
  F.pts.forEach((p,i)=>{const f=1-S.drag*F.weight[i]*.95;for(let d=0;d<3;d++)disp[i][d]+=(p[d]-disp[i][d])*f});
  updHem(disp[F.root],F.heading);
  const all=disp.concat(hem.map(h=>h.p));if(camFr()){camFit(all);if(S.camBody==='upper')camUpper(all)}else{CF=null;CU=null}
  const sp=all.map(proj);pull(sp);const grp=F.group.concat(hem.map(()=>3));
  if(S.fade>0&&!S.auto&&!S.keep){ax.globalAlpha=S.fade;ax.fillStyle=PAL[S.pal].bg;ax.fillRect(0,0,W,H);ax.globalAlpha=1}
  MP=F.parent;if(!(S.carve&&cvOn))MODES[S.mode](sp,prevS,grp); // while carving, the body only takes away
  if((S.resK||S.resL||S.resW||S.resS||S.moth||S.carve||S.graze||S.mode==='year'||S.mode==='shear')&&!(S.carve&&cvOn))layDN(sp,prevS);
  if((S.moth||S.carve||S.graze)&&((layT+=dt)>20||!LAY.length))snapLayer(); // a new layer copy every 20 s (and at each dye change)
  if(S.carve)carve(sp,prevS);else{cvOn=false;cvAt=null}
  if(S.graze&&S.mode!=='year')graze(sp,prevS);else if(S.mode!=='year'&&(GZ.length||gzOn||gzYr)){GZ=[];gzOn=false;gzOut=false;gzAt=null;gzYr=false;gzEat=1;yrP=-1}
  if(S.resS)sound(sp,prevS);
  if(S.resK||S.resL)airStep(sp,prevS,S.resK,S.resL);else if(OD.length)OD=[];
  if(S.flk)flock(sp,prevS);else if(FL.length){FL=[];flL=null}
  if(S.resW)rain();else if(WD.length)WD=[];
  if(S.moth)moths();else if(MO.length){MO=[];ED=null;if(!S.carve&&!S.graze)LAY=[]}
  if(S.robe)robe(sp,grp);else if(RB.V)robeOff();
  prevS=sp;lastF={F:{pts:disp,parent:F.parent},sp};zoomTo(sp[0]);
  frames++;if((infoT-=raw)<0){infoT=.25;info(F)}
 }
 overlay();requestAnimationFrame(loop);
}


/* ---------- panel and display UI (Spot's Controls panel, built from settings.js) ---------- */
const FS=window.FeltSettings,panel=$('#controls');
FS.buildPanel(panel);
const SCALE={shArc:100,shearAt:100,carveAt:100,grazeAt:100,grazeClear:100,wander:100,mothBreed:100,mothAmt:100,robeLens:100,robeRim:100,robeAlpha:100,robeFacet:100,robeFull:100,drag:100,dens:100,fade:100,vol:100,sndSus:100,sndMuf:100,sndRate:100,sndPluck:100,sndVerb:100};
function readAll(){for(const s of FS.SETTINGS){const el=document.getElementById(s.id);if(!el||!s.param)continue;const v=FS.readValue(s,el);S[s.param]=SCALE[s.param]?v/SCALE[s.param]:v}S.resW=false}
function updVals(){panel.querySelectorAll('.val[data-for]').forEach(sp=>{const s=FS.byId[sp.dataset.for],el=document.getElementById(sp.dataset.for);if(s&&el)sp.textContent=FS.formatValue(s,FS.readValue(s,el))})}
function setInput(id,v){const el=document.getElementById(id);if(!el)return;if(el.type==='checkbox')el.checked=!!v;else el.value=v;el.dispatchEvent(new Event('change',{bubbles:true}))}
const AFTER={
 auto(){if(S.auto){clearArt();stT=0;setMode('card')}updBar()},
 palette(){dyeK=null;stage.style.background=PAL[S.pal].bg;clearArt()},
 cycle(){cyT=0;if(!S.cycle)dyeK=null},
 source(){if(S.src==='camera'){if(!CAM.on)startCamera();return}if(CAM.on)stopCamera();if(S.src==='bvh'&&!B){msg('Load a BVH file first. Showing the performer until then.');setSrc('perform')}else if(S.src==='live'&&!live){msg('No live feed yet: a relay has to call felt.push(). Showing the performer until then.');setSrc('perform')}else setSrc(S.src)},
 clear(){clearArt();prevS=null;fp=[];FL=[];LAY=[];ED=null;CD=null;NF=[];CO=null;VI=null;shT=0},
 sound(){S.resS?audioOn():audioOff()},
 campv(){camPreview()},
 camBody(){camPreview()}
};
function onPanel(e){const s=FS.byId[e.target.id];readAll();updVals();if(s&&s.after&&e.type==='change')AFTER[s.after]()}
panel.addEventListener('input',onPanel);panel.addEventListener('change',onPanel);
function setMode(m){S.mode=m;fp=[];panel.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===m)));$('#cpNow').textContent=STAGES[m][0]+' · '+STAGES[m][1];$('#diagMode').textContent=STAGES[m][0];const en=$('#cpExploreNote');if(en)en.textContent=EXPLORE.includes(m)?FELT_NOTE[m]:'Choose one to read about it.';try{showIfs()}catch(e){}const fn=$('#cpFlockNote');if(fn)fn.textContent=m==='sheep'||m==='year'?FELT_NOTE[m]:''}
function setSrc(v){S.src=v;const el=$('#ctrlSource');if(el)el.value=v;disp=null;prevS=null}
panel.addEventListener('click',e=>{const b=e.target.closest('[data-mode]');if(b){stT=0;setMode(b.dataset.mode)}});
const clearAll=()=>AFTER.clear();
const togglePanel=on=>{panel.classList.toggle('hidden',on===undefined?!panel.classList.contains('hidden'):!on)};
const diag=$('#diagnostics'),toggleDiag=()=>{diag.classList.toggle('hidden');$('#cpInfoHead').setAttribute('aria-pressed',String(!diag.classList.contains('hidden')))};
function togglePause(){S.paused=!S.paused;const p=$('#cpPause');p.innerHTML=FS.iconSvg(S.paused?'play_arrow':'pause',20);p.title=S.paused?'Resume (P)':'Pause (P)';$('#diagPaused').classList.toggle('hidden',!S.paused)}
function fullscreen(){const d=document;try{if(d.fullscreenElement)d.exitFullscreen();else d.documentElement.requestFullscreen().catch(()=>{})}catch(e){}}
$('#cpInfoHead').onclick=toggleDiag;$('#cpClearHead').onclick=clearAll;$('#cpPause').onclick=togglePause;
$('#cpClose').onclick=()=>togglePanel(false);$('#cpGrab').onclick=()=>togglePanel(false);$('#diagClose').onclick=toggleDiag;
$('#cpClear').onclick=clearAll;$('#cpFullscreen').onclick=fullscreen;
$('#cpResetAll').onclick=()=>FS.SETTINGS.forEach(s=>setInput(s.id,s.default));
const prof=$('#cpProfile');prof.value=PREVIEW?'igloo-preview':PROFILE_KEY;$('#cpStage').textContent=PROFILE.label+(PREVIEW?', preview':'');
prof.onchange=()=>{const q=new URLSearchParams(location.search);q.delete('preview');if(prof.value==='igloo-preview'){q.set('stage','igloo');q.set('preview','')}else q.set('stage',prof.value);location.search=q.toString().replace('preview=','preview')};

/* BVH files: button, bottom bar or drop onto the picture. Nothing is uploaded. */
const fileIn=document.createElement('input');fileIn.type='file';fileIn.accept='.bvh,text/plain';fileIn.hidden=true;document.body.appendChild(fileIn);
const readFile=f=>{if(!f)return;f.text().then(t=>{try{loadBVH(t,f.name)}catch(err){msg('Could not read that BVH: '+err.message)}})};
$('#cpBvh').onclick=()=>fileIn.click();$('#cpCamera').onclick=toggleCamera;fileIn.onchange=()=>readFile(fileIn.files[0]);
addEventListener('dragover',e=>{e.preventDefault();document.body.classList.add('drop-on')});
addEventListener('dragleave',e=>{if(!e.relatedTarget)document.body.classList.remove('drop-on')});
addEventListener('drop',e=>{e.preventDefault();document.body.classList.remove('drop-on');readFile(e.dataTransfer.files[0])});

/* Info panel (D) */
let frames=0,fpsT=performance.now();
function info(F){
 $('#diagSource').textContent=F.info;
 $('#diagProcess').textContent=S.auto?`${STAGES[S.mode][0]}, next in ${Math.max(0,Math.ceil((S.stageSec-stT)/S.speed))} s`:'off';
 $('#diagMode').textContent=STAGES[S.mode][0]+(S.resK&&odN?` · odour in the air ${Math.round(100*odStat[0])}%`:'')+(S.resL&&baN?` · bacteria ${Math.round(100*odStat[1])}%`:'')+(S.flk?' · flock':'')+(S.mode==='shear'?` · ${shOn?'shearing':'shear'} at ${Math.round(100*(shAt??S.shearAt))}%, felted ${Math.round(100*shCov)}%`:'')+(S.carve?` · ${cvOn?'carving':'carve'} at ${Math.round(100*(cvAt??S.carveAt))}%, felted ${Math.round(100*cvCov)}%`:'')+(S.graze?` · ${gzOut?'flock leaving':GZ.length?`grazing, ${GZ.length} sheep${gzPh==='pack'?' moving':''}`:'graze'} at ${Math.round(100*(gzAt??S.grazeAt))}%, felted ${Math.round(100*gzCov)}%`:'')+(S.moth?` · moths ${moStat[0]}, larvae ${moStat[1]}`:'')+(S.resS&&AU?` · sound ${Math.round(AU.lp.frequency.value)} Hz, canvas ${Math.round(100*sndM)}% felted`:'')+(S.resW&&(wStat[0]+wStat[1])>1?` · rain shed ${Math.round(100*wStat[0]/(wStat[0]+wStat[1]))}%, soaked in ${Math.round(100*wStat[1]/(wStat[0]+wStat[1]))}%`:'');
 $('#diagDye').textContent=(dyeK||S.pal)+(S.cycle?', cycling':'');
 const now=performance.now();if(now-fpsT>1000){$('#diagFps').textContent=Math.round(frames*1000/(now-fpsT))+' fps';frames=0;fpsT=now}
}
$('#diagVersion').textContent=($('#feltVersion')||{}).textContent||'';$('#diagStage').textContent=PROFILE.label;

/* Bottom bar (as Spot's #touchBar): not on the Igloo walls */
const BAR_UI=!PROFILE.walls||PREVIEW;let barT=null;
function updBar(){const b=$('#tbProcess');if(b)b.setAttribute('aria-pressed',String(!!S.auto));const c=$('#tbCamera');if(c)c.setAttribute('aria-pressed',String(CAM.on))}
function showBar(){const bar=$('#touchBar');if(!bar)return;bar.style.opacity='1';bar.style.pointerEvents='auto';clearTimeout(barT);
 barT=setTimeout(()=>{if(bar.matches(':hover, :focus-within'))return showBar();bar.style.opacity='0';bar.style.pointerEvents='none'},3000)}
if(BAR_UI){const bar=document.createElement('div');bar.id='touchBar';bar.setAttribute('role','toolbar');bar.setAttribute('aria-label','Display controls');
 const mk=(id,label,icon,fn)=>{const b=document.createElement('button');b.type='button';b.id=id;b.innerHTML=`${FS.iconSvg(icon,22)}<span>${label}</span>`;b.addEventListener('click',e=>{e.stopPropagation();fn();showBar()});bar.appendChild(b)};
 mk('tbCamera','Camera','videocam',toggleCamera);
 mk('tbBvh','Motion file','view_in_ar',()=>fileIn.click());

 mk('tbClear','Clear','restart_alt',clearAll);
 mk('tbControls','Controls','tune',()=>togglePanel());
 mk('tbAbout','About','spot',()=>setAbout(true));
 document.body.appendChild(bar);showBar();
 addEventListener('mousemove',()=>{if(!TOUCH)showBar()});
 document.addEventListener('pointerdown',e=>{if(!e.target.closest('#touchBar'))showBar()});}

/* About inside the app: the start screen's drawer, read from about.html */
let about=null;
function setAbout(on){
 if(!about){about=document.createElement('div');about.id='appAbout';
  about.innerHTML='<div class="start-drawer"><button type="button" class="start-strip" aria-label="Close About"><span class="strip-label">Felt · About</span><span class="strip-icon" aria-hidden="true">+</span></button><aside class="start-panel" aria-label="About Felt"><div class="sa-content"><p><a href="about.html" target="_blank" rel="noopener">About Felt</a></p></div><footer class="sp-foot"><span>© 2026 pkwr</span><a href="about.html" target="_blank" rel="noopener">Open as a page</a></footer></aside></div>';
  document.body.appendChild(about);const dr=about.querySelector('.start-drawer');
  about.querySelector('.start-strip').onclick=()=>setAbout(false);
  about.addEventListener('pointerdown',e=>{if(!dr.contains(e.target))setAbout(false)});
  fetch('about.html').then(r=>r.text()).then(h=>{const m=new DOMParser().parseFromString(h,'text/html').querySelector('main');if(!m)return;m.querySelectorAll('footer, .eyebrow').forEach(n=>n.remove());about.querySelector('.sa-content').innerHTML=m.innerHTML}).catch(()=>{})}
 about.classList.toggle('is-on',on);requestAnimationFrame(()=>about.querySelector('.start-drawer').classList.toggle('is-open',on));
}

/* Igloo preview: the full 11520-wide stage at window height, panned slowly (as Spot's ?preview) */
if(PREVIEW){document.body.classList.add('preview-pan');let t0=performance.now();
 const pan=now=>{const sw=stage.offsetWidth,room=Math.max(0,sw-innerWidth),k=.5+.5*Math.sin((now-t0)/90000*TAU);stage.style.transform=`translateX(${-room*k}px)`;requestAnimationFrame(pan)};requestAnimationFrame(pan)}
if(PROFILE_KEY!=='desktop')document.body.classList.add('stage-'+PROFILE_KEY);


/* ---------- scenes (as on Spot): a named snapshot of every control plus the stage or mode ----------
   Saved in this browser; shared ones come from scenes.json on the site. A scene link (?scene=…) carries
   only the controls that differ from the defaults, so it stays short. */
const SC_KEY='feltScenes',BOOLT=['switch','chip'];let scShared=[],scActive=null;
const scLoad=()=>{try{const l=JSON.parse(localStorage.getItem(SC_KEY)||'[]');return Array.isArray(l)?l.filter(s=>s&&s.name&&s.v):[]}catch(e){return[]}};
const scStore=l=>{try{localStorage.setItem(SC_KEY,JSON.stringify(l));return true}catch(e){scSay("Couldn't save in this browser: "+e.message);return false}};
const scAll=()=>{const loc=scLoad(),names=new Set(loc.map(s=>s.name));return[...scShared.filter(s=>!names.has(s.name)).map(s=>({...s,shared:true})),...loc]};
const scSay=t=>{const el=$('#cpSceneStatus');if(el)el.textContent=t};
const scEsc=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
function scGather(){const v={};for(const s of FS.SETTINGS){const el=document.getElementById(s.id);if(!el)continue;const val=BOOLT.includes(s.type)||el.type==='checkbox'?(el.checked?1:0):(s.type==='range'?Number(el.value):el.value);
 const def=BOOLT.includes(s.type)?(s.default?1:0):s.default;if(String(val)!==String(def))v[s.id.replace(/^ctrl/,'')]=val}v._mode=S.mode;return v}
function scApply(sc){if(!sc)return;const v=sc.v||{};
 for(const s of FS.SETTINGS){const el=document.getElementById(s.id);if(!el)continue;const k=s.id.replace(/^ctrl/,''),want=k in v?v[k]:(BOOLT.includes(s.type)?(s.default?1:0):s.default);
  const cur=el.type==='checkbox'?(el.checked?1:0):el.value;if(String(cur)===String(want))continue;if(el.type==='checkbox')el.checked=!!want;else el.value=want;el.dispatchEvent(new Event('change',{bubbles:true}))}
 readAll();updVals();showIfs();if(v._mode&&MODES[v._mode]){stT=0;setMode(v._mode)}scActive=sc.name;scRender();scSay('Scene: '+sc.name)}
function scRender(){const box=$('#cpScenes');if(!box)return;const l=scAll();
 box.innerHTML=l.length?l.map((s,i)=>`<div class="cp-scene"><button type="button" class="cp-scene-go" data-i="${i}" aria-pressed="${s.name===scActive}">${i<9?`<kbd>${i+1}</kbd>`:'<kbd aria-hidden="true"> </kbd>'}<span>${scEsc(s.name)}</span>${s.shared?'<small>shared</small>':''}</button>`+
  `<button type="button" class="cp-scene-share" data-i="${i}" title="Copy a link that opens Felt in this scene" aria-label="Copy link to ${scEsc(s.name)}">Link</button>`+
  (s.shared?'':`<button type="button" class="cp-scene-del" data-name="${scEsc(s.name)}" aria-label="Delete scene ${scEsc(s.name)}">×</button>`)+`</div>`).join(''):'<p class="cp-note">No scenes yet: set up a look, name it below and save.</p>'}
function scSave(name){name=(name||'').trim().slice(0,40);if(!name){scSay('Give the scene a name first.');return}
 const l=scLoad(),sc={name,savedAt:Date.now(),v:scGather()},i=l.findIndex(s=>s.name===name);if(i>=0)l[i]=sc;else l.push(sc);if(!scStore(l))return;scActive=name;scRender();scSay((i>=0?'Updated scene: ':'Saved scene: ')+name)}
const b64e=b=>btoa(String.fromCharCode(...b)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const b64d=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')+'==='.slice((s.length+3)%4)),c=>c.charCodeAt(0));
async function scLink(sc){const raw=new TextEncoder().encode(JSON.stringify({n:sc.name,v:sc.v}));let code='j'+b64e(raw);
 if(window.CompressionStream)try{const z=new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer());if(z.length<raw.length)code='z'+b64e(z)}catch(e){}
 const u=new URL(location.href);u.search='';u.hash='';u.searchParams.set('scene',code);return u.toString()}
async function scFromLink(code){let b=b64d(code.slice(1));if(code[0]==='z')b=new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
 const d=JSON.parse(new TextDecoder().decode(b));return{name:String(d.n).slice(0,40),v:d.v||{}}}
function scInit(){const box=$('#cpScenes');if(!box)return;
 box.addEventListener('click',async e=>{const sh=e.target.closest('.cp-scene-share');if(sh){const url=await scLink(scAll()[+sh.dataset.i]);try{await navigator.clipboard.writeText(url);scSay('Link copied. It opens Felt in this scene.')}catch(err){scSay(url)}return}
  const del=e.target.closest('.cp-scene-del');if(del){scStore(scLoad().filter(s=>s.name!==del.dataset.name));if(scActive===del.dataset.name)scActive=null;scRender();scSay('Deleted scene: '+del.dataset.name);return}
  const go=e.target.closest('.cp-scene-go');if(go)scApply(scAll()[+go.dataset.i])});
 const nm=$('#cpSceneName'),save=()=>{scSave(nm.value);nm.value=''};$('#cpSceneSave').addEventListener('click',save);nm.addEventListener('keydown',e=>{if(e.key==='Enter')save();e.stopPropagation()});
 $('#cpSceneExport').addEventListener('click',()=>{const l=scAll().map(({name,savedAt,v})=>({name,savedAt,v}));if(!l.length){scSay('No scenes to export yet.');return}
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({version:1,exportedAt:new Date().toISOString(),scenes:l},null,2)],{type:'application/json'}));a.download='scenes.json';document.body.appendChild(a);a.click();a.remove();
  scSay('Exported scenes.json. Put it in the felt repository and push, and every machine that opens the site has these scenes.')});
 panel.addEventListener('input',e=>{if(scActive&&e.isTrusted&&e.target.id&&e.target.id.startsWith('ctrl')){scActive=null;scRender()}});
 scRender();
 fetch('scenes.json?t='+Date.now()).then(r=>r.ok?r.json():null).then(d=>{scShared=d&&Array.isArray(d.scenes)?d.scenes.filter(s=>s&&s.name&&s.v):[];scRender()}).catch(()=>{});
 const q=Q.get('scene');if(q)scFromLink(q).then(sc=>{const l=scLoad().filter(s=>s.name!==sc.name);l.push({...sc,savedAt:Date.now()});scStore(l);scApply(sc)}).catch(()=>msg('Could not open that scene link.'))}
scInit();
// body.panel-open mirrors the Controls panel (as on Spot), so the Info panel sits beside Controls, not under it
const syncOpen=()=>document.body.classList.toggle('panel-open',!panel.classList.contains('hidden'));new MutationObserver(syncOpen).observe(panel,{attributes:true,attributeFilter:['class']});syncOpen();
// settings that only matter when their feature is on (moths, carve, robe) show only then
const showIfs=()=>panel.querySelectorAll('[data-show-if]').forEach(d=>{const k=d.dataset.showIf;if(k.startsWith('mode:')){d.hidden=S.mode!==k.slice(5);return}const c=document.getElementById(k);d.hidden=!(c&&c.checked)});
panel.addEventListener('change',showIfs);panel.addEventListener('input',showIfs);showIfs();

/* Keys: V camera, C controls, P pause, A process, X clear, K skeleton, F fullscreen, D info, 1–8 modes */
const KEYMODES=['card','lay','wet','rub','full','fibres','felt','field'];
addEventListener('keydown',e=>{
 if(e.metaKey||e.ctrlKey||e.altKey||/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)&&e.target.type!=='range'&&e.target.type!=='checkbox')return;
 if(document.documentElement.classList.contains('show-start'))return;
 const k=e.key.toLowerCase();
 if(e.shiftKey&&/^Digit[1-9]$/.test(e.code)){const sc=scAll()[+e.code.slice(5)-1];if(sc)scApply(sc);return}
 if(k==='c')togglePanel();else if(k==='p'||k===' '){e.preventDefault();togglePause()}else if(k==='a')setInput('ctrlAuto',!S.auto);
 else if(k==='x')clearAll();else if(k==='k')setInput('ctrlSkel',!S.skel);else if(k==='h')setInput('ctrlHideFelt',!S.hideFelt);else if(k==='r')setInput('ctrlRobe',!S.robe);else if(k==='m')setInput('ctrlMoth',!S.moth);else if(k==='b')setInput('ctrlGraze',!S.graze);else if(k==='f')fullscreen();else if(k==='d')toggleDiag();else if(k==='v')toggleCamera();else if(k==='z'){const zz=[1,2,4];setInput('ctrlZoom',zz[(zz.indexOf(+S.zoom)+1)%3]||1)}
 else if(k==='escape'){togglePanel(false);if(about)setAbout(false)}
 else if(k==='9')setInput('ctrlResK',!S.resK);else if(k==='0')setInput('ctrlResL',!S.resL);else if(k==='s')setInput('ctrlResS',!S.resS);else if(/^[1-8]$/.test(k)){stT=0;setMode(KEYMODES[+k-1])}else if(k==='g')setInput('ctrlFlock',!S.flk);else if(k==='e'){stT=0;setMode(EXPLORE[(EXPLORE.indexOf(S.mode)+1)%EXPLORE.length])}
});

/* Mouse wheel over the picture zooms too. */
stage.addEventListener('wheel',e=>{e.preventDefault();setInput('ctrlZoom',Math.min(6,Math.max(1,Math.round((S.zoom*Math.exp(-e.deltaY*.002))*10)/10)))},{passive:false});

/* Start */
readAll();updVals();
if(PROFILE_KEY==='phone'&&!Q.has('proj'))setInput('ctrlProj','front');
/* Igloo: walls are 11× wider than tall, so true proportions need a narrow vertical view and a farther body */
if(PROFILE_KEY==='igloo'){setInput('ctrlVfov',40);setInput('ctrlDist',4.5)}
stage.style.background=PAL[S.pal].bg;
const ro=new ResizeObserver(resize);ro.observe(stage);resize();
setMode(S.mode);
requestAnimationFrame(loop);
}
