// Low-poly model kit: every model is built from coloured parts merged into one mesh.
const T = THREE, PI = Math.PI;
const flat = new T.MeshLambertMaterial({ vertexColors: true, flatShading: true });
const soft = new T.MeshLambertMaterial({ vertexColors: true });
const glowMat = new T.MeshBasicMaterial({ vertexColors: true });
const G = {
  box: new T.BoxGeometry(1, 1, 1), sph: new T.SphereGeometry(.5, 18, 12), ico: new T.IcosahedronGeometry(.5, 1), rock: new T.IcosahedronGeometry(.5, 0),
  cyl: new T.CylinderGeometry(.5, .5, 1, 14), tap: new T.CylinderGeometry(.32, .5, 1, 12), cone: new T.ConeGeometry(.5, 1, 9), cap: new T.CapsuleGeometry(.5, 1, 5, 14),
  ring: new T.TorusGeometry(.5, .07, 8, 28), half: new T.SphereGeometry(.5, 20, 10, 0, PI * 2, 0, PI * .52), hex: new T.CylinderGeometry(.5, .42, 1, 8),
};
const P = (g, color, x = 0, y = 0, z = 0, sx = 1, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0) => ({ g: typeof g === 'string' ? G[g] : g, color, m: new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), new T.Vector3(sx, sy, sz)) });
function merge(parts, mat = flat, shadow = true) {
  const geos = parts.map(p => { const g = (p.g.index ? p.g.toNonIndexed() : p.g.clone()).applyMatrix4(p.m); return [g, new T.Color(p.color)]; });
  const n = geos.reduce((s, [g]) => s + g.attributes.position.count, 0);
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), leafy = mat === flat && parts.some(p => p.g === G.ico), sw = leafy && new Float32Array(n);
  let o = 0, pi_ = 0;
  for (const [g, c] of geos) { if (leafy && parts[pi_++].g === G.ico) sw.fill(1, o / 3, o / 3 + g.attributes.position.count); pos.set(g.attributes.position.array, o); nor.set(g.attributes.normal.array, o); for (let i = 0; i < g.attributes.position.count; i++) col.set([c.r, c.g, c.b], o + i * 3); o += g.attributes.position.array.length; g.dispose(); }
  const b = new T.BufferGeometry();
  b.setAttribute('position', new T.BufferAttribute(pos, 3)); b.setAttribute('normal', new T.BufferAttribute(nor, 3)); b.setAttribute('color', new T.BufferAttribute(col, 3));
  if (leafy) b.setAttribute('sway', new T.BufferAttribute(sw, 1)); const m = new T.Mesh(b, mat); m.castShadow = m.receiveShadow = shadow; return m;
}
// merges by map square, so squares out of sight cost nothing to draw
function mergeChunks(parts, mat, shadow = true, size = 42) { const m = new Map(), g = new T.Group(); for (const p of parts) { const k = Math.floor(p.m.elements[12] / size) + ',' + Math.floor(p.m.elements[14] / size); m.has(k) ? m.get(k).push(p) : m.set(k, [p]); } for (const l of m.values()) g.add(merge(l, mat, shadow)); return g; }
const grp = (x = 0, y = 0, z = 0, ...kids) => { const g = new T.Group(); g.position.set(x, y, z); if (kids.length) g.add(...kids); return g; };

const LOOK = {
  skin: ['#ffe3d0', '#f8cfae', '#eab58b', '#d1935f', '#b0713f', '#8a5230', '#643a22', '#462818'],
  hairColour: ['#2a1d1a', '#5b3420', '#8a4f2a', '#c27a3a', '#e8bd6a', '#f6e3b0', '#b5402b', '#ff8fc0', '#a07be0', '#4bb8b0', '#eef0f6'],
  eyes: ['#5a3a22', '#7a8b3a', '#2f8f6a', '#3a86c8', '#7a5bd0', '#c98a1e'],
  outfit: ['#ff6fa8', '#ff9a5a', '#ffd24a', '#6cc06a', '#35b3ad', '#5a8ae0', '#9a6be0', '#fff4f8', '#d8395f'],
  wingColour: ['#ffa8d4', '#a8ecff', '#c9a8ff', '#b4f5b0', '#ffe48a', '#ffb890', '#ffffff'],
  hair: ['Long', 'Ponytail', 'Plaits', 'Bob', 'Bun', 'Curls', 'Short'],
  clothes: ['Tunic', 'Petal dress', 'Explorer'],
  wings: ['Butterfly', 'Dragonfly', 'Petal'],
  ears: ['Round', 'Pointed'],
  extra: ['None', 'Glasses', 'Freckles'],
};
const DEFAULT_LOOK = { skin: 1, hairColour: 3, eyes: 2, outfit: 0, wingColour: 1, hair: 0, clothes: 1, wings: 0, ears: 1, extra: 0, hat: 'flower' };
const SHOP = [
  { id: 'flower', name: 'Daisy crown', cost: 0, slot: 'hat' }, { id: 'acorn', name: 'Acorn cap', cost: 20, slot: 'hat' }, { id: 'toadstool', name: 'Toadstool hat', cost: 35, slot: 'hat' },
  { id: 'circlet', name: 'Dewdrop circlet', cost: 50, slot: 'hat' }, { id: 'bow', name: 'Great big bow', cost: 60, slot: 'hat' }, { id: 'crown', name: 'Crown of small stars', cost: 0, slot: 'hat' },
  { id: 'explorer', name: "Explorer's hat", cost: 0, slot: 'hat' }, { id: 'postcap', name: "Post fairy's cap", cost: 0, slot: 'hat' }, { id: 'lands', name: 'Crown of all the lands', cost: 0, slot: 'hat' }, { id: 'trailstar', name: 'Trail of stars', cost: 45, slot: 'trail' }, { id: 'trailheart', name: 'Trail of rainbow dust', cost: 70, slot: 'trail' }, { id: 'rainbow', name: 'Rainbow wings', cost: 120, slot: 'wing' },
];

const WEAR = {}, HOLD = {}, WINGID = { 1: 'rainbow', 2: 'goldwing', 3: 'nightwing' }; // filled in by shops.js
const TRAILS = { trailstar: ['#ffe066'], trailheart: ['#ff7fa8', '#ffb35a', '#ffe66a', '#8ff0a0', '#7fd8ff', '#b79aff'] };
const dotTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'), g = x.createRadialGradient(16, 16, 2, 16, 16, 16); g.addColorStop(0, '#fff'); g.addColorStop(.5, 'rgba(255,255,255,.8)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 32, 32); return new T.CanvasTexture(c); })();
function faceTex(eye, freckles, closed) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 192; const x = c.getContext('2d');
  for (const s of [-1, 1]) {
    const cx = 128 + s * 50;
    x.fillStyle = 'rgba(235,90,100,.28)'; x.beginPath(); x.ellipse(cx + s * 26, 122, 20, 12, 0, 0, 7); x.fill();
    if (closed) { x.strokeStyle = '#2a1a18'; x.lineWidth = 6; x.lineCap = 'round'; x.beginPath(); x.arc(cx, 82, 18, .2, PI - .2); x.stroke(); continue; }
    x.fillStyle = '#fff'; x.beginPath(); x.ellipse(cx, 86, 21, 27, 0, 0, 7); x.fill();
    x.fillStyle = eye; x.beginPath(); x.ellipse(cx - s * 2, 89, 16, 22, 0, 0, 7); x.fill();
    x.fillStyle = '#1b1216'; x.beginPath(); x.ellipse(cx - s * 2, 90, 8, 13, 0, 0, 7); x.fill();
    x.fillStyle = '#fff'; x.beginPath(); x.arc(cx + 5, 79, 6, 0, 7); x.fill();
    x.strokeStyle = '#2a1a18'; x.lineWidth = 6; x.lineCap = 'round'; x.beginPath(); x.arc(cx, 90, 27, PI * 1.17, PI * 1.83); x.stroke();
    x.lineWidth = 5; x.beginPath(); x.moveTo(cx - 17, 42 + s * 2); x.quadraticCurveTo(cx, 33, cx + 17, 42 - s * 2); x.stroke();
  }
  if (freckles) { x.fillStyle = 'rgba(130,70,40,.6)'; for (const [a, b] of [[88, 116], [98, 122], [108, 115], [148, 115], [158, 122], [168, 116]]) { x.beginPath(); x.arc(a, b, 2.8, 0, 7); x.fill(); } }
  x.strokeStyle = '#8a3a3c'; x.lineWidth = 5; x.beginPath(); x.arc(128, 126, 16, .35, PI - .35); x.stroke();
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
}
const faceGeo = new T.SphereGeometry(.505, 24, 16, PI / 2 - .85, 1.7, PI * .3, PI * .42);

// Person or animal villager. Faces +z, about 2.2 tall, feet at 0.
function makeHero(look, o = {}) {
  const c = k => LOOK[k][look[k]] || LOOK[k][0], skin = o.fur || c('skin'), out = o.outfit || c('outfit'), hc = c('hairColour');
  const dark = '#' + new T.Color(out).multiplyScalar(.55).getHexString(), boot = '#4a3024', clothes = o.clothes ?? look.clothes;
  const body = [P('cap', out, 0, 1.0, 0, .56, .34, .42)], leg = clothes === 2 ? '#6b5138' : clothes === 1 ? '#f3e6dc' : dark;
  if (clothes === 0) body.push(P('tap', out, 0, .74, 0, .8, .36, .62), P('cyl', '#6b4426', 0, .92, 0, .6, .09, .47), P('box', '#f0c65a', 0, .92, .24, .12, .11, .04));
  if (clothes === 1) { const pale = '#' + new T.Color(out).lerp(new T.Color('#ffffff'), .35).getHexString(); body.push(P('tap', out, 0, .72, 0, .94, .46, .8), P('cyl', '#fff3e0', 0, .93, 0, .55, .07, .42)); for (let i = 0; i < 9; i++) { const t = i / 9 * PI * 2; body.push(P('sph', i % 2 ? out : pale, Math.sin(t) * .36, .56, Math.cos(t) * .32, .36, .5, .16, -.42 * Math.cos(t) * 0 - .4, t, 0)); } }
  if (clothes === 2) body.push(P('cyl', '#6b5138', 0, .72, 0, .56, .2, .44), P('cyl', '#3f2a1c', 0, .84, 0, .59, .08, .46), P('box', '#6b4426', 0, 1.06, 0, .1, .72, .5, 0, 0, .7), P('box', '#8a5a33', -.3, .72, .1, .16, .24, .28));
  body.push(P('sph', '#fff3e0', 0, 1.3, .02, .42, .14, .36));
  const root = grp(), b = grp(0, 0, 0, merge(body, soft));
  const mkLeg = s => { const g = grp(s * .15, .6, 0, merge([P('cap', leg, 0, -.24, 0, .22, .2, .22), P('sph', boot, 0, -.5, .05, .27, .22, .4), P('cyl', boot, 0, -.38, 0, .25, .2, .25)], soft)); root.add(g); return g; };
  const mkArm = s => { const g = grp(s * .32, 1.24, 0, merge([P('cap', out, s * .05, -.16, 0, .19, .18, .19, 0, 0, s * .18), P('sph', skin, s * .1, -.42, 0, .19)], soft)); b.add(g); return g; };
  const legs = [mkLeg(-1), mkLeg(1)], arms = [mkArm(-1), mkArm(1)]; let hold = null; if (!o.animal && Object.hasOwn(HOLD, look.hold || '')) { hold = grp(-.1, -.44, .06, merge(HOLD[look.hold](), soft)); arms[0].add(hold); }
  const h = [P('sph', skin, 0, 0, 0, 1, .96, .95)], head = grp(0, 1.74, 0);
  if (o.animal) {
    const f2 = o.fur2 || '#f6ead8', A = o.animal;
    h.push(P('sph', f2, 0, -.16, .38, .46, .34, .44), P('sph', '#2a1a1c', 0, -.07, .6, .13, .1, .1)); if (A === 'owl') h.pop();
    if (A === 'badger') h.push(P('sph', '#2c2a30', -.24, .06, .1, .3, .82, .8), P('sph', '#2c2a30', .24, .06, .1, .3, .82, .8), P('sph', '#2c2a30', -.34, .42, 0, .22), P('sph', '#2c2a30', .34, .42, 0, .22));
    if (A === 'hedgehog') for (let i = 0; i < 46; i++) { const y = 1 - i / 46 * 1.5, r = Math.sqrt(Math.max(0, 1 - y * y)), t = i * 2.4, z = Math.sin(t) * r; if (z > .35 && y < .75) continue; h.push(P('cone', i % 2 ? '#6b4a34' : '#8d6a4c', Math.cos(t) * r * .5, y * .5, z * .5 - .04, .17, .46, .17, z * 1.4, 0, -Math.cos(t) * r * 1.4)); }
    if (A === 'mouse') for (const s of [-1, 1]) h.push(P('sph', skin, s * .42, .46, -.05, .52, .52, .16), P('sph', '#ffb9c6', s * .42, .46, .03, .36, .36, .08));
    if (A === 'rabbit') for (const s of [-1, 1]) h.push(P('cap', skin, s * .2, .86, -.05, .2, .5, .14, 0, 0, -s * .14), P('cap', '#ffb9c6', s * .2, .86, .02, .1, .4, .06, 0, 0, -s * .14));
    if (A === 'owl') { h.push(P('cone', '#f2a742', 0, -.06, .6, .2, .34, .16, PI / 2 + .5)); for (const s of [-1, 1]) h.push(P('sph', '#fff3dc', s * .21, .1, .36, .46, .46, .2), P('cone', skin, s * .32, .52, 0, .24, .4, .2, 0, 0, -s * .4)); }
    if (A === 'otter') h.push(P('sph', skin, -.42, .3, 0, .18), P('sph', skin, .42, .3, 0, .18));
    if (A === 'fox') h.push(P('cone', skin, -.27, .56, 0, .3, .46, .18, 0, 0, .2), P('cone', skin, .27, .56, 0, .3, .46, .18, 0, 0, -.2), P('cone', '#2c2028', -.29, .7, 0, .15, .22, .12, 0, 0, .2), P('cone', '#2c2028', .29, .7, 0, .15, .22, .12, 0, 0, -.2));
    for (const s of [-1, 1]) h.push(P('sph', '#fff', s * .19, .1, .42, .17, .2, .1), P('sph', '#1b1216', s * .19, .1, .47, .1, .13, .06));
  } else {
    h.push(P('sph', skin, 0, -.08, .48, .08));
    if (look.ears === 0 || o.giant) h.push(P('sph', skin, -.5, -.04, 0, .1, .2, .16), P('sph', skin, .5, -.04, 0, .1, .2, .16));
    if (look.ears === 1) h.push(P('cone', skin, -.6, .05, -.04, .2, .44, .1, 0, 0, 1.05), P('cone', skin, .6, .05, -.04, .2, .44, .1, 0, 0, -1.05));
    // hair
    h.push(P('half', hc, 0, .02, -.03, 1.13, 1.12, 1.12, -.5), P('sph', hc, -.27, .29, .33, .5, .2, .26, .75, -.35, .5), P('sph', hc, .2, .33, .34, .58, .2, .26, .75, .3, -.38), P('sph', hc, -.45, .1, .2, .17, .5, .3), P('sph', hc, .45, .1, .2, .17, .5, .3));
    const S = LOOK.hair[look.hair];
    if (S === 'Long') { const lo = '#' + new T.Color(hc).multiplyScalar(.82).getHexString(); for (let i = 0; i < 7; i++) { const t = (i - 3) / 3 * 1.25; h.push(P('cap', i % 2 ? lo : hc, Math.sin(t) * .47, -.42 - (i % 2) * .1, -Math.cos(t) * .42 - .04, .27, .5, .24, .1, 0, Math.sin(t) * .16), P('sph', i % 2 ? lo : hc, Math.sin(t) * .56, -.88 - (i % 2) * .12, -Math.cos(t) * .44 - .04, .26, .24, .22)); } } if (S === 'Long') h.push(P('cap', hc, 0, -.34, -.32, .94, .52, .4), P('cap', hc, -.46, -.26, -.02, .2, .36, .3), P('cap', hc, .46, -.26, -.02, .2, .36, .3));
    if (S === 'Ponytail') h.push(P('sph', out, 0, .3, -.52, .22), P('cap', hc, 0, -.02, -.68, .32, .4, .3, .25), P('cone', hc, 0, -.44, -.72, .26, .36, .24, PI + .1));
    if (S === 'Plaits') for (const s of [-1, 1]) { for (let i = 0; i < 4; i++) h.push(P('sph', hc, s * (.46 + i * .015), -.16 - i * .17, .1, .24 - i * .02, .22, .24)); h.push(P('sph', out, s * .52, -.8, .1, .17, .1, .17), P('cone', hc, s * .52, -.92, .1, .16, .2, .16, PI)); }
    if (S === 'Bob') h.push(P('sph', hc, 0, -.12, -.14, 1.18, .82, 1), P('sph', hc, -.47, -.16, .1, .24, .56, .4), P('sph', hc, .47, -.16, .1, .24, .56, .4));
    if (S === 'Bun') h.push(P('sph', hc, 0, .62, -.2, .46, .4, .46), P('ring', out, 0, .5, -.17, .46, .46, .7, PI / 2 - .3));
    if (S === 'Curls') for (let i = 0; i < 26; i++) { const a = i * 2.4, y = .52 - i * .037, r = Math.sqrt(Math.max(0, .34 - y * y * .9)) + .06, z = Math.sin(a) * r - .1; if (z > .28 && y < .3) continue; h.push(P('sph', hc, Math.cos(a) * r, y, z, .32)); }
    if (S === 'Short') h.push(P('sph', hc, 0, .06, -.2, 1.06, .9, .82), P('cone', hc, .12, .58, .1, .2, .26, .2, .3, 0, -.5));
    if (look.extra === 1) h.push(P('ring', '#3a2a2a', -.2, .01, .5, .34, .34, .3), P('ring', '#3a2a2a', .2, .01, .5, .34, .34, .3));
  }
  if (o.specs) h.push(P('ring', '#e0b04a', -.2, .1, .5, .3, .3, .3), P('ring', '#e0b04a', .2, .1, .5, .3, .3, .3));
  const hat = o.hat ?? look.hat;
  if (hat === 'flower') for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2; h.push(P('sph', ['#ff8fa8', '#fff2c8', '#c79bff'][i % 3], Math.cos(a) * .5, .34 - Math.sin(a) * .08, Math.sin(a) * .5, .2, .16, .2)); }
  if (hat === 'circlet') h.push(P('ring', '#e9eef7', 0, .26, 0, 1.06, 1.06, .7, PI / 2 - .12), P('rock', '#9fe6ff', 0, .3, .54, .17, .22, .1));
  if (hat === 'acorn') h.push(P('half', '#8a5a33', 0, .22, -.02, 1.24, 1, 1.2), P('ring', '#6b4426', 0, .26, -.02, 1.2, 1.18, 2, PI / 2), P('cyl', '#6b4426', 0, .8, 0, .1, .3, .1, 0, 0, .3));
  if (hat === 'toadstool') { h.push(P('half', '#e8405a', 0, .3, -.02, 1.7, 1.1, 1.65), P('cyl', '#fff3e0', 0, .3, -.02, 1.5, .06, 1.45)); for (const [q, w, e] of [[0, .86, .1], [.5, .62, .3], [-.5, .6, .35], [.1, .62, -.55], [-.55, .58, -.3], [.02, .58, .66]]) h.push(P('sph', '#fff', q, w, e, .24, .16, .24)); }
  if (hat === 'explorer') h.push(P('cyl', '#d8b46a', 0, .3, -.02, 1.9, .07, 1.85), P('half', '#e4c480', 0, .28, -.02, 1.14, 1.05, 1.12), P('cyl', '#3f8a5a', 0, .37, -.02, 1.15, .12, 1.13), P('sph', '#ffc930', 0, .42, .56, .2, .26, .12));
  if (hat === 'postcap') h.push(P('cyl', '#3f5fa0', 0, .52, -.04, 1.16, .36, 1.12), P('cyl', '#3f5fa0', 0, .72, -.04, 1.3, .1, 1.26), P('cyl', '#ffd25a', 0, .38, -.04, 1.18, .09, 1.14), P('sph', '#26304a', 0, .34, .5, .8, .1, .5), P('box', '#fff6e8', 0, .56, .54, .32, .22, .05), P('cone', '#e8405a', 0, .54, .57, .2, .12, .03, PI));
  if (hat === 'lands') { h.push(P('ring', '#ffd25a', 0, .34, 0, 1.08, 1.06, 2, PI / 2)); for (let i = 0; i < 10; i++) { const a = i / 10 * PI * 2; h.push(P('cone', '#ffd25a', Math.cos(a) * .5, .56, Math.sin(a) * .5, .2, .5, .2), P('sph', ['#ff6f7f', '#ffa64a', '#ffe55a', '#7fdc7a', '#5fb8f0', '#c98af0'][i % 6], Math.cos(a) * .52, .84, Math.sin(a) * .52, .19)); } }
  if (hat === 'santa') h.push(P('ring', '#fff', 0, .3, -.02, 1.12, 1.12, 3, PI / 2), P('half', '#e0344a', 0, .3, -.02, 1.14, 1.1, 1.12), P('cone', '#e0344a', .28, .86, -.06, .62, .8, .62, 0, 0, -.8), P('sph', '#fff', .66, .98, -.06, .3));
  if (hat === 'bunny') for (const s of [-1, 1]) h.push(P('cap', '#fffafc', s * .24, .92, -.02, .24, .62, .16, 0, 0, -s * .16), P('cap', '#ffb3c8', s * .24, .92, .06, .12, .5, .06, 0, 0, -s * .16), P('ring', '#ff9ccb', 0, .24, 0, 1.08, 1.06, .7, PI / 2 - .1));
  if (hat === 'witch') h.push(P('cyl', '#4a2f78', 0, .32, -.02, 1.9, .07, 1.86), P('cone', '#4a2f78', 0, .86, -.04, 1.06, 1.15, 1.04, -.08), P('cyl', '#ff9a3a', 0, .42, -.02, 1.02, .15, 1), P('box', '#ffe066', 0, .43, .5, .22, .2, .05), P('cone', '#4a2f78', .12, 1.46, -.12, .34, .5, .32, 0, 0, -.9));
  if (hat === 'sleuth') h.push(P('half', '#b08a5a', 0, .28, -.02, 1.18, 1, 1.14), P('sph', '#8a6844', 0, .3, .52, .84, .1, .5, .12), P('sph', '#8a6844', 0, .3, -.54, .84, .1, .5, -.12), P('sph', '#8a6844', 0, .8, -.02, .2, .16, .2), P('cap', '#d8b888', 0, .56, .05, .1, .8, .06, 0, 0, PI / 2), ...[-1, 1].map(s => P('sph', '#8a6844', s * .54, .34, -.02, .14, .42, .42)));
  if (Object.hasOwn(WEAR, hat)) h.push(...WEAR[hat]());
  if (hat === 'bow') h.push(P('sph', '#ff5f9a', -.3, .66, 0, .56, .42, .2, 0, 0, -.4), P('sph', '#ff5f9a', .3, .66, 0, .56, .42, .2, 0, 0, .4), P('sph', '#d8395f', 0, .6, .04, .2));
  if (hat === 'crown') for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2; h.push(P('cone', '#ffe27a', Math.cos(a) * .46, .5, Math.sin(a) * .46, .16, .36, .16), P('rock', i % 2 ? '#fff' : '#9fe6ff', Math.cos(a) * .47, .72, Math.sin(a) * .47, .13), P('sph', '#f0c65a', Math.cos(a) * .47, .33, Math.sin(a) * .47, .36, .12, .36)); }
  head.add(merge(h, soft));
  if (!o.animal) {
    const mk = cl => new T.MeshLambertMaterial({ map: faceTex(c('eyes'), look.extra === 2, cl), transparent: true, polygonOffset: true, polygonOffsetFactor: -2 });
    const face = new T.Mesh(faceGeo, mk(false)); face.scale.set(1, .96, .95); head.add(face); root.userData.face = [face, face.material, mk(true)];
  }
  b.add(head); root.add(b);
  const cape = null, wings = o.noWings ? null : makeWings(LOOK.wings[look.wings || 0], o.wingColour || c('wingColour'), look.rainbow); if (wings) b.add(wings);
  Object.assign(root.userData, { b, legs, arms, hold, head, cape, wings, t: Math.random() * 9 });
  return root;
}
function animHero(g, dt, speed, air, cast, o = {}) {
  if (g.userData.crit) return animCritter(g, dt, speed > .5);
  const u = g.userData; u.t += dt * (speed > .3 ? 4 + speed * 1.05 : 1.6); const s = Math.sin(u.t), k = Math.min(1, speed / 6);
  const L = (o, v) => o.rotation.x += (v - o.rotation.x) * Math.min(1, dt * 16);
  L(u.legs[0], air ? .5 : s * k * .95); L(u.legs[1], air ? -.4 : -s * k * .95);
  L(u.arms[0], u.hold ? -.75 - s * k * .2 : cast ? -2.6 : air ? -2.2 : -s * k * .9); if (u.hold) u.hold.rotation.x = -u.arms[0].rotation.x; L(u.arms[1], cast ? -2.6 : air ? -2.2 : s * k * .9);
  u.b.position.y = speed > .3 ? Math.abs(s) * .07 * k : Math.sin(u.t) * .018; u.b.rotation.x = k * .1;
  if (u.wings) { const w = u.wings.userData; w.t += dt * (o.flap ? 26 : air ? 9 : 3.2 + k * 5); const f = Math.sin(w.t) * (o.flap ? .75 : air ? .35 : .22) + (air ? .1 : .32); w.sides[0].rotation.y = f; w.sides[1].rotation.y = -f; }
  if (u.cape) L(u.cape, .1 + k * .75 + (air ? .5 : 0) + Math.sin(u.t * .8) * .05);
  if (u.face) { u.bl = (u.bl || 2) - dt; u.face[0].material = u.face[u.bl < .12 ? 2 : 1]; if (u.bl < 0) u.bl = 2 + Math.random() * 3; }
}

// Fairy wings: two flat, see-through shapes a side, paler at the root. They flap by turning each side.
const wingShape = { // outlines for the right-hand side, root at 0,0
  Butterfly: [[[0, 0], [.2, .9], [1.15, 1.35], [1.5, .8], [1.55, .2], [.7, -.05], [0, 0]], [[0, 0], [.7, -.05], [1.25, -.4], [.95, -.95], [.6, -1.2], [.15, -.6], [0, 0]]],
  Dragonfly: [[[0, 0], [.5, .55], [1.5, 1.2], [1.75, .95], [1.7, .65], [.6, .1], [0, 0]], [[0, 0], [.6, .1], [1.6, .2], [1.65, -.1], [1.45, -.35], [.5, -.2], [0, 0]]],
  Petal: [[[0, 0], [-.05, .8], [.5, 1.5], [.95, 1.15], [1.3, .7], [.7, .1], [0, 0]], [[0, 0], [.7, .1], [1.2, -.2], [1.05, -.6], [.7, -.95], [.1, -.5], [0, 0]]],
};
function makeWings(kind, col, rainbow) {
  const g = grp(0, 1.16, -.26), sides = [], hues = { 2: ['#fffbe0', '#ffe98a', '#ffd24a', '#ffc030', '#ffe27a', '#ffb020'], 3: ['#ffffff', '#a89af8', '#6a5ae0', '#4438a8', '#5a4ac8', '#2f2a80'] }[rainbow] || ['#ff7fa8', '#ffb35a', '#ffe66a', '#8ff0a0', '#7fd8ff', '#b79aff'];
  for (const s of [1, -1]) { const side = grp(); wingShape[kind].forEach((q, n) => { for (const [k, op, z] of [[1, .62, 0], [.66, .55, -.02]]) {
    const h = new T.Shape(); h.moveTo(0, 0); h.bezierCurveTo(q[1][0] * s, q[1][1], q[2][0] * s, q[2][1], q[3][0] * s, q[3][1]); h.bezierCurveTo(q[4][0] * s, q[4][1], q[5][0] * s, q[5][1], 0, 0);
    const ge = new T.ShapeGeometry(h, 18), p = ge.attributes.position, c = new Float32Array(p.count * 3), base = new T.Color(col), w = new T.Color('#ffffff'), t = new T.Color();
    for (let i = 0; i < p.count; i++) { const d = Math.min(1, Math.hypot(p.getX(i), p.getY(i)) / 1.4); rainbow ? t.set(hues[Math.min(5, Math.floor(d * 5 + n))]) : t.lerpColors(w, base, k === 1 ? .35 + d * .65 : d * .5); c.set([t.r, t.g, t.b], i * 3); }
    ge.setAttribute('color', new T.BufferAttribute(c, 3)); const m = new T.Mesh(ge, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: op, side: T.DoubleSide, depthWrite: false })); m.scale.setScalar(k * 1.08); m.position.z = z; side.add(m); } }); g.add(side); sides.push(side); }
  g.userData = { sides, t: Math.random() * 9 }; return g;
}

// A Muddle is a ball of tangled wool with a cross face. Bosses are bigger and wear something from their land.
const MUD = { wood: ['#7a5bb8', '#ff8fb8', '#ffd25a', '#5fc0b0'], sugar: ['#c0517c', '#ffd0e4', '#8a4a2a', '#ffe48a'], snow: ['#4a86c0', '#d8f2ff', '#9fb4ff', '#ffffff'], isles: ['#e0853a', '#ffe08a', '#6cc0e0', '#ff8fa8'], moon: ['#4b3f96', '#8ff0e0', '#ff9ad8', '#b8a8ff'] };
function makeMuddle(kind = 'wood', big) {
  const c = MUD[kind], g = grp(), b = [P('sph', c[0], 0, 1.25, 0, 1.9, 1.8, 1.8)], eyes = [];
  for (let i = 0; i < 15; i++) b.push(P(new T.TorusGeometry(.93, .085, 7, 26), c[1 + i % 3], 0, 1.25, 0, 1, .96, .97, i * 1.13, i * .77, i * 1.9));
  for (const s of [-1, 1]) { b.push(P('sph', c[0], s * .45, .2, .15, .55, .4, .75), P('cap', c[1], s * 1.05, 1.15, .2, .22, .4, .22, 0, 0, s * .9), P('box', '#33203a', s * .34, 1.98, .88, .5, .1, .12, 0, 0, s * .4)); eyes.push(P('sph', '#fff', s * .32, 1.5, .84, .5, .56, .26), P('sph', '#241528', s * .27, 1.47, .96, .22, .28, .1), P('sph', '#fff', s * .27 + .05, 1.55, 1.01, .08)); }
  b.push(P(new T.TorusGeometry(.2, .05, 6, 14, PI), '#33203a', 0, .98, .93), P('cap', c[2], .2, 2.3, 0, .1, .5, .1, .3, 0, -.7), P('cap', c[3], -.25, 2.25, 0, .1, .4, .1, -.2, 0, .8));
  if (big && kind === 'sugar') b.push(P('cone', '#ffe9c4', 0, 2.5, 0, 1.1, 1.5, 1.1), P('sph', '#e0344a', 0, 3.25, 0, .36));
  if (big && kind === 'snow') for (let i = 0; i < 7; i++) b.push(P('cone', '#d8f6ff', Math.sin(i * .9) * .55, 2.35, Math.cos(i * .9) * .55, .3, .9, .3, Math.cos(i * .9) * .4, 0, -Math.sin(i * .9) * .4));
  if (big && kind === 'isles') for (const s of [-1, 1]) b.push(P('sph', '#fff', s * 1.15, 1.9, -.4, 1, .5, .6), P('sph', '#fff', s * 1.6, 2.1, -.5, .8, .4, .5));
  g.add(merge(b, soft), merge(eyes, glowMat, false)); if (big) g.scale.setScalar(1.75); g.userData = { t: Math.random() * 9 }; return g;
}
function animMuddle(g, dt) { const u = g.userData; u.t += dt; const s = Math.abs(Math.sin(u.t * 2.6)); g.children.forEach(c => { c.position.y = s * .16; c.rotation.z = Math.sin(u.t * 1.3) * .08; }); }

function sprite(text, o = {}) {
  const c = document.createElement('canvas'), x = c.getContext('2d'), f = `700 ${o.px || 44}px Andika, sans-serif`; x.font = f;
  c.width = x.measureText(text).width + 48; c.height = (o.px || 44) + 32; x.font = f; x.textAlign = 'center'; x.textBaseline = 'middle';
  if (o.bg) { x.fillStyle = o.bg; x.beginPath(); x.roundRect(0, 0, c.width, c.height, 22); x.fill(); } else { x.shadowColor = '#2d0d2b'; x.shadowBlur = 9; x.lineWidth = 7; x.strokeStyle = '#4a1747'; x.strokeText(text, c.width / 2, c.height / 2); }
  x.fillStyle = o.col || '#fff'; x.fillText(text, c.width / 2, c.height / 2 + 2);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; const s = new T.Sprite(new T.SpriteMaterial({ map: t, transparent: true, depthWrite: false, fog: false })); const k = (o.h || .62) / c.height; s.scale.set(c.width * k, c.height * k, 1); return s;
}
function decal(text, w, col) { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.fillStyle = col; x.font = '800 66px Andika, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, 64, 68); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; const m = new T.Mesh(new T.PlaneGeometry(w, w), new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false })); m.rotation.x = -PI / 2; return m; }

// scenery parts, returned as arrays so many can merge together
const at = (parts, x, y, z, s = 1, ry = 0) => { const m = new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(0, ry, 0)), new T.Vector3(s, s, s)); return parts.map(p => ({ ...p, m: m.clone().multiply(p.m) })); };
const beam = (color, A, B, w0, w1 = w0 * .6) => { const a = new T.Vector3(...A), b = new T.Vector3(...B), d = b.clone().sub(a), l = d.length(); return { g: new T.CylinderGeometry(w1, w0, 1, 9), color, m: new T.Matrix4().compose(a.add(b).multiplyScalar(.5), new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()), new T.Vector3(1, l, 1)) }; };
const PROPS = {
  lolly: (a, b) => [P('cyl', '#fff6f0', 0, 1.6, 0, .2, 3.4, .2), P('cyl', a, 0, 3.9, 0, 2.5, .5, 2.5, PI / 2), P('ring', b, 0, 3.9, .24, 2, 2, 1.6), P('ring', b, 0, 3.9, .24, 1.1, 1.1, 1.8), P('ring', b, 0, 3.9, -.24, 2, 2, 1.6), P('sph', b, 0, 3.9, 0, .5, .5, .62)],
  cane: (a = '#e8405a') => [...[0, 1, 2, 3, 4, 5].map(i => P('cyl', i % 2 ? a : '#fff', 0, .3 + i * .55, 0, .42, .56, .42)), ...[0, 1, 2, 3, 4].map(i => { const t = i / 4 * PI; return P('sph', i % 2 ? '#fff' : a, .6 - Math.cos(t) * .6, 3.4 + Math.sin(t) * .6, 0, .5); })],
  cupcake: (a, b) => [P(new T.CylinderGeometry(1.5, 1.1, 1.5, 14), b, 0, .75, 0), P('sph', a, 0, 1.8, 0, 3.3, 1.6, 3.3), P('sph', a, 0, 2.6, 0, 2.3, 1.3, 2.3), P('sph', a, 0, 3.2, 0, 1.2, 1, 1.2), P('sph', '#e0344a', 0, 3.85, 0, .55), ...[0, 1, 2, 3, 4, 5, 6].map(i => P('box', ['#ffe066', '#7fe0d0', '#fff'][i % 3], Math.cos(i * 1.7) * 1.1, 2.62 - i % 2 * .5, Math.sin(i * 1.7) * 1.1, .1, .34, .1, i, i * 2, i))],
  bell: a => [P('cap', '#5f9a68', 0, 1.2, 0, .12, 2, .12), P('cap', '#5f9a68', .3, 2.4, 0, .1, .5, .1, 0, 0, -1), P(new T.CylinderGeometry(.18, .62, .9, 9, 1, true), a, .62, 2.1, 0), P('half', a, .62, 2.5, 0, .4, .3, .4)],
  bigflower: (a, b = '#ffe08a') => [P('cap', '#4f9a68', 0, 1.1, 0, .16, 1.8, .16), P('sph', '#5fae70', .4, .7, 0, .9, .1, .4, 0, 0, .5), P('sph', '#5fae70', -.4, .9, .1, .9, .1, .4, 0, 0, -.5), ...[0, 1, 2, 3, 4, 5, 6].map(i => { const t = i / 7 * PI * 2; return P('sph', a, Math.cos(t) * .62, 2.3, Math.sin(t) * .62, .84, .2, .5, 0, -t, .3); }), P('sph', b, 0, 2.36, 0, .62, .4, .62)],
  house: (cap, stem = '#fbeedb', door = '#8a4f9a') => [P('tap', stem, 0, 1.6, 0, 4, 3.4, 4), P('half', cap, 0, 2.9, 0, 6.6, 4.8, 6.6), P('cyl', '#f4d9c0', 0, 2.85, 0, 5.4, .12, 5.4), P('box', door, 0, .95, 1.78, 1.1, 1.8, .2, -.08), P('cyl', door, 0, 1.85, 1.7, 1.1, .2, 1.1, PI / 2 - .08), P('sph', '#ffd25a', .34, .95, 1.94, .14), ...[[2, 4.3, 1.4], [-1.7, 4.6, 1.4], [.2, 5.1, .7], [-2.4, 3.9, -.8], [1.4, 4.9, -1.2], [.3, 4, 2.7]].map(([x, y, z]) => P('sph', '#fff6ea', x, y, z, 1, .6, 1)), P('cyl', '#a8604a', 1.4, 5, -.9, .5, 1.6, .5)],
  oak: (a, b) => [P('tap', '#7a4e34', 0, 1.1, 0, .7, 2.4, .7), P('ico', a, 0, 3.2, 0, 3, 2.5, 3), P('ico', b, .9, 2.8, .5, 1.9, 1.6, 1.9), P('ico', b, -.8, 3.7, -.3, 1.9, 1.7, 1.9)],
  pine: (a, b) => [P('tap', '#6b4a3a', 0, .6, 0, .5, 1.3, .5), P('cone', a, 0, 1.9, 0, 2.6, 2.1, 2.6), P('cone', b, 0, 2.9, 0, 2.1, 1.9, 2.1), P('cone', a, 0, 3.9, 0, 1.4, 1.7, 1.4)],
  spire: (a, b) => [P('tap', '#3d3358', 0, 2.2, 0, .7, 4.6, .7), P('ico', a, 0, 5, 0, 3, 3.4, 3), P('ico', b, .7, 4.2, .6, 2, 1.8, 2), P('ico', a, -.6, 6.2, 0, 1.8, 2, 1.8)],
  shroom: (a, s = '#f6e8d2') => [P('tap', s, 0, .5, 0, .42, 1.1, .42), P('half', a, 0, .85, 0, 1.6, 1.3, 1.6), P('ico', '#fff6e4', .35, 1.38, .3, .24, .1, .24), P('ico', '#fff6e4', -.4, 1.32, .1, .3, .12, .3), P('ico', '#fff6e4', .02, 1.33, -.45, .24, .1, .24)],
  rock: a => [P('rock', a, 0, .3, 0, 1.5, 1.1, 1.2, .3, .5), P('rock', a, .7, .15, .3, .7, .6, .7)],
  lamp: () => [P('tap', '#4a3a3a', 0, 1.1, 0, .16, 2.3, .16), P('box', '#4a3a3a', .25, 2.2, 0, .6, .08, .08), P('cone', '#4a3a3a', .5, 2.12, 0, .4, .2, .4)],
  flower: a => [P('cyl', '#4f8a4a', 0, .16, 0, .04, .34, .04), P('ico', a, 0, .36, 0, .22, .13, .22), P('rock', '#ffe08a', 0, .42, 0, .09)],
  crystal: a => [P('hex', a, 0, .9, 0, .55, 2, .55, .1), P('hex', a, .45, .5, .1, .4, 1.2, .4, .1, 0, -.4), P('hex', a, -.4, .4, .2, .34, 1, .34, .2, 0, .5)],
  island: (r, a, b, deep) => [P('cyl', a, 0, -.3, 0, r * 2, .6, r * 2), P(new T.CylinderGeometry(1, .55, 1, 9), b, 0, -.6 - deep * .2, 0, r * .98, deep * .4, r * .98), P(new T.CylinderGeometry(.55, .08, 1, 9), b, 0, -.6 - deep * .7, 0, r * .95, deep * .6, r * .95, 0, .3)],
};
function makeDoor(col, glow) { const g = grp(0, 0, 0, merge([P('box', '#5b3a28', -1.05, 1.5, 0, .35, 3, .5), P('box', '#5b3a28', 1.05, 1.5, 0, .35, 3, .5), P(new T.TorusGeometry(1.05, .2, 8, 18, PI), '#6e4830', 0, 3, 0), P('sph', '#f0c65a', 0, 4.15, .05, .32)])); const sh = new T.Shape(); sh.moveTo(-.95, 0); sh.lineTo(-.95, 3); sh.absarc(0, 3, .95, PI, 0, true); sh.lineTo(.95, 0); const p = new T.Mesh(new T.ShapeGeometry(sh, 16), new T.MeshBasicMaterial({ color: glow })); p.position.z = -.02; p.material.side = T.DoubleSide; g.add(p); const leaf = merge([P('box', col, 0, 1.5, .08, 1.9, 3, .14), P('cyl', col, 0, 3, .08, 1.9, .14, 1.9, PI / 2), P('sph', '#f0c65a', .65, 1.6, .22, .2), P('box', '#3a2a22', 0, .8, .17, 1.7, .12, .03), P('box', '#3a2a22', 0, 2.5, .17, 1.7, .12, .03)]); g.add(leaf); g.userData = { leaf }; return g; }
