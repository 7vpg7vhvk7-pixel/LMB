// ===== RR Motors — «Почему Range Rover теряет масло»: сцены, камера, свет, частицы, надписи =====
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { MAT, buildCar, buildEngine, buildMacro, buildGarage, softTex, clamp, lerp, sm, H } from './build.js';

const W = 1080, Hh = 1920, TL = window.TL, SC = TL.scenes, TOT = TL.total;
const P = (t, a, b) => clamp((t - a) / (b - a));
const eo = x => 1 - Math.pow(1 - clamp(x), 3), eio = x => { x = clamp(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const fr = x => x - Math.floor(x);
function WT(i, pre, fb = 0) { for (const s of TL.subs) { if (s.scene !== i || !s.words) continue; for (const w of s.words) { if (w.w.toLowerCase().replace(/ё/g, 'е').replace(/[^а-яa-z0-9]/g, '').startsWith(pre)) return w.s - SC[i][0]; } } return fb; }

// ---------- рендер ----------
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setSize(W, Hh); renderer.setPixelRatio(1); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = .95;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.localClippingEnabled = true;
document.getElementById('gl').appendChild(renderer.domElement);
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x050506); scene.fog = new THREE.FogExp2(0x050506, .045);
const pmrem = new THREE.PMREMGenerator(renderer); scene.environment = pmrem.fromScene(new RoomEnvironment(), .04).texture; scene.environmentIntensity = .16;
const camera = new THREE.PerspectiveCamera(32, W / Hh, .02, 200);
const composer = new EffectComposer(renderer); composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(W / 2, Hh / 2), .4, .35, .9); composer.addPass(bloom); composer.addPass(new OutputPass());

// ---------- студия ----------
const key = new THREE.SpotLight(0xffffff, 260, 30, .55, .7, 1.6); key.position.set(2.5, 7, 4); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -.0004; scene.add(key, key.target);
const rimL = new THREE.SpotLight(0xcfe3ff, 160, 30, .5, .8, 1.5); rimL.position.set(-6, 3, -5); scene.add(rimL, rimL.target);
const rimR = new THREE.SpotLight(0xffffff, 160, 30, .5, .8, 1.5); rimR.position.set(6, 2.5, -4); scene.add(rimR, rimR.target);
const fill = new THREE.HemisphereLight(0x8899aa, 0x050505, .1); scene.add(fill);
const hot = new THREE.PointLight(0xff7a2a, 0, 8, 1.6), cold = new THREE.PointLight(0x3aa0ff, 0, 8, 1.6), fault = new THREE.PointLight(0xff2020, 0, 3, 1.8);
scene.add(hot, cold, fault);
const floor = new Reflector(new THREE.PlaneGeometry(80, 80), { textureWidth: 540, textureHeight: 960, color: 0x3a3a3a }); floor.rotation.x = -Math.PI / 2; scene.add(floor);
const floorDim = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.MeshStandardMaterial({ color: 0x020203, roughness: .88, metalness: 0, transparent: true, opacity: .88 })); floorDim.rotation.x = -Math.PI / 2; floorDim.position.y = .002; floorDim.receiveShadow = true; scene.add(floorDim);
const floorLines = new THREE.Group(); for (let k = -6; k <= 6; k++) { const l = new THREE.Mesh(new THREE.PlaneGeometry(.02, 40), new THREE.MeshBasicMaterial({ color: 0x2a2d31 })); l.rotation.x = -Math.PI / 2; l.position.set(k * 1.6, .004, 0); floorLines.add(l); } scene.add(floorLines);

// ---------- объекты ----------
const car = buildCar(); scene.add(car);
const engine = buildEngine(); scene.add(engine); const EU = engine.userData, PT = EU.parts;
const macro = buildMacro(); macro.position.set(40, 1.2, 0); scene.add(macro); const MU = macro.userData;
const logoTex = await new THREE.TextureLoader().loadAsync('logo_dark.png'); logoTex.colorSpace = THREE.SRGBColorSpace;
const garage = buildGarage(logoTex); garage.position.set(0, 0, 0); scene.add(garage);
const soft = softTex();
// масло внутри двигателя
const OILN = 260, oilInst = new THREE.InstancedMesh(new THREE.SphereGeometry(.011, 10, 8), MAT.oil, OILN); engine.add(oilInst);
// картерные газы
const GASN = 220, gasGeo = new THREE.BufferGeometry(); gasGeo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(GASN * 3), 3));
const gasMat = new THREE.PointsMaterial({ map: soft, size: .045, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: 0x9fc4e8, opacity: 0 });
const gas = new THREE.Points(gasGeo, gasMat); engine.add(gas);
const ARN = 7, arrows = new THREE.InstancedMesh(new THREE.ConeGeometry(.018, .045, 16), new THREE.MeshBasicMaterial({ color: 0xffffff }), ARN); engine.add(arrows);
// капли утечки
const dropGeo = new THREE.SphereGeometry(1, 16, 12); const drops = []; for (let k = 0; k < 16; k++) { const m = new THREE.Mesh(dropGeo, MAT.oil); m.visible = false; engine.add(m); drops.push(m); }
const worldDrop = new THREE.Mesh(dropGeo, MAT.oil); scene.add(worldDrop);
const splash = new THREE.Mesh(new THREE.TorusGeometry(1, .06, 8, 48), MAT.oil); splash.rotation.x = Math.PI / 2; scene.add(splash);
const puddle = new THREE.Mesh(new THREE.CircleGeometry(1, 48), new THREE.MeshPhysicalMaterial({ color: 0xc88a1e, roughness: .05, clearcoat: 1, transparent: true, opacity: .92 })); puddle.rotation.x = -Math.PI / 2; puddle.position.y = .006; scene.add(puddle);
// фонарик (сцена сервиса)
const torch = new THREE.SpotLight(0xffffff, 0, 6, .22, .5, 1.5); scene.add(torch, torch.target);
const torchCone = new THREE.Mesh(new THREE.ConeGeometry(.35, 1.6, 32, 1, true), new THREE.MeshBasicMaterial({ map: soft, color: 0xcfe0ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); scene.add(torchCone);
// UV-следы масла
const traces = []; for (let k = 0; k < 4; k++) { const m = new THREE.Mesh(new THREE.CircleGeometry(.03, 24), new THREE.MeshBasicMaterial({ color: 0xffd36a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); engine.add(m); traces.push(m); }

// ---------- утилиты сцены ----------
const V = (x, y, z) => new THREE.Vector3(x, y, z);
function setCam(p, tg, fov = 32) { camera.position.copy(p); camera.fov = fov; camera.updateProjectionMatrix(); camera.lookAt(tg); }
function orbit(c, r, ang, h) { return V(c.x + Math.sin(ang) * r, h, c.z + Math.cos(ang) * r); }
const engMats = [MAT.alu, MAT.head, MAT.cover, MAT.pan];
function engineState({ pos = V(0, 1.3, 0), scale = 2.2, rotY = 0, opacity = 1, cut = false, run = 0, t = 0 }) {
  engine.visible = true; engine.position.copy(pos); engine.scale.setScalar(scale); engine.rotation.y = rotY;
  for (const m of engMats) { m.opacity = opacity; m.depthWrite = opacity > .9; }
  EU.clip.constant = cut ? 0 : 10;
  // кривошипно-шатунный механизм
  const th = run * t * 14;
  EU.gCrank.rotation.z = 0; EU.parts.crank.rotation.y = th;
  EU.throws.forEach((c, k) => { const a = th + k * Math.PI / 2; c.rotation.y = a; });
  EU.pistons.forEach((p, k) => { const a = th + k * Math.PI / 2; const y = .1 + Math.cos(a) * .035; p.position.y = y; EU.rods[k].position.y = (y - .13) / 2 + -.0; EU.rods[k].scale.y = 1; });
}
function resetEngineGroups() { for (const g of [EU.gBlock, EU.gHead, EU.gCover, EU.gPan, EU.gCrank]) g.position.x = 0; EU.gHead.position.y = .27; EU.gCover.position.y = .385; EU.gPan.position.y = -.222; EU.gCrank.position.y = -.13; EU.gBlock.position.y = 0; EU.parts.hose.visible = true; }
function gasketGlow(name, col, k) { const m = PT[name].material; m.emissive.set(col); m.emissiveIntensity = k; }
function gasketLook(name, worn) { const m = PT[name].material; m.color.set(worn ? 0x3a3430 : 0x151515); m.roughness = worn ? .9 : .45; m.clearcoat = worn ? 0 : .4; }
function oilFlow(t, amount, speed = .25) {
  const paths = EU.oilPaths, d = new THREE.Object3D(); let n = 0;
  for (let k = 0; k < OILN; k++) { const path = paths[k % paths.length], f = fr(H(k) + t * speed * (1 + H(k + 3) * .4)); const on = H(k + 7) < amount;
    const p = path.getPointAt(f); d.position.copy(p); d.scale.setScalar(on ? .8 + H(k + 5) * .7 : 0); d.updateMatrix(); oilInst.setMatrixAt(n++, d.matrix); }
  oilInst.instanceMatrix.needsUpdate = true; oilInst.visible = amount > 0;
}
function gasFlow(t, amount, blocked) {
  const a = gasGeo.attributes.position.array, path = EU.gasPath;
  for (let k = 0; k < GASN; k++) { let f = fr(H(k) + t * (.16 + H(k + 2) * .08)); const lim = blocked ? .38 : 1;
    let p; if (blocked && f > lim) { const sw = fr(H(k + 9) + t * .5); p = V(.05 + Math.sin(sw * 6.28 + k) * .14, -.16 + Math.cos(sw * 6.28 + k * .7) * .05, Math.sin(k + t) * .26); } else p = path.getPointAt(Math.min(f, .999));
    const on = H(k + 4) < amount; a[k * 3] = on ? p.x + (H(k + 11) - .5) * .02 : 999; a[k * 3 + 1] = p.y; a[k * 3 + 2] = p.z + (H(k + 13) - .5) * .02; }
  gasGeo.attributes.position.needsUpdate = true; gasMat.opacity = .55 * amount; gasMat.color.set(blocked ? 0xff8a7a : 0x9fc4e8); gas.visible = amount > 0;
  const d = new THREE.Object3D(); const hc = EU.hoseCurve;
  for (let k = 0; k < ARN; k++) { const f = fr(k / ARN + t * .35); const p = hc.getPointAt(f), tg = hc.getTangentAt(f); d.position.copy(p); d.quaternion.setFromUnitVectors(V(0, 1, 0), tg); d.scale.setScalar(amount > 0 && !blocked ? 1 : 0); d.updateMatrix(); arrows.setMatrixAt(k, d.matrix); }
  arrows.instanceMatrix.needsUpdate = true;
}
function leakDrops(t, sources, rate) {
  let n = 0; drops.forEach(m => m.visible = false);
  sources.forEach((name, si) => { const L = EU.leaks[name]; for (let j = 0; j < 4 && n < drops.length; j++) { const f = fr(t * rate * (1 + j * .13) + j / 4 + si * .3); const m = drops[n++];
    const slide = Math.min(f / .55, 1), fall = Math.max(0, (f - .55) / .45); const y = L.y - slide * .06 - fall * fall * (L.y + .45);
    m.visible = true; m.position.set(L.x + .004 * j, y, L.z + .003 * j); const s = .008 + .006 * Math.min(1, f * 2); m.scale.set(s, s * (1.3 + fall * .8), s); } });
}

// ---------- надписи (HTML) ----------
const ov = document.getElementById('ov');
const proj = (obj, local) => { const v = local.clone(); obj.localToWorld(v); v.project(camera); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * Hh]; };
function title(txt, p, y, size = 58, red = false) { if (p <= 0) return ''; const e = eo(p);
  return `<div class="ttl" style="top:${y}px;opacity:${e};transform:translateY(${(1 - e) * 26}px);filter:blur(${(1 - e) * 8}px)"><div class="bar" style="width:${e * 90}px;${red ? 'background:#ff3030' : ''}"></div><div style="font-size:${size}px">${txt}</div></div>`; }
function label(pt, side, y, txt, p, red = true) { if (p <= 0) return ''; const e = eo(p), x0 = pt[0], y0 = pt[1], L = side === 'l', ex = L ? 300 : 780, col = red ? '#ff3b3b' : '#ffffff';
  return `<svg class="ln" width="${W}" height="${Hh}"><circle cx="${x0}" cy="${y0}" r="${7 + (1 - e) * 20}" fill="none" stroke="${col}" stroke-width="2.5" opacity="${e}"/><circle cx="${x0}" cy="${y0}" r="3" fill="${col}"/>
   <polyline points="${x0},${y0} ${ex},${y} ${L ? 90 : 990},${y}" fill="none" stroke="${col}" stroke-width="1.6" pathLength="1" stroke-dasharray="1" stroke-dashoffset="${1 - e}" opacity=".9"/></svg>
   <div class="lbl" style="top:${y - 34}px;${L ? 'left:90px' : 'right:90px;text-align:right'};opacity:${e}">${txt}</div>`; }

// ---------- сцены ----------
const CAR_C = V(0, .8, 0);
function carDefaults(T) { car.visible = true; car.position.set(0, 0, 0); MAT.paint.opacity = 1; MAT.paint.depthWrite = true; if (MAT.paint.transparent) { MAT.paint.transparent = false; MAT.paint.needsUpdate = true; } car.userData.edges.material.opacity = 0; car.userData.body.visible = true;
  car.userData.wheels.forEach(w => w.rotation.x = 0); }
function lights(on, k = 1) { car.userData.leds.forEach(l => l.material.color.setScalar(on ? 1.6 * k : .05)); car.userData.beams.forEach(b => b.visible = false); car.userData.spots.forEach(s => s.intensity = on ? 14 * k : 0); }
const SCN = [];
SCN[0] = (t, d, T) => { carDefaults(T); const fl = t > .35 ? (t < .5 ? (Math.sin(t * 90) > 0 ? 1 : .1) : 1) : 0; lights(fl > 0, fl);
  key.intensity = 20 + 55 * P(t, .3, 1); setCam(orbit(CAR_C, 10.5, .72, 1.1), V(0, .85, .6), 38); return ''; };
SCN[1] = (t, d, T) => { carDefaults(T); lights(true); const dw = WT(1, 'появля', 2.3), tz = WT(1, 'масл', 3.4);
  let html = '';
  if (t < dw - .3) { const a = lerp(.75, -.35, eio(t / (dw - .3))); setCam(orbit(CAR_C, lerp(10.5, 8.6, t / dw), a, lerp(1.1, .8, t / dw)), V(0, .8, .7), 38); }
  else if (t < d - .7) { const k = P(t, dw - .3, dw + .4); setCam(V(lerp(1.6, .9, k), lerp(.55, .18, k), lerp(5.6, 4.4, k)), V(0, lerp(.6, .2, k), 1.8), 34); }
  else { const k = eio(P(t, d - .7, d)); setCam(V(lerp(.9, .3, k), lerp(.18, 2.1, k), lerp(4.4, 3.6, k)), V(0, lerp(.2, .9, k), 1.8), 34); }
  const df = P(t, dw - .1, dw + .9); worldDrop.visible = df > 0 && df < 1; const y = lerp(.33, .02, df * df); worldDrop.position.set(.05, y, 1.8); worldDrop.scale.set(.018, .026 + .01 * df, .018);
  const sp = P(t, dw + .9, dw + 1.5); splash.visible = sp > 0 && sp < 1; splash.position.set(.05, .01, 1.8); splash.scale.setScalar(.02 + sp * .12); splash.material.opacity = 1 - sp;
  puddle.visible = t > dw + .9; puddle.position.set(.05, .006, 1.8); puddle.scale.setScalar(.02 + .05 * eo(P(t, dw + .9, d)));
  html += title('ПОЧЕМУ RANGE&nbsp;ROVER<br>ТЕРЯЕТ МАСЛО?', P(t, dw + .7, dw + 1.3), 330, 60);
  return html; };
SCN[2] = (t, d, T) => { const hw = WT(2, 'нагрев', 1.3), cw = WT(2, 'охлажд', 1.9), rw = WT(2, 'резинов', 2.8), tw = WT(2, 'теря', 3.4), zw = WT(2, 'затверд', 5.4), pw = WT(2, 'перест', 6.5);
  let html = '';
  if (t < rw - .2) {
    carDefaults(T); lights(true, .6); const tr = eo(P(t, 0, 1.1)); if (!MAT.paint.transparent) { MAT.paint.transparent = true; MAT.paint.needsUpdate = true; } MAT.paint.opacity = lerp(1, .07, tr); MAT.paint.depthWrite = tr < .5; car.userData.edges.material.opacity = .5 * tr;
    const up = eio(P(t, 1.0, rw - .4)); engineState({ pos: V(0, lerp(.8, 2.0, up), lerp(1.85, 2.3, up)), scale: lerp(.65, 1.5, up), rotY: up * .6, run: 1, t });
    setCam(V(lerp(2.6, 3.4, up), lerp(2.6, 2.5, up), lerp(5.0, 5.8, up)), V(0, lerp(.9, 2.0, up), lerp(1.8, 2.2, up)), 34);
    const heat = Math.sin((t - hw) * 2.8) * .5 + .5, on = P(t, hw - .2, hw + .2); hot.position.set(1.2, 2.4, 3.2); cold.position.set(-1.2, 2.4, 3.2);
    hot.intensity = on * (t < cw ? 18 : 18 * heat); cold.intensity = t > cw - .1 ? 18 * (1 - heat) : 0;
    html += title('НАГРЕВ', P(t, hw - .1, hw + .3) * (1 - P(t, cw - .1, cw)), 330, 56, true) + title('ОХЛАЖДЕНИЕ', P(t, cw - .1, cw + .3) * (1 - P(t, rw - .5, rw - .2)), 330, 56);
  } else {
    car.visible = false; engine.visible = false; macro.visible = true; floor.visible = false; floorDim.visible = false; floorLines.visible = false;
    const k = P(t, rw - .2, d), hard = eo(P(t, tw, zw + .6)), cr = eo(P(t, zw - .1, zw + .9)), gp = eo(P(t, pw - .2, pw + .8));
    const a = lerp(-.5, .35, k); setCam(V(40 + Math.sin(a) * lerp(2.6, 1.9, k), 1.2 + lerp(.35, .1, k), Math.cos(a) * lerp(2.6, 1.9, k)), V(40, 1.2, 0), 30);
    const gm = MU.gmat; gm.color.set(new THREE.Color(0x151515).lerp(new THREE.Color(0x3d3632), hard)); gm.roughness = lerp(.35, .95, hard); gm.clearcoat = lerp(.5, 0, hard);
    MU.gasket.scale.set(1, lerp(1, .72, gp), lerp(1, .97, hard)); MU.gasket.position.y = -lerp(0, .028, gp); MU.crack.material.opacity = cr * .85; MU.crack.position.y = MU.gasket.position.y; MU.crack.scale.y = MU.gasket.scale.y;
    MU.gap.material.opacity = gp * (.6 + .4 * Math.sin(t * 9)); MU.gap.position.y = .1 - .002;
    const cyc = Math.sin(t * 2.2) * .5 + .5; hot.position.set(41.5, 2.2, 1.5); cold.position.set(38.5, 2.2, 1.5); hot.intensity = 10 * cyc; cold.intensity = 10 * (1 - cyc);
    fault.position.set(40, 1.3, .9); fault.intensity = gp * 6;
    html += title('ИЗНОС УПЛОТНЕНИЙ', P(t, tw - .1, tw + .4), 330, 56, true);
    html += label(proj(macro, V(.6, 0, .53)), 'r', 1300, 'ТЕРЯЕТ ЭЛАСТИЧНОСТЬ', P(t, tw + .2, tw + .7), false);
    html += label(proj(macro, V(-.5, 0, .53)), 'l', 1420, 'ЗАТВЕРДЕВАЕТ', P(t, zw - .1, zw + .4));
    html += label(proj(macro, V(.2, .1, .53)), 'r', 1540, 'ЗАЗОР · НЕГЕРМЕТИЧНО', P(t, pw, pw + .5));
    // масло просачивается через зазор
    worldDrop.visible = gp > .3; const f = fr(t * .8); worldDrop.position.set(40.3, 1.2 + .1 - f * f * 1.2, .55); worldDrop.scale.set(.025, .035, .025);
  }
  return html; };
SCN[3] = (t, d, T) => { car.visible = false; const pw = WT(3, 'прокладк', 1.2), sw = WT(3, 'сальник', 2.0), cw = WT(3, 'соедин', 3.0), rs = (sw + cw) / 2;
  engineState({ pos: V(0, 1.35, 0), scale: 2.4, rotY: 0, cut: true, run: 1, t }); oilFlow(t, 1);
  const stops = [[pw, V(3.4, 3.2, 3.8), V(.2, 1.9, .4)], [sw, V(2.5, 1.4, 4.4), V(0, 1.05, .7)], [rs, V(2.6, 1.3, -4.3), V(0, 1.05, -.7)], [cw, V(3.9, .5, 2.5), V(.3, .8, .2)]];
  let cp = stops[0][1], ct = stops[0][2]; for (let k = 1; k < stops.length; k++) { const q = eio(P(t, stops[k][0] - .5, stops[k][0] + .1)); cp = cp.clone().lerp(stops[k][1], q); ct = ct.clone().lerp(stops[k][2], q); }
  if (t < pw - .5) { const q = eio(P(t, 0, pw - .5)); cp = V(4.4, 2.4, 4.4).lerp(stops[0][1], q); ct = V(0, 1.35, 0).lerp(stops[0][2], q); }
  setCam(cp, ct, 36);
  const names = ['gCover', 'sFront', 'sRear', 'gPan'], at = [pw, sw, rs, cw]; const act = names.filter((n, k) => t > at[k] - .1);
  names.forEach((n, k) => { gasketGlow(n, 0xff1a1a, t > at[k] - .1 ? 1.4 + .6 * Math.sin(t * 8) : 0); gasketLook(n, true); });
  leakDrops(t, act, .9); const last = act[act.length - 1]; if (last) { const L = EU.leaks[last].clone(); engine.localToWorld(L); fault.position.copy(L); fault.intensity = 4; }
  let html = title('УТЕЧКА МАСЛА', P(t, -.1, .4), 330, 56, true);
  const lab = [['ПРОКЛАДКА КЛАПАННОЙ КРЫШКИ', 'gCover'], ['ПЕРЕДНИЙ САЛЬНИК КОЛЕНВАЛА', 'sFront'], ['ЗАДНИЙ САЛЬНИК КОЛЕНВАЛА', 'sRear'], ['УПЛОТНЕНИЕ ПОДДОНА', 'gPan']];
  lab.forEach((q, k) => { const vis = P(t, at[k] - .05, at[k] + .35) * (k < 3 ? 1 - P(t, at[k + 1] - .3, at[k + 1]) : 1); html += label(proj(engine, EU.leaks[q[1]]), k % 2 ? 'l' : 'r', 1380, q[0], vis); });
  return html; };
SCN[4] = (t, d, T) => { car.visible = false; const vw = WT(4, 'вентиляц', 3.0), nw = WT(4, 'неисправ', 1.9), dw = WT(4, 'давлен', 6.8), blk = t > nw + .2, pr = eo(P(t, dw - .6, d));
  engineState({ pos: V(0, 1.35, 0), scale: 2.4, rotY: lerp(-.25, .35, t / d), opacity: .2, run: 1, t }); oilFlow(t, .35);
  gasFlow(t, 1, blk); MAT.pcv.emissive.set(blk ? 0xff1a1a : 0x1a5aff); MAT.pcv.emissiveIntensity = blk ? 1.5 + .8 * Math.sin(t * 9) : .8;
  ['gCover', 'sFront', 'gPan'].forEach(n => { gasketGlow(n, 0xff1a1a, 0); gasketLook(n, false); }); gasketLook('sRear', true); gasketGlow('sRear', 0xff1a1a, pr * (1.5 + .5 * Math.sin(t * 10)));
  leakDrops(t, pr > .1 ? ['sRear', 'gPan'] : [], .6 + pr * 1.2);
  const a = lerp(.9, .2, eio(t / d)); setCam(V(Math.sin(a) * 4.8, lerp(2.5, 2.0, t / d), Math.cos(a) * 4.8 - .6), V(.15, 1.5, -.3), 34);
  const pc = proj(engine, V(.11, .455, -.22)); fault.position.set(.3, 2.4, -.55); fault.intensity = blk ? 3 : 0;
  let html = title('PCV — ВЕНТИЛЯЦИЯ<br>КАРТЕРНЫХ ГАЗОВ', P(t, vw - .2, vw + .3), 330, 50);
  html += label(pc, 'r', 1180, blk ? 'КЛАПАН PCV НЕИСПРАВЕН' : 'КЛАПАН PCV', P(t, .2, .7), blk);
  if (pr > 0) html += `<div class="gauge" style="opacity:${eo(pr * 3)}"><div class="m">ДАВЛЕНИЕ В КАРТЕРЕ</div><div class="gb"><div style="width:${18 + 76 * pr}%"></div></div><div class="m" style="color:#ff4040">↑ ${(.2 + 1.3 * pr).toFixed(1)}×</div></div>`;
  return html; };
SCN[5] = (t, d, T) => { const xw = WT(5, 'выявля', .9), iw = WT(5, 'источн', 1.8), cw = WT(5, 'провер', 3.4), pw = WT(5, 'переупл', 6.4); let html = '';
  if (t < cw - .2) { garage.visible = true; carDefaults(T); lights(true, .5); car.position.y = 1.05; garage.userData.arms.forEach(a => a.position.y = 1.02);
    const k = t / (cw - .2); setCam(V(lerp(8.2, 7.0, k), lerp(1.6, 2.1, k), lerp(7.6, 6.8, k)), V(-.4, 1.9, -.8), 40);
    key.intensity = 70; torch.intensity = 40; torch.position.set(.6, .7, 2.6); torch.target.position.set(Math.sin(t * 1.5) * .4, 1.3, 1.8); torchCone.material.opacity = .25;
    torchCone.position.copy(torch.position).lerp(torch.target.position, .5); torchCone.lookAt(torch.target.position); torchCone.rotateX(Math.PI / 2);
    html += title('ДИАГНОСТИКА', P(t, xw - .1, xw + .4), 330, 58) + title('ПОИСК УТЕЧЕК', P(t, iw - .1, iw + .4), 430, 44, true);
  } else { car.visible = false; engineState({ pos: V(0, 1.35, 0), scale: 2.4, rotY: lerp(.5, -.2, P(t, cw, d)), run: 1, t }); oilFlow(t, .5);
    const ang = lerp(.6, .1, P(t, cw, d)); setCam(V(Math.sin(ang) * 4.6, 1.8, Math.cos(ang) * 4.6), V(0, 1.4, 0), 34);
    const sweep = Math.sin((t - cw) * 1.7); torch.intensity = 70; torch.position.set(1.4, 2.6, 2.2); const tg = V(.3 + sweep * .25, 1.25, sweep * .7); torch.target.position.copy(tg);
    torchCone.material.opacity = .22; torchCone.position.copy(torch.position).lerp(tg, .5); torchCone.lookAt(tg); torchCone.rotateX(Math.PI / 2);
    traces.forEach((m, k) => { const L = Object.values(EU.leaks)[k]; m.position.copy(L).add(V(.012, 0, 0)); m.rotation.y = Math.PI / 2; m.material.opacity = (.5 + .5 * Math.sin(t * 6 + k)) * P(t, cw, cw + .6) * (1 - P(t, pw, pw + .6)); });
    MAT.pcv.emissive.set(0x1a5aff); MAT.pcv.emissiveIntensity = .5 + .5 * Math.sin(t * 6);
    const gl = P(t, pw - .1, pw + .5); ['gCover', 'sFront', 'sRear', 'gPan'].forEach(n => { gasketLook(n, gl < .5); gasketGlow(n, 0xffffff, gl * (.6 + .3 * Math.sin(t * 5))); });
    html += label(proj(engine, V(.11, .455, -.22)), 'r', 1180, 'ПРОВЕРКА PCV', P(t, cw + .3, cw + .8) * (1 - P(t, pw - .4, pw)), false);
    html += title('ПЕРЕУПЛОТНЕНИЕ<br>ДВИГАТЕЛЯ', P(t, pw - .15, pw + .35), 330, 54);
  }
  return html; };
SCN[6] = (t, d, T) => { car.visible = false; const gw = WT(6, 'прокладк', 1.0), rw = WT(6, 'восстан', 2.6), ex = eio(P(t, 0, 1.0)) * (1 - eio(P(t, rw, rw + 1.2)));
  engineState({ pos: V(0, 1.35, 0), scale: 2.2, rotY: lerp(.7, -.3, t / d), run: 1 - ex, t }); oilFlow(t, P(t, rw + .8, d));
  EU.gCover.position.y = .385 + ex * .42; EU.gHead.position.y = .27 + ex * .2; EU.gPan.position.y = -.222 - ex * .36; EU.gCrank.position.y = -.13 - ex * .14; EU.parts.hose.visible = ex < .05;
  const swap = P(t, gw, gw + 1.0);
  ['gCover', 'gPan', 'sFront', 'sRear'].forEach(n => { const m = PT[n]; gasketLook(n, swap < .5); gasketGlow(n, swap < .5 ? 0xff1a1a : 0xffffff, swap < .5 ? .8 * (1 - swap * 2) : (1 - P(t, rw + .6, rw + 1.4)) * 1.2);
    m.position.x = swap < .5 ? -swap * 2 * .6 : (1 - (swap - .5) * 2) * .6; });
  const a = lerp(.9, .3, t / d); setCam(V(Math.sin(a) * 5.0, lerp(1.9, 1.7, t / d), Math.cos(a) * 5.0), V(0, 1.35, 0), 34);
  let html = title('РЕМОНТ И ЗАПЧАСТИ', P(t, -.1, .4), 330, 56);
  html += label(proj(engine, V(.0, .345 + ex * .42, .3)), 'r', 1300, swap < .5 ? 'ИЗНОШЕННЫЕ УПЛОТНЕНИЯ' : 'НОВЫЕ ПРОКЛАДКИ И САЛЬНИКИ', P(t, gw - .3, gw + .2) * (1 - P(t, rw + .4, rw + .8)), swap < .5);
  html += label(proj(engine, V(.25, .1, .2)), 'l', 1440, 'ГЕРМЕТИЧНОСТЬ ВОССТАНОВЛЕНА', P(t, rw + 1.2, rw + 1.7), false);
  return html; };
SCN[7] = (t, d, T) => { const ow = WT(7, 'откладыв', 3.6), cut = WT(7, 'снижен', 2.0); let html = '';
  if (t < cut) { car.visible = false; const df = P(t, .1, 1.0); worldDrop.visible = df > 0 && df < 1; worldDrop.position.set(0, lerp(1.0, .03, df * df), 0); worldDrop.scale.set(.045, .065, .045);
    const sp = P(t, 1.0, 1.7); splash.visible = sp > 0 && sp < 1; splash.position.set(0, .01, 0); splash.scale.setScalar(.03 + sp * .2); puddle.visible = t > 1; puddle.position.set(0, .006, 0); puddle.scale.setScalar(.06 + .14 * eo(P(t, 1, cut)));
    setCam(V(.55, lerp(.42, .26, t / cut), .85), V(0, .12, 0), 30); key.intensity = 30; torch.intensity = 30; torch.position.set(.4, 1.6, .9); torch.target.position.set(0, 0, 0); }
  else { carDefaults(T); lights(true); const k = eio(P(t, cut, d)); setCam(V(lerp(7.0, 4.6, k), lerp(1.0, 1.15, k), lerp(-5.5, 6.8, k)), V(0, .85, lerp(-1, 1.2, k)), 38); car.userData.wheels.forEach(w => w.rotation.x = 0); }
  html += title('НЕ ОТКЛАДЫВАЙТЕ<br>ДИАГНОСТИКУ', P(t, ow - .15, ow + .35), 330, 56, true);
  return html; };
SCN[8] = (t, d, T) => { carDefaults(T); lights(true, .8); const a = lerp(.6, .35, t / d); setCam(orbit(CAR_C, 11.5, a, 1.2), V(0, 1.0, 0), 38); key.intensity = 55;
  const lp = eo(P(t, .2, 1.1)), sub = WT(8, 'будем', 2.5);
  return `<div class="dim" style="opacity:${.55 * lp}"></div>
   <img class="logo" src="logo_dark.png" style="opacity:${lp};filter:blur(${(1 - lp) * 14}px) drop-shadow(0 0 30px rgba(229,57,53,.35));transform:translateX(-50%) scale(${1.08 - .08 * lp})">
   <div class="fin" style="top:820px;opacity:${eo(P(t, .9, 1.5))}">СЕРВИС И ЗАПЧАСТИ</div>
   <div class="fin2" style="top:880px;opacity:${eo(P(t, 1.2, 1.8))}">RANGE ROVER &amp; JAGUAR</div>
   <div class="line" style="top:960px;width:${eo(P(t, 1.5, 2.2)) * 520}px"></div>
   <div class="cta" style="top:1010px;opacity:${eo(P(t, sub - .3, sub + .3))}">ЗАПИШИТЕСЬ НА ДИАГНОСТИКУ</div>
   <div class="addr" style="top:1110px;opacity:${eo(P(t, sub + .5, sub + 1.2))}"><span class="pin"></span>г. Алматы, пр. Турара Рыскулова, 70</div>`; };

// ---------- кадр ----------
let grain = []; for (let g = 0; g < 4; g++) { const c = document.createElement('canvas'); c.width = 540; c.height = 960; const x = c.getContext('2d'); const im = x.createImageData(540, 960); for (let k = 0; k < im.data.length; k += 4) { const v = H(k * .37 + g * 999.1) * 255; im.data[k] = im.data[k + 1] = im.data[k + 2] = v; im.data[k + 3] = 255; } x.putImageData(im, 0, 0); grain.push(c.toDataURL()); }
window.render = T => {
  let i = SC.findIndex(s => T >= s[0] && T < s[1]); if (i < 0) i = SC.length - 1; const t = T - SC[i][0], d = SC[i][1] - SC[i][0];
  // значения по умолчанию
  car.visible = false; engine.visible = false; macro.visible = false; garage.visible = false; floor.visible = floorDim.visible = floorLines.visible = true;
  worldDrop.visible = splash.visible = puddle.visible = false; oilInst.visible = false; gas.visible = false; arrows.scale.setScalar(1); drops.forEach(m => m.visible = false);
  hot.intensity = cold.intensity = fault.intensity = 0; torch.intensity = 0; torchCone.material.opacity = 0; traces.forEach(m => m.material.opacity = 0);
  key.intensity = 75; rimL.intensity = 70; rimR.intensity = 70; resetEngineGroups(); MAT.pcv.emissiveIntensity = 0;
  ['gCover', 'sFront', 'sRear', 'gPan'].forEach(n => { gasketGlow(n, 0x000000, 0); gasketLook(n, false); PT[n].position.x = 0; });
  gasFlow(0, 0, false);
  const html = SCN[i](t, d, T);
  key.target.position.set(0, .8, 0); rimL.target.position.set(0, .8, 0); rimR.target.position.set(0, .8, 0);
  composer.render();
  // переходы: затемнение на стыках сцен (кроме 1→2, где камера продолжает движение)
  let fade = 0; SC.forEach((s, k) => { if (k === 0 || k === 2) return; const dt = T - s[0]; if (dt > -.22 && dt < .28) fade = Math.max(fade, dt < 0 ? (dt + .22) / .22 : 1 - dt / .28); });
  const inner = [[2, WT(2, 'резинов', 2.8) - .2], [5, WT(5, 'провер', 3.4) - .2], [7, WT(7, 'снижен', 2.0)]];
  inner.forEach(([k, lt]) => { const dt = T - (SC[k][0] + lt); if (dt > -.2 && dt < .25) fade = Math.max(fade, dt < 0 ? (dt + .2) / .2 : 1 - dt / .25); });
  const start = clamp(1 - T / .5), end = P(T, TOT - .6, TOT);
  ov.innerHTML = html + `<img class="grain" src="${grain[Math.floor(T * 30) % 4]}"><div class="vig"></div><div class="blk" style="opacity:${Math.max(fade * .95, start, end)}"></div>`;
};
window.ready = true;
