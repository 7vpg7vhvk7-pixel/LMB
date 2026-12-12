// ===== построение 3D-объектов: автомобиль, двигатель, макро-прокладка, сервис =====
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const sm = x => { x = clamp(x); return x * x * (3 - 2 * x); };
export const H = k => { const s = Math.sin(k * 12.9898 + 78.233) * 43758.5453; return s - Math.floor(s); };

// ---------- материалы ----------
export const MAT = {
  paint: new THREE.MeshPhysicalMaterial({ vertexColors: true, metalness: .45, roughness: .32, clearcoat: 1, clearcoatRoughness: .05 }),
  tire: new THREE.MeshStandardMaterial({ color: 0x0c0c0c, roughness: .85 }),
  rim: new THREE.MeshPhysicalMaterial({ color: 0x2a2d31, metalness: 1, roughness: .22, clearcoat: .6 }),
  rimHub: new THREE.MeshPhysicalMaterial({ color: 0x9aa0a6, metalness: 1, roughness: .18 }),
  led: new THREE.MeshBasicMaterial({ color: 0xffffff }),
  tail: new THREE.MeshBasicMaterial({ color: 0xff2a2a }),
  lens: new THREE.MeshPhysicalMaterial({ color: 0x050607, metalness: .2, roughness: .05, clearcoat: 1 }),
  alu: new THREE.MeshPhysicalMaterial({ color: 0x6b7178, metalness: .9, roughness: .42, side: THREE.DoubleSide, transparent: true }),
  head: new THREE.MeshPhysicalMaterial({ color: 0x777e85, metalness: .9, roughness: .38, side: THREE.DoubleSide, transparent: true }),
  cover: new THREE.MeshPhysicalMaterial({ color: 0x15171a, metalness: .55, roughness: .3, clearcoat: .8, side: THREE.DoubleSide, transparent: true }),
  pan: new THREE.MeshPhysicalMaterial({ color: 0x3a3f45, metalness: .85, roughness: .38, side: THREE.DoubleSide, transparent: true }),
  steel: new THREE.MeshPhysicalMaterial({ color: 0xa9afb5, metalness: 1, roughness: .24 }),
  dark: new THREE.MeshPhysicalMaterial({ color: 0x24272b, metalness: .8, roughness: .35 }),
  rubber: () => new THREE.MeshPhysicalMaterial({ color: 0x151515, roughness: .45, clearcoat: .4, emissive: 0x000000 }),
  hose: new THREE.MeshPhysicalMaterial({ color: 0x111214, roughness: .55, clearcoat: .3 }),
  oil: new THREE.MeshPhysicalMaterial({ color: 0xe8a62e, metalness: 0, roughness: .08, clearcoat: 1, emissive: 0x5a3200, emissiveIntensity: .6 }),
  pcv: new THREE.MeshPhysicalMaterial({ color: 0x1b1d20, metalness: .6, roughness: .3, emissive: 0x000000 }),
};

// ---------- автомобиль (обобщённый премиальный внедорожник, без эмблем) ----------
function carSection(u) {
  const e = Math.pow(Math.abs((u - .5) / .5), 12), end = Math.pow(Math.max(0, 1 - e), .33);
  let yt;
  if (u > .80) yt = 1.12 - .07 * sm((u - .8) / .2);
  else if (u > .64) yt = lerp(1.80, 1.12, sm((u - .64) / .16));
  else if (u > .13) yt = 1.80 - .03 * ((.64 - u) / .51);
  else yt = lerp(1.58, 1.77, sm(u / .13));
  const belt = Math.min(yt - .001, 1.03 + .03 * u), yb = .34 + .1 * Math.pow(Math.abs((u - .5) / .5), 6);
  return { yb, yt, belt, wl: 1.0 * end, wr: .8 * end };
}
export const WHEELS = [[.99, .42, 1.52], [-.99, .42, 1.52], [.99, .42, -1.5], [-.99, .42, -1.5]];
export function buildCar() {
  const g = new THREE.Group(), NS = 120, NH = 44, NR = NH * 2;
  const pos = [], col = [], idx = [];
  const cPaint = new THREE.Color(0x111316), cGlass = new THREE.Color(0x030405), cTrim = new THREE.Color(0x060607);
  for (let i = 0; i < NS; i++) {
    const u = i / (NS - 1), s = carSection(u), z = -2.45 + u * 4.9;
    const ring = [];
    for (let j = 0; j < NH; j++) {
      const t = j / (NH - 1), y = s.yb + (s.yt - s.yb) * (1 - Math.cos(Math.PI * t)) / 2;
      let hw = y <= s.belt ? s.wl : lerp(s.wl * .97, s.wr, (y - s.belt) / Math.max(.001, s.yt - s.belt));
      const rb = .1, rt = .09;
      if (y < s.yb + rb) hw *= Math.sqrt(Math.max(0, 1 - ((s.yb + rb - y) / rb) ** 2));
      if (y > s.yt - rt) hw *= Math.sqrt(Math.max(0, 1 - ((y - (s.yt - rt)) / rt) ** 2));
      ring.push([hw, y]);
    }
    const full = ring.concat(ring.slice().reverse().map(p => [-p[0], p[1]]));
    for (const [x, y] of full) {
      pos.push(x, y, z);
      let c = cPaint;
      if (y > s.belt + .05 && y < s.yt - .06 && u > .08 && u < .80) c = cGlass;
      if (y < s.yb + .13) c = cTrim;
      for (const w of WHEELS) { const d = Math.hypot(z - w[2], y - w[1]); if (d < .58 && d > .43 && Math.abs(x) > .6) c = cTrim; }
      col.push(c.r, c.g, c.b);
    }
  }
  for (let i = 0; i < NS - 1; i++) for (let j = 0; j < NR; j++) {
    const a = i * NR + j, b = i * NR + (j + 1) % NR, c = (i + 1) * NR + j, d = (i + 1) * NR + (j + 1) % NR;
    idx.push(a, c, b, b, c, d);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setIndex(idx); geo.computeVertexNormals();
  const body = new THREE.Mesh(geo, MAT.paint); body.castShadow = true; g.add(body); g.userData.body = body;
  // контур кузова (для «прозрачного» режима)
  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(geo, 28), new THREE.LineBasicMaterial({ color: 0x9fb6cc, transparent: true, opacity: 0 }));
  g.add(edges); g.userData.edges = edges;
  // колёса
  const prof = []; for (let k = 0; k <= 24; k++) { const a = k / 24 * Math.PI * 2; prof.push(new THREE.Vector2(.42 - .045 + Math.cos(a) * .045 * (Math.abs(Math.cos(a)) > .5 ? 1 : 1), Math.sin(a) * .14)); }
  const tireG = new THREE.TorusGeometry(.36, .1, 24, 64);
  g.userData.wheels = [];
  for (const [x, y, z] of WHEELS) {
    const w = new THREE.Group(); w.position.set(x, y, z);
    const tire = new THREE.Mesh(tireG, MAT.tire); tire.rotation.y = Math.PI / 2; tire.scale.set(1, 1, 1.4); w.add(tire);
    const spin = new THREE.Group(); w.add(spin);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(.3, .3, .24, 48), MAT.rim); rim.rotation.z = Math.PI / 2; spin.add(rim);
    const lip = new THREE.Mesh(new THREE.TorusGeometry(.3, .014, 12, 64), MAT.rimHub); lip.rotation.y = Math.PI / 2; lip.position.x = Math.sign(x) * .12; spin.add(lip);
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(.24, .24, .03, 48), MAT.dark); disc.rotation.z = Math.PI / 2; disc.position.x = -Math.sign(x) * .02; spin.add(disc);
    for (let k = 0; k < 10; k++) { const sp = new THREE.Mesh(new THREE.BoxGeometry(.02, .24, .028), MAT.rimHub); sp.position.x = Math.sign(x) * .125; sp.rotation.x = k / 10 * Math.PI * 2; sp.position.y = Math.cos(sp.rotation.x) * .14; sp.position.z = -Math.sin(sp.rotation.x) * .14; spin.add(sp); }
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, .06, 24), MAT.rimHub); hub.rotation.z = Math.PI / 2; hub.position.x = Math.sign(x) * .13; spin.add(hub);
    g.add(w); g.userData.wheels.push(spin);
  }
  // фары: линзы, LED-полосы, задние фонари, решётка
  const fl = [];
  for (const sx of [-1, 1]) {
    const lens = new THREE.Mesh(new RoundedBoxGeometry(.36, .1, .04, 2, .02), MAT.lens); lens.position.set(sx * .62, .98, 2.415); g.add(lens);
    const led = new THREE.Mesh(new THREE.BoxGeometry(.32, .014, .01), MAT.led.clone()); led.position.set(sx * .62, 1.0, 2.44); g.add(led); fl.push(led);
    const led2 = new THREE.Mesh(new THREE.BoxGeometry(.012, .07, .01), led.material); led2.position.set(sx * .79, .97, 2.43); g.add(led2);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(.24, .05, .01), MAT.tail.clone()); tl.position.set(sx * .7, 1.08, -2.44); g.add(tl); g.userData.tail = (g.userData.tail || []).concat(tl);
  }
  const grille = new THREE.Mesh(new RoundedBoxGeometry(.78, .18, .03, 2, .015), MAT.lens); grille.position.set(0, .86, 2.43); g.add(grille);
  g.userData.leds = fl;
  // световые конусы фар
  const beamTex = (() => { const c = document.createElement('canvas'); c.width = 4; c.height = 256; const x = c.getContext('2d'); const gr = x.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(.2, 'rgba(255,255,255,.25)'); gr.addColorStop(1, 'rgba(255,255,255,.9)'); x.fillStyle = gr; x.fillRect(0, 0, 4, 256); return new THREE.CanvasTexture(c); })();
  g.userData.beams = [];
  for (const sx of [-1, 1]) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(.7, 5, 32, 1, true), new THREE.MeshBasicMaterial({ map: beamTex, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    cone.rotation.x = Math.PI / 2; cone.position.set(sx * .62, .9, 2.45 + 2.5); g.add(cone); g.userData.beams.push(cone);
  }
  const spots = [];
  for (const sx of [-1, 1]) { const sl = new THREE.SpotLight(0xffffff, 0, 14, .45, .6, 1.2); sl.position.set(sx * .62, .98, 2.45); sl.target.position.set(sx * .9, 0, 7); g.add(sl, sl.target); spots.push(sl); }
  g.userData.spots = spots;
  return g;
}

// ---------- двигатель (обобщённый рядный, разрез) ----------
function frameShape(w, d, t) { const s = new THREE.Shape(); s.moveTo(-w / 2, -d / 2); s.lineTo(w / 2, -d / 2); s.lineTo(w / 2, d / 2); s.lineTo(-w / 2, d / 2); s.closePath();
  const h = new THREE.Path(); h.moveTo(-w / 2 + t, -d / 2 + t); h.lineTo(-w / 2 + t, d / 2 - t); h.lineTo(w / 2 - t, d / 2 - t); h.lineTo(w / 2 - t, -d / 2 + t); h.closePath(); s.holes.push(h); return s; }
export function buildEngine() {
  const E = new THREE.Group(), U = E.userData; U.parts = {};
  const add = (name, mesh, grp = E) => { mesh.castShadow = true; mesh.receiveShadow = true; grp.add(mesh); U.parts[name] = mesh; return mesh; };
  // корпусные детали — в отдельных группах для «exploded view»
  const gBlock = new THREE.Group(), gHead = new THREE.Group(), gCover = new THREE.Group(), gPan = new THREE.Group(), gCrank = new THREE.Group();
  E.add(gBlock, gHead, gCover, gPan, gCrank); Object.assign(U, { gBlock, gHead, gCover, gPan, gCrank });
  add('block', new THREE.Mesh(new RoundedBoxGeometry(.46, .42, .70, 3, .025), MAT.alu), gBlock);
  for (let k = 0; k < 5; k++) { const r = new THREE.Mesh(new THREE.BoxGeometry(.47, .02, .012), MAT.alu); r.position.set(0, -.05 + (k % 2) * .06, -.28 + k * .14); gBlock.add(r); }
  add('head', new THREE.Mesh(new RoundedBoxGeometry(.44, .12, .68, 3, .02), MAT.head), gHead); gHead.position.y = .27;
  add('cover', new THREE.Mesh(new RoundedBoxGeometry(.40, .08, .64, 4, .03), MAT.cover), gCover); gCover.position.y = .385;
  for (let k = 0; k < 6; k++) { const rib = new THREE.Mesh(new RoundedBoxGeometry(.3, .012, .03, 2, .005), MAT.cover); rib.position.set(0, .045, -.25 + k * .1); gCover.add(rib); }
  const panS = new THREE.Shape(); panS.moveTo(-.23, 0); panS.lineTo(.23, 0); panS.lineTo(.19, -.17); panS.lineTo(-.19, -.17); panS.closePath();
  const panG = new THREE.ExtrudeGeometry(panS, { depth: .66, bevelEnabled: true, bevelSize: .012, bevelThickness: .012, bevelSegments: 3 }); panG.translate(0, 0, -.33);
  add('pan', new THREE.Mesh(panG, MAT.pan), gPan); gPan.position.y = -.222;
  // прокладки и сальники (каждой — свой материал для подсветки)
  const gk = (name, geo, grp, y, rx = 0) => { const m = new THREE.Mesh(geo, MAT.rubber()); m.position.y = y; m.rotation.x = rx; return add(name, m, grp); };
  const cgShape = frameShape(.41, .65, .03), panShape = frameShape(.47, .69, .035);
  gk('gCover', new THREE.ExtrudeGeometry(cgShape, { depth: .012, bevelEnabled: false }), gCover, -.04, Math.PI / 2);
  gk('gPan', new THREE.ExtrudeGeometry(panShape, { depth: .012, bevelEnabled: false }), gPan, .006, Math.PI / 2);
  // коленвал, шкив, маховик, сальники
  add('crank', new THREE.Mesh(new THREE.CylinderGeometry(.026, .026, .88, 24), MAT.steel), gCrank).rotation.x = Math.PI / 2;
  const pul = add('pulley', new THREE.Mesh(new THREE.CylinderGeometry(.09, .09, .045, 48), MAT.dark), gCrank); pul.rotation.x = Math.PI / 2; pul.position.z = .405;
  for (let k = 0; k < 4; k++) { const gr = new THREE.Mesh(new THREE.TorusGeometry(.09, .004, 8, 48), MAT.steel); gr.position.z = .39 + k * .01; gCrank.add(gr); }
  const fw = add('flywheel', new THREE.Mesh(new THREE.CylinderGeometry(.16, .16, .025, 64), MAT.steel), gCrank); fw.rotation.x = Math.PI / 2; fw.position.z = -.41;
  for (let k = 0; k < 6; k++) { const h = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, .03, 12), MAT.dark); h.rotation.x = Math.PI / 2; h.position.set(Math.cos(k) * .1, Math.sin(k) * .1, -.41); gCrank.add(h); }
  gk('sFront', new THREE.TorusGeometry(.042, .011, 16, 48), gCrank, 0).position.z = .356;
  gk('sRear', new THREE.TorusGeometry(.042, .011, 16, 48), gCrank, 0).position.z = -.356;
  gCrank.position.y = -.13;
  // внутренности (видны в разрезе): поршни, шатуны, противовесы
  U.pistons = []; U.rods = []; U.throws = [];
  for (let k = 0; k < 4; k++) {
    const z = -.24 + k * .16;
    const bore = new THREE.Mesh(new THREE.CylinderGeometry(.068, .068, .3, 32, 1, true), new THREE.MeshPhysicalMaterial({ color: 0x5b6168, metalness: .9, roughness: .25, side: THREE.BackSide })); bore.position.set(0, .07, z); gBlock.add(bore);
    const p = new THREE.Mesh(new THREE.CylinderGeometry(.064, .064, .07, 32), MAT.steel); p.position.set(0, .1, z); gBlock.add(p); U.pistons.push(p);
    const rod = new THREE.Mesh(new THREE.BoxGeometry(.022, .17, .03), MAT.steel); rod.position.set(0, 0, z); gBlock.add(rod); U.rods.push(rod);
    const cw = new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, .02, 32, 1, false, 0, Math.PI), MAT.steel); cw.rotation.x = Math.PI / 2; cw.position.z = z + .04; gCrank.add(cw); U.throws.push(cw);
  }
  // впуск и PCV
  const plen = add('intake', new THREE.Mesh(new RoundedBoxGeometry(.08, .1, .58, 3, .03), MAT.dark), gHead); plen.position.set(.29, .05, 0);
  for (let k = 0; k < 4; k++) { const r = new THREE.Mesh(new THREE.CylinderGeometry(.018, .018, .09, 16), MAT.dark); r.rotation.z = Math.PI / 2; r.position.set(.245, .03, -.24 + k * .16); gHead.add(r); }
  const pcv = add('pcv', new THREE.Mesh(new THREE.CylinderGeometry(.022, .022, .06, 24), MAT.pcv), gCover); pcv.position.set(.11, .07, -.22);
  const hoseCurve = new THREE.CatmullRomCurve3([new THREE.Vector3(.11, .48, -.22), new THREE.Vector3(.2, .55, -.18), new THREE.Vector3(.31, .5, -.05), new THREE.Vector3(.33, .37, .05)]);
  add('hose', new THREE.Mesh(new THREE.TubeGeometry(hoseCurve, 48, .01, 12), MAT.hose), E); U.hoseCurve = hoseCurve;
  // клиппинг для разреза: убираем половину x>0 у корпусных деталей
  U.clip = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 10);
  for (const m of [MAT.alu, MAT.head, MAT.cover, MAT.pan]) { m.clippingPlanes = [U.clip]; m.clipShadows = true; }
  // масляные магистрали (кривые) и каналы газов
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  U.oilPaths = [
    new THREE.CatmullRomCurve3([V(-.12, -.36, .1), V(-.14, -.22, .2), V(-.15, -.08, .28), V(-.15, -.06, -.28)]),
    new THREE.CatmullRomCurve3([V(-.15, -.06, -.28), V(-.16, .12, -.3), V(-.16, .3, -.28), V(-.12, .32, .28)]),
    new THREE.CatmullRomCurve3([V(-.15, -.07, .2), V(-.05, -.12, .2), V(0, -.13, .2)]),
  ];
  U.gasPath = new THREE.CatmullRomCurve3([V(.05, -.18, .15), V(.1, -.05, .05), V(.13, .15, -.1), V(.12, .36, -.18), V(.11, .45, -.22), ...hoseCurve.points.slice(1)]);
  U.leaks = { gCover: V(.2, .345, .3), sFront: V(.02, -.13, .37), sRear: V(.02, -.13, -.37), gPan: V(.22, -.215, .12) };
  return E;
}

// ---------- макро: фланцы и резиновая прокладка ----------
export function buildMacro() {
  const M = new THREE.Group(), U = M.userData;
  const top = new THREE.Mesh(new RoundedBoxGeometry(2.4, .45, 1.2, 4, .05), MAT.steel.clone()); top.position.y = .33; M.add(top); U.top = top;
  const bot = new THREE.Mesh(new RoundedBoxGeometry(2.4, .45, 1.2, 4, .05), MAT.steel.clone()); bot.position.y = -.33; M.add(bot);
  for (const m of [top.material, bot.material]) { m.color.set(0x7d838a); m.roughness = .36; }
  const gm = MAT.rubber(); const gasket = new THREE.Mesh(new RoundedBoxGeometry(2.3, .2, 1.05, 4, .07), gm); M.add(gasket); U.gasket = gasket; U.gmat = gm;
  for (const x of [-.9, .9]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(.12, .12, .1, 6), MAT.rimHub); b.position.set(x, .6, .2); M.add(b); }
  // трещины — текстура поверх прокладки
  const c = document.createElement('canvas'); c.width = 1024; c.height = 256; const x = c.getContext('2d'); x.strokeStyle = 'rgba(150,140,130,.75)'; x.lineCap = 'round';
  for (let k = 0; k < 70; k++) { let px = H(k) * 1024, py = H(k + 9) * 256; x.lineWidth = .6 + H(k + 3) * 1.2; x.beginPath(); x.moveTo(px, py); for (let j = 0; j < 6; j++) { px += (H(k * 7 + j) - .5) * 60; py += (H(k * 5 + j) - .3) * 40; x.lineTo(px, py); } x.stroke(); }
  const crack = new THREE.Mesh(new THREE.PlaneGeometry(2.28, .19), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, opacity: 0, depthWrite: false }));
  crack.position.z = .527; M.add(crack); U.crack = crack;
  const gap = new THREE.Mesh(new THREE.PlaneGeometry(2.3, .04), new THREE.MeshBasicMaterial({ color: 0xff2a2a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
  gap.position.set(0, .105, .53); M.add(gap); U.gap = gap;
  return M;
}

// ---------- сервис: подъёмник, стена с логотипом ----------
export function buildGarage(logoTex) {
  const G = new THREE.Group(), U = G.userData;
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(30, 10), new THREE.MeshStandardMaterial({ color: 0x15171a, roughness: .9 })); wall.position.set(0, 5, -5); G.add(wall);
  for (let k = 0; k < 7; k++) { const p = new THREE.Mesh(new THREE.BoxGeometry(.06, 10, .06), new THREE.MeshStandardMaterial({ color: 0x24272b, roughness: .6 })); p.position.set(-9 + k * 3, 5, -4.95); G.add(p); }
  const strip = new THREE.Mesh(new THREE.BoxGeometry(14, .04, .04), new THREE.MeshBasicMaterial({ color: 0xff3030 })); strip.position.set(0, 3.2, -4.94); G.add(strip);
  const ar = logoTex.image.width / logoTex.image.height;
  const logo = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 3.8 / ar), new THREE.MeshBasicMaterial({ map: logoTex, transparent: true })); logo.position.set(-6.4, 4.6, -4.93); G.add(logo); U.logo = logo;
  for (const x of [-1.45, 1.45]) {
    const post = new THREE.Mesh(new RoundedBoxGeometry(.28, 3.2, .34, 2, .03), new THREE.MeshPhysicalMaterial({ color: 0x2a2d31, metalness: .7, roughness: .4 })); post.position.set(x, 1.6, 0); G.add(post);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(.3, .08, .36), new THREE.MeshBasicMaterial({ color: 0xff3030 })); cap.position.set(x, 3.24, 0); G.add(cap);
    for (const z of [-.9, .9]) { const arm = new THREE.Mesh(new THREE.BoxGeometry(1.05, .07, .1), MAT.dark); arm.position.set(x * .62, 0, z); G.add(arm); (U.arms = U.arms || []).push(arm); }
  }
  return G;
}

// ---------- текстура мягкой частицы ----------
export function softTex() { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.4, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); }
