import { HEIGHT, PAD, WIDTH, WORLD, alien, crew, ground, landscape, pad, randomSource, ship } from "./art.js";
import { Flight, GOAL, HULL, clamp } from "./flight.js";

const find = id => document.getElementById(id);
const screen = find("screen");
const ctx = screen.getContext("2d");
const cabinet = screen.parentElement;
const hud = find("hud");
const radar = find("radar");
const radarCtx = radar.getContext("2d");
const overlay = find("overlay");
const action = find("action");
const pause = find("pause");
const sound = find("sound");
const signal = find("signal");
const touchControls = find("touch-controls");
const coarse = matchMedia("(pointer: coarse)");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

const flightKeys = new Set(["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "KeyA", "KeyD", "KeyW", "KeyS", "Space"]);
const pressed = new Set();
const touchPointers = new Map();
const particles = [];
const sparks = randomSource(1053);

let flight;
let mode = "intro";
let displayWidth = WIDTH;
let previousFrame = 0;
let introTime = 0;
let notificationUntil = 0;
let audio;
let muted = false;

try {
  muted = localStorage.getItem("sketchbook-muted") === "true";
} catch {
  // Keep the sound control available when browser storage is restricted.
}

const tones = {
  shoot: [[410, 250, .1, 0, .037]],
  damage: [[160, 66, .22, 0, .10]],
  hit: [[145, 81, .15, 0, .075]],
  pickup: [[492, 660, .13, 0, .085]],
  release: [[360, 440, .13, 0, .08]],
  rescue: [[392, 392, .12, 0, .08], [523, 523, .12, .11, .08], [659, 659, .19, .22, .08]],
  abduct: [[310, 195, .31, 0, .058]],
  escape: [[230, 116, .31, 0, .09]],
  won: [[440, 440, .13, 0, .075], [554, 554, .13, .12, .075], [659, 659, .13, .24, .075], [880, 880, .32, .36, .075]],
  lost: [[246, 246, .16, 0, .07], [185, 185, .16, .14, .07], [123, 102, .28, .28, .07]],
};

function unlockAudio() {
  if (muted || !window.AudioContext) return;
  try {
    audio ??= new AudioContext();
    if (audio.state === "suspended") audio.resume().catch(() => {});
  } catch {
    // The simulation and controls also work without an audio device.
  }
}

function playTone(type) {
  if (muted || audio?.state !== "running") return;
  for (const [from, to, duration, offset, level] of tones[type]) {
    const start = audio.currentTime + offset;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = ["shoot", "hit", "damage"].includes(type) ? "triangle" : "sine";
    osc.frequency.setValueAtTime(from, start);
    osc.frequency.exponentialRampToValueAtTime(to, start + duration);
    gain.gain.setValueAtTime(.001, start);
    gain.gain.exponentialRampToValueAtTime(level, start + .015);
    gain.gain.exponentialRampToValueAtTime(.001, start + duration);
    osc.connect(gain).connect(audio.destination);
    osc.start(start);
    osc.stop(start + duration + .01);
  }
}

function updateSound() {
  sound.setAttribute("aria-pressed", String(!muted));
  find("sound-state").textContent = muted ? "off" : "on";
}

function toggleSound() {
  muted = !muted;
  updateSound();
  try {
    localStorage.setItem("sketchbook-muted", String(muted));
  } catch {
    // The selection remains active through this visit.
  }
  if (!muted) unlockAudio();
}

function clearInput() {
  pressed.clear();
  for (const button of touchPointers.values()) button.classList.remove("held");
  touchPointers.clear();
}

function updateHud() {
  const hull = find("hull");
  const pips = hull.children;
  for (let index = 0; index < HULL; index++) pips[index].classList.toggle("empty", index >= flight.ship.hull);
  hull.setAttribute("aria-label", `${flight.ship.hull} of ${HULL} hull points`);
  find("rescued").textContent = `${flight.rescued} / ${GOAL}`;
}

function announce(text, seconds = 2.8) {
  signal.hidden = false;
  signal.textContent = text;
  notificationUntil = flight.time + seconds;
}

function setMode(next) {
  mode = next;
  cabinet.dataset.mode = next;
  const running = next === "playing";
  const pausable = running || next === "paused";
  overlay.hidden = running;
  hud.hidden = !pausable;
  touchControls.hidden = !(running && coarse.matches);
  pause.disabled = !pausable;
  pause.setAttribute("aria-label", next === "paused" ? "Resume game" : "Pause game");
  if (running) {
    screen.focus({ preventScroll: true });
  } else {
    signal.hidden = true;
    action.focus({ preventScroll: true });
  }
}

function start() {
  unlockAudio();
  clearInput();
  flight = new Flight(displayWidth);
  particles.length = 0;
  setMode("playing");
  updateHud();
  announce("Find the stranded crew and return them to the pad", 4);
}

function togglePause() {
  if (mode === "paused") {
    clearInput();
    setMode("playing");
    return;
  }
  if (mode !== "playing") return;
  clearInput();
  find("eyebrow").lastChild.textContent = " Mission paused";
  find("headline").textContent = "Paused";
  find("mission").textContent = "Your ship will be right here when you return.";
  find("action-label").textContent = "Resume flight";
  setMode("paused");
}

function finish() {
  const won = flight.outcome === "won";
  clearInput();
  find("eyebrow").lastChild.textContent = won ? " Mission complete" : " Mission lost";
  find("headline").textContent = won ? "Crew saved." : "Mission lost.";
  find("mission").textContent = won ? "Three crew made it back to the landing pad."
    : flight.outcome === "hull" ? "Your ship ran out of hull." : "Too few crew remain to reach the rescue goal.";
  find("action-label").textContent = "Fly again";
  setMode(won ? "won" : "lost");
  playTone(won ? "won" : "lost");
}

function handleEvents() {
  if (!flight.events.length) return;
  for (const event of flight.events) {
    playTone(event.type);
    switch (event.type) {
      case "rescue":
        announce(`Crew rescued · ${flight.rescued} / ${GOAL}`);
        break;
      case "pickup":
        announce("Crew aboard · Return to the rescue pad", 4.5);
        break;
      case "release":
        announce("Crew freed · Pick them up on the ground");
        break;
      case "escape":
        announce("An abductor escaped with a crew member");
        break;
      case "abduct":
        announce("Crew under attack · Shoot the abductor");
        break;
      case "damage":
        announce(`Hull hit · ${flight.ship.hull} remaining`, 1.6);
        burst(event.x, event.y, "#f0a181");
        break;
      case "hit":
        burst(event.x, event.y, "#efce83");
        break;
    }
  }
  updateHud();
  flight.events.length = 0;
}

function burst(x, y, color) {
  for (let index = 0; index < 17; index++) {
    const angle = sparks() * Math.PI * 2;
    const speed = 40 + sparks() * 145;
    const life = .19 + sparks() * .46;
    particles.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, life, age: 0, color });
  }
}

function drawParticles(camera, dt) {
  for (let index = particles.length - 1; index >= 0; index--) {
    const particle = particles[index];
    particle.age += dt;
    if (particle.age >= particle.life) {
      particles.splice(index, 1);
      continue;
    }
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    ctx.globalAlpha = 1 - particle.age / particle.life;
    ctx.fillStyle = particle.color;
    ctx.fillRect(particle.x - camera, particle.y, 3, 2);
  }
  ctx.globalAlpha = 1;
}

function drawIntro() {
  const t = reducedMotion.matches ? 0 : introTime;
  landscape(ctx, 0, true);
  const placements = [
    [.63, 248, 74, -.18], [.875, 164, 108, .19],
    [.92, 310, 91, -.08], [.776, 388, 70, .24],
  ];
  const artworkScale = clamp(displayWidth / 990, .72, 1);
  placements.forEach(([position, y, size, angle], index) => {
    const x = displayWidth * position;
    alien(ctx, index, x, y + Math.sin(t * 1.4 + index * 2) * 4, size * artworkScale, angle + .035 * Math.sin(t + index));
  });
  const x = displayWidth * .695;
  ctx.lineWidth = 1.4;
  ctx.strokeStyle = "#f2a48272";
  ctx.setLineDash([23, 8, 11, 6, 4, 8]);
  ctx.beginPath();
  ctx.moveTo(x - 185, 365);
  ctx.quadraticCurveTo(x - 130, 357, x - 44, 327);
  ctx.stroke();
  ctx.setLineDash([]);
  ship(ctx, x, 320 + Math.sin(t * 1.7) * 3, 1, -.21, true, t, 2.05 * artworkScale);
  if (displayWidth >= 850) {
    pad(ctx, PAD, t, false);
    crew(ctx, 708, ground(708) - 7, t);
  }
}

function drawRadar() {
  const left = 11;
  const width = radar.width - left * 2;
  const scale = x => left + x / WORLD * width;
  radarCtx.clearRect(0, 0, radar.width, radar.height);
  radarCtx.fillStyle = "#e9cbac38";
  radarCtx.fillRect(scale(flight.camera), 7, displayWidth / WORLD * width, 22);
  radarCtx.strokeStyle = "#ac8c8380";
  radarCtx.beginPath();
  radarCtx.moveTo(left, 23);
  radarCtx.lineTo(radar.width - left, 23);
  radarCtx.stroke();
  radarCtx.fillStyle = "#a6d7d0";
  radarCtx.fillRect(scale(PAD) - 2, 22, 4, 6);
  radarCtx.fillStyle = "#e7ec86";
  for (const person of flight.crew) {
    if (["ground", "abducted", "falling"].includes(person.state)) radarCtx.fillRect(scale(person.x) - 1.5, 19, 3, 4);
  }
  radarCtx.fillStyle = "#f08e88";
  for (const enemy of flight.enemies) {
    radarCtx.fillRect(scale(enemy.x) - 1, 8 + enemy.y / HEIGHT * 14, 2, 2);
  }
  radarCtx.fillStyle = "#fff0d9";
  radarCtx.fillRect(scale(flight.ship.x) - 2, 8 + flight.ship.y / HEIGHT * 14, 4, 3);
}

function drawDestination(camera) {
  const { ship: pilot } = flight;
  const destination = PAD - camera;
  if (!pilot.cargo || (destination > 25 && destination < displayWidth - 25)) return;
  const right = destination > displayWidth / 2;
  const x = right ? displayWidth - 14 : 14;
  ctx.font = "bold 12px monospace";
  ctx.textAlign = right ? "right" : "left";
  ctx.fillStyle = "#211a2be0";
  ctx.fillRect(right ? x - 66 : x, HEIGHT * .45 - 13, 66, 22);
  ctx.fillStyle = "#eaf395";
  ctx.fillText(right ? "PAD →" : "← PAD", right ? x - 8 : x + 8, HEIGHT * .45 + 2);
}

function drawFlight(dt) {
  const { camera, time, ship: pilot } = flight;
  landscape(ctx, camera);
  pad(ctx, PAD - camera, time, Boolean(pilot.cargo));
  for (const person of flight.crew) {
    if (["ground", "falling", "abducted"].includes(person.state)) crew(ctx, person.x - camera, person.y, time, person.state !== "abducted");
  }
  for (const enemy of flight.enemies) {
    const x = enemy.x - camera;
    if (x < -100 || x > displayWidth + 100) continue;
    if (enemy.kind === "abductor" && (enemy.captive || (enemy.target && Math.abs(enemy.target.x - enemy.x) < 24))) {
      const y = enemy.y + 14;
      const bottom = enemy.captive ? enemy.captive.y + 9 : enemy.target.y + 6;
      const glow = ctx.createLinearGradient(0, y, 0, bottom);
      glow.addColorStop(0, "#f5da8b96");
      glow.addColorStop(1, "#e6a7a62b");
      ctx.beginPath();
      ctx.moveTo(x - 4, y);
      ctx.lineTo(x - 17, bottom);
      ctx.lineTo(x + 17, bottom);
      ctx.lineTo(x + 4, y);
      ctx.closePath();
      ctx.fillStyle = glow;
      ctx.fill();
    }
    alien(ctx, enemy.art, x, enemy.y, enemy.size, enemy.angle);
  }
  for (const bolt of flight.bolts) {
    const x = bolt.x - camera;
    ctx.strokeStyle = "#fa966c";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x - Math.sign(bolt.vx) * 16, bolt.y);
    ctx.lineTo(x, bolt.y);
    ctx.stroke();
    ctx.strokeStyle = "#fff3a9";
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  if (pilot.invulnerable > 0 && Math.floor(pilot.invulnerable * 13) % 2) ctx.globalAlpha = .38;
  ship(ctx, pilot.x - camera, pilot.y, pilot.facing, pilot.vy / 970, Math.abs(pilot.vx) > 30, time);
  ctx.globalAlpha = 1;
  if (pilot.cargo) crew(ctx, pilot.x - camera - pilot.facing * 4, pilot.y + 15, time, false, .78);
  drawParticles(camera, dt);
  drawDestination(camera);
  drawRadar();
}

function input() {
  const touchKeys = new Set([...touchPointers.values()].map(button => button.dataset.key));
  const has = (...codes) => Number(codes.some(code => pressed.has(code) || touchKeys.has(code)));
  return {
    horizontal: has("ArrowRight", "KeyD") - has("ArrowLeft", "KeyA"),
    vertical: has("ArrowDown", "KeyS") - has("ArrowUp", "KeyW"),
    fire: Boolean(has("Space")),
  };
}

function frame(timestamp) {
  const dt = previousFrame ? Math.min((timestamp - previousFrame) / 1000, .025) : 0;
  previousFrame = timestamp;
  if (mode === "intro") {
    introTime += dt;
    drawIntro();
  } else {
    const running = mode === "playing";
    if (running) {
      flight.step(dt, input(), displayWidth);
      handleEvents();
      if (flight.time >= notificationUntil) signal.hidden = true;
      if (flight.outcome) finish();
    }
    drawFlight(running ? dt : 0);
  }
  requestAnimationFrame(frame);
}

const resize = new ResizeObserver(() => {
  const { width, height } = screen.getBoundingClientRect();
  if (!height) return;
  displayWidth = Math.round(width * HEIGHT / height);
  if (screen.width !== displayWidth) screen.width = displayWidth;
  if (flight) flight.camera = clamp(flight.camera, 0, WORLD - displayWidth);
});
resize.observe(screen);

action.addEventListener("click", () => mode === "paused" ? togglePause() : start());
pause.addEventListener("click", togglePause);
sound.addEventListener("click", event => {
  toggleSound();
  if (mode === "playing" && event.detail > 0) screen.focus({ preventScroll: true });
});
coarse.addEventListener("change", () => {
  touchControls.hidden = !(mode === "playing" && coarse.matches);
  clearInput();
});

window.addEventListener("keydown", event => {
  const { code, repeat } = event;
  if (code === "KeyM" && !repeat && !event.ctrlKey && !event.metaKey && !event.altKey) toggleSound();
  if (mode === "playing" && flightKeys.has(code)) {
    if (code === "Space" && event.target instanceof HTMLButtonElement) return;
    event.preventDefault();
    pressed.add(code);
  }
  if (code === "Escape" && !repeat && (mode === "playing" || mode === "paused")) {
    event.preventDefault();
    togglePause();
  }
});
window.addEventListener("keyup", event => pressed.delete(event.code));
window.addEventListener("blur", () => {
  clearInput();
  if (mode === "playing") togglePause();
});
window.addEventListener("visibilitychange", () => {
  if (document.hidden && mode === "playing") togglePause();
});

for (const button of touchControls.querySelectorAll("button")) {
  button.addEventListener("pointerdown", event => {
    event.preventDefault();
    button.setPointerCapture(event.pointerId);
    touchPointers.set(event.pointerId, button);
    button.classList.add("held");
  });
  const release = event => {
    touchPointers.delete(event.pointerId);
    if (![...touchPointers.values()].includes(button)) button.classList.remove("held");
  };
  button.addEventListener("pointerup", release);
  button.addEventListener("pointercancel", release);
  button.addEventListener("lostpointercapture", release);
}

find("hull").replaceChildren(...Array.from({ length: HULL }, () => document.createElement("i")));
updateSound();
requestAnimationFrame(frame);
