// ===== сцены: RR Motors — масло в мороз =====
function WT(i,pre,fb=0){for(const s of TL.subs){if(s.scene!==i||!s.words)continue;for(const w of s.words){if(w.w.toLowerCase().replace(/ё/g,'е').replace(/[^а-яa-z0-9]/g,'').startsWith(pre))return w.s-SC[i][0]}}return fb}
const CHK=(i,k,fb=0)=>{const c=TL.subs.filter(s=>s.scene===i);return c[k]?c[k].s-SC[i][0]:fb};
const ENV=k=>TL.env[clamp(Math.floor(k*30),0,TL.env.length-1)]||0;
const S=[];
const RED='#E53935',ICE='#9FD3F0',OIL='#F0B040';
const VIEW=(fx,fy,z,sy)=>({fx,fy,z,sy});
const LV=(a,b,p)=>VIEW(lerp(a.fx,b.fx,p),lerp(a.fy,b.fy,p),lerp(a.z,b.z,p),lerp(a.sy,b.sy,p));
const VT=v=>`translate(${(540-v.fx*v.z).toFixed(1)},${(v.sy-v.fy*v.z).toFixed(1)}) scale(${v.z.toFixed(4)})`;
const TS=(v,x,y)=>[540+(x-v.fx)*v.z,v.sy+(y-v.fy)*v.z];
const mix=(a,b,p)=>{const h=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));const A=h(a),B=h(b);return '#'+A.map((x,k)=>Math.round(lerp(x,B[k],clamp(p))).toString(16).padStart(2,'0')).join('')};

// ---------- полилинии (масляные каналы) ----------
function plen(p){let L=0;for(let k=1;k<p.length;k++)L+=Math.hypot(p[k][0]-p[k-1][0],p[k][1]-p[k-1][1]);return L}
function ppart(p,f){if(f<=0)return [];const T=plen(p)*clamp(f);let acc=0,o=[p[0]];for(let k=1;k<p.length;k++){const d=Math.hypot(p[k][0]-p[k-1][0],p[k][1]-p[k-1][1]);
 if(acc+d>=T){const r=(T-acc)/d;o.push([lerp(p[k-1][0],p[k][0],r),lerp(p[k-1][1],p[k][1],r)]);return o}acc+=d;o.push(p[k])}return o}
const pstr=p=>p.map(q=>q[0].toFixed(1)+','+q[1].toFixed(1)).join(' ');
const CHN=[[[-200,455],[-200,360]],[[-200,360],[-200,250],[-45,250]],[[-200,250],[-285,250],[-285,-300],[-110,-300],[-110,-335]],[[-110,-300],[110,-300],[110,-335]]];
const CHW=[[0,.15],[.15,.35],[.35,.8],[.8,1]];

// ---------- двигатель в разрезе (локальные координаты, центр 0,0) ----------
const EDEFS=`<defs>
<linearGradient id="metal" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#7E848B"/><stop offset=".45" stop-color="#D5DAE0"/><stop offset="1" stop-color="#6B7178"/></linearGradient>
<linearGradient id="blockG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4A4F56"/><stop offset="1" stop-color="#2C2F34"/></linearGradient>
<linearGradient id="boreG" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#6E747B"/><stop offset=".15" stop-color="#2A2D31"/><stop offset=".85" stop-color="#2A2D31"/><stop offset="1" stop-color="#6E747B"/></linearGradient>
<radialGradient id="fric"><stop offset="0" stop-color="#FFE08A"/><stop offset=".35" stop-color="#FF6A2A" stop-opacity=".85"/><stop offset="1" stop-color="#E53935" stop-opacity="0"/></radialGradient>
<radialGradient id="warmG"><stop offset="0" stop-color="#FF8A3A" stop-opacity=".55"/><stop offset="1" stop-color="#FF8A3A" stop-opacity="0"/></radialGradient>
<clipPath id="panclip"><path d="M-296,302 L296,302 L262,468 Q258,476 248,476 L-248,476 Q-258,476 -262,468 Z"/></clipPath>
<filter id="eg" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="7" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
<filter id="eb20" x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="20"/></filter>
</defs>`;
let FROST='';(function(){for(let k=0;k<26;k++){const x=-290+k*23,h=14+H(k+300)*36;FROST+=`<path d="M${x},476 l9,${h} l9,${-h}Z" fill="#DDF2FF" opacity=".85"/>`}
 for(let k=0;k<16;k++){const x=-255+k*34,h=10+H(k+340)*26;FROST+=`<path d="M${x},310 l8,${h} l8,${-h}Z" fill="#DDF2FF" opacity=".7"/>`}
 for(let k=0;k<60;k++){const x=-260+H(k+400)*520,y=-460+H(k+450)*930;FROST+=`<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${(1.5+H(k+500)*3).toFixed(1)}" fill="#E8F7FF" opacity="${(.3+H(k+550)*.5).toFixed(2)}"/>`}})();
function camLobe(cx,cy,a,hot){return `<g transform="translate(${cx},${cy}) rotate(${a.toFixed(1)})"><path d="M0,-54 C22,-54 36,-20 36,0 C36,22 18,36 0,36 C-18,36 -36,22 -36,0 C-36,-20 -22,-54 0,-54Z" fill="url(#metal)" stroke="${hot?'#FF8A3A':'#9AA0A6'}" stroke-width="${hot?4:2}"/><circle r="9" fill="#3A3E44"/></g>`}
// o: th — угол коленвала (рад); oil — уровень в поддоне 0..1; thick — густота 0..1; flow — прогресс по каналам 0..1; dry — сухое трение 0..1; frost; warm; pump — вращение насоса
function engine(o,t){const th=o.th||0,cy0=200,r=60,L=230,px=r*Math.sin(th),pyPin=cy0-r*Math.cos(th),py=pyPin-Math.sqrt(L*L-px*px);
 const ca=th*180/Math.PI/2,lift=a=>Math.max(0,Math.cos((a+90)*Math.PI/180))*14;let s='';
 if(o.warm>0)s+=`<ellipse cx="0" cy="0" rx="360" ry="520" fill="url(#warmG)" opacity="${o.warm}"/>`;
 // головка блока и блок
 s+=`<rect x="-232" y="-470" width="464" height="212" rx="26" fill="url(#blockG)" stroke="#6B7178" stroke-width="3"/>`;
 s+=`<rect x="-262" y="-268" width="524" height="574" rx="20" fill="url(#blockG)" stroke="#6B7178" stroke-width="3"/>`;
 s+=`<rect x="-118" y="-262" width="236" height="340" fill="url(#boreG)"/>`;
 // клапаны
 const lv=[lift(ca),lift(ca+90)];
 [-70,70].forEach((x,k)=>{const y=-268+lv[k];s+=`<line x1="${x}" y1="-340" x2="${x}" y2="${y}" stroke="#B9C0C7" stroke-width="8"/><ellipse cx="${x}" cy="${y}" rx="30" ry="7" fill="#C9CED4"/>`});
 // распредвалы
 const hot=(o.dry||0)>.05;s+=camLobe(-110,-380,ca,hot)+camLobe(110,-380,ca+90,hot);
 // поршень, шатун, коленвал
 s+=`<line x1="0" y1="${py.toFixed(1)}" x2="${px.toFixed(1)}" y2="${pyPin.toFixed(1)}" stroke="#9AA0A6" stroke-width="28" stroke-linecap="round"/>`;
 s+=`<rect x="-108" y="${(py-58).toFixed(1)}" width="216" height="104" rx="10" fill="url(#metal)"/>${[0,1,2].map(k=>`<line x1="-108" x2="108" y1="${(py-46+k*12).toFixed(1)}" y2="${(py-46+k*12).toFixed(1)}" stroke="#5B6168" stroke-width="3"/>`).join('')}<circle cx="0" cy="${py.toFixed(1)}" r="14" fill="#5B6168"/>`;
 s+=`<circle cx="0" cy="${cy0}" r="88" fill="#4A4F56" stroke="#6B7178" stroke-width="3"/><path d="M${(-px*1.3).toFixed(1)},${(cy0+(cy0-pyPin)*1.3).toFixed(1)} m-60,0 a60,60 0 0,0 120,0 Z" fill="#5B6168" transform="rotate(0)"/>
  <circle cx="${px.toFixed(1)}" cy="${pyPin.toFixed(1)}" r="24" fill="url(#metal)"/><circle cx="0" cy="${cy0}" r="20" fill="#2A2D31"/>`;
 // поддон и масло
 const th2=clamp(o.thick||0),lvl=clamp(o.oil??1),top=476-170*lvl,amp=(1-th2)*7+1;
 const oc=mix(OIL,'#9A5A18',th2);let wv=`M-300,${top}`;for(let k=0;k<=30;k++){const x=-300+k*20;wv+=` L${x},${(top+Math.sin(k*.6+t*(4-3*th2))*amp).toFixed(1)}`}wv+=' L300,480 L-300,480 Z';
 s+=`<path d="M-300,300 L300,300 L266,470 Q262,480 250,480 L-250,480 Q-262,480 -266,470 Z" fill="#26292D" stroke="#6B7178" stroke-width="3"/>`;
 if(lvl>0)s+=`<g clip-path="url(#panclip)"><path d="${wv}" fill="${oc}"/><path d="${wv}" fill="#fff" opacity="${.12+.1*(1-th2)}" transform="translate(0,6) scale(1,.98)"/><rect x="-300" y="${top+18}" width="600" height="200" fill="${oc}"/></g>`;
 // насос
 const pa=(o.pump||0)*57;s+=`<g transform="translate(-200,360) rotate(${pa.toFixed(1)})"><circle r="30" fill="#5B6168" stroke="#9AA0A6" stroke-width="3"/>${Array.from({length:8},(_,k)=>`<rect x="-6" y="-40" width="12" height="14" fill="#9AA0A6" transform="rotate(${k*45})"/>`).join('')}<circle r="8" fill="#2A2D31"/></g>`;
 // каналы
 s+=CHN.map(p=>`<polyline points="${pstr(p)}" fill="none" stroke="#1B1D20" stroke-width="20" stroke-linejoin="round"/><polyline points="${pstr(p)}" fill="none" stroke="#33373C" stroke-width="10" stroke-linejoin="round"/>`).join('');
 const fl=clamp(o.flow||0);
 s+=CHN.map((p,k)=>{const f=clamp((fl-CHW[k][0])/(CHW[k][1]-CHW[k][0]));if(f<=0)return '';const q=ppart(p,f),hd=q[q.length-1];
  let drops='';if(f>.05){for(let j=0;j<4;j++){const g=fr(t*.9+j/4)*f,pt=ppart(p,g);const c=pt[pt.length-1];drops+=`<circle cx="${c[0].toFixed(1)}" cy="${c[1].toFixed(1)}" r="5" fill="#FFE6A8"/>`}}
  return `<polyline points="${pstr(q)}" fill="none" stroke="${oc}" stroke-width="11" stroke-linejoin="round" stroke-linecap="round" filter="url(#eg)"/>${drops}${f<1?`<circle cx="${hd[0].toFixed(1)}" cy="${hd[1].toFixed(1)}" r="9" fill="#FFE6A8" filter="url(#eg)"/>`:''}`}).join('');
 // сухое трение наверху
 if(o.dry>0){[-110,110].forEach((x,k)=>{s+=`<circle cx="${x}" cy="-380" r="${70+10*Math.sin(t*14+k)}" fill="url(#fric)" opacity="${o.dry*(.7+.3*Math.sin(t*18+k*2))}"/>`;
  for(let j=0;j<6;j++){const a=H(j+k*7+Math.floor(t*12))*6.283,l=20+H(j+30+Math.floor(t*12))*40;s+=`<line x1="${x+Math.cos(a)*40}" y1="${-380+Math.sin(a)*40}" x2="${x+Math.cos(a)*(40+l)}" y2="${-380+Math.sin(a)*(40+l)}" stroke="#FFD27A" stroke-width="3" opacity="${o.dry}"/>`}})}
 if(o.frost>0)s+=`<g opacity="${o.frost}">${FROST}</g>`;
 return s}
const ESVG=(v,o,t,extra='')=>`<svg class="L" width="1080" height="1920">${DEFS}${EDEFS}${extra}<g transform="${VT(v)}">${engine(o,t)}</g></svg>`;
function callTag(v,lx,ly,sx,sy2,label,p,col=RED){if(p<=0)return '';const [x,y]=TS(v,lx,ly);const e=eo(p);
 const Lf=sx<540,wE=label.length*15+62,end=Lf?60+wE:1020-wE,elb=Lf?end+40:end-40;
 return `<svg class="L" width="1080" height="1920" style="z-index:6"><circle cx="${x}" cy="${y}" r="9" fill="none" stroke="${col}" stroke-width="3" opacity="${e}"/><circle cx="${x}" cy="${y}" r="3" fill="${col}"/>
 <polyline points="${x},${y} ${elb},${sy2} ${end},${sy2}" fill="none" stroke="${col}" stroke-width="2.5" pathLength="1" stroke-dasharray="1" stroke-dashoffset="${1-e}"/></svg>
 <div class="chip" style="${Lf?'left:60px':'right:60px'};top:${sy2-26}px;padding:8px 14px;font-size:22px;clip-path:inset(0 ${Lf?(1-e)*100:0}% 0 ${Lf?0:(1-e)*100}%);border-color:${col}"><em style="color:${col}">●</em> ${label}</div>`}
function snow(n,t,sd,sp=1){let o='';for(let k=0;k<n;k++){const x=H(k+sd)*1080+Math.sin(t*.8+k)*30,y=fr(H(k*3+sd)+t*(.05+H(k+9)*.07)*sp)*1980-30,r=2+H(k*5+sd)*5;o+=`<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${r.toFixed(1)}" fill="#EAF7FF" opacity="${(.35+H(k+77)*.5).toFixed(2)}"/>`}return o}
function snowflake(x,y,s,rot,col=ICE){return `<g transform="translate(${x},${y}) rotate(${rot}) scale(${s})" stroke="${col}" stroke-width="7" stroke-linecap="round" fill="none" filter="url(#glowS)">${[0,60,120].map(a=>`<g transform="rotate(${a})"><line x1="0" y1="-60" x2="0" y2="60"/><path d="M-16,-42 L0,-28 L16,-42 M-16,42 L0,28 L16,42"/></g>`).join('')}</g>`}
function thermo(x,y,h,val,lo=-40,hi=20){const f=clamp((val-lo)/(hi-lo)),col=val<0?ICE:RED;return `<g transform="translate(${x},${y})"><rect x="-16" y="${-h}" width="32" height="${h}" rx="16" fill="rgba(255,255,255,.08)" stroke="rgba(255,255,255,.5)" stroke-width="3"/>
 <rect x="-8" y="${-h*f}" width="16" height="${h*f}" rx="8" fill="${col}"/><circle cy="20" r="30" fill="${col}" stroke="rgba(255,255,255,.5)" stroke-width="3" filter="url(#glowS)"/>
 ${[0,.25,.5,.75,1].map(q=>`<line x1="20" x2="34" y1="${-h*q}" y2="${-h*q}" stroke="rgba(255,255,255,.5)" stroke-width="3"/>`).join('')}</g>`}
function tach(cx,cy,r,rpm,t,warnP=0){const a=k=>(135+k/8*270)*Math.PI/180,pt=(k,rr)=>[cx+Math.cos(a(k))*rr,cy+Math.sin(a(k))*rr];
 const arc=(k0,k1,rr)=>{const [x0,y0]=pt(k0,rr),[x1,y1]=pt(k1,rr);return `M${x0.toFixed(1)},${y0.toFixed(1)} A${rr},${rr} 0 ${(k1-k0)/8*270>180?1:0},1 ${x1.toFixed(1)},${y1.toFixed(1)}`};
 let s=`<circle cx="${cx}" cy="${cy}" r="${r+26}" fill="rgba(20,22,25,.85)" stroke="rgba(255,255,255,.18)" stroke-width="4"/>
 <path d="${arc(0,6,r)}" stroke="rgba(255,255,255,.25)" stroke-width="14" fill="none"/><path d="${arc(6,8,r)}" stroke="${RED}" stroke-width="14" fill="none" opacity="${.6+.4*warnP*(Math.sin(t*14)>0?1:.3)}" ${warnP>0?'filter="url(#glowS)"':''}/>`;
 for(let k=0;k<=8;k++){const [x0,y0]=pt(k,r-22),[x1,y1]=pt(k,r-46),[tx,ty]=pt(k,r-78);s+=`<line x1="${x0}" y1="${y0}" x2="${x1}" y2="${y1}" stroke="#fff" stroke-width="5"/><text x="${tx}" y="${ty+12}" text-anchor="middle" font-family="JetBrains Mono" font-weight="800" font-size="${r*.16}" fill="${k>=6?RED:'#fff'}">${k}</text>`}
 const [nx,ny]=pt(clamp(rpm,0,8.2),r-20);s+=`<line x1="${cx}" y1="${cy}" x2="${nx.toFixed(1)}" y2="${ny.toFixed(1)}" stroke="${RED}" stroke-width="9" stroke-linecap="round" filter="url(#glowS)"/><circle cx="${cx}" cy="${cy}" r="22" fill="#2A2D31" stroke="${RED}" stroke-width="5"/>
 <text x="${cx}" y="${cy+r*.55}" text-anchor="middle" font-family="JetBrains Mono" font-weight="800" font-size="${r*.13}" fill="rgba(255,255,255,.7)">×1000 ОБ/МИН</text>`;return s}
function canister(x,y,s,label,t,hi=0,q=0){return `<g transform="translate(${x},${y}) scale(${s})">
 <path d="M-150,-170 L40,-170 L40,-215 Q40,-230 55,-230 L110,-230 Q125,-230 125,-215 L125,-170 L150,-170 Q170,-170 170,-150 L170,230 Q170,250 150,250 L-150,250 Q-170,250 -170,230 L-170,-150 Q-170,-170 -150,-170 Z" fill="#1E2023" stroke="#4A4F56" stroke-width="4"/>
 <rect x="50" y="-262" width="70" height="40" rx="8" fill="${RED}"/><path d="M-150,-150 L-60,-150 Q-40,-150 -40,-130 L-40,-80 Q-40,-60 -60,-60 L-150,-60 Z" fill="#2C2F34"/>
 <rect x="-140" y="-20" width="280" height="210" rx="14" fill="#F4F4F4"/><rect x="-140" y="-20" width="280" height="42" rx="14" fill="${RED}"/>
 <text x="0" y="10" text-anchor="middle" font-family="JetBrains Mono" font-weight="800" font-size="24" fill="#fff">МОТОРНОЕ МАСЛО</text>
 <text x="0" y="${q?140:125}" text-anchor="middle" font-family="Unbounded" font-weight="900" font-size="${q?130:84}" fill="#1E2023">${label}</text>
 ${hi>0?`<rect x="-128" y="48" width="${q?0:150}" height="100" rx="10" fill="none" stroke="${RED}" stroke-width="7" opacity="${hi}" filter="url(#glowS)"/>`:''}
 <path d="M-160,-140 L-160,220" stroke="#fff" stroke-width="10" opacity=".08" stroke-linecap="round"/></g>`}
const RUB=(txt,t)=>`<div class="T" style="top:390px"><span class="m" style="font-size:28px;color:var(--lime)">${TY(txt,P(t,0,.7))}</span></div>`;

// ---------- 0: заставка с логотипом ----------
S[0]=(t,d)=>{const p=eo(P(t,.1,.9)),sw=P(t,.35,1.2);
 return `<div class="over" style="background:radial-gradient(70% 45% at 50% 48%,#3A1E1E 0%,#17191C 60%,#0B0C0D 100%)"></div>
 <svg class="L" width="1080" height="1920">${DEFS}${snow(50,t,3,.6)}
 ${Array.from({length:7},(_,k)=>{const y=860+k*34,x=-400+fr(t*.9+H(k))*1800;return `<rect x="${x}" y="${y}" width="${260+H(k+4)*300}" height="${3+H(k+8)*5}" fill="${k%2?RED:'#fff'}" opacity="${.25+.3*H(k+2)}"/>`}).join('')}</svg>
 <img src="logo_dark.png" style="position:absolute;z-index:6;left:120px;top:830px;width:840px;opacity:${p};filter:blur(${(1-p)*18}px) drop-shadow(0 0 ${30*p}px rgba(229,57,53,.45));transform:scale(${1.15-.15*p})">
 ${sw>0&&sw<1?`<div style="position:absolute;z-index:7;top:810px;height:260px;left:${100+sw*880}px;width:10px;background:#fff;box-shadow:0 0 40px #fff,0 0 80px ${RED};opacity:.9"></div>`:''}
 <div class="T" style="top:1130px"><span class="m" style="font-size:30px;letter-spacing:.3em;opacity:${P(t,.7,1.1)}">${TY('автосервис · алматы',P(t,.7,1.5))}</span></div>`};

// ---------- 1: −30, ключ, завёлся, где масло ----------
S[1]=(t,d)=>{const kw=WT(1,'ключ',2.2),zw=WT(1,'завел',3.2),mw=WT(1,'масл',4.6),run=P(t,zw-.2,zw+.3);
 const th=run>0?(t-zw+.2)*24:0,v=VIEW(0,0,.56,1180),rp=run>0?lerp(0,2.4,eo(P(t,zw-.2,zw+.25)))+(t<zw+.6?Math.sin((t-zw)*30)*.6:0)+Math.sin(t*9)*.08:0;
 const kr=eo(P(t,kw-.1,kw+.35))*70;
 return `${ESVG(v,{th,oil:1,thick:1,frost:1-.3*run,pump:th},t,snow(70,t,7))}
 <svg class="L" width="1080" height="1920" style="z-index:6">
  <g transform="translate(190,860) rotate(${kr})" opacity="${P(t,kw-.3,kw)}"><circle r="46" fill="none" stroke="#fff" stroke-width="12"/><circle r="14" fill="#fff"/><rect x="40" y="-9" width="120" height="18" rx="6" fill="#fff"/><rect x="120" y="5" width="12" height="22" fill="#fff"/><rect x="142" y="5" width="12" height="16" fill="#fff"/></g>
  <g opacity="${P(t,zw-.3,zw)}">${tach(880,860,120,rp,t)}</g></svg>
 ${CHIP('<em>●</em> ЗАЖИГАНИЕ','',t,kw,'left:60px;top:990px')}${CHIP('<em>●</em> МОТОР ЗАВЁЛСЯ','',t,zw,'right:60px;top:1010px')}
 <div class="T" style="top:380px">${W('−30°C',150,P(t,-.1,.35),'color:#EAF7FF')}</div>
 <div class="T" style="top:570px">${BLK('где сейчас масло?',58,P(t,mw-.15,mw+.3))}</div>`};

// ---------- 2: масло стекло в поддон и загустело ----------
S[2]=(t,d)=>{const sw=WT(2,'стекл',1.5),gw=WT(2,'загуст',3.8),mw=WT(2,'мед',4.6),v=LV(VIEW(0,0,.56,1180),VIEW(0,280,1.05,1080),eio(P(t,0,1.4)));
 const fill=lerp(.55,1,eo(P(t,sw-.3,sw+1.4))),thick=eo(P(t,gw-.2,gw+1.2));let drips='';
 if(t<sw+1.6)for(let k=0;k<10;k++){const f=fr(t*.9+H(k+20)),x=-240+H(k+30)*480,y=lerp(-200,300,f);drips+=`<ellipse cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" rx="6" ry="11" fill="${OIL}" opacity="${(1-f)*.9}"/>`}
 return `${ESVG(v,{th:0,oil:fill,thick,frost:.6+.4*thick},t,snow(50,t,11))}
 <svg class="L" width="1080" height="1920" style="z-index:5"><g transform="${VT(v)}">${drips}</g>${thermo(950,1330,300,-30)}</svg>
 ${callTag(v,120,420,910,830,'ПОДДОН',P(t,sw-.1,sw+.4),OIL)}
 ${CHIP('<em style="color:#E0A040">●</em> ГУСТОЕ, КАК МЁД','',t,mw-.1,'left:60px;top:1470px;border-color:#E0A040')}
 <div class="T" style="top:380px">${W('Стекло вниз',96,P(t,sw-.15,sw+.35))}</div>
 <div class="T" style="top:520px">${BR('и загустело',76,P(t,gw-.1,gw+.5))}</div>`};

// ---------- 3: насос гонит по каналам ----------
S[3]=(t,d)=>{const nw=WT(3,'насос',.2),cw=WT(3,'коленв',2.2),uw=WT(3,'наверх',3.6),rw=WT(3,'распред',4.5);
 const v=LV(VIEW(0,280,1.05,1080),VIEW(0,0,.72,1130),eio(P(t,0,1.2))),th=t*20;
 const fl=t<cw+.4?lerp(0,.35,eo(P(t,nw,cw+.4))):t<uw+.6?lerp(.35,.6,eo(P(t,cw+.4,uw+.6))):lerp(.6,.82,eo(P(t,uw+.6,rw+.6)));
 return `${ESVG(v,{th,oil:.95,thick:.75,frost:.35,flow:fl,pump:th*2},t)}
 ${callTag(v,-200,360,170,1460,'НАСОС',P(t,nw,nw+.5),OIL)}${callTag(v,0,200,910,1350,'КОЛЕНВАЛ',P(t,cw-.1,cw+.4))}${callTag(v,-110,-380,170,780,'РАСПРЕДВАЛЫ',P(t,rw-.1,rw+.4))}
 <div class="T" style="top:380px">${W('Насос гонит',100,P(t,nw-.15,nw+.35))}</div>
 <div class="T" style="top:520px">${BLK('по каналам',62,P(t,WT(3,'канал',1)-.15,WT(3,'канал',1)+.3))}</div>`};

// ---------- 4: наверху почти всухую ----------
S[4]=(t,d)=>{const sw=WT(4,'всух',2.2),pw=WT(4,'пленк',4.4),v=LV(VIEW(0,0,.72,1130),VIEW(0,-300,1.3,1060),eio(P(t,0,1.4))),th=6+t*26;
 const fl=lerp(.82,.9,P(t,0,d)),dry=clamp(.3+.7*P(t,sw-.4,sw+.3)),pct=Math.round(lerp(8,19,P(t,0,d)));
 return `${ESVG(v,{th,oil:.95,thick:.7,frost:.2,flow:fl,dry,pump:th*2},t)}
 ${CHIP(`<em>●</em> МАСЛО НАВЕРХУ: ${pct}%`,'',t,.3,'left:60px;top:1400px')}${CHIP('<em>●</em> ТОНКАЯ ПЛЁНКА С ВЕЧЕРА','',t,pw-.1,'left:60px;top:1490px')}
 <div class="T" style="top:380px">${W('Наверху —',100,P(t,-.1,.4))}</div>
 <div class="T" style="top:520px">${BR('почти всухую',76,P(t,sw-.1,sw+.5),1)}</div>`};

// ---------- 5: как быстро доберётся + цифра на канистре ----------
S[5]=(t,d)=>{const bw=WT(5,'быстр',1.5),cw=WT(5,'цифр',4.3),kw=WT(5,'канистр',4.8),ww=CHK(5,3,6.5),sw=eio(P(t,cw-.5,cw+.3));
 const v=VIEW(0,0,.62,1170),fl=lerp(.6,1,eo(P(t,bw,cw))),sec=(lerp(0,1,P(t,bw,cw))*4.8).toFixed(1),cp=eb(P(t,kw-.4,kw+.3));
 return `<div style="opacity:${1-sw}">${ESVG(v,{th:t*24,oil:.95,thick:.6,frost:.15,flow:fl,pump:t*48},t)}
  <svg class="L" width="1080" height="1920" style="z-index:5"><text x="900" y="900" text-anchor="middle" font-family="JetBrains Mono" font-weight="800" font-size="64" fill="#fff">${sec}с</text><text x="900" y="940" text-anchor="middle" font-family="JetBrains Mono" font-weight="800" font-size="20" fill="${OIL}">ДО ВЕРХА</text></svg></div>
 <svg class="L" width="1080" height="1920" style="z-index:5">${DEFS}<g opacity="${sw}">${canister(540,1180,lerp(.6,1.1,cp),'5W-30',t,P(t,ww-.1,ww+.3))}</g></svg>
 <div class="T" style="top:380px;opacity:${1-sw}">${W('Как быстро',100,P(t,bw-.15,bw+.35))}</div>
 <div class="T" style="top:520px;opacity:${1-sw}">${BR('масло дойдёт до верха',56,P(t,bw+.2,bw+.8))}</div>
 <div class="T" style="top:380px;opacity:${sw}">${W('Решает цифра',90,P(t,cw-.15,cw+.35))}</div>
 <div class="T" style="top:520px;opacity:${sw}">${BLK('перед буквой W',58,P(t,ww-.15,ww+.3))}</div>`};

// ---------- 6: W = WINTER ----------
S[6]=(t,d)=>{const zw=WT(6,'зим',1.8);
 return `<div class="over" style="background:radial-gradient(70% 50% at 50% 50%,#1E3340 0%,#14191E 60%,#0B0C0D 100%);opacity:${P(t,0,.5)}"></div>
 <svg class="L" width="1080" height="1920">${DEFS}${snow(110,t,17,1.4)}${snowflake(540,1180,lerp(.5,2.6,eb(P(t,.1,.8))),t*25)}</svg>
 <div class="T" style="top:620px">${W('W = WINTER',120,P(t,-.1,.35),'color:#EAF7FF')}</div>
 <div class="T" style="top:790px">${BLK('зима',90,P(t,zw-.15,zw+.3))}</div>`};

// ---------- 7: чем меньше цифра — тем сильнее мороз ----------
S[7]=(t,d)=>{const rows=[['0W',-40,CHK(7,2,5.8)],['5W',-35,CHK(7,4,8.8)],['10W',-30,CHK(7,6,11.5)]],sw=WT(7,'сильн',2.4);
 const card=(k,lab,deg,a)=>{if(t<a-.1)return '';const p=eb(P(t,a-.1,a+.35)),f=eo(P(t,a+.2,a+1.1)),y=900+k*210,w=(deg+20)/(-60)*-1;
  return `<g transform="translate(540,${y}) scale(${Math.max(0,p)})"><rect x="-470" y="-80" width="940" height="160" rx="24" fill="rgba(255,255,255,.06)" stroke="rgba(159,211,240,.5)" stroke-width="2"/>
   <g transform="translate(-390,4) scale(.32)">${canister(0,0,1,'',t)}</g>
   <text x="-300" y="24" font-family="Unbounded" font-weight="900" font-size="72" fill="#fff">${lab}</text>
   <rect x="-40" y="-12" width="340" height="24" rx="12" fill="rgba(255,255,255,.12)"/><rect x="-40" y="-12" width="${340*f*(-deg/40)}" height="24" rx="12" fill="${ICE}" filter="url(#glowS)"/>
   <text x="440" y="20" text-anchor="end" font-family="JetBrains Mono" font-weight="800" font-size="46" fill="${ICE}">${Math.round(deg*f)}°</text></g>`};
 return `<svg class="L" width="1080" height="1920">${DEFS}${snow(60,t,19,.8)}${rows.map((r,k)=>card(k,r[0],r[1],r[2])).join('')}</svg>
 ${CHIP('<em style="color:#9FD3F0">●</em> ПРИМЕРНО · ЗАВИСИТ ОТ СТАНДАРТА МАСЛА','',t,rows[2][2]+.8,'left:150px;top:1470px;border-color:#9FD3F0;font-size:20px')}
 <div class="T" style="top:380px">${W('Меньше цифра —',84,P(t,-.1,.4))}</div>
 <div class="T" style="top:520px">${BR('сильнее мороз',76,P(t,sw-.1,sw+.5))}</div>`};

// ---------- 8: не газуйте сразу ----------
S[8]=(t,d)=>{const gw=WT(8,'газу',1.5),fw=WT(8,'первы',2.4),ow=WT(8,'оборот',4.8),pw=WT(8,'прогре',6.2);
 const tryRev=t>gw-.2&&t<fw?lerp(1,7.4,eo(P(t,gw-.2,gw+.4))):0,calm=t>=fw?lerp(tryRev||7.4,2.0,eo(P(t,fw,fw+.8))):0,rpm=(t<gw-.2?1:tryRev||calm)+Math.sin(t*9)*.06;
 const warn=P(t,gw,gw+.2)*(1-P(t,fw,fw+.4))+P(t,ow-.1,ow+.2)*(1-P(t,ow+1,ow+1.4)),wt=eio(P(t,pw-.3,d)),temp=Math.round(lerp(-30,85,wt));
 return `<div class="over" style="background:radial-gradient(80% 50% at 50% 55%,rgba(229,57,53,${.25*warn}) 0%,transparent 70%)"></div>
 <svg class="L" width="1080" height="1920">${DEFS}${tach(540,1060,260,rpm,t,warn)}
  ${warn>.3?`<g stroke="${RED}" stroke-width="16" stroke-linecap="round" opacity="${warn}" filter="url(#glowS)"><line x1="760" y1="760" x2="900" y2="900"/><line x1="900" y1="760" x2="760" y2="900"/></g>`:''}
  <g opacity="${P(t,pw-.4,pw)}">${thermo(150,1480,260,lerp(-30,20,wt))}<text x="150" y="1560" text-anchor="middle" font-family="JetBrains Mono" font-weight="800" font-size="30" fill="#fff">${temp}°C</text></g></svg>
 ${CHIP('<em>●</em> ПЕРВЫЕ МИНУТЫ — СПОКОЙНО','',t,fw,'right:60px;top:1420px')}
 <div class="T" style="top:380px">${W('Не газуйте',110,P(t,gw-.15,gw+.35))}</div>
 <div class="T" style="top:530px">${BLK('на холодную',66,P(t,gw+.15,gw+.5))}</div>`};

// ---------- 9: призыв + логотип + адрес ----------
S[9]=(t,d)=>{const qw=WT(9,'залит',1.2),pw=WT(9,'приезж',3.4),cw=WT(9,'провер',4.9),bw=WT(9,'подбер',5.4),endV=TL.subs.filter(s=>s.scene===9).slice(-1)[0].e-SC[9][0];
 const sw=eio(P(t,pw-.5,pw+.3)),lp=eo(P(t,pw-.2,pw+.7)),fin=eio(P(t,endV+.2,endV+1.0)),pin=eb(P(t,endV+.6,endV+1.1));
 return `<div style="opacity:${1-sw}"><svg class="L" width="1080" height="1920">${DEFS}${canister(540,1150,1.1*eb(P(t,0,.5)),'?',t,0,1)}</svg>
  <div class="T" style="top:380px">${W('А у вас',110,P(t,-.1,.4))}</div><div class="T" style="top:520px">${BR('какое масло?',76,P(t,qw-.1,qw+.5))}</div></div>
 <div style="opacity:${sw}">
  <div class="over" style="background:radial-gradient(70% 45% at 50% 40%,#3A1E1E 0%,#17191C 60%,#0B0C0D 100%)"></div>
  <img src="logo_dark.png" style="position:absolute;z-index:6;left:${lerp(120,190,fin)}px;top:${lerp(760,330,fin)}px;width:${lerp(840,700,fin)}px;opacity:${lp};filter:blur(${(1-lp)*16}px) drop-shadow(0 0 30px rgba(229,57,53,.4))">
  <div style="opacity:${1-fin}">
   ${CHIP('<em>●</em> ПРОВЕРИМ МАСЛО','',t,cw-.1,'left:110px;top:1120px')}${CHIP('<em>●</em> ПОДБЕРЁМ ПОД ВАШУ ЗИМУ','',t,bw-.1,'left:110px;top:1210px')}
  </div>
  <div style="opacity:${fin}">
   <div class="T" style="top:610px"><span class="m" style="font-size:30px;letter-spacing:.3em;color:rgba(255,255,255,.8)">автосервис</span></div>
   <div style="position:absolute;z-index:6;left:90px;right:90px;top:780px;height:330px;border-radius:32px;background:rgba(255,255,255,.06);border:2px solid rgba(229,57,53,.7);box-shadow:0 0 60px rgba(229,57,53,.2);transform:scale(${.9+.1*fin})">
    <svg width="160" height="200" style="position:absolute;left:40px;top:66px"><g transform="translate(80,${86-12*(1-pin)}) scale(${pin})"><path d="M0,90 C-10,60 -62,20 -62,-20 A62,62 0 1,1 62,-20 C62,20 10,60 0,90 Z" fill="${RED}" filter="url(#glowS)"/><circle cy="-20" r="24" fill="#fff"/></g></svg>
    <div style="position:absolute;left:210px;top:70px" class="m"><div style="font-size:28px;color:rgba(255,255,255,.65)">Г. АЛМАТЫ</div></div>
    <div style="position:absolute;left:210px;right:30px;top:118px" class="sm"><div style="font-size:44px;line-height:1.2">${TY('проспект Турара Рыскулова, 70',P(t,endV+.8,endV+2.0))}</div></div>
   </div>
   <div class="T" style="top:1220px">${BLK('приезжайте →',60,P(t,endV+1.6,endV+2.1))}</div>
  </div>
 </div>`};
