'use strict';

const $ = id => document.getElementById(id);
const PI = Math.PI;
const clamp = (n, low, high) => Math.max(low, Math.min(high, n));
const damp = (from, to, rate, dt) => from + (to - from) * (1 - Math.exp(-rate * dt));
const lerpAngle = (from, to, t) => {
  const delta = Math.atan2(Math.sin(to - from), Math.cos(to - from));
  return from + delta * t;
};

const scene = new THREE.Scene();
const sky = '#b0e8d4';
scene.background = new THREE.Color(sky);
scene.fog = new THREE.Fog(sky, 57, 165);
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ antialias: true });
} catch {
  $('description').textContent = 'הדפדפן לא הצליח להפעיל תלת־ממד. אפשר לחזור לבחירת המשחקים.';
  $('play').hidden = true;
  throw new Error('WebGL unavailable');
}
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, matchMedia('(pointer:coarse)').matches ? 1.25 : 1.6));
$('world').appendChild(renderer.domElement);
const camera = new THREE.PerspectiveCamera(57, 1, 0.1, 290);
const look = new THREE.Vector3(0, 2, 10);
function resize() {
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
resize();
scene.add(new THREE.HemisphereLight(0xfff8dc, 0x67a39e, 0.84));
const sun = new THREE.DirectionalLight(0xffe7b7, 0.77);
sun.position.set(-45, 85, 30);
scene.add(sun);

const G = {
  box: new THREE.BoxGeometry(1, 1, 1),
  ball: new THREE.SphereGeometry(0.5, 14, 10),
  tube: new THREE.CylinderGeometry(0.5, 0.5, 1, 16),
  rock: new THREE.DodecahedronGeometry(0.5, 0),
  crystal: new THREE.OctahedronGeometry(0.65),
  hoop: new THREE.TorusGeometry(1, 0.105, 7, 30),
};
const materials = new Map();
function paint(color, glow) {
  const key = color + (glow || '');
  if (!materials.has(key)) materials.set(key, new THREE.MeshPhongMaterial({
    color, emissive: glow || 0x000000, shininess: 31, flatShading: false,
  }));
  return materials.get(key);
}
function part(parent, geo, color, x, y, z, sx = 1, sy = 1, sz = 1, glow) {
  const mesh = new THREE.Mesh(geo, paint(color, glow));
  mesh.position.set(x, y, z);
  mesh.scale.set(sx, sy, sz);
  parent.add(mesh);
  return mesh;
}
const floor = [], gems = [], pads = [], turbines = [], flags = [];
const crystalReach = 4.5, crystalHeight = 2.05;
const crystalHalo = new THREE.TorusGeometry(0.94, 0.064, 5, 24);
const gates = [
  { x: 0, z: -21, color: '#ffcb5e' },
  { x: 7, z: -79, color: '#ff8f76' },
  { x: -4, z: -151, color: '#c6a7fe' },
];
const finish = { x: 0, z: -220, color: '#fff2a4' };

function platform(x, z, w, d, top, color, depth = 5) {
  floor.push({ x, z, w, d, y: top });
  part(scene, G.box, '#aa705e', x, top - depth / 2 - 0.58, z, w - 0.4, depth, d - 0.4);
  part(scene, G.box, '#e6ad82', x, top - 0.66, z, w, 0.9, d);
  part(scene, G.box, color, x, top - 0.11, z, w, 0.22, d);
  for (const side of [-1, 1]) {
    part(scene, G.box, '#b6db77', x + side * (w / 2 - 0.24), top + 0.005, z, 0.48, 0.016, d);
  }
}
function lane(x, z, width, depth, y = 0) {
  part(scene, G.box, '#eac995', x, y + 0.012, z, width, 0.026, depth);
  for (const side of [-1, 1]) part(scene, G.box, '#fff1c5', x + side * (width / 2 - 0.25), y + 0.032, z, 0.1, 0.018, depth);
}
function tree(x, z, scale, color) {
  part(scene, G.tube, '#a77355', x, scale * 1.35, z, scale * 0.31, scale * 2.7, scale * 0.31);
  for (const [dx, dy, dz, size] of [[0, 2.65, 0, 2.82], [-0.74, 2.35, 0.03, 2.25], [0.62, 2.42, 0.21, 2.15]]) {
    part(scene, G.rock, color, x + dx * scale, dy * scale, z + dz * scale, size * scale, size * scale, size * scale);
  }
}
function rotor(x, z, scale, accent) {
  part(scene, G.tube, '#f8e8b4', x, 3.65 * scale, z, 0.5 * scale, 7.3 * scale, 0.5 * scale);
  const spin = new THREE.Group();
  spin.position.set(x, 7.25 * scale, z + 0.24);
  spin.scale.setScalar(scale);
  scene.add(spin);
  part(spin, G.ball, accent, 0, 0, 0, 0.66, 0.66, 0.56);
  for (let i = 0; i < 3; i++) {
    const blade = new THREE.Group();
    blade.rotation.z = i * PI * 2 / 3;
    spin.add(blade);
    part(blade, G.box, '#fff1cc', 0, 1.56, 0, 0.37, 2.73, 0.19).rotation.z = 0.15;
    part(blade, G.box, accent, -0.16, 2.47, 0.01, 0.38, 0.62, 0.205).rotation.z = 0.15;
  }
  turbines.push(spin);
}
function makeGate(gate, isFinish = false) {
  const m = new THREE.Group();
  m.position.set(gate.x, 0, gate.z);
  scene.add(m);
  for (const side of [-1, 1]) {
    part(m, G.box, '#f6dbae', side * 5.25, 0.25, 0, 1.4, 0.5, 1.7);
    const column = part(m, G.box, '#365b58', side * 5.1, 2.45, 0, 0.55, 4.6, 0.8);
    column.rotation.z = side * 0.10;
    part(m, G.box, gate.color, side * 5, 3.2, 0.45, 0.30, 2.15, 0.1, gate.color);
    part(m, G.crystal, gate.color, side * 5, 4.8, 0, 0.72, 1.3, 0.72);
  }
  part(m, G.box, '#365b58', 0, 5.1, 0, 10.28, 0.53, 0.8);
  part(m, G.box, gate.color, 0, 5.1, 0.42, 8.4, 0.115, 0.1, gate.color);
  gate.light = part(m, G.hoop, gate.color, 0, 5.1, 0.55, isFinish ? 1.36 : 0.77, isFinish ? 1.36 : 0.77, 0.8, gate.color);
  part(m, G.box, gate.color, 0, 0.06, 0, 10.2, 0.042, 0.5);
}
function pad(x, z, spring = false) {
  pads.push({ x, z, spring, active: false });
  part(scene, G.box, '#285c5c', x, 0.055, z, 5.4, 0.11, 3.9);
  for (const offset of [-1.06, 0.18, 1.42]) {
    for (const side of [-1, 1]) {
      part(scene, G.box, spring ? '#ffe77e' : '#97f7e1', x + side * 0.74, 0.13, z + offset,
        1.85, 0.052, 0.34, spring ? '#cf8a17' : '#247e70').rotation.y = side * 0.52;
    }
  }
}
function gem(x, y, z) {
  const mesh = part(scene, G.crystal, '#83fff2', x, y + 0.16, z, 1.07, 1.39, 1.07, '#299a91');
  const halo = part(scene, crystalHalo, '#e5fff5', x, y - 0.51, z, 1, 1, 1, '#69baad');
  halo.rotation.x = -PI / 2;
  gems.push({ x, y, z, mesh, halo, attract: 0 });
}
function banner(x, z, color) {
  part(scene, G.tube, '#fff2c0', x, 1.8, z, 0.095, 3.6, 0.095);
  const flag = new THREE.Group();
  flag.position.set(x, 3.05, z);
  scene.add(flag);
  part(flag, G.box, color, 0.52, 0, 0, 1.04, 0.48, 0.045);
  flags.push(flag);
}

platform(0, -8, 34, 49, 0, '#60bf8c');
platform(7, -70, 45, 69, 0, '#71c2ad');
platform(-4, -147, 47, 72, 0, '#78bb8f');
platform(0, -212, 36, 50, 0, '#a7cf93');
// Side crossings let players reach every island at a walking pace.
platform(11, -35, 4.6, 8, 0, '#aedd9d', 1.1);
platform(13, -108, 5.2, 10, 0, '#aedd9d', 1.1);
platform(-11, -185, 5.2, 8, 0, '#aedd9d', 1.1);
platform(-13, -49, 5.0, 12, 2.4, '#eea782', 2);
platform(-11, -63, 6.2, 12, 4.2, '#8cccbb', 2);
platform(22, -88, 5.6, 12, 2.2, '#eab28c', 2);
platform(-21, -132, 5.7, 17, 2.5, '#a8add9', 2);
platform(-18, -151, 6.2, 15, 4.1, '#bfacd9', 2);
platform(11, -211, 5.8, 12, 2.3, '#e1b6a3', 2);
lane(0, -9, 9, 45);
lane(7, -70, 10, 66);
lane(-4, -147, 10, 69);
lane(0, -211, 10, 46);
for (const [x, z, launch] of [[0, 5], [0, -29, true], [7, -58], [5, -101, true], [-4, -127], [-4, -179, true], [0, -204]]) {
  pad(x, z, launch);
}
gates.forEach(g => makeGate(g));
makeGate(finish, true);

for (const [x, z, scale, color] of [
  [-12, 6, 1.25, '#388e74'], [13, 10, 1.55, '#4f9b70'], [-13,-20,1.27,'#459566'],
  [24,-53,1.23,'#4b9e87'],[-9,-78,1.36,'#418d79'],[22,-98,1.25,'#64a76b'],
  [15,-126,1.47,'#6b9f6a'],[-21,-168,1.45,'#469673'],[15,-164,1.3,'#76ae79'],
  [-14,-205,1.48,'#649d69'],[15,-225,1.35,'#52a481'],
]) tree(x,z,scale,color);
for (const [x,z,size,accent] of [
  [-9,-10,0.76,'#dc7658'],[13,-18,1,'#e99354'],[-14,-40,0.91,'#e38a64'],
  [24,-68,1.1,'#d08076'],[-7,-86,1.05,'#c887a8'],[16,-117,1.14,'#d7746d'],
  [-19,-143,1,'#9f8dcc'],[12,-156,1.13,'#cf9b62'],[-13,-221,0.93,'#dd955f'],
]) rotor(x,z,size,accent);
for (const [x,z] of [[-5,10],[5,10],[-7,-30],[6,-30],[0,-39],[13,-39],[0,-102],[12,-102],
  [-10,-117],[3,-117],[-10,-181],[3,-181],[-6,-190],[6,-190],[-6,-229],[6,-229]]) banner(x,z,'#ef9464');

for (const [x,y,z] of [
  [0,1,9],[0,1,0],[0,1,-9],[0,1,-18],[0,1,-25],[0,2.1,-32],[3,2.4,-36],
  [7,1,-41],[7,1,-49],[7,1,-55],[7,1,-64],[7,1,-72],[7,1,-80],[7,1,-90],[5,1,-97],[2,2.4,-106],
  [-4,1,-115],[-4,1,-122],[-4,1,-133],[-4,1,-145],[-4,1,-154],[-4,1,-165],[-4,1,-176],[-3,2.2,-184],
  [0,1,-191],[0,1,-199],[0,1,-210],[0,1,-218],[1,1,-228],
  [-13,3.35,-48],[-11,5.2,-64],[22,3.2,-87],[-21,3.5,-134],[-18,5.1,-152],[11,3.3,-213],[12,1,-35],
]) gem(x,y,z);

// Low-poly cloud banks and distant islands create depth without extra collision meshes.
for (let i = 0; i < 30; i++) {
  const side = i % 2 ? -1 : 1;
  const x = side * (28 + (i * 17) % 38), y = -5 - (i * 5) % 10, z = 37 - i * 10.2;
  part(scene, G.ball, '#e3f5d9', x, y, z, 24, 5.5, 10.5);
  part(scene, G.ball, '#e9f8df', x + 4, y + 0.8, z - 2, 16, 5, 11);
  if (i % 4 === 0) {
    part(scene, G.rock, '#9cc0b0', x + side * 14, y + 9, z - 24, 17, 24, 18);
    part(scene, G.rock, '#c7d7b0', x + side * 14, y + 15, z - 24, 14, 8, 16);
  }
}

// Nitzotz, an orange wind-runner with a trailing mint scarf.
const runner = new THREE.Group(), torso = new THREE.Group();
runner.add(torso);
scene.add(runner);
const legs = [], arms = [], ears = [];
const fur = '#d9703f', cream = '#fff1c9', blue = '#356f68', sole = '#1e514c';
part(torso, G.ball, cream, 0, 1.12, 0, 0.92, 1.09, 0.73);
part(torso, G.ball, fur, 0, 1.28, -0.114, 0.98, 1.13, 0.76);
part(torso, G.ball, cream, 0, 1.21, 0.266, 0.68, 0.78, 0.36);
part(torso, G.ball, '#86d8b3', 0, 1.66, 0, 0.98, 0.245, 0.82);
part(torso, G.ball, fur, 0, 1.98, 0.035, 1.12, 0.79, 0.84);
part(torso, G.ball, cream, 0, 1.85, 0.344, 0.74, 0.35, 0.43);
part(torso, G.ball, '#563c3e', 0, 1.91, 0.555, 0.21, 0.15, 0.14);
const scarf = new THREE.Group();
scarf.position.set(0, 1.63, -0.32);
torso.add(scarf);
part(scarf, G.box, '#86d8b3', 0.09, -0.027, -0.39, 0.26, 0.088, 0.80);
part(scarf, G.box, '#c7f4ab', 0.09, -0.026, -0.77, 0.27, 0.09, 0.16);
for (const side of [-1, 1]) {
  const ear = new THREE.Group();
  ear.position.set(side * 0.31, 2.19, 0);
  torso.add(ear);
  part(ear, G.ball, fur, 0, 0.40, -0.035, 0.31, 1.04, 0.32);
  part(ear, G.ball, '#f9a98c', 0, 0.46, 0.106, 0.169, 0.73, 0.104);
  ears.push(ear);
  part(torso, G.ball, '#fff4d8', side * 0.228, 2.05, 0.38, 0.32, 0.36, 0.15);
  part(torso, G.ball, '#253f3b', side * 0.22, 2.03, 0.45, 0.17, 0.209, 0.085);
  part(torso, G.ball, '#fff8df', side * 0.22 - 0.033, 2.076, 0.495, 0.056, 0.06, 0.04);
  const leg = new THREE.Group(), arm = new THREE.Group();
  leg.position.set(side * 0.234, 0.81, 0);
  arm.position.set(side * 0.41, 1.44, 0);
  torso.add(leg, arm);
  part(leg, G.ball, '#e59d52', 0, -0.24, 0, 0.27, 0.66, 0.29);
  part(leg, G.box, blue, 0, -0.64, 0.13, 0.34, 0.22, 0.56);
  part(leg, G.box, sole, 0, -0.76, 0.13, 0.35, 0.08, 0.58);
  part(leg, G.box, '#f9df99', 0, -0.56, 0.20, 0.34, 0.062, 0.18);
  part(arm, G.ball, fur, side * 0.09, -0.22, 0, 0.25, 0.55, 0.27);
  part(arm, G.ball, cream, side * 0.13, -0.47, 0, 0.24, 0.29, 0.24);
  legs.push(leg); arms.push(arm);
}
const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.78, 20),
  new THREE.MeshBasicMaterial({color:'#265b55',transparent:true,opacity:0.26,depthWrite:false}));
shadow.rotation.x = -PI / 2; scene.add(shadow);
const sparks = Array.from({length:14}, () => {
  const mesh = part(scene, G.crystal, '#ecffbf', 0, 0, 0, 0.24, 0.24, 0.24, '#59986a');
  mesh.visible = false;
  return {mesh, life:0};
});
let sparkIndex = 0, sparkClock = 0;

const saveKey = 'windRun.v1';
let best = null, collected = new Set();
try {
  const saved = JSON.parse(localStorage.getItem(saveKey));
  if (saved && Number.isFinite(saved.best) && saved.best > 0) best = saved.best;
  if (Array.isArray(saved?.collected)) collected = new Set(saved.collected.filter(n => Number.isInteger(n) && n >= 0 && n < gems.length));
} catch {}
gems.forEach((gem, i) => { gem.mesh.visible = gem.halo.visible = !collected.has(i); });
function save() {
  try { localStorage.setItem(saveKey, JSON.stringify({best, collected:[...collected]})); } catch {}
}

let audio;
function enableAudio() {
  try {
    const Context = window.AudioContext || window.webkitAudioContext;
    if (Context) {
      audio ||= new Context();
      if (audio.state === 'suspended') audio.resume().catch(() => {});
    }
  } catch {}
}
function note(hz, length = 0.14, offset = 0) {
  if (!audio || audio.state !== 'running') return;
  const at = audio.currentTime + offset;
  const osc = audio.createOscillator(), volume = audio.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(hz, at);
  volume.gain.setValueAtTime(0.048, at);
  volume.gain.exponentialRampToValueAtTime(0.001, at + length);
  osc.connect(volume).connect(audio.destination);
  osc.start(at); osc.stop(at + length + 0.005);
}
function melody(notes) { notes.forEach((hz,i) => note(hz, 0.24, i * 0.084)); }
const player = {
  x:0, y:0, z:14, vx:0, vy:0, vz:0, heading:PI, grounded:true, energy:100, phase:0,
  boost:0, coyote:0, next:0, elapsed:0, running:false, checkpoint:{x:0,z:14},
};
let state = 'menu', worldTime = 0, noticeTime = 0, yaw = 0, drag = null;
let jumpQueued = false, previousPad = {};
let touchX = 0, touchY = 0, touchBoost = false, touchJump = null, joyID = null;
const keys = new Set();
const movementCodes = ['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyW','KeyA','KeyS','KeyD','Space','ShiftLeft','ShiftRight'];
const controller = () => {
  const pads = navigator.getGamepads?.() || [];
  return Array.from(pads).find(p => p && p.connected !== false);
};
function announce(text, duration = 2.4) {
  $('notice').textContent = text;
  $('notice').hidden = false;
  noticeTime = duration;
}
function formatTime(seconds, detail = false) {
  const whole = Math.floor(seconds);
  const main = Math.floor(whole / 60) + ':' + String(whole % 60).padStart(2, '0');
  return detail ? main + '.' + Math.floor(seconds * 10) % 10 : main;
}
function updateHud() {
  const set = (id, value) => { if ($(id).textContent !== value) $(id).textContent = value; };
  set('gems', collected.size + ' / ' + gems.length);
  set('gates', player.next + ' / ' + gates.length);
  set('time', formatTime(player.elapsed));
  set('speed', String(Math.round(Math.hypot(player.vx, player.vz))));
  $('boostFill').style.transform = `scaleX(${player.energy / 100})`;
}
function menu(mode) {
  state = mode;
  const playing = mode === 'play';
  $('overlay').hidden = playing;
  $('touch').hidden = !playing;
  $('hud').hidden = !playing;
  if (playing) return;
  $('controls').hidden = mode !== 'menu';
  $('title').textContent = mode === 'finish' ? 'הגעתם לסיום!' : mode === 'pause' ? 'הפסקה קטנה' : 'מרוץ הרוח';
  $('description').textContent = mode === 'finish'
    ? `הזמן שלכם: ${formatTime(player.elapsed, true)}. השיא: ${formatTime(best, true)}. אספתם ${collected.size} מתוך ${gems.length} גבישים.`
    : mode === 'pause' ? 'ניצוץ מחכה לכם על המסלול.' :
      'רוצו עם ניצוץ על איים בשמיים. אספו גבישים, עברו בשלושת שערי הרוח ונסו לשפר את הזמן שלכם.';
  $('play').textContent = mode === 'finish' ? 'לרוץ שוב' : mode === 'pause' ? 'להמשיך לרוץ' : 'להתחיל לרוץ';
  $('play').focus({preventScroll:true});
}
function returnToCheckpoint() {
  const {x,z} = player.checkpoint;
  Object.assign(player, {x,z,y:0,vx:0,vy:0,vz:0,heading:PI,grounded:true,boost:0,energy:100});
  look.set(x, 2, z);
}
function play() {
  if (state === 'play') return;
  enableAudio();
  if (state === 'finish') {
    Object.assign(player, {checkpoint:{x:0,z:14}, next:0, running:false, elapsed:0});
    gates.forEach(gate => gate.light.scale.set(0.77,0.77,0.8));
    yaw = 0;
    returnToCheckpoint();
  }
  menu('play');
  if (!player.running) announce('עברו בשלושת שערי הרוח. המסלול ממש לפניכם!');
}
$('play').onclick = play;
$('pause').onclick = () => menu('pause');

addEventListener('keydown', event => {
  if (movementCodes.includes(event.code) && state === 'play') event.preventDefault();
  if (event.code === 'Escape' && state === 'play') menu('pause');
  else if (event.code === 'Escape' && state === 'pause') play();
  if (event.code === 'Space' && state === 'play' && !keys.has('Space')) jumpQueued = true;
  keys.add(event.code);
});
addEventListener('keyup', event => keys.delete(event.code));
addEventListener('blur', () => {
  keys.clear(); touchX = touchY = 0; touchBoost = false; joyID = touchJump = null;
  $('stick').style.transform = '';
  jumpQueued = false;
});
function moveJoy(event) {
  if (joyID !== event.pointerId) return;
  const rect = $('joy').getBoundingClientRect();
  const x = event.clientX - rect.left - rect.width / 2;
  const y = event.clientY - rect.top - rect.height / 2;
  const radius = 34, length = Math.max(radius, Math.hypot(x,y));
  touchX = x / length; touchY = y / length;
  $('stick').style.transform = `translate(${touchX * radius}px,${touchY * radius}px)`;
}
$('joy').onpointerdown = event => {
  if (joyID !== null) return;
  joyID = event.pointerId;
  $('joy').setPointerCapture(joyID);
  moveJoy(event);
};
$('joy').onpointermove = moveJoy;
$('joy').onpointerup = $('joy').onpointercancel = event => {
  if (event.pointerId !== joyID) return;
  joyID = null; touchX = touchY = 0;
  $('stick').style.transform = '';
};
$('jumpTouch').onpointerdown = event => {
  jumpQueued = true; touchJump = event.pointerId;
  $('jumpTouch').setPointerCapture(touchJump);
};
$('jumpTouch').onpointerup = $('jumpTouch').onpointercancel = event => {
  if (event.pointerId === touchJump) touchJump = null;
};
$('dashTouch').onpointerdown = event => {
  touchBoost = true;
  $('dashTouch').setPointerCapture(event.pointerId);
};
$('dashTouch').onpointerup = $('dashTouch').onpointercancel = () => { touchBoost = false; };

renderer.domElement.onpointerdown = event => {
  if (state !== 'play') return;
  drag = {id:event.pointerId,x:event.clientX};
  renderer.domElement.setPointerCapture(event.pointerId);
};
renderer.domElement.onpointermove = event => {
  if (!drag || drag.id !== event.pointerId) return;
  yaw -= (event.clientX - drag.x) * 0.006;
  drag.x = event.clientX;
};
renderer.domElement.onpointerup = renderer.domElement.onpointercancel = () => { drag = null; };

function readControls(dt) {
  const pad = controller();
  const b = i => !!pad?.buttons?.[i]?.pressed;
  const axis = i => Math.abs(pad?.axes?.[i] || 0) > 0.17 ? pad.axes[i] : 0;
  const a = b(0), start = b(9);
  if (start && !previousPad.start) {
    if (state === 'play') menu('pause');
    else play();
  }
  if (a && !previousPad.a) {
    if (state === 'play') jumpQueued = true;
    else play();
  }
  previousPad = {a,start};
  const arrows = (a,b) => Number(keys.has(a) || keys.has(b));
  let x = arrows('KeyD','ArrowRight') - arrows('KeyA','ArrowLeft') + touchX + axis(0) + Number(b(15)) - Number(b(14));
  let z = arrows('KeyS','ArrowDown') - arrows('KeyW','ArrowUp') + touchY + axis(1) + Number(b(13)) - Number(b(12));
  const magnitude = Math.max(1,Math.hypot(x,z));
  x /= magnitude; z /= magnitude;
  if (state === 'play') yaw -= axis(2) * dt * 1.8;
  const cos = Math.cos(yaw), sin = Math.sin(yaw);
  return {x:x * cos + z * sin, z:z * cos - x * sin,
    dash:touchBoost || b(2) || keys.has('ShiftLeft') || keys.has('ShiftRight')};
}

function groundAt(x,z,ceiling) {
  let best = -Infinity;
  for (const box of floor) {
    if (box.y <= ceiling && Math.abs(x - box.x) <= box.w / 2 && Math.abs(z - box.z) <= box.d / 2) best = Math.max(best, box.y);
  }
  return best;
}
function passGate(gate, oldZ) {
  return Math.abs(player.x - gate.x) < 5 && player.y < 5.1 &&
    ((oldZ >= gate.z && player.z < gate.z) || Math.abs(player.z - gate.z) < 0.7);
}
function simulate(dt, control) {
  const p = player;
  const wantsMove = Math.hypot(control.x,control.z) > 0.08;
  const turbo = control.dash && p.energy > 0 && (wantsMove || Math.hypot(p.vx,p.vz) > 0.3);
  const padSpeed = p.boost > 0;
  p.boost = Math.max(0, p.boost - dt);
  p.energy = clamp(p.energy + dt * (turbo ? -26 : 18), 0, 100);
  if (wantsMove || jumpQueued) p.running = true;
  if (p.running) p.elapsed += dt;

  const cap = turbo ? 25 : padSpeed ? 27 : 14;
  const current = Math.hypot(p.vx,p.vz);
  const courseSpeed = Math.max(cap, current - dt * (p.grounded ? 23 : 12));
  const response = p.grounded ? (wantsMove ? 5.0 : 7.8) : (wantsMove ? 2.45 : 0.38);
  p.vx = damp(p.vx, wantsMove ? control.x * courseSpeed : 0, response, dt);
  p.vz = damp(p.vz, wantsMove ? control.z * courseSpeed : 0, response, dt);
  if (Math.hypot(p.vx,p.vz) > 0.35) p.heading = lerpAngle(p.heading, Math.atan2(p.vx,p.vz), Math.min(1,dt*13));
  if (p.grounded) p.coyote = 0.105;
  else p.coyote = Math.max(0,p.coyote - dt);
  if (jumpQueued && p.coyote > 0) {
    p.vy = 11.7; p.grounded = false; p.coyote = 0; note(488,0.12);
  }
  jumpQueued = false;

  const prevY = p.y, prevZ = p.z;
  p.x += p.vx * dt; p.z += p.vz * dt;
  p.vy -= dt * 25;
  p.y += p.vy * dt;
  const platformY = groundAt(p.x,p.z,prevY + 0.08);
  p.grounded = p.y <= platformY && p.vy <= 0;
  if (p.grounded) { p.y = platformY; p.vy = 0; }
  if (p.y < -14) {
    returnToCheckpoint();
    announce('חזרתם לנקודת השמירה. הגבישים איתכם!'); note(370);
    return;
  }

  for (const pad of pads) {
    const near = Math.abs(p.x - pad.x) < 2.48 && Math.abs(p.z - pad.z) < 1.7 && Math.abs(p.y) < 0.3;
    if (near && !pad.active && p.grounded) {
      p.vz = Math.min(-25, p.vz); p.vx *= 0.45; p.boost = 0.78;
      p.energy = Math.min(100, p.energy + 38);
      if (pad.spring) { p.vy = 15; p.grounded = false; }
      melody(pad.spring ? [550,740,1000] : [440,655]);
    }
    pad.active = near;
  }
  for (const [i, crystal] of gems.entries()) {
    if (collected.has(i) || Math.hypot(crystal.x-p.x, crystal.z-p.z) > crystalReach ||
      Math.abs(crystal.y-p.y-0.85) > crystalHeight) continue;
    collected.add(i);
    crystal.attract = 0.22; crystal.halo.visible = false;
    note(880 + (i % 4) * 105, 0.13); save();
  }
  const gate = gates[p.next];
  if (gate && passGate(gate,prevZ)) {
    gate.light.scale.set(0.91, 0.91, 0.8);
    p.next++;
    p.checkpoint = {x:gate.x,z:gate.z-2.4};
    announce(p.next === gates.length ? 'כל השערים נפתחו! קדימה לקו הסיום.' : `שער ${p.next} מתוך ${gates.length}. נקודת השמירה עודכנה!`);
    melody([523,659,784]);
  } else if (passGate(finish,prevZ)) {
    if (p.next < gates.length) {
      if (noticeTime <= 0) announce('בדרך פספסתם שער רוח. חזרו לשער הבא במסלול!');
    } else {
      if (best === null || p.elapsed < best) best = p.elapsed;
      save(); melody([523,659,784,1047]); menu('finish');
    }
  }

  sparkClock -= dt;
  if ((turbo || padSpeed) && sparkClock <= 0) {
    sparkClock = 0.045;
    const spark = sparks[sparkIndex++ % sparks.length];
    spark.mesh.position.set(p.x + Math.sin(worldTime * 82) * 0.43, p.y + 0.36, p.z);
    spark.life = 0.48; spark.mesh.visible = true;
  }
}
function fillScene(dt) {
  const p = player, speed = Math.hypot(p.vx,p.vz);
  p.phase += dt * speed * 2.1;
  const kick = Math.sin(p.phase) * clamp(speed / 8,0,1);
  runner.position.set(p.x,p.y,p.z);
  runner.rotation.y = p.heading;
  torso.position.y = p.grounded ? Math.abs(kick) * 0.135 : 0.07;
  torso.rotation.x = clamp(speed / 73,0,0.33) + (p.grounded ? 0 : -0.07);
  torso.rotation.z = kick * 0.073;
  scarf.rotation.x = -0.14 - Math.sin(worldTime * 10) * 0.14 + clamp(speed/46,0,0.58);
  scarf.rotation.y = Math.sin(worldTime * 6 + p.phase) * 0.18;
  for (let i=0;i<2;i++) {
    const sign = i ? 1 : -1;
    legs[i].rotation.x = p.grounded ? kick * sign * 0.89 : sign * 0.37 - 0.12;
    arms[i].rotation.x = p.grounded ? -kick * sign * 0.7 : -0.66;
    ears[i].rotation.z = -sign * 0.23 + kick * 0.075;
    ears[i].rotation.x = -0.28 + clamp(speed/33,0,0.54) + Math.sin(worldTime * 6+i) * 0.09;
  }
  const ground = groundAt(p.x,p.z,p.y+0.05);
  shadow.visible = Number.isFinite(ground);
  shadow.position.set(p.x,ground+0.025,p.z);
  shadow.material.opacity = clamp(0.28 - (p.y-ground)*0.032,0.03,0.28);
  for (const c of gems) {
    if (!c.mesh.visible) continue;
    c.mesh.rotation.y = worldTime*2.15 + c.z*0.05;
    if (c.attract > 0) {
      c.attract = Math.max(0,c.attract - dt);
      const t = 1 - Math.pow(c.attract / 0.22, 2);
      c.mesh.position.set(
        c.x + (p.x-c.x)*t,
        c.y + (p.y + 1.05-c.y)*t + Math.sin(t*PI)*0.7,
        c.z + (p.z-c.z)*t,
      );
      c.mesh.scale.set(1.07*(1-t*0.6),1.39*(1-t*0.6),1.07*(1-t*0.6));
      c.mesh.visible = c.attract > 0;
    } else {
      c.mesh.position.y = c.y + 0.16 + Math.sin(worldTime*3+c.z)*0.17;
      c.halo.scale.setScalar(1 + Math.sin(worldTime*3+c.z)*0.09);
    }
  }
  turbines.forEach((t,i) => { t.rotation.z += dt * (0.7+i*0.061); });
  flags.forEach((flag,i) => { flag.rotation.y = Math.sin(worldTime*3+i)*0.45; });
  for (const spark of sparks) {
    if (spark.life <= 0) continue;
    spark.life -= dt; spark.mesh.visible = spark.life > 0;
    spark.mesh.scale.setScalar(0.65 * spark.life);
    spark.mesh.position.y += dt * 0.55;
  }
  if (state === 'menu') {
    runner.rotation.y = 0.67;
    camera.position.set(5.8,4.4,24.7);
    camera.lookAt(0,1.8,8.2);
    return;
  }
  const ahead = 2.9 + Math.min(speed/11,2);
  look.x = damp(look.x, p.x - Math.sin(yaw)*ahead, 6.5, dt);
  look.y = damp(look.y, Math.max(p.y,-3)+1.5, 6.5, dt);
  look.z = damp(look.z, p.z - Math.cos(yaw)*ahead, 7.3, dt);
  const distance = 11.4 + Math.min(speed/9.5,2.7);
  camera.position.set(look.x + Math.sin(yaw)*distance, look.y+5.2, look.z+Math.cos(yaw)*distance);
  camera.lookAt(look);
  camera.fov = damp(camera.fov, 56 + Math.min(speed/4,8),4,dt);
  camera.updateProjectionMatrix();
}

let last = performance.now(), accumulator = 0;
const interval = 1/90;
function frame(now) {
  const dt = Math.min(0.09,Math.max(0,(now-last)/1000)); last = now;
  const controls = readControls(dt);
  if (state === 'play') {
    accumulator += dt;
    while (accumulator >= interval && state === 'play') {
      simulate(interval,controls);
      accumulator -= interval;
    }
    if (noticeTime > 0) { noticeTime -= dt; if (noticeTime <= 0) $('notice').hidden = true; }
    updateHud();
  } else accumulator = 0;
  if (state === 'play' || state === 'menu') { worldTime += dt; fillScene(dt); }
  renderer.render(scene,camera);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
