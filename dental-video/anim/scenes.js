// ===== сцены: кариес (стоматолог Асыл Алмасович) =====
// время слова в сцене i (локальное): первое слово, начинающееся с pre
function WT(i,pre,fb=0){for(const s of TL.subs){if(s.scene!==i||!s.words)continue;for(const w of s.words){if(w.w.toLowerCase().replace(/ё/g,'е').replace(/[^а-я]/g,'').startsWith(pre))return w.s-SC[i][0]}}return fb}
const ENV=k=>TL.env[clamp(Math.floor(k*30),0,TL.env.length-1)]||0;
const S=[];

// ---------- зуб в разрезе (локальные координаты: коронка сверху y≈-425, верхушки корней y≈440) ----------
const T_OUT='M-200,-60 C-215,-200 -200,-330 -150,-390 C-120,-425 -75,-420 -50,-395 C-25,-375 -10,-370 0,-372 C10,-370 25,-375 50,-395 C75,-420 120,-425 150,-390 C200,-330 215,-200 200,-60 C195,60 175,250 150,420 C140,455 105,455 95,420 C80,300 60,180 30,120 C15,100 -15,100 -30,120 C-60,180 -80,300 -95,420 C-105,455 -140,455 -150,420 C-175,250 -195,60 -200,-60 Z';
const T_ENAMEL='M-200,-60 C-215,-200 -200,-330 -150,-390 C-120,-425 -75,-420 -50,-395 C-25,-375 -10,-370 0,-372 C10,-370 25,-375 50,-395 C75,-420 120,-425 150,-390 C200,-330 215,-200 200,-60 C175,-190 165,-290 130,-340 C105,-370 75,-365 50,-345 C25,-330 -25,-330 -50,-345 C-75,-365 -105,-370 -130,-340 C-165,-290 -175,-190 -200,-60 Z';
const T_PULP='M-95,-200 C-100,-250 -70,-270 -50,-250 C-30,-235 30,-235 50,-250 C70,-270 100,-250 95,-200 C92,-120 80,-60 70,0 C75,150 110,300 122,420 L118,428 C95,300 60,170 40,80 C20,40 -20,40 -40,80 C-60,170 -95,300 -118,428 L-122,420 C-110,300 -75,150 -70,0 C-80,-60 -92,-120 -95,-200 Z';
const NERVE_L='M-60,-215 C-70,-150 -66,-60 -55,20 C-62,150 -90,300 -112,420';
const NERVE_R='M60,-215 C70,-150 66,-60 55,20 C62,150 90,300 112,420';
const VES_L='M-40,-225 C-52,-140 -50,-60 -45,25 C-55,150 -80,300 -104,424';
const VES_R='M40,-225 C52,-140 50,-60 45,25 C55,150 80,300 104,424';
const surfY=x=>{const a=Math.min(1,Math.abs(x)/75);return -372-40*Math.pow(a,1.5)};
function lesionPath(L,W,ph){if(L<=1)return '';const rx=W/2,n=24;let d=`M${-rx},${surfY(-rx)+2}`;
 for(let k=0;k<=n;k++){const a=Math.PI*k/n,wob=1+.13*Math.sin(5*a+1.3+ph*.2)+.06*Math.sin(11*a);
  d+=` L${(-Math.cos(a)*rx*wob).toFixed(1)},${(-372+Math.sin(a)*L*(1+.08*Math.sin(7*a+ph*.3))).toFixed(1)}`}
 for(let k=6;k>=-6;k--){const x=rx*k/6;d+=` L${x.toFixed(1)},${(surfY(x)-4).toFixed(1)}`}return d+'Z'}
const TDEFS=`<defs>
<linearGradient id="enG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".6" stop-color="#EEF3FA"/><stop offset="1" stop-color="#C9D8EB"/></linearGradient>
<linearGradient id="deG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F1E8D8"/><stop offset="1" stop-color="#CDBFA8"/></linearGradient>
<linearGradient id="puG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E8A7AE"/><stop offset="1" stop-color="#B9707A"/></linearGradient>
<linearGradient id="puR" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FF6B78"/><stop offset="1" stop-color="#C0404E"/></linearGradient>
<radialGradient id="leG" cx="50%" cy="20%" r="80%"><stop offset="0" stop-color="#1E1611"/><stop offset=".6" stop-color="#3B2A20"/><stop offset="1" stop-color="#7A5A40"/></radialGradient>
<radialGradient id="infG"><stop offset="0" stop-color="#FF5A68" stop-opacity=".95"/><stop offset=".45" stop-color="#D0505C" stop-opacity=".55"/><stop offset="1" stop-color="#D0505C" stop-opacity="0"/></radialGradient>
<linearGradient id="boneG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6E6A66"/><stop offset="1" stop-color="#3A3836" stop-opacity="0"/></linearGradient>
<linearGradient id="gumG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#D88E98"/><stop offset="1" stop-color="#A9606B"/></linearGradient>
<clipPath id="tclip"><path d="${T_OUT}"/></clipPath>
<filter id="tglow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="10" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
<filter id="tsoft"><feGaussianBlur stdDeviation="3"/></filter>
<filter id="tb20" x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="20"/></filter>
</defs>`;
let BONE='';(function(){for(let k=0;k<170;k++){const x=-330+H(k+700)*660,y=30+H(k+800)*500;if(Math.abs(x)<215&&y<440&&!(Math.abs(x)<30&&y>120))continue;
 BONE+=`<ellipse cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" rx="${(4+H(k+900)*12).toFixed(1)}" ry="${(3+H(k+950)*8).toFixed(1)}" fill="none" stroke="#8C8782" stroke-width="2" opacity="${(.25+H(k)*.4).toFixed(2)}"/>`}})();
function bact(cx,cy,n,spread,t,sd,op){let o='';for(let k=0;k<n;k++){const a=H(k+sd)*6.283+t*(.3+H(k+sd+9)*.5)*(k%2?1:-1),r=spread*(.35+H(k*3+sd)*.75),x=cx+Math.cos(a)*r,y=cy+Math.abs(Math.sin(a))*r*.8-8,rot=(a*57)%360;
 o+=`<g transform="translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${rot.toFixed(0)})" opacity="${op}"><rect x="-9" y="-4" width="18" height="8" rx="4" fill="#C9D86A" stroke="#E8F2A0" stroke-width="1.5"/></g>`}return `<g filter="url(#glowS)">${o}</g>`}
// o: L,W — кариес; bact — бактерии; inflam — воспаление пульпы; pain — боль; infect — инфекция за корнем; sens — волны чувствительности; nerve — подсветка нервов/сосудов; fill — пломба
function tooth(o,t){const ph=t;let s='';
 s+=`<rect x="-340" y="10" width="680" height="560" fill="url(#boneG)"/><g opacity=".9">${BONE}</g>`;
 s+=`<path d="M-340,-20 C-300,-24 -250,-70 -210,-78 L210,-78 C250,-70 300,-24 340,-20 L340,70 L-340,70 Z" fill="url(#gumG)" opacity=".95"/>`;
 if(o.infect>0){const r=40+o.infect*190,pul=1+.06*Math.sin(t*5);
  s+=`<circle cx="-120" cy="440" r="${r*pul}" fill="url(#infG)" filter="url(#tb20)"/><circle cx="120" cy="440" r="${r*pul}" fill="url(#infG)" filter="url(#tb20)"/>
  <circle cx="-120" cy="450" r="${18+o.infect*30}" fill="#F3D88A" opacity="${o.infect*.55}" filter="url(#tsoft)"/><circle cx="120" cy="450" r="${18+o.infect*30}" fill="#F3D88A" opacity="${o.infect*.55}" filter="url(#tsoft)"/>`}
 s+=`<path d="${T_OUT}" fill="url(#deG)" stroke="#E9DFCC" stroke-width="3"/>`;
 // дентинные трубочки
 s+=`<g clip-path="url(#tclip)" opacity=".18">${Array.from({length:22},(_,k)=>{const x=-180+k*17;return `<path d="M${x},-330 Q${x+8},-200 ${x*0.6},-40" stroke="#9C8D74" stroke-width="1.5" fill="none"/>`}).join('')}</g>`;
 const red=clamp(o.inflam||0),pp=(o.pain||0)*(.5+.5*Math.sin(t*9));
 s+=`<path d="${T_PULP}" fill="url(#puG)"/>`;
 if(red>0)s+=`<path d="${T_PULP}" fill="url(#puR)" opacity="${red*(.75+.25*Math.sin(t*6))}" ${red>.3?'filter="url(#tglow)"':''}/>`;
 const nv=clamp(o.nerve||0),gl=nv>0||red>0;
 s+=`<g ${gl?'filter="url(#glowS)"':''} opacity="${.55+.45*Math.max(nv,red)}"><path d="${NERVE_L}" stroke="#B9CDE6" stroke-width="${3+nv*2}" fill="none"/><path d="${NERVE_R}" stroke="#B9CDE6" stroke-width="${3+nv*2}" fill="none"/>
  <path d="${VES_L}" stroke="#9E3443" stroke-width="${3+nv*2}" fill="none"/><path d="${VES_R}" stroke="#9E3443" stroke-width="${3+nv*2}" fill="none"/></g>`;
 s+=`<path d="${T_ENAMEL}" fill="url(#enG)" stroke="#FFFFFF" stroke-width="3"/>`;
 s+=`<path d="M-140,-370 C-100,-405 -70,-400 -55,-385" stroke="#fff" stroke-width="10" fill="none" opacity=".55" stroke-linecap="round"/>`;
 if(o.L>1){const lp=lesionPath(o.L,o.W,ph);
  if(o.L<45)s+=`<g clip-path="url(#tclip)"><path d="${lesionPath(o.L+14,o.W+34,ph)}" fill="#FFFFFF" opacity=".75" filter="url(#tsoft)"/></g>`;
  s+=`<g clip-path="url(#tclip)"><path d="${lesionPath(o.L+22,o.W+40,ph)}" fill="#8A6A50" opacity=".35" filter="url(#tsoft)"/><path d="${lp}" fill="url(#leG)" stroke="#5A4230" stroke-width="2"/></g>`}
 if(o.fill>0)s+=`<g clip-path="url(#tclip)"><path d="${lesionPath(40,70,0)}" fill="#B9CDE6" stroke="#fff" stroke-width="3" opacity="${o.fill}"/></g>`;
 if(o.bact>0)s+=bact(0,-372+Math.max(10,o.L*.85),Math.round(8+o.bact*16),Math.max(30,o.W*.6),t,o.L>100?40:10,clamp(o.bact));
 if(o.sens>0){for(let k=0;k<3;k++){const f=fr(t*1.4+k/3),y0=-372+o.L,y1=-235;const y=lerp(y0,y1,f);
  s+=`<path d="M-40,${y.toFixed(1)} q10,-12 20,0 t20,0 t20,0 t20,0" stroke="#FFFFFF" stroke-width="4" fill="none" opacity="${(Math.sin(Math.PI*f)*o.sens).toFixed(2)}" filter="url(#glowS)"/>`}}
 if(pp>0){for(let k=0;k<3;k++){const f=fr(t*1.2+k/3);s+=`<ellipse cx="0" cy="-200" rx="${60+f*260}" ry="${40+f*180}" fill="none" stroke="#FF5A68" stroke-width="${6-f*4}" opacity="${((1-f)*o.pain).toFixed(2)}"/>`}
  s+=`<g fill="#FF5A68" opacity="${pp}" filter="url(#glowS)"><path d="M-260,-330 l40,-10 l-25,40 l45,-8 l-70,70 l20,-50 l-35,6 Z"/><path d="M230,-300 l40,-6 l-28,36 l42,-4 l-66,62 l20,-46 l-34,4 Z"/></g>`}
 return s}
const VIEW=(fx,fy,z,sy)=>({fx,fy,z,sy});
const LV=(a,b,p)=>VIEW(lerp(a.fx,b.fx,p),lerp(a.fy,b.fy,p),lerp(a.z,b.z,p),lerp(a.sy,b.sy,p));
const VT=v=>`translate(${(540-v.fx*v.z).toFixed(1)},${(v.sy-v.fy*v.z).toFixed(1)}) scale(${v.z.toFixed(4)})`;
const TS=(v,x,y)=>[540+(x-v.fx)*v.z,v.sy+(y-v.fy)*v.z];
const V_BASE=VIEW(0,55,.95,1150),V_CROWN=VIEW(0,-320,1.55,1060),V_DENT=VIEW(0,-250,1.3,1080),V_PULP=VIEW(0,-110,1.05,1110),V_PAIN=VIEW(0,-230,1.45,1070),V_ROOT=VIEW(0,140,1.0,1130);
// прогресс кариеса по абсолютному времени
function caries(T){const s1=SC[1][0],s2=SC[2][0],s3=SC[3][0];
 const a1=s1+WT(1,'бактер',1.5),b1=s1+WT(1,'зуба',4)+.6,a2=s2+WT(2,'проника',1),b2=s2+WT(2,'дентин',3)+.8,a3=s3+WT(3,'бактер',2),b3=s3+WT(3,'пульп',3.5)+.4;
 let L=0,W=0;
 if(T>=a1){const p=eio(P(T,a1,b1));L=lerp(0,34,p);W=lerp(10,46,p)}
 if(T>=a2){const p=eio(P(T,a2,b2));L=lerp(34,105,p);W=lerp(46,120,p)}
 if(T>=a3){const p=eio(P(T,a3,b3));L=lerp(105,150,p);W=lerp(120,138,p)}
 return {L,W}}
function callTag(v,lx,ly,sx,sy2,label,p,col='#89AAD1'){if(p<=0)return '';const [x,y]=TS(v,lx,ly);const e=eo(p);
 return `<svg class="L" width="1080" height="1920" style="z-index:6"><circle cx="${x}" cy="${y}" r="9" fill="none" stroke="${col}" stroke-width="3" opacity="${e}"/><circle cx="${x}" cy="${y}" r="3" fill="${col}"/>
 <polyline points="${x},${y} ${sx},${sy2} ${sx+(sx>x?50:-50)},${sy2}" fill="none" stroke="${col}" stroke-width="2.5" pathLength="1" stroke-dasharray="1" stroke-dashoffset="${1-e}"/></svg>
 <div class="chip" style="${sx>x?`left:${sx+50}px`:`right:${1080-(sx-50)}px`};top:${sy2-26}px;padding:8px 14px;font-size:22px;clip-path:inset(0 ${(1-e)*100}% 0 0);border-color:${col}"><em style="color:${col}">●</em> ${label}</div>`}
function toothSvg(v,o,t,extra=''){return `<svg class="L" width="1080" height="1920">${DEFS}${TDEFS}${extra}<g transform="${VT(v)}">${tooth(o,t)}</g></svg>`}

// ---------- 0: аватар ----------
S[0]=(t,d)=>{const ts=WT(0,'почему',4.2)-.35,sh=eio(P(t,ts,ts+.8)),rev=eo(P(t,.0,.9));
 const big={x:110,y:330,w:860,h:960,r:44},sm={x:70,y:175,w:170,h:170,r:85};
 const x=lerp(big.x,sm.x,sh),y=lerp(big.y,sm.y,sh),w=lerp(big.w,sm.w,sh),h=lerp(big.h,sm.h,sh),r=lerp(big.r,sm.r,sh);
 const zoom=1.04+.05*(t/d),e=ENV(SC[0][0]+t);
 const bars=Array.from({length:28},(_,k)=>{const hh=6+e*70*(.35+.65*Math.abs(Math.sin(k*1.7+t*11+H(k)*6)));return `<rect x="${k*22}" y="${-hh/2}" width="10" height="${hh}" rx="5" fill="#89AAD1" opacity="${.5+.5*e}"/>`}).join('');
 const tp=eio(P(t,ts+.2,ts+1.0));
 const tv=VIEW(0,55,.78,1240);
 return `${toothSvg(tv,{L:0,W:0},t)}<div class="over" style="background:linear-gradient(180deg,rgba(27,27,27,${1-tp*.55}) 0%,rgba(27,27,27,${1-tp*.9}) 60%);z-index:1"></div>
 <div style="position:absolute;z-index:4;left:${x}px;top:${y}px;width:${w}px;height:${h}px;border-radius:${r}px;overflow:hidden;border:3px solid rgba(137,170,209,${.5+.4*sh});box-shadow:0 0 ${40+60*e}px rgba(137,170,209,${.25+.35*e});opacity:${clamp(rev*1.3)}">
  <div style="position:absolute;inset:0;background:url(avatar.png) center 22%/cover;transform:scale(${zoom});filter:blur(${(1-rev)*16}px)"></div>
  ${rev<1?`<div style="position:absolute;left:0;right:0;top:${rev*100}%;height:8px;background:#89AAD1;box-shadow:0 0 30px #89AAD1"></div>`:''}
 </div>
 ${sh<.5?`<svg class="L" width="1080" height="1920" style="z-index:5;opacity:${1-sh*2}">${[[110,330,1,1],[970,330,-1,1],[110,1290,1,-1],[970,1290,-1,-1]].map(c=>`<path d="M${c[0]-14*c[2]} ${c[1]+60*c[3]} L${c[0]-14*c[2]} ${c[1]-14*c[3]} L${c[0]+60*c[2]} ${c[1]-14*c[3]}" stroke="#89AAD1" stroke-width="5" fill="none"/>`).join('')}</svg>`:''}
 <div class="T" style="top:${lerp(1330,205,sh)}px;${sh>0?`left:${lerp(0,260,sh)}px;text-align:${sh>.5?'left':'center'}`:''}">${sh<.5?W('Асыл Алмасович',64,P(t,.5,1.0)):`<span class="sm" style="font-size:30px">Асыл Алмасович</span>`}</div>
 <div class="T" style="top:${lerp(1420,249,sh)}px;${sh>0?`left:${lerp(0,260,sh)}px;text-align:${sh>.5?'left':'center'}`:''}">${sh<.5?BLK('врач-стоматолог',46,P(t,.9,1.3)):`<span class="m" style="font-size:22px;color:var(--lime)">врач-стоматолог</span>`}</div>
 <svg class="L" width="1080" height="1920" style="z-index:5;opacity:${1-sh}"><g transform="translate(${540-28*22/2},1550)">${bars}</g></svg>
 <div class="T" style="top:430px;opacity:${tp}">${W('Кариес',150,P(t,WT(0,'кариес',5)-.15,WT(0,'кариес',5)+.4))}</div>
 <div class="T" style="top:610px;opacity:${tp}">${BLK('серьёзная проблема?',56,P(t,WT(0,'серьезн',6)-.1,WT(0,'серьезн',6)+.35))}</div>`};

// ---------- бейдж врача (сцены 1–7) ----------
function badge(T){const e=ENV(T);return `<div style="position:absolute;z-index:9;left:70px;top:175px;width:170px;height:170px;border-radius:85px;overflow:hidden;border:3px solid rgba(137,170,209,.9);box-shadow:0 0 ${30+60*e}px rgba(137,170,209,${.25+.45*e})"><div style="position:absolute;inset:0;background:url(avatar.png) center 22%/cover"></div></div>
 <svg class="L" width="1080" height="1920" style="z-index:9"><circle cx="155" cy="260" r="${92+e*14}" fill="none" stroke="#89AAD1" stroke-width="3" opacity="${.15+e*.7}"/></svg>
 <div style="position:absolute;z-index:9;left:260px;top:205px"><div class="sm" style="font-size:30px">Асыл Алмасович</div><div class="m" style="font-size:22px;color:var(--lime);margin-top:6px">врач-стоматолог</div></div>`}

// ---------- 1: эмаль ----------
S[1]=(t,d)=>{const T=SC[1][0]+t,c=caries(T),ab=WT(1,'бактер',1.5),v=LV(V_BASE,V_CROWN,eio(P(t,ab-.6,ab+1.2)));
 const bp=P(t,ab-.1,ab+.5),np=WT(1,'чувств',6);
 return `${toothSvg(v,{L:c.L,W:c.W,bact:bp},t)}${badge(T)}
 ${callTag(v,-185,-250,170,880,'ЭМАЛЬ',P(t,.3,.8)*(1-P(t,ab-.8,ab-.4)))}${callTag(v,-120,-120,170,1020,'ДЕНТИН',P(t,.6,1.1)*(1-P(t,ab-.8,ab-.4)))}${callTag(v,60,-180,910,1000,'ПУЛЬПА',P(t,.9,1.4)*(1-P(t,ab-.8,ab-.4)))}
 ${callTag(v,0,-372+c.L*.5,910,820,'БАКТЕРИИ',P(t,ab+.4,ab+.9),'#C9D86A')}
 ${CHIP(`<em>БОЛЬ</em> · ${t>np?'НЕ ЧУВСТВУЕТСЯ':'—'}`,'',t,np-.2,'left:60px;top:1440px')}
 <div class="T" style="top:390px"><span class="m" style="font-size:28px;color:var(--lime)">${TY('этап 01 · эмаль',P(t,0,.6))}</span></div>
 <div class="T" style="top:440px">${W('Всё начинается',80,P(t,WT(1,'все',.2)-.1,WT(1,'все',.2)+.4))}</div>
 <div class="T" style="top:545px">${BR('с малого',80,P(t,WT(1,'малого',1)-.1,WT(1,'малого',1)+.5))}</div>`};

// ---------- 2: дентин ----------
S[2]=(t,d)=>{const T=SC[2][0]+t,c=caries(T),v=LV(V_CROWN,V_DENT,eio(P(t,0,3)));const ap=WT(2,'появля',5.5);
 const tw=[['холод','ХОЛОДНОЕ','#89AAD1'],['горяч','ГОРЯЧЕЕ','#D0505C'],['сладк','СЛАДКОЕ','#C9B48F']];
 return `${toothSvg(v,{L:c.L,W:c.W,bact:1,sens:P(t,ap,ap+.5)},t)}${badge(T)}
 ${callTag(v,-60,-300,150,860,'ДЕНТИН',P(t,WT(2,'дентин',3)-.1,WT(2,'дентин',3)+.4))}
 ${tw.map((w,k)=>{const a=WT(2,w[0],6+k);return CHIP(`<em style="color:${w[2]}">●</em> ${w[1]}`,'',t,a-.1,`left:${[60,390,720][k]}px;top:1450px;border-color:${w[2]}`)}).join('')}
 <div class="T" style="top:390px"><span class="m" style="font-size:28px;color:var(--lime)">${TY('этап 02 · дентин',P(t,0,.6))}</span></div>
 <div class="T" style="top:440px">${W('Глубже',110,P(t,WT(2,'глубже',1.6)-.15,WT(2,'глубже',1.6)+.35))}</div>
 <div class="T" style="top:580px">${BLK('чувствительность',58,P(t,ap+.3,ap+.8))}</div>`};

// ---------- 3: пульпа ----------
S[3]=(t,d)=>{const T=SC[3][0]+t,c=caries(T),v=LV(V_DENT,V_PULP,eio(P(t,0,2.2)));const nv=WT(3,'нерв',4.6),sv=WT(3,'сосуд',5.8);
 return `${toothSvg(v,{L:c.L,W:c.W,bact:1,nerve:Math.max(P(t,nv-.2,nv+.3),0),inflam:P(t,WT(3,'пульп',3)+.2,WT(3,'пульп',3)+1.5)*.35},t)}${badge(T)}
 ${callTag(v,0,-200,910,820,'ПУЛЬПА',P(t,WT(3,'пульп',3)-.1,WT(3,'пульп',3)+.4),'#E39AA2')}
 ${callTag(v,-62,60,170,1240,'НЕРВЫ',P(t,nv-.1,nv+.4),'#B9CDE6')}${callTag(v,48,120,910,1330,'СОСУДЫ',P(t,sv-.1,sv+.4),'#D0505C')}
 <div class="T" style="top:390px"><span class="m" style="font-size:28px;color:var(--lime)">${TY('этап 03 · пульпа',P(t,0,.6))}</span></div>
 <div class="T" style="top:440px">${W('До нерва',100,P(t,WT(3,'добрат',2.5)-.15,WT(3,'добрат',2.5)+.4))}</div>
 <div class="T" style="top:570px">${BR('один шаг',70,P(t,WT(3,'пульп',3),WT(3,'пульп',3)+.6),1)}</div>`};

// ---------- 4: пульпит ----------
S[4]=(t,d)=>{const T=SC[4][0]+t,c=caries(T),v=LV(V_PULP,V_PAIN,eio(P(t,0,1.2)));const pw=WT(4,'пульпит',1),bw=WT(4,'бол',3.5);
 return `<div class="over" style="background:radial-gradient(90% 60% at 50% 48%,#5A2E33 0%,#2E1A1D 55%,#140C0D 100%);opacity:${P(t,pw-.2,pw+.6)}"></div>
 ${toothSvg(v,{L:c.L,W:c.W,bact:1,inflam:.4+.6*P(t,pw-.1,pw+.6),pain:P(t,pw,pw+.4)*(.6+.4*P(t,bw-.2,bw+.3)),nerve:1},t)}${badge(T)}
 ${CHIP(`<em style="color:#FF5A68">⚠</em> ВОСПАЛЕНИЕ ПУЛЬПЫ`,'',t,pw+.3,'left:60px;top:1440px;border-color:#D0505C')}
 <div class="T" style="top:390px"><span class="m" style="font-size:28px;color:#FF8A95">${TY('этап 04 · воспаление',P(t,0,.6))}</span></div>
 <div class="T" style="top:440px">${W('Пульпит',130,P(t,pw-.15,pw+.4))}</div>
 <div class="T" style="top:600px">${BR('сильная боль',76,P(t,WT(4,'сильн',2.8)-.1,WT(4,'сильн',2.8)+.5),1)}</div>`};

// ---------- 5: за пределами корня ----------
S[5]=(t,d)=>{const T=SC[5][0]+t,c=caries(T),v=LV(V_PAIN,V_ROOT,eio(P(t,0,1.6)));const iw=WT(5,'инфекц',1.7),vw=WT(5,'воспален',5);
 return `<div class="over" style="background:radial-gradient(90% 60% at 50% 60%,#4A2A2E 0%,#261A1C 55%,#121010 100%);opacity:${.5+.5*P(t,iw,iw+2)}"></div>
 ${toothSvg(v,{L:c.L,W:c.W,bact:1,inflam:1,pain:.35,nerve:.6,infect:eio(P(t,iw,vw+1.2))},t)}${badge(T)}
 ${callTag(v,-120,440,170,1500,'ВОСПАЛЕНИЕ ТКАНЕЙ',P(t,vw-.1,vw+.4),'#FF5A68')}${callTag(v,120,330,910,1380,'КОРЕНЬ',P(t,WT(5,'корн',3.5)-.1,WT(5,'корн',3.5)+.4),'#B9CDE6')}
 <div class="T" style="top:390px"><span class="m" style="font-size:28px;color:#FF8A95">${TY('этап 05 · за пределами корня',P(t,0,.8))}</span></div>
 <div class="T" style="top:440px">${W('Но и это',90,P(t,-.1,.4))}</div>
 <div class="T" style="top:555px">${BR('не предел',90,P(t,WT(5,'предел',1)-.1,WT(5,'предел',1)+.5),1)}</div>`};

// ---------- 6: не ждите боли ----------
S[6]=(t,d)=>{const st=[['ЭМАЛЬ','#89AAD1'],['ДЕНТИН','#89AAD1'],['ПУЛЬПА','#C9B48F'],['ПУЛЬПИТ','#D0505C'],['КОРЕНЬ','#D0505C']];
 const pr=eio(P(t,.2,2.2)),bl=WT(6,'болет',2.6),x0=130,x1=950;
 return `<svg class="L" width="1080" height="1920">${DEFS}${dust(60,'#fff',t,31,2)}
 <line x1="${x0}" y1="1060" x2="${x0+(x1-x0)*pr}" y2="1060" stroke="#89AAD1" stroke-width="8" stroke-linecap="round"/>
 <line x1="${x0}" y1="1060" x2="${x1}" y2="1060" stroke="rgba(255,255,255,.15)" stroke-width="8" stroke-linecap="round"/>
 ${st.map((s,k)=>{const x=x0+(x1-x0)*k/4,on=pr>=k/4-.01;return `<circle cx="${x}" cy="1060" r="${on?22:14}" fill="${on?s[1]:'#555'}" stroke="#fff" stroke-width="3" ${on?'filter="url(#glowS)"':''}/>
  <text x="${x}" y="1130" text-anchor="middle" font-family="JetBrains Mono" font-weight="800" font-size="24" fill="${on?'#fff':'#888'}">${s[0]}</text>`}).join('')}
 <rect x="${x0-40}" y="1170" width="${(x1-x0)*.25+80}" height="86" rx="14" fill="rgba(137,170,209,.15)" stroke="#89AAD1" stroke-width="2" opacity="${P(t,.9,1.3)}"/>
 <text x="${x0+(x1-x0)*.125}" y="1222" text-anchor="middle" font-family="JetBrains Mono" font-weight="800" font-size="24" fill="#B9CDE6" opacity="${P(t,.9,1.3)}">ЛЕЧИТЬ ПРОЩЕ</text>
 <path d="M${x0+(x1-x0)*.5},990 L${x0+(x1-x0)*.5},1010" stroke="#FF5A68" stroke-width="4"/>
 <rect x="${x0+(x1-x0)*.5-10}" y="900" width="${(x1-x0)*.5+50}" height="86" rx="14" fill="rgba(208,80,92,.15)" stroke="#D0505C" stroke-width="2" opacity="${P(t,bl-.2,bl+.2)}"/>
 <text x="${x0+(x1-x0)*.75+15}" y="952" text-anchor="middle" font-family="JetBrains Mono" font-weight="800" font-size="24" fill="#FF8A95" opacity="${P(t,bl-.2,bl+.2)}">ЗДЕСЬ ПОЯВЛЯЕТСЯ БОЛЬ</text></svg>
 ${badge(SC[6][0]+t)}
 <div class="T" style="top:440px">${W('Не ждите,',110,P(t,WT(6,'не',1)-.1,WT(6,'не',1)+.4))}</div>
 <div class="T" style="top:580px">${W('пока',80,P(t,WT(6,'пока',2)-.1,WT(6,'пока',2)+.35))}</div>
 <div class="T" style="top:690px">${BLK('зуб заболит',76,P(t,bl-.15,bl+.35),1)}</div>`};

// ---------- 7: чем раньше — тем проще ----------
S[7]=(t,d)=>{const rw=WT(7,'раньш',1.2),pw=WT(7,'прощ',3.5),zw=WT(7,'здоров',6),endV=TL.subs.filter(s=>s.scene===7).slice(-1)[0].e-SC[7][0];
 const cta=eio(P(t,endV+.1,endV+.9)),vl=VIEW(0,55,.52,1150),vr=VIEW(0,55,.52,1150),kp=P(t,zw,zw+1.6);
 const left=`<g transform="translate(-250,0)">${`<g transform="${VT(vl)}">${tooth({L:0,W:0,fill:eo(P(t,pw-.2,pw+.6))},t)}</g>`}</g>`;
 const right=`<g transform="translate(250,0)"><g transform="${VT(vr)}">${tooth({L:150,W:138,bact:.6,inflam:1,infect:.7},t)}</g></g>`;
 const bar=(x,val,col,lab)=>`<rect x="${x}" y="1460" width="380" height="22" rx="11" fill="rgba(255,255,255,.12)"/><rect x="${x}" y="1460" width="${380*val*kp}" height="22" rx="11" fill="${col}"/>
  <text x="${x}" y="1440" font-family="JetBrains Mono" font-weight="800" font-size="22" fill="rgba(255,255,255,.75)">${lab}</text><text x="${x+380}" y="1440" text-anchor="end" font-family="JetBrains Mono" font-weight="800" font-size="26" fill="${col}">${Math.round(val*100*kp)}%</text>`;
 return `<div style="opacity:${1-cta}"><svg class="L" width="1080" height="1920">${DEFS}${TDEFS}<g opacity="${P(t,.1,.6)}">${left}</g><g opacity="${P(t,rw,rw+.5)}">${right}</g>
  <g opacity="${kp>0?1:0}">${bar(80,.9,'#89AAD1','ЗДОРОВЫХ ТКАНЕЙ')}${bar(620,.4,'#D0505C','ЗДОРОВЫХ ТКАНЕЙ')}</g></svg>
  <div class="chip" style="left:150px;top:690px;opacity:${P(t,.3,.6)}"><em>●</em> РАНО</div><div class="chip" style="left:700px;top:690px;opacity:${P(t,rw,rw+.4)};border-color:#D0505C"><em style="color:#FF5A68">●</em> ПОЗДНО</div>
  <div class="T" style="top:390px">${W('Чем раньше —',84,P(t,rw-.15,rw+.4))}</div>
  <div class="T" style="top:500px">${BLK('тем проще',76,P(t,pw-.15,pw+.35))}</div>
  ${badge(SC[7][0]+t)}</div>
 <div style="opacity:${cta}">
  <div style="position:absolute;z-index:6;left:340px;top:330px;width:400px;height:400px;border-radius:200px;overflow:hidden;border:4px solid #89AAD1;box-shadow:0 0 80px rgba(137,170,209,.45);transform:scale(${.85+.15*cta})"><div style="position:absolute;inset:0;background:url(avatar.png) center 22%/cover"></div></div>
  <div class="T" style="top:790px">${W('Асыл Алмасович',70,P(t,endV+.3,endV+.8))}</div>
  <div class="T" style="top:885px"><span class="m" style="font-size:30px;color:var(--lime)">врач-стоматолог</span></div>
  <div class="T" style="top:1040px">${W('Проверьте зубы',78,P(t,endV+.6,endV+1.1))}</div>
  <div class="T" style="top:1150px">${BR('до боли',84,P(t,endV+.9,endV+1.5))}</div>
  <div class="T" style="top:1330px">${BLK('записаться на осмотр →',52,P(t,endV+1.3,endV+1.8))}</div>
  <div class="T" style="top:1470px"><span class="m" style="font-size:26px;opacity:.8">${TY('профилактический осмотр — раз в полгода',P(t,endV+1.6,endV+2.4))}</span></div>
 </div>`};
