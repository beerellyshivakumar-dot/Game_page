
/* ════════════════════════════════════════════
   STATE
════════════════════════════════════════════ */
let score = 0, timeLeft = 30, level = 1, caught = 0, combo = 0;
let gameRunning = false;
let chickens = [], powerups = [];
let timerInterval = null, chickenInterval = null, powerupInterval = null;
let moveFrame = null;
const TOTAL_TIME = 30;
const CHICKENS_TO_LEVEL_UP = 10;
 
/* ════════════════════════════════════════════
   CURSOR
════════════════════════════════════════════ */
const cursor = document.getElementById('custom-cursor');
document.addEventListener('mousemove', e => {
  cursor.style.left = e.clientX + 'px';
  cursor.style.top = e.clientY + 'px';
});
document.addEventListener('mousedown', () => cursor.classList.add('catching'));
document.addEventListener('mouseup', () => cursor.classList.remove('catching'));
document.addEventListener('touchmove', e => {
  const t = e.touches[0];
  cursor.style.left = t.clientX + 'px';
  cursor.style.top = t.clientY + 'px';
}, {passive:true});
 
/* ════════════════════════════════════════════
   SKY CANVAS
════════════════════════════════════════════ */
const skyCanvas = document.getElementById('sky-canvas');
const sctx = skyCanvas.getContext('2d');
let W, H;
function resizeSky() {
  W = skyCanvas.width = window.innerWidth;
  H = skyCanvas.height = window.innerHeight;
}
resizeSky(); window.addEventListener('resize', resizeSky);
 
// Sun
function drawSun(t) {
  sctx.clearRect(0,0,W,H);
  // sky gradient
  const grd = sctx.createLinearGradient(0,0,0,H*.7);
  grd.addColorStop(0,'#64B3F4');
  grd.addColorStop(1,'#c2e9fb');
  sctx.fillStyle = grd;
  sctx.fillRect(0,0,W,H);
  // sun
  const sunX = W*.12, sunY = H*.14;
  // rays
  sctx.save();
  sctx.translate(sunX, sunY);
  sctx.rotate(t*.3);
  for(let i=0;i<12;i++){
    const a = (i/12)*Math.PI*2;
    sctx.beginPath();
    sctx.moveTo(Math.cos(a)*38, Math.sin(a)*38);
    sctx.lineTo(Math.cos(a)*55, Math.sin(a)*55);
    sctx.strokeStyle = 'rgba(255,215,0,.6)';
    sctx.lineWidth = 5;
    sctx.lineCap = 'round';
    sctx.stroke();
  }
  sctx.restore();
  // glow
  const g = sctx.createRadialGradient(sunX,sunY,0,sunX,sunY,50);
  g.addColorStop(0,'rgba(255,220,0,1)');
  g.addColorStop(.7,'rgba(255,180,0,.8)');
  g.addColorStop(1,'rgba(255,150,0,0)');
  sctx.beginPath();
  sctx.arc(sunX, sunY, 34, 0, Math.PI*2);
  sctx.fillStyle = g;
  sctx.fill();
}
 
// Cloud objects
const cloudObjs = Array.from({length:5}, (_,i) => ({
  x: i * (window.innerWidth/4),
  y: 30 + Math.random()*80,
  speed: .2 + Math.random()*.4,
  scale: .8 + Math.random()*.6,
  emoji: ['☁️','🌤️','⛅'][Math.floor(Math.random()*3)]
}));
 
let skyT = 0;
function animSky() {
  drawSun(skyT);
  skyT += 0.015;
  requestAnimationFrame(animSky);
}
animSky();
 
// Clouds via DOM
function spawnCloud() {
  const c = document.createElement('div');
  c.className = 'cloud';
  const duration = 18 + Math.random()*20;
  const top = 20 + Math.random()*100;
  const fontSize = 2.5 + Math.random()*2.5;
  c.style.cssText = `top:${top}px;font-size:${fontSize}rem;animation-duration:${duration}s;animation-delay:-${Math.random()*duration}s`;
  c.textContent = ['☁️','🌤️','⛅','🌥️'][Math.floor(Math.random()*4)];
  document.body.appendChild(c);
}
for(let i=0;i<6;i++) spawnCloud();
 
/* ════════════════════════════════════════════
   CHICKEN FACTORY
════════════════════════════════════════════ */
const chickenEmojis = ['🐔','🐤','🐣','🐧','🦆','🦜','🐓'];
const speeds = [3,4,5,6,7,8,10];
 
function getRandomPos() {
  const margin = 80;
  const groundTop = window.innerHeight - 120;
  return {
    x: margin + Math.random() * (window.innerWidth - margin*2),
    y: 80 + Math.random() * (groundTop - 180)
  };
}
 
function createChicken() {
  if (!gameRunning) return;
  const pos = getRandomPos();
  const el = document.createElement('div');
  el.className = 'chicken';
  const emojiIdx = Math.floor(Math.random() * Math.min(level+1, chickenEmojis.length));
  const emoji = chickenEmojis[emojiIdx];
  const size = 38 + Math.random()*24;
  el.innerHTML = `<span class="chicken-inner" style="font-size:${size}px">${emoji}</span>`;
  el.style.left = pos.x + 'px';
  el.style.top = pos.y + 'px';
 
  const speed = speeds[Math.min(level-1, speeds.length-1)] + Math.random()*2;
  const chicken = {
    el, x: pos.x, y: pos.y,
    vx: (Math.random()-.5)*speed*2,
    vy: (Math.random()-.5)*speed*2,
    speed, emoji, size,
    wobble: Math.random()*Math.PI*2
  };
 
  el.addEventListener('click', () => catchChicken(chicken));
  el.addEventListener('touchstart', (e) => { e.preventDefault(); catchChicken(chicken); }, {passive:false});
 
  document.body.appendChild(el);
  chickens.push(chicken);
}
 
function removeChicken(chicken) {
  chickens = chickens.filter(c => c !== chicken);
  if(chicken.el.parentNode) chicken.el.parentNode.removeChild(chicken.el);
}
 
function catchChicken(chicken) {
  if (!gameRunning || chicken.caught) return;
  chicken.caught = true;
  combo++;
  caught++;
  const pts = 10 * combo * level;
  score += pts;
 
  // Animate chicken out
  chicken.el.classList.add('caught');
  spawnFeathers(chicken.x, chicken.y, chicken.emoji);
  spawnScorePop(chicken.x, chicken.y, `+${pts}`, combo > 1 ? `x${combo} COMBO!` : '');
 
  if(combo > 1) showCombo(combo);
 
  updateHUD();
  setTimeout(() => removeChicken(chicken), 500);
 
  // Level up check
  if(caught % CHICKENS_TO_LEVEL_UP === 0) levelUp();
}
 
function moveChickens() {
  if(!gameRunning) return;
  const gTop = window.innerHeight - 140;
  const gBottom = 90;
  chickens.forEach(c => {
    if(c.caught) return;
    c.wobble += .08;
    c.x += c.vx + Math.sin(c.wobble)*0.5;
    c.y += c.vy + Math.cos(c.wobble*.7)*0.3;
 
    // bounce off walls
    if(c.x < 30) { c.vx = Math.abs(c.vx); c.x = 30; }
    if(c.x > window.innerWidth-30) { c.vx = -Math.abs(c.vx); c.x = window.innerWidth-30; }
    if(c.y < gBottom) { c.vy = Math.abs(c.vy); c.y = gBottom; }
    if(c.y > gTop) { c.vy = -Math.abs(c.vy); c.y = gTop; }
 
    // random direction change
    if(Math.random() < 0.015) {
      const spd = c.speed;
      c.vx = (Math.random()-.5)*spd*2;
      c.vy = (Math.random()-.5)*spd*2;
      c.el.classList.add('fleeing');
      setTimeout(()=>c.el.classList.remove('fleeing'),300);
    }
 
    c.el.style.left = c.x + 'px';
    c.el.style.top = c.y + 'px';
    // flip based on direction
    c.el.querySelector('.chicken-inner').style.transform = c.vx > 0 ? 'scaleX(1)' : 'scaleX(-1)';
  });
  moveFrame = requestAnimationFrame(moveChickens);
}
 
/* ════════════════════════════════════════════
   POWER-UPS
════════════════════════════════════════════ */
const powerupTypes = [
  { emoji:'⏰', label:'+5s',  color:'#3498db', action: () => { timeLeft = Math.min(timeLeft+5, 60); updateHUD(); } },
  { emoji:'⭐', label:'x2 pts', color:'#f1c40f', action: () => { score += 50 * level; updateHUD(); } },
  { emoji:'🧲', label:'MAGNET', color:'#9b59b6', action: () => catchAllChickens() },
  { emoji:'🍗', label:'+20pts', color:'#e67e22', action: () => { score += 20 * level; updateHUD(); } },
];
 
function createPowerup() {
  if(!gameRunning) return;
  const pos = getRandomPos();
  const type = powerupTypes[Math.floor(Math.random()*powerupTypes.length)];
  const el = document.createElement('div');
  el.className = 'powerup';
  el.innerHTML = type.emoji;
  el.style.left = pos.x + 'px';
  el.style.top = pos.y + 'px';
  el.style.filter = `drop-shadow(0 0 12px ${type.color})`;
 
  const pu = { el, ...type, x: pos.x, y: pos.y };
  el.addEventListener('click', () => collectPowerup(pu));
  el.addEventListener('touchstart', (e) => { e.preventDefault(); collectPowerup(pu); }, {passive:false});
  document.body.appendChild(el);
  powerups.push(pu);
  // auto-remove after 5s
  setTimeout(() => removePowerup(pu), 5000);
}
 
function collectPowerup(pu) {
  if(!gameRunning || pu.collected) return;
  pu.collected = true;
  pu.el.classList.add('collected');
  pu.action();
  spawnScorePop(pu.x, pu.y, pu.label, '');
  setTimeout(() => removePowerup(pu), 600);
}
 
function removePowerup(pu) {
  powerups = powerups.filter(p => p !== pu);
  if(pu.el.parentNode) pu.el.parentNode.removeChild(pu.el);
}
 
function catchAllChickens() {
  [...chickens].forEach(c => catchChicken(c));
}
 
/* ════════════════════════════════════════════
   PARTICLES / FX
════════════════════════════════════════════ */
function spawnFeathers(x, y, emoji) {
  const feathers = ['🪶','✨','💫','⭐','🌟'];
  for(let i=0;i<8;i++){
    const el = document.createElement('div');
    el.className = 'feather';
    el.textContent = feathers[Math.floor(Math.random()*feathers.length)];
    const angle = (i/8)*360 + Math.random()*20;
    const dist = 50 + Math.random()*80;
    const fx = Math.cos(angle*Math.PI/180)*dist + 'px';
    const fy = (Math.sin(angle*Math.PI/180)*dist - 40) + 'px';
    const fr = (Math.random()*720-360) + 'deg';
    el.style.cssText = `left:${x}px;top:${y}px;--fx:${fx};--fy:${fy};--fr:${fr}`;
    document.body.appendChild(el);
    setTimeout(()=>el.remove(), 1000);
  }
}
 
function spawnScorePop(x, y, text, sub) {
  const el = document.createElement('div');
  el.className = 'score-pop';
  el.textContent = text;
  el.style.left = x + 'px';
  el.style.top = (y - 20) + 'px';
  document.body.appendChild(el);
  setTimeout(()=>el.remove(), 900);
  if(sub) {
    const el2 = document.createElement('div');
    el2.className = 'score-pop';
    el2.style.cssText = `left:${x}px;top:${y+30}px;font-size:1.4rem;color:var(--orange)`;
    el2.textContent = sub;
    document.body.appendChild(el2);
    setTimeout(()=>el2.remove(), 900);
  }
}
 
function spawnMiss(x, y) {
  const el = document.createElement('div');
  el.className = 'miss-splash';
  el.textContent = ['MISS!','NOPE!','TOO SLOW!','🤣','ALMOST!'][Math.floor(Math.random()*5)];
  el.style.left = x+'px'; el.style.top = y+'px';
  el.style.color = ['#e74c3c','#e67e22','#c0392b'][Math.floor(Math.random()*3)];
  document.body.appendChild(el);
  setTimeout(()=>el.remove(), 700);
}
 
function showCombo(n) {
  const el = document.getElementById('combo-display');
  const msgs = ['DOUBLE!','TRIPLE!','QUAD!','PENTA!','HEXA!','ULTRA!','GODLIKE!'];
  el.textContent = (msgs[Math.min(n-2, msgs.length-1)]) + ` 🔥`;
  el.classList.remove('show');
  void el.offsetWidth;
  el.classList.add('show');
  clearTimeout(el._t);
  el._t = setTimeout(()=>el.classList.remove('show'), 1500);
}
 
/* ════════════════════════════════════════════
   LEVEL UP
════════════════════════════════════════════ */
function levelUp() {
  level++;
  document.getElementById('level-display').textContent = level;
  const banner = document.getElementById('level-banner');
  banner.textContent = `🎉 LEVEL ${level}!`;
  banner.classList.add('show');
  setTimeout(()=>banner.classList.remove('show'), 1800);
  // spawn extra chickens
  for(let i=0;i<level;i++) setTimeout(createChicken, i*200);
}
 
/* ════════════════════════════════════════════
   HUD
════════════════════════════════════════════ */
function updateHUD() {
  document.getElementById('score-display').textContent = score;
  document.getElementById('timer-display').textContent = timeLeft;
  document.getElementById('caught-display').textContent = caught + '🐔';
  document.getElementById('level-display').textContent = level;
  const pct = (timeLeft / TOTAL_TIME) * 100;
  document.getElementById('progress-bar').style.width = pct + '%';
  const td = document.getElementById('timer-display');
  td.classList.toggle('urgent', timeLeft <= 8);
}
 
/* ════════════════════════════════════════════
   TIMER
════════════════════════════════════════════ */
function tick() {
  timeLeft--;
  updateHUD();
  if(timeLeft <= 0) endGame();
}
 
/* ════════════════════════════════════════════
   MISS CLICK (on arena)
════════════════════════════════════════════ */
document.addEventListener('click', (e) => {
  if(!gameRunning) return;
  const tag = e.target;
  if(tag.classList.contains('chicken') || tag.closest('.chicken')) return;
  if(tag.classList.contains('powerup') || tag.closest('.powerup')) return;
  if(tag.closest('#hud') || tag.closest('.screen') || tag.closest('#level-banner')) return;
  combo = 0; // reset combo on miss
  spawnMiss(e.clientX, e.clientY);
});
 
/* ════════════════════════════════════════════
   GAME FLOW
════════════════════════════════════════════ */
function startGame() {
  score = 0; timeLeft = TOTAL_TIME; level = 1; caught = 0; combo = 0;
  gameRunning = true;
  document.getElementById('start-screen').classList.add('hidden');
  document.getElementById('end-screen').classList.add('hidden');
  updateHUD();
 
  // spawn initial chickens
  for(let i=0;i<3;i++) setTimeout(createChicken, i*300);
 
  // chicken spawner
  chickenInterval = setInterval(() => {
    if(chickens.length < 3 + level) createChicken();
  }, 1200);
 
  // power-up spawner
  powerupInterval = setInterval(createPowerup, 6000 - level*300);
 
  // timer
  timerInterval = setInterval(tick, 1000);
 
  // move loop
  moveFrame = requestAnimationFrame(moveChickens);
}
 
function endGame() {
  gameRunning = false;
  clearInterval(timerInterval);
  clearInterval(chickenInterval);
  clearInterval(powerupInterval);
  cancelAnimationFrame(moveFrame);
 
  // clear entities
  [...chickens].forEach(c=>removeChicken(c));
  [...powerups].forEach(p=>removePowerup(p));
 
  const msgs = [
    [200, "🏆 LEGENDARY FARMER!", "Chickens fear your name!"],
    [100, "⭐ MASTER CATCHER!", "The barnyard bows to you!"],
    [50,  "🐔 DECENT ATTEMPT!", "The chickens are impressed... kinda."],
    [0,   "😂 DID YOU BLINK?", "Even the eggs laughed at you!"],
  ];
  const [minPts, title, msg] = msgs.find(([p])=>score>=p);
  document.getElementById('end-title').textContent = title;
  document.getElementById('final-score').textContent = score;
  document.getElementById('end-message').textContent = `Level ${level} reached • ${caught} chickens caught • ${msg}`;
  document.getElementById('end-screen').classList.remove('hidden');
}
 
function restartGame() {
  document.getElementById('end-screen').classList.add('hidden');
  startGame();
}
 
/* ════════════════════════════════════════════
   TOUCH SUPPORT (cursor fallback)
════════════════════════════════════════════ */
document.addEventListener('touchstart', e => {
  const t = e.touches[0];
  cursor.style.left = t.clientX + 'px';
  cursor.style.top = t.clientY + 'px';
  cursor.classList.add('catching');
  if(!gameRunning) return;
  combo = 0;
  spawnMiss(t.clientX, t.clientY);
}, {passive:true});
document.addEventListener('touchend', () => cursor.classList.remove('catching'));
 