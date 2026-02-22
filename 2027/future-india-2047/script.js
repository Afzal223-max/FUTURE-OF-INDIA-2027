const qs = (s) => document.querySelector(s);
const qsa = (s) => [...document.querySelectorAll(s)];

const loader = qs('#loader');
setTimeout(() => loader?.classList.add('hide'), 1600);

const scrollBar = qs('#scrollProgress');
const navLinks = qsa('.nav-link');
const quickNavLinks = qsa('#quickNav a');
const menuToggle = qs('#menuToggle');
const mainNav = qs('#mainNav');
const revealItems = qsa('.reveal');
const parallaxItems = qsa('.parallax');
const authGate = qs('#authGate');
const authStatus = qs('#authStatus');
let authPromptShown = false;

function isAuthenticated() {
  return Boolean(localStorage.getItem('fi_user'));
}

function completeAuth(user) {
  localStorage.setItem('fi_user', user);
  if (authGate) authGate.classList.remove('open');
  document.body.classList.remove('auth-locked');
  if (authStatus) authStatus.textContent = `Authenticated as ${user}. Full data unlocked.`;
  const loginOut = qs('#loginOut');
  if (loginOut) loginOut.textContent = `Logged in as ${user}`;
  hydrateSecureDashboard();
}

window.addEventListener('scroll', () => {
  const max = document.documentElement.scrollHeight - window.innerHeight;
  const pct = max > 0 ? (window.scrollY / max) * 100 : 0;
  if (scrollBar) scrollBar.style.width = `${pct}%`;

  parallaxItems.forEach((el) => {
    const speed = Number(el.dataset.parallax || 12);
    const y = window.scrollY / speed;
    el.style.backgroundPosition = `center ${y}px`;
  });

  if (!isAuthenticated() && !authPromptShown && pct >= 50) {
    authPromptShown = true;
    authGate?.classList.add('open');
    document.body.classList.add('auth-locked');
    authStatus.textContent = 'Authentication required to continue.';
  }
}, { passive: true });

if (isAuthenticated()) {
  const saved = localStorage.getItem('fi_user');
  if (authStatus) authStatus.textContent = `Authenticated as ${saved}. Full data unlocked.`;
  const loginOut = qs('#loginOut');
  if (loginOut) loginOut.textContent = `Logged in as ${saved}`;
}

const secObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (!entry.isIntersecting) return;
    entry.target.classList.add('in');
    navLinks.forEach((a) => a.classList.toggle('active', a.getAttribute('href') === `#${entry.target.id}`));
    quickNavLinks.forEach((a) => a.classList.toggle('active', a.getAttribute('href') === `#${entry.target.id}`));
  });
}, { threshold: 0.35 });

revealItems.forEach((s) => secObserver.observe(s));

function initParticles() {
  const canvas = qs('#particleCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  let w = 0;
  let h = 0;
  const palette = ['rgba(255,153,51,0.8)', 'rgba(255,255,255,0.8)', 'rgba(19,136,8,0.8)'];

  const points = Array.from({ length: 120 }, () => ({
    x: Math.random(),
    y: Math.random(),
    vx: (Math.random() - 0.5) * 0.0009,
    vy: (Math.random() - 0.5) * 0.0009,
    r: Math.random() * 2.4 + 0.6,
    c: palette[Math.floor(Math.random() * palette.length)]
  }));

  const resize = () => {
    w = canvas.width = window.innerWidth;
    h = canvas.height = window.innerHeight;
  };

  resize();
  window.addEventListener('resize', resize);

  function draw() {
    ctx.clearRect(0, 0, w, h);
    points.forEach((p) => {
      p.x += p.vx;
      p.y += p.vy;
      if (p.x < 0 || p.x > 1) p.vx *= -1;
      if (p.y < 0 || p.y > 1) p.vy *= -1;
      ctx.fillStyle = p.c;
      ctx.beginPath();
      ctx.arc(p.x * w, p.y * h, p.r, 0, Math.PI * 2);
      ctx.fill();
    });
    requestAnimationFrame(draw);
  }

  draw();
}

initParticles();

const states = qsa('.india-state');
const mapInfo = qs('#mapInfo');
const tooltip = qs('#stateTooltip');
const modal = qs('#stateModal');
const closeModal = qs('#closeModal');

function stateTemplate(el) {
  return {
    state: el.dataset.state || 'State',
    focus: el.dataset.focus || 'Focus',
    detail: el.dataset.detail || 'Details unavailable.',
    growth: el.dataset.growth || ''
  };
}

states.forEach((state) => {
  state.addEventListener('mouseenter', (e) => {
    const d = stateTemplate(state);
    tooltip.textContent = `${d.state} | ${d.growth}`;
    tooltip.style.opacity = '1';
    tooltip.style.left = `${e.offsetX + 18}px`;
    tooltip.style.top = `${e.offsetY + 18}px`;
  });

  state.addEventListener('mousemove', (e) => {
    tooltip.style.left = `${e.offsetX + 18}px`;
    tooltip.style.top = `${e.offsetY + 18}px`;
  });

  state.addEventListener('mouseleave', () => {
    tooltip.style.opacity = '0';
  });

  state.addEventListener('click', () => {
    states.forEach((s) => s.classList.remove('active'));
    state.classList.add('active');
    const d = stateTemplate(state);
    mapInfo.innerHTML = `<h3>${d.state}</h3><p class="focus">${d.focus}</p><p>${d.detail}</p><small>${d.growth}</small>`;
    qs('#modalState').textContent = d.state;
    qs('#modalFocus').textContent = d.focus;
    qs('#modalDetail').textContent = d.detail;
    modal.classList.add('open');
  });
});

closeModal?.addEventListener('click', () => modal.classList.remove('open'));
modal?.addEventListener('click', (e) => { if (e.target === modal) modal.classList.remove('open'); });

function initGlobe() {
  const container = qs('#globeContainer');
  if (!container) return;
  if (typeof THREE === 'undefined') {
    container.innerHTML = '<p style="padding:1rem;color:#8fb0d4;">Three.js unavailable.</p>';
    return;
  }

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, container.clientWidth / container.clientHeight, 0.1, 1000);
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setSize(container.clientWidth, container.clientHeight);
  container.appendChild(renderer.domElement);

  const sphere = new THREE.Mesh(
    new THREE.SphereGeometry(2.1, 50, 50),
    new THREE.MeshStandardMaterial({ color: 0x0e8fd2, emissive: 0x043449, roughness: 0.5, metalness: 0.2 })
  );
  scene.add(sphere);

  const indiaMarker = new THREE.Mesh(
    new THREE.SphereGeometry(0.08, 12, 12),
    new THREE.MeshBasicMaterial({ color: 0x5effac })
  );
  indiaMarker.position.set(0.48, 1.1, 1.55);
  sphere.add(indiaMarker);

  scene.add(new THREE.AmbientLight(0xffffff, 0.65));
  const light = new THREE.PointLight(0x18efff, 1.3);
  light.position.set(6, 5, 5);
  scene.add(light);

  camera.position.z = 6;

  function render() {
    sphere.rotation.y += 0.006;
    indiaMarker.scale.setScalar(1 + Math.sin(Date.now() * 0.004) * 0.2);
    renderer.render(scene, camera);
    requestAnimationFrame(render);
  }

  render();

  window.addEventListener('resize', () => {
    if (!container.clientWidth || !container.clientHeight) return;
    camera.aspect = container.clientWidth / container.clientHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(container.clientWidth, container.clientHeight);
  });
}

initGlobe();

const rightsText = {
  Equality: '2047 target: equal digital access, equal justice delivery, and equal opportunity pipelines.',
  Freedom: '2047 target: expressive freedom with secure civic digital rights and privacy safeguards.',
  Justice: '2047 target: faster dispute resolution through AI-assisted but human-supervised courts.',
  Education: '2047 target: universal skill-first and multilingual digital education access.'
};
qsa('#rightsCards .mini-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    qs('#rightInfo').textContent = rightsText[btn.dataset.right] || 'Civic projection loading.';
  });
});

qs('#amendRange')?.addEventListener('input', (e) => {
  const v = Number(e.target.value);
  qs('#amendValue').textContent = String(v);
  qs('#amendInfo').textContent = `Amendment ${v}: adaptive governance progress simulated for social, digital, and economic resilience.`;
});

qs('#govMode')?.addEventListener('change', (e) => {
  const val = e.target.value;
  const map = {
    'civic-ai': 'Policy efficiency index: 84/100 | citizen response latency reduced 35%',
    'federal-data': 'Policy efficiency index: 88/100 | data interoperability across states improved',
    'digital-justice': 'Policy efficiency index: 86/100 | case clearance acceleration observed'
  };
  qs('#govOutput').textContent = map[val];
});

function drawTwinHeatmap() {
  const c = qs('#twinHeatmap');
  if (!c) return;
  const ctx = c.getContext('2d');
  let t = 0;
  function frame() {
    const w = c.width;
    const h = c.height;
    ctx.clearRect(0, 0, w, h);
    for (let i = 0; i < 22; i += 1) {
      const x = (i % 6) * 60 + 20;
      const y = Math.floor(i / 6) * 45 + 20;
      const v = (Math.sin(t + i * 0.5) + 1) / 2;
      ctx.fillStyle = `rgba(${Math.floor(255 * v)}, ${Math.floor(210 - 80 * v)}, 80, 0.8)`;
      ctx.fillRect(x, y, 50, 34);
    }
    t += 0.04;
    requestAnimationFrame(frame);
  }
  frame();
}

drawTwinHeatmap();

function updateTwinMetrics() {
  const traffic = 58 + Math.floor(Math.random() * 24);
  const pollution = 28 + Math.floor(Math.random() * 22);
  const energy = 62 + Math.floor(Math.random() * 20);
  qs('#trafficVal').textContent = String(traffic);
  qs('#pollutionVal').textContent = String(pollution);
  qs('#energyUseVal').textContent = String(energy);
}
setInterval(updateTwinMetrics, 2200);
updateTwinMetrics();

function updateGridStatus() {
  const load = Number(qs('#gridLoad')?.value || 0);
  const store = Number(qs('#gridStore')?.value || 0);
  const idx = Math.min(100, Math.round((load * 0.45 + store * 0.55)));
  qs('#gridStatus').textContent = `City Health Index: ${idx}/100`;
}
qs('#gridLoad')?.addEventListener('input', updateGridStatus);
qs('#gridStore')?.addEventListener('input', updateGridStatus);
updateGridStatus();

let toll = 92;
setInterval(() => {
  toll = 85 + Math.floor(Math.random() * 18);
  qs('#tollStatus').textContent = `Toll AI throughput: ${toll} vehicles/min`;
}, 2200);

setInterval(() => {
  qs('#pulseVal').textContent = String(68 + Math.floor(Math.random() * 18));
  qs('#oxyVal').textContent = String(96 + Math.floor(Math.random() * 4));
  qs('#diseasePred').textContent = `Risk forecast: ${['Low', 'Moderate', 'Low'][Math.floor(Math.random() * 3)]} (${8 + Math.floor(Math.random() * 20)}%)`;
  qs('#soilVal').textContent = String(60 + Math.floor(Math.random() * 20));
}, 2600);

qs('#cropRange')?.addEventListener('input', (e) => {
  const v = Number(e.target.value);
  const yieldVal = (2 + v / 14).toFixed(1);
  qs('#cropYield').textContent = yieldVal;
});

qs('#damRange')?.addEventListener('input', (e) => {
  const v = Number(e.target.value);
  qs('#damStatus').textContent = v > 75 ? 'Dam release stability: High caution' : v > 45 ? 'Dam release stability: Optimal' : 'Dam release stability: Storage mode';
});

qsa('.partner').forEach((p) => {
  p.addEventListener('click', () => {
    qs('#partnerInfo').textContent = `${p.dataset.partner}: trade, space, defense, and technology collaboration active.`;
  });
});

let innovation = 0;
qs('#ideaForm')?.addEventListener('submit', (e) => {
  e.preventDefault();
  const input = qs('#ideaInput');
  const text = input.value.trim();
  if (!text) return;
  const li = document.createElement('li');
  li.textContent = text;
  qs('#ideaList').prepend(li);
  input.value = '';
  innovation += 10;
  qs('#innovationScore').textContent = `Innovation Score: ${innovation}`;
});

qs('#hackathonBtn')?.addEventListener('click', () => {
  qs('#hackathonOut').textContent = 'Hackathon running: AI mentor active, prototype score climbing, final pitch in progress.';
  setTimeout(() => {
    qs('#hackathonOut').textContent = 'Hackathon complete: team ranked in top innovation tier.';
    innovation += 20;
    qs('#innovationScore').textContent = `Innovation Score: ${innovation}`;
  }, 1400);
});

const timelineMap = {
  1947: 'Independence and constitutional nation-building phase.',
  1969: 'Industrial and institutional expansion era.',
  1991: 'Economic liberalization and global integration.',
  2008: 'Digital governance acceleration and services growth.',
  2023: 'Digital public infrastructure and startup momentum.',
  2035: 'Clean mobility and AI public systems scaling.',
  2047: 'Innovation-led high-income resilient India vision.'
};

qs('#timelineRange')?.addEventListener('input', (e) => {
  const y = Number(e.target.value);
  qs('#timelineYear').textContent = String(y);
  const nearest = Object.keys(timelineMap).map(Number).reduce((a, b) => (Math.abs(b - y) < Math.abs(a - y) ? b : a));
  qs('#timelineEvent').textContent = timelineMap[nearest];
});

function initSatelliteCanvas() {
  const c = qs('#satelliteCanvas');
  if (!c) return;
  const ctx = c.getContext('2d');
  let t = 0;
  function draw() {
    const w = c.width;
    const h = c.height;
    ctx.clearRect(0, 0, w, h);
    const cx = w * 0.32;
    const cy = h * 0.52;
    ctx.fillStyle = '#0e8fd2';
    ctx.beginPath();
    ctx.arc(cx, cy, 52, 0, Math.PI * 2);
    ctx.fill();

    const sats = [
      { rx: 130, ry: 70, speed: 1, color: '#5effac' },
      { rx: 180, ry: 90, speed: -0.7, color: '#18efff' },
      { rx: 220, ry: 110, speed: 0.5, color: '#ff9966' }
    ];

    sats.forEach((s, i) => {
      ctx.strokeStyle = 'rgba(24,239,255,0.3)';
      ctx.beginPath();
      ctx.ellipse(cx, cy, s.rx, s.ry, 0.1 * i, 0, Math.PI * 2);
      ctx.stroke();

      const a = t * s.speed + i;
      const x = cx + Math.cos(a) * s.rx;
      const y = cy + Math.sin(a) * s.ry;
      ctx.fillStyle = s.color;
      ctx.beginPath();
      ctx.arc(x, y, 5, 0, Math.PI * 2);
      ctx.fill();
    });

    ctx.fillStyle = '#d4e8ff';
    ctx.font = '14px Manrope';
    ctx.fillText('India Coverage Mesh', w * 0.58, h * 0.5);

    t += 0.02;
    requestAnimationFrame(draw);
  }
  draw();
}

initSatelliteCanvas();

const threatLevels = ['Low', 'Medium', 'High'];
setInterval(() => {
  const idx = Math.floor(Math.random() * threatLevels.length);
  qs('#threatLevel').textContent = `Threat Level: ${threatLevels[idx]}`;
  qs('#dataShield').textContent = `Shield Integrity: ${86 + Math.floor(Math.random() * 12)}%`;
  qs('#safetyUsers').textContent = `${(2.1 + Math.random() * 0.6).toFixed(1)}M`;
}, 2500);

qs('#plantTreeBtn')?.addEventListener('click', () => {
  const current = Number((qs('#treeCount').textContent || '0').replace(/,/g, ''));
  const next = current + 1000;
  qs('#treeCount').textContent = next.toLocaleString('en-US');
});

function drawBioHeat() {
  const c = qs('#bioCanvas');
  if (!c) return;
  const ctx = c.getContext('2d');
  for (let x = 0; x < c.width; x += 12) {
    for (let y = 0; y < c.height; y += 12) {
      const v = Math.random();
      ctx.fillStyle = `rgba(${Math.floor(30 + 50 * v)}, ${Math.floor(120 + 100 * v)}, ${Math.floor(40 + 60 * v)}, 0.8)`;
      ctx.fillRect(x, y, 10, 10);
    }
  }
}

drawBioHeat();

const yearRange = qs('#yearRange');
const yearValue = qs('#yearValue');
const gdpValue = qs('#gdpValue');
const popValue = qs('#popValue');
const litValue = qs('#litValue');
const expValue = qs('#expValue');
const defValue = qs('#defValue');
const growthCanvas = qs('#growthChart');

function lerp(a, b, t) { return a + (b - a) * t; }
function growthData(year) {
  const t = (year - 2023) / (2047 - 2023);
  return {
    gdp: lerp(3.4, 35, t),
    pop: lerp(1.42, 1.55, t),
    lit: lerp(77, 98, t),
    exp: lerp(0.77, 8.8, t),
    def: Math.round(lerp(45, 99, t))
  };
}

function drawGrowth(year) {
  if (!growthCanvas) return;
  const d = growthData(year);
  const ctx = growthCanvas.getContext('2d');
  const w = growthCanvas.width;
  const h = growthCanvas.height;
  ctx.clearRect(0, 0, w, h);
  const values = [d.gdp / 35, d.pop / 1.55, d.lit / 100, d.exp / 8.8, d.def / 100];
  const labels = ['GDP', 'POP', 'LIT', 'EXP', 'DEF'];
  values.forEach((v, i) => {
    const x = 90 + i * 170;
    const barH = v * 170;
    const y = h - 40 - barH;
    const grad = ctx.createLinearGradient(0, y, 0, h - 40);
    grad.addColorStop(0, '#18efff');
    grad.addColorStop(1, '#59ffac');
    ctx.fillStyle = grad;
    ctx.fillRect(x, y, 72, barH);
    ctx.fillStyle = '#d9ecff';
    ctx.font = '14px Manrope';
    ctx.fillText(labels[i], x + 18, h - 14);
  });
}

function updateGrowth(year) {
  const d = growthData(year);
  yearValue.textContent = year;
  gdpValue.textContent = `$${d.gdp.toFixed(1)}T`;
  popValue.textContent = `${d.pop.toFixed(2)}B`;
  litValue.textContent = `${Math.round(d.lit)}%`;
  expValue.textContent = `$${(d.exp * 1000).toFixed(0)}B`;
  defValue.textContent = d.def;
  drawGrowth(year);
}

yearRange?.addEventListener('input', () => updateGrowth(Number(yearRange.value)));
updateGrowth(2023);

qs('#buildBtn')?.addEventListener('click', () => {
  const budget = Number(qs('#budgetInput')?.value || 0);
  const tech = Number(qs('#techLevel')?.value || 0);
  const energyType = qs('#energyType')?.value || 'Solar';
  const edu = qs('#eduModel')?.value || 'AI Classroom';
  const gdp = (budget * 0.03 + tech * 1.8).toFixed(1);
  const happy = Math.min(100, Math.round(55 + tech * 3 + budget / 35));
  qs('#buildOutput').textContent = `Growth Prediction: +${(gdp)}% | Happiness Index: ${happy}/100 | GDP Impact: ${Math.round(budget * 0.8)}B | Energy: ${energyType} | Education: ${edu}`;
});

qs('#ruralRange')?.addEventListener('input', (e) => {
  qs('#ruralOut').textContent = `Reach: ${e.target.value}%`;
});

qs('#translateLang')?.addEventListener('change', (e) => {
  const lang = e.target.value;
  const map = {
    en: 'Future India 2047 builds innovation, equality, and sustainability for every citizen.',
    hi: 'Bharat 2047 navachar, samanta aur sustainable vikas ko har nagrik tak le jata hai.',
    ta: 'India 2047 puthumai, samathuvam, matrum sustainable valarchi anaivarukkum.',
    bn: 'India 2047 protiti nagoriker jonno notunota, somota o sustainability toiri kore.',
    mr: 'India 2047 pratyek nagrikasathi navakalpana, samata ani sustainable vikas ghadavte.'
  };
  qs('#translateOut').textContent = map[lang];
});
qs('#translateLang')?.dispatchEvent(new Event('change'));

qsa('.disaster-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    const type = btn.dataset.type;
    if (type === 'earthquake') {
      qs('#disasterOut').textContent = 'Earthquake alert simulated: drones, med units, and command AI deployed in 90 seconds.';
    } else {
      qs('#disasterOut').textContent = 'Flood rescue mission simulated: autonomous drone raft routes activated.';
    }
  });
});

setInterval(() => {
  const solar = qs('#solarProg');
  const wind = qs('#windProg');
  const hydro = qs('#hydrogenProg');
  solar.value = Math.min(100, Math.max(20, solar.value + (Math.random() * 10 - 5)));
  wind.value = Math.min(100, Math.max(20, wind.value + (Math.random() * 10 - 5)));
  hydro.value = Math.min(100, Math.max(20, hydro.value + (Math.random() * 10 - 5)));
  qs('#powerAi').textContent = `Power AI routing: ${['Stable', 'Optimizing', 'Balanced'][Math.floor(Math.random() * 3)]}`;
}, 2200);

const rocket = qs('#rocket');
qs('#launchBtn')?.addEventListener('click', () => {
  rocket?.classList.remove('launch');
  void rocket?.offsetWidth;
  rocket?.classList.add('launch');
  setTimeout(() => rocket?.classList.remove('launch'), 2600);
});

function initOrbit() {
  const c = qs('#orbitCanvas');
  if (!c) return;
  const ctx = c.getContext('2d');
  let t = 0;
  function draw() {
    const w = c.width;
    const h = c.height;
    ctx.clearRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(24,239,255,0.45)';
    ctx.beginPath();
    ctx.ellipse(w / 2, h / 2, 170, 80, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(w / 2, h / 2, 220, 110, 0.2, 0, Math.PI * 2);
    ctx.stroke();
    const sx = w / 2 + Math.cos(t) * 170;
    const sy = h / 2 + Math.sin(t) * 80;
    ctx.fillStyle = '#5effac';
    ctx.beginPath();
    ctx.arc(sx, sy, 5, 0, Math.PI * 2);
    ctx.fill();
    const mx = w / 2 + Math.cos(-t * 0.6) * 220;
    const my = h / 2 + Math.sin(-t * 0.6) * 110;
    ctx.fillStyle = '#ff9966';
    ctx.beginPath();
    ctx.arc(mx, my, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#18efff';
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, 12, 0, Math.PI * 2);
    ctx.fill();
    t += 0.02;
    requestAnimationFrame(draw);
  }
  draw();
}
initOrbit();

qs('#downloadBtn')?.addEventListener('click', () => {
  qs('#notifyOut').textContent = 'App package simulation ready. Download starts in production build.';
});
qs('#notifyBtn')?.addEventListener('click', () => {
  qs('#notifyOut').textContent = 'Push: "Smart City Traffic Optimized by 13% today."';
});

let quizScore = 0;
const quiz = [
  { q: 'Which stack powers smart governance at scale?', o: ['AI + Digital Public Infra', 'Manual Paper Systems', 'Offline-only model'], a: 0 },
  { q: 'Which sector drives green transition by 2047?', o: ['Renewables + Storage', 'Coal-only growth', 'Diesel expansion'], a: 0 },
  { q: 'What improves city emergency response?', o: ['AI command + drones', 'No telemetry', 'Static plans'], a: 0 }
];
let quizIdx = 0;

function renderQuiz() {
  const item = quiz[quizIdx % quiz.length];
  qs('#quizQ').textContent = item.q;
  const box = qs('#quizOptions');
  box.innerHTML = '';
  item.o.forEach((opt, idx) => {
    const b = document.createElement('button');
    b.textContent = opt;
    b.addEventListener('click', () => {
      if (idx === item.a) quizScore += 10;
      quizIdx += 1;
      qs('#quizScore').textContent = String(quizScore);
      qs('#leaderboard').textContent = `You - ${quizScore} pts`;
      qs('#badgeOut').textContent = quizScore >= 50 ? 'Badge: Vision Architect' : quizScore >= 20 ? 'Badge: Innovation Cadet' : 'Badge: Emerging Visionary';
      renderQuiz();
    });
    box.appendChild(b);
  });
}
renderQuiz();

qs('#pledgeForm')?.addEventListener('submit', (e) => {
  e.preventDefault();
  const name = qs('#pledgeName').value.trim();
  if (!name) return;
  qs('#pledgeOut').textContent = `${name} pledged for an innovative, inclusive, and sustainable India 2047.`;
  qs('#pledgeName').value = '';
});

qs('#loginForm')?.addEventListener('submit', (e) => {
  e.preventDefault();
  const user = qs('#loginUser').value.trim();
  const pass = qs('#loginPass').value.trim();
  if (!user || !pass) return;
  completeAuth(user);
  qs('#loginPass').value = '';
});

qs('#authLoginForm')?.addEventListener('submit', (e) => {
  e.preventDefault();
  const user = qs('#authLoginUser').value.trim();
  const pass = qs('#authLoginPass').value.trim();
  if (!user || !pass) return;
  completeAuth(user);
});

qs('#authSignupForm')?.addEventListener('submit', (e) => {
  e.preventDefault();
  const name = qs('#authSignupName').value.trim();
  const user = qs('#authSignupUser').value.trim();
  const pass = qs('#authSignupPass').value.trim();
  if (!name || !user || !pass) return;
  completeAuth(user);
  authStatus.textContent = `Welcome ${name}. Account created and full data unlocked.`;
});

function drawAnalytics() {
  const c = qs('#analyticsCanvas');
  if (!c) return;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, c.width, c.height);
  for (let i = 0; i < 6; i += 1) {
    const h = 30 + Math.random() * 90;
    const x = 18 + i * 42;
    const y = c.height - h - 12;
    const grad = ctx.createLinearGradient(0, y, 0, c.height);
    grad.addColorStop(0, '#18efff');
    grad.addColorStop(1, '#59ffac');
    ctx.fillStyle = grad;
    ctx.fillRect(x, y, 24, h);
  }
}
setInterval(drawAnalytics, 2400);
drawAnalytics();

const countdownEl = qs('#countdownValue');
function updateCountdown() {
  const target = new Date('2047-08-15T00:00:00+05:30').getTime();
  const now = Date.now();
  const diff = Math.max(0, target - now);
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hrs = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const mins = Math.floor((diff / (1000 * 60)) % 60);
  const sec = Math.floor((diff / 1000) % 60);
  countdownEl.textContent = `${days}d ${hrs}h ${mins}m ${sec}s to 15 Aug 2047`;
}
setInterval(updateCountdown, 1000);
updateCountdown();

function fireworkBurst() {
  const c = qs('#fireworksCanvas');
  if (!c) return;
  const ctx = c.getContext('2d');
  const parts = Array.from({ length: 80 }, () => ({
    x: c.width / 2,
    y: c.height / 2,
    vx: (Math.random() - 0.5) * 8,
    vy: (Math.random() - 0.5) * 8,
    life: Math.random() * 45 + 30
  }));
  function anim() {
    ctx.fillStyle = 'rgba(1,8,22,0.25)';
    ctx.fillRect(0, 0, c.width, c.height);
    parts.forEach((p) => {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.03;
      p.life -= 1;
      ctx.fillStyle = `hsla(${(p.life * 10) % 360},100%,65%,0.9)`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 2.3, 0, Math.PI * 2);
      ctx.fill();
    });
    if (parts.some((p) => p.life > 0)) requestAnimationFrame(anim);
  }
  anim();
}

qs('#fireworksBtn')?.addEventListener('click', () => {
  fireworkBurst();
  setTimeout(fireworkBurst, 340);
  setTimeout(fireworkBurst, 680);
});

const chatToggle = qs('#chatToggle');
const chatWidget = qs('#chatWidget');
const chatClose = qs('#chatClose');
const chatLog = qs('#chatLog');
chatToggle?.addEventListener('click', () => chatWidget?.classList.toggle('open'));
chatClose?.addEventListener('click', () => chatWidget?.classList.remove('open'));

function pushChat(type, text) {
  const d = document.createElement('div');
  d.className = `msg ${type}`;
  d.textContent = text;
  chatLog.appendChild(d);
  chatLog.scrollTop = chatLog.scrollHeight;
}

function botReply(q) {
  const s = q.toLowerCase();
  if (/career|skill|salary|job/.test(s)) return 'Top 2047 paths: AI architect, robotics engineer, climate data scientist, cyber defense specialist, and space systems analyst.';
  if (/quiz|question/.test(s)) return 'Quiz: Which platform enables scale governance? AI + DPI or manual-only systems?';
  if (/smart|city|transport/.test(s)) return 'Smart cities use digital twins, AI signals, autonomous fleets, and predictive utility networks.';
  if (/space|satellite|mars|moon/.test(s)) return 'Space roadmap: reusable launch systems, dense satellite meshes, lunar habitat trials, and Mars research labs.';
  return 'India 2047 vision combines innovation economy, clean infrastructure, digital governance, and inclusive prosperity.';
}

qs('#chatForm')?.addEventListener('submit', (e) => {
  e.preventDefault();
  const input = qs('#chatInput');
  const text = input.value.trim();
  if (!text) return;
  pushChat('user', text);
  input.value = '';
  setTimeout(() => pushChat('bot', botReply(text)), 320);
});

let audioCtx;
let osc;
let gain;
qs('#musicBtn')?.addEventListener('click', () => {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    osc = audioCtx.createOscillator();
    gain = audioCtx.createGain();
    osc.type = 'triangle';
    osc.frequency.value = 98;
    gain.gain.value = 0.025;
    osc.connect(gain).connect(audioCtx.destination);
    osc.start();
    qs('#musicBtn').textContent = 'Anthem Ambient: ON';
  } else if (gain.gain.value > 0) {
    gain.gain.value = 0;
    qs('#musicBtn').textContent = 'Anthem Ambient: OFF';
  } else {
    gain.gain.value = 0.025;
    qs('#musicBtn').textContent = 'Anthem Ambient: ON';
  }
});

function speakIntro() {
  if (!('speechSynthesis' in window)) return;
  const msg = new SpeechSynthesisUtterance('Welcome to Future India 2047. Explore the innovation command center.');
  msg.rate = 0.95;
  msg.pitch = 1.03;
  speechSynthesis.cancel();
  speechSynthesis.speak(msg);
}

qs('#narrationBtn')?.addEventListener('click', speakIntro);
setTimeout(speakIntro, 1800);

const voiceStatus = qs('#voiceStatus');
qs('#voiceCmdBtn')?.addEventListener('click', () => {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) {
    if (voiceStatus) voiceStatus.textContent = 'Speech recognition not supported in this browser.';
    return;
  }
  const rec = new SR();
  rec.lang = 'en-IN';
  rec.maxAlternatives = 1;
  rec.interimResults = false;
  if (voiceStatus) voiceStatus.textContent = 'Listening...';
  rec.start();

  rec.onresult = (event) => {
    const text = event.results[0][0].transcript.toLowerCase();
    if (voiceStatus) voiceStatus.textContent = `Heard: ${text}`;
    if (text.includes('smart city')) qs('#transport')?.scrollIntoView({ behavior: 'smooth' });
    if (text.includes('space')) qs('#space')?.scrollIntoView({ behavior: 'smooth' });
    if (text.includes('constitution')) qs('#constitution')?.scrollIntoView({ behavior: 'smooth' });
    if (text.includes('growth')) qs('#growth')?.scrollIntoView({ behavior: 'smooth' });
    if (text.includes('green india')) qs('#energyRoom')?.scrollIntoView({ behavior: 'smooth' });
  };

  rec.onerror = () => {
    if (voiceStatus) voiceStatus.textContent = 'Voice command failed. Try again.';
  };
});

const i18n = {
  en: {
    eyebrow: 'Viksit Bharat Mission',
    hero_title: 'Future India Vision 2047',
    hero_sub: 'A premium immersive command interface for smart governance, innovation economy, resilient infrastructure, and inclusive growth by 2047.'
  },
  hi: {
    eyebrow: 'Viksit Bharat Mission Hindi',
    hero_title: 'Future India Vision 2047 Hindi',
    hero_sub: 'Smart governance aur samaveshi vikas ke liye Bharat 2047 ka drishtikon.'
  },
  ta: {
    eyebrow: 'Viksit Bharat Mission Tamil',
    hero_title: 'Future India Vision 2047 Tamil',
    hero_sub: 'Smart governance matrum valarchi nokki India 2047 vision.'
  },
  bn: {
    eyebrow: 'Viksit Bharat Mission Bengali',
    hero_title: 'Future India Vision 2047 Bengali',
    hero_sub: 'Smart governance ebong inclusive growth er jonno India 2047 drishti.'
  },
  mr: {
    eyebrow: 'Viksit Bharat Mission Marathi',
    hero_title: 'Future India Vision 2047 Marathi',
    hero_sub: 'Smart governance ani samaveshak vikas sathi India 2047 drushtikon.'
  }
};

qs('#languageSwitch')?.addEventListener('change', (e) => {
  const lang = e.target.value;
  qsa('[data-i18n]').forEach((el) => {
    const key = el.dataset.i18n;
    el.textContent = i18n[lang][key] || i18n.en[key] || el.textContent;
  });
});

qs('#themeToggle')?.addEventListener('click', () => {
  const light = document.body.getAttribute('data-theme') === 'light';
  if (light) document.body.removeAttribute('data-theme');
  else document.body.setAttribute('data-theme', 'light');
});

menuToggle?.addEventListener('click', () => {
  const open = mainNav?.classList.toggle('open');
  menuToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
  menuToggle.textContent = open ? '✕' : '☰';
});

navLinks.forEach((link) => {
  link.addEventListener('click', () => {
    if (window.innerWidth <= 700) {
      mainNav?.classList.remove('open');
      menuToggle?.setAttribute('aria-expanded', 'false');
      if (menuToggle) menuToggle.textContent = '☰';
    }
  });
});

function drawInnovationHeatmap() {
  const c = qs('#innovationMapCanvas');
  if (!c) return;
  const ctx = c.getContext('2d');
  let t = 0;
  function frame() {
    ctx.clearRect(0, 0, c.width, c.height);
    for (let i = 0; i < 20; i += 1) {
      const x = 20 + (i % 5) * 58;
      const y = 20 + Math.floor(i / 5) * 42;
      const v = (Math.sin(t + i * 0.6) + 1) / 2;
      ctx.fillStyle = `rgba(${Math.floor(60 + 180 * v)}, ${Math.floor(140 + 70 * v)}, 255, 0.8)`;
      ctx.fillRect(x, y, 48, 32);
    }
    t += 0.05;
    requestAnimationFrame(frame);
  }
  frame();
}
drawInnovationHeatmap();

function drawRupeeLedger() {
  const c = qs('#rupeeLedgerCanvas');
  if (!c) return;
  const ctx = c.getContext('2d');
  let phase = 0;
  function frame() {
    ctx.clearRect(0, 0, c.width, c.height);
    for (let i = 0; i < 9; i += 1) {
      const y = 20 + i * 18;
      const w = 70 + Math.abs(Math.sin(phase + i * 0.6)) * 180;
      ctx.fillStyle = 'rgba(89,255,172,0.55)';
      ctx.fillRect(20, y, w, 10);
    }
    phase += 0.04;
    requestAnimationFrame(frame);
  }
  frame();
}
drawRupeeLedger();

qs('#txnBtn')?.addEventListener('click', () => {
  const from = qs('#txnFrom')?.value.trim();
  const to = qs('#txnTo')?.value.trim();
  const amt = Number(qs('#txnAmt')?.value || 0);
  if (!from || !to || !amt) return;
  qs('#txnOut').textContent = `Transaction success: ${amt} eINR from ${from} to ${to}.`;
  qs('#taxOut').textContent = `AI tax automation: ${Math.round(amt * 0.02)} eINR assessed and logged.`;
});

function drawSkillHeat() {
  const c = qs('#skillHeatCanvas');
  if (!c) return;
  const ctx = c.getContext('2d');
  for (let x = 0; x < c.width; x += 16) {
    for (let y = 0; y < c.height; y += 16) {
      const v = Math.random();
      ctx.fillStyle = `rgba(${Math.floor(20 + 140 * v)}, ${Math.floor(180 + 60 * v)}, ${Math.floor(120 + 80 * (1 - v))}, 0.85)`;
      ctx.fillRect(x, y, 14, 14);
    }
  }
}
drawSkillHeat();

qs('#skillRoadmapBtn')?.addEventListener('click', () => {
  const path = qs('#skillPath')?.value || 'AI Engineer';
  qs('#skillRoadmapOut').textContent = `${path} roadmap: Foundation -> Applied projects -> Domain specialization -> Leadership track.`;
  qs('#skillGapOut').textContent = `Skill gap: ${18 + Math.floor(Math.random() * 24)}%`;
});

setInterval(() => {
  const heart = 68 + Math.floor(Math.random() * 20);
  const eta = 4 + Math.floor(Math.random() * 7);
  qs('#patientHeart').textContent = String(heart);
  qs('#medDroneEta').textContent = String(eta).padStart(2, '0');
  qs('#diagOut').textContent = `Diagnosis confidence: ${90 + Math.floor(Math.random() * 9)}%`;
  qs('#surgeryOut').textContent = `Robot arm precision: ${95 + Math.floor(Math.random() * 5)}%`;
}, 2300);

setInterval(() => {
  qs('#infraHighway').textContent = `Coverage: ${60 + Math.floor(Math.random() * 25)}%`;
  qs('#infraRiver').textContent = `Progress: ${45 + Math.floor(Math.random() * 20)}%`;
  qs('#infraSolar').textContent = `Output Index: ${55 + Math.floor(Math.random() * 30)}`;
}, 2600);

function drawRadar() {
  const c = qs('#radarCanvas');
  if (!c) return;
  const ctx = c.getContext('2d');
  let a = 0;
  function frame() {
    ctx.clearRect(0, 0, c.width, c.height);
    const cx = c.width / 2;
    const cy = c.height / 2;
    [30, 55, 80].forEach((r) => {
      ctx.strokeStyle = 'rgba(24,239,255,0.35)';
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    });
    ctx.strokeStyle = 'rgba(89,255,172,0.9)';
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(a) * 90, cy + Math.sin(a) * 90);
    ctx.stroke();
    a += 0.08;
    requestAnimationFrame(frame);
  }
  frame();
}
drawRadar();

setInterval(() => {
  qs('#swarmOut').textContent = `Swarm readiness: ${82 + Math.floor(Math.random() * 16)}%`;
  qs('#cyberShieldOut').textContent = `Shield status: ${['Active', 'Hardened', 'Adaptive'][Math.floor(Math.random() * 3)]}`;
  qs('#verticalFarmOut').textContent = `Tower productivity: ${68 + Math.floor(Math.random() * 22)}%`;
  qs('#hydroponicOut').textContent = `Nutrient efficiency: ${80 + Math.floor(Math.random() * 18)}%`;
  qs('#foodSupplyOut').textContent = `Waste reduction: ${34 + Math.floor(Math.random() * 16)}%`;
}, 2500);

let votes = 0;
qs('#voteBtn')?.addEventListener('click', () => {
  votes += 1;
  qs('#voteOut').textContent = `Votes recorded: ${votes}`;
});
qs('#policySelect')?.addEventListener('change', (e) => {
  const p = e.target.value;
  const out = {
    'Education Boost': 'Policy result: literacy +12, productivity +8, equity +7',
    'Green Energy Push': 'Policy result: emissions -16, health index +6, energy security +10',
    'Tech Manufacturing': 'Policy result: exports +14, jobs +9, innovation +11'
  };
  qs('#policyOut').textContent = out[p];
  qs('#corruptionOut').textContent = `Reduction score: ${42 + Math.floor(Math.random() * 20)}%`;
});
qs('#policySelect')?.dispatchEvent(new Event('change'));

const storyLines = qsa('#docStory p');
const storyObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) {
      storyLines.forEach((p) => p.classList.remove('active'));
      entry.target.classList.add('active');
    }
  });
}, { threshold: 0.85 });
storyLines.forEach((p) => storyObserver.observe(p));

function updateRankings() {
  const bars = [
    ['#rankGdp', 72],
    ['#rankInnovation', 68],
    ['#rankEducation', 70],
    ['#rankSpace', 76],
    ['#rankEnergy', 66]
  ];
  bars.forEach(([id, base]) => {
    const el = qs(id);
    if (el) el.style.width = `${base + Math.floor(Math.random() * 18)}%`;
  });
}
setInterval(updateRankings, 3000);
updateRankings();

setInterval(() => {
  qs('#houseOut').textContent = `Build time reduced ${35 + Math.floor(Math.random() * 20)}%`;
  qs('#cementOut').textContent = `Carbon intensity down ${25 + Math.floor(Math.random() * 20)}%`;
  qs('#quakeOut').textContent = `Resilience index: ${85 + Math.floor(Math.random() * 15)}/100`;
  qs('#seaMiningOut').textContent = `Resource mission status: ${['Pilot', 'Expanded Pilot', 'Scaled'][Math.floor(Math.random() * 3)]}`;
  qs('#marineOut').textContent = `Protection index: ${66 + Math.floor(Math.random() * 20)}%`;
  qs('#coastalOut').textContent = `Coastal resilience score: ${75 + Math.floor(Math.random() * 18)}`;
}, 2800);

function drawRuralCoverage() {
  const c = qs('#ruralCoverageCanvas');
  if (!c) return;
  const ctx = c.getContext('2d');
  let t = 0;
  function frame() {
    ctx.clearRect(0, 0, c.width, c.height);
    for (let i = 0; i < 18; i += 1) {
      const x = 20 + i * 50;
      const h = 40 + (Math.sin(t + i * 0.4) + 1) * 40;
      ctx.fillStyle = 'rgba(24,239,255,0.7)';
      ctx.fillRect(x, c.height - h - 20, 24, h);
    }
    t += 0.05;
    requestAnimationFrame(frame);
  }
  frame();
}
drawRuralCoverage();

setInterval(() => {
  const h2 = qs('#h2Plant');
  const ev = qs('#evGrid');
  if (!h2 || !ev) return;
  h2.value = Math.min(100, Math.max(25, h2.value + (Math.random() * 8 - 4)));
  ev.value = Math.min(100, Math.max(30, ev.value + (Math.random() * 8 - 4)));
  qs('#h2Out').textContent = `Hydrogen routing: ${['Optimizing', 'Stable', 'Adaptive'][Math.floor(Math.random() * 3)]}`;
}, 2200);

qs('#bookSpaceBtn')?.addEventListener('click', () => {
  const name = qs('#spaceName')?.value.trim();
  const cls = qs('#spaceClass')?.value || 'Orbital Tour';
  if (!name) return;
  qs('#spaceBookOut').textContent = `Ticket reserved for ${name} | Package: ${cls}`;
});

function drawBiotech() {
  const c = qs('#biotechCanvas');
  if (!c) return;
  const ctx = c.getContext('2d');
  for (let i = 0; i < 18; i += 1) {
    const x = 20 + i * 16;
    const y = 30 + Math.sin(i * 0.8) * 18;
    ctx.fillStyle = 'rgba(89,255,172,0.75)';
    ctx.beginPath();
    ctx.arc(x, 80 + y, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(24,239,255,0.75)';
    ctx.beginPath();
    ctx.arc(x, 120 - y, 4, 0, Math.PI * 2);
    ctx.fill();
  }
}
drawBiotech();

function updatePolicyCalc() {
  const e = Number(qs('#policyEdu')?.value || 0);
  const d = Number(qs('#policyDef')?.value || 0);
  const t = Number(qs('#policyTech')?.value || 0);
  const gdp = (e * 0.12 + d * 0.1 + t * 0.2).toFixed(1);
  const happy = Math.round(45 + e * 0.25 + t * 0.2 - d * 0.05);
  const innov = Math.round(35 + t * 0.5 + e * 0.2);
  qs('#policyCalcOut').textContent = `GDP impact: +${gdp}% | Happiness: ${Math.max(0, Math.min(100, happy))}/100 | Innovation growth: ${Math.max(0, Math.min(100, innov))}/100`;
}
['#policyEdu', '#policyDef', '#policyTech'].forEach((id) => qs(id)?.addEventListener('input', updatePolicyCalc));
updatePolicyCalc();

const game = { economy: 50, pollution: 50, tech: 50, happiness: 50 };
function renderGameState() {
  qs('#gameState').textContent = `Economy: ${game.economy} | Pollution: ${game.pollution} | Tech: ${game.tech} | Happiness: ${game.happiness}`;
}
qsa('.game-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    const act = btn.dataset.act;
    if (act === 'economy') { game.economy += 8; game.happiness += 2; game.pollution += 4; }
    if (act === 'pollution') { game.pollution -= 10; game.happiness += 4; game.economy -= 2; }
    if (act === 'tech') { game.tech += 9; game.economy += 5; game.happiness += 1; }
    Object.keys(game).forEach((k) => { game[k] = Math.max(0, Math.min(100, game[k])); });
    renderGameState();
  });
});
renderGameState();

qs('#smartCity3dBtn')?.addEventListener('click', () => { qs('#smartCity3dOut').textContent = '3D smart city preview launched (simulation).'; });
qs('#vrClassBtn')?.addEventListener('click', () => { qs('#vrClassOut').textContent = 'VR classroom simulation activated.'; });
qs('#arMonumentBtn')?.addEventListener('click', () => { qs('#arMonumentOut').textContent = 'AR monument viewer simulation activated.'; });

setInterval(() => {
  ['#missionRenew', '#missionLiteracy', '#missionPoverty', '#missionStartup'].forEach((id) => {
    const el = qs(id);
    if (!el) return;
    el.value = Math.min(100, Math.max(35, el.value + (Math.random() * 6 - 3)));
  });
}, 2400);

qs('#citizenIdeaForm')?.addEventListener('submit', (e) => {
  e.preventDefault();
  const text = qs('#citizenIdeaInput')?.value.trim();
  if (!text) return;
  const li = document.createElement('li');
  li.textContent = `Idea: ${text}`;
  qs('#pledgeWall').prepend(li);
  qs('#citizenIdeaInput').value = '';
});
qs('#volunteerForm')?.addEventListener('submit', (e) => {
  e.preventDefault();
  const name = qs('#volunteerName')?.value.trim();
  if (!name) return;
  const li = document.createElement('li');
  li.textContent = `Volunteer: ${name}`;
  qs('#pledgeWall').prepend(li);
  qs('#volunteerName').value = '';
});

function drawRealtime() {
  const c = qs('#realtimeCanvas');
  if (!c) return;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, c.width, c.height);
  for (let i = 0; i < 26; i += 1) {
    const x = 20 + i * 34;
    const h = 30 + Math.random() * 140;
    ctx.fillStyle = 'rgba(24,239,255,0.72)';
    ctx.fillRect(x, c.height - h - 12, 16, h);
  }
}
setInterval(() => {
  qs('#stockOut').textContent = `Index: ${9800 + Math.floor(Math.random() * 900)}`;
  qs('#tradeOut').textContent = `Balance: +${90 + Math.floor(Math.random() * 80)}B`;
  qs('#budgetOut').textContent = `Utilization: ${58 + Math.floor(Math.random() * 22)}%`;
  drawRealtime();
}, 2300);
drawRealtime();

function hydrateSecureDashboard() {
  const user = localStorage.getItem('fi_user');
  const score = Number(qs('#quizScore')?.textContent || 0);
  if (user) {
    qs('#userProfileOut').textContent = `User: ${user}`;
    qs('#progressOut').textContent = `Module completion: ${Math.min(100, 35 + Math.floor(score / 2))}%`;
    qs('#savedOut').textContent = `Quiz achievements: ${score} pts | Career predictions saved`;
  } else {
    qs('#userProfileOut').textContent = 'Guest user';
    qs('#progressOut').textContent = 'Module completion: 0%';
    qs('#savedOut').textContent = 'Login to save achievements.';
  }
}
hydrateSecureDashboard();

qsa('.collab').forEach((node) => {
  node.addEventListener('click', () => {
    qs('#collabOut').textContent = `${node.dataset.collab}: active strategic collaboration channel.`;
  });
});

qs('#feedbackBtn')?.addEventListener('click', () => {
  const idea = qs('#feedbackInput')?.value.trim();
  if (!idea) return;
  const score = 55 + Math.floor(Math.random() * 45);
  qs('#feedbackOut').textContent = `Feasibility Score: ${score}/100 | Recommendation: ${score > 78 ? 'Fast-track pilot' : score > 62 ? 'Refine and re-test' : 'Needs stronger execution model'}`;
});

function drawSandboxGraph(values) {
  const c = qs('#sbCanvas');
  if (!c) return;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, c.width, c.height);
  values.forEach((v, i) => {
    const x = 120 + i * 240;
    const h = v * 1.6;
    ctx.fillStyle = i === 0 ? '#18efff' : i === 1 ? '#ff9966' : '#59ffac';
    ctx.fillRect(x, c.height - h - 20, 80, h);
  });
}

qs('#sbGenerate')?.addEventListener('click', () => {
  const e = qs('#sbEnergy')?.value || 'Solar';
  const t = qs('#sbTransport')?.value || 'EV + Metro';
  const ed = qs('#sbEducation')?.value || 'AI-First';
  const ai = Number(qs('#sbAi')?.value || 7);
  const growth = Math.round(52 + ai * 4 + Math.random() * 12);
  const pollution = Math.round(80 - ai * 3 - Math.random() * 12);
  const rank = Math.max(1, Math.round(25 - ai - Math.random() * 8));
  qs('#sbOut').textContent = `Energy: ${e} | Transport: ${t} | Education: ${ed} | Growth: ${growth}/100 | Pollution: ${Math.max(10, pollution)}/100 | Global Rank: #${rank}`;
  drawSandboxGraph([growth, Math.max(10, pollution), 100 - rank * 2]);
});
qs('#sbGenerate')?.click();
