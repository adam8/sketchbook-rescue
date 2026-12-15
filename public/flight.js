import { ground, PAD, WORLD } from "./art.js";

export const GOAL = 3;
export const HULL = 4;
export const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

const HOME = [465, 1185, 1730, 2550];
const SQUAD = [
  { kind: "pursuer", art: 1, at: 3.5, x: 1510, y: 240 },
  { kind: "pursuer", art: 3, at: 6.8, x: 140, y: 245 },
  { kind: "abductor", art: 0, at: 11, x: 1860, y: 140 },
  { kind: "pursuer", art: 1, at: 16, x: 2170, y: 200 },
  { kind: "abductor", art: 2, at: 20, x: 2570, y: 140 },
  { kind: "pursuer", art: 3, at: 27, x: 3040, y: 240 },
];

function near(a, b, x, y = x) {
  return Math.abs(a.x - b.x) < x && Math.abs(a.y - b.y) < y;
}

function moveToward(current, target, distance) {
  return current + clamp(target - current, -distance, distance);
}

export class Flight {
  constructor(viewWidth) {
    this.time = 0;
    this.ship = {
      x: PAD, y: ground(PAD) - 129, vx: 0, vy: 0,
      facing: 1, hull: HULL, cooldown: 0, invulnerable: 0, cargo: null,
    };
    this.camera = clamp(PAD - viewWidth / 2, 0, WORLD - viewWidth);
    this.crew = HOME.map(x => ({ x, y: ground(x) - 7, state: "ground" }));
    this.enemies = [];
    this.bolts = [];
    this.nextSpawn = 0;
    this.reinforceAt = 37;
    this.rescued = 0;
    this.events = [];
    this.outcome = "";
  }

  step(dt, input, viewWidth) {
    if (this.outcome) return;
    this.time += dt;
    this.moveShip(dt, input);
    this.spawnEnemies();
    this.moveEnemies(dt);
    this.moveBolts(dt);
    this.moveCrew(dt);

    if (this.rescued >= GOAL) this.outcome = "won";
    else if (this.ship.hull <= 0) this.outcome = "hull";
    else if (this.crew.filter(person => person.state !== "lost").length < GOAL) this.outcome = "crew";

    const focus = clamp(this.ship.x - viewWidth / 2 + this.ship.vx * .24, 0, WORLD - viewWidth);
    this.camera = clamp(this.camera + (focus - this.camera) * (1 - Math.exp(-dt * 5.4)), 0, WORLD - viewWidth);
  }

  moveShip(dt, { horizontal, vertical, fire }) {
    const pilot = this.ship;
    if (horizontal) pilot.facing = Math.sign(horizontal);
    const diagonal = horizontal && vertical ? .8 : 1;
    const response = 1 - Math.exp(-dt * 9.3);
    pilot.vx += (horizontal * 420 * diagonal - pilot.vx) * response;
    pilot.vy += (vertical * 275 * diagonal - pilot.vy) * response;
    pilot.x = clamp(pilot.x + pilot.vx * dt, 21, WORLD - 21);
    pilot.y = clamp(pilot.y + pilot.vy * dt, 57, ground(pilot.x) - 15);
    pilot.invulnerable = Math.max(0, pilot.invulnerable - dt);
    pilot.cooldown -= dt;
    if (fire && pilot.cooldown <= 0) {
      this.bolts.push({ x: pilot.x + pilot.facing * 28, y: pilot.y + 1, vx: pilot.facing * 790, life: .82 });
      pilot.cooldown = .16;
      this.events.push({ type: "shoot" });
    }
  }

  spawnEnemies() {
    while (this.nextSpawn < SQUAD.length && SQUAD[this.nextSpawn].at <= this.time) {
      this.addEnemy(SQUAD[this.nextSpawn++]);
    }
    if (this.time >= this.reinforceAt) {
      const index = Math.round((this.reinforceAt - 37) / 13);
      const x = this.ship.x < WORLD / 2 ? WORLD - 80 : 80;
      const abductor = index % 2 === 0;
      this.addEnemy({ x, y: 125, kind: abductor ? "abductor" : "pursuer", art: [0, 3, 2, 1][index % 4] });
      this.reinforceAt += 13;
    }
  }

  addEnemy({ x, y, kind, art }) {
    this.enemies.push({ x, y, kind, art, size: kind === "abductor" ? 69 : 61, age: 0, target: null, captive: null, angle: 0, vx: 0 });
  }

  moveEnemies(dt) {
    for (const enemy of this.enemies) {
      enemy.age += dt;
      if (enemy.kind === "abductor") this.moveAbductor(enemy, dt);
      else this.movePursuer(enemy, dt);
    }
  }

  movePursuer(enemy, dt) {
    const pilot = this.ship;
    const distance = pilot.x - enemy.x;
    const attack = enemy.age % 3.2 > 2.1;
    const speed = attack ? 295 : 132;
    enemy.vx = moveToward(enemy.vx, clamp(distance * 2, -speed, speed), dt * (attack ? 540 : 360));
    enemy.x = clamp(enemy.x + enemy.vx * dt, 22, WORLD - 22);
    const altitude = pilot.y + (attack ? 3 : -16) + Math.sin(enemy.age * 4) * (attack ? 10 : 32);
    enemy.y = Math.min(ground(enemy.x) - 28, moveToward(enemy.y, altitude, dt * (attack ? 138 : 93)));
    enemy.angle = enemy.vx / 900 + Math.sin(enemy.age * 5) * .095;
  }

  moveAbductor(enemy, dt) {
    enemy.angle = Math.sin(enemy.age * 2.3) * .14;
    if (enemy.captive) {
      enemy.y -= dt * 65;
      enemy.captive.y = enemy.y + 34;
      if (enemy.y < -42) {
        enemy.captive.state = "lost";
        enemy.gone = true;
        this.events.push({ type: "escape" });
      }
      return;
    }
    if (enemy.target?.state !== "ground") {
      const options = this.crew.filter(person =>
        person.state === "ground" && !this.enemies.some(other => other !== enemy && other.target === person && !other.gone));
      enemy.target = options.reduce((closest, person) =>
        !closest || Math.abs(person.x - enemy.x) < Math.abs(closest.x - enemy.x) ? person : closest, null);
    }
    const target = enemy.target;
    if (!target) return;
    const aligned = Math.abs(enemy.x - target.x) < 15;
    enemy.x = moveToward(enemy.x, target.x, dt * 163);
    enemy.y = moveToward(enemy.y, aligned ? target.y - 34 : 147 + 9 * Math.sin(enemy.age * 2), dt * 74);
    if (aligned && Math.abs(enemy.y - (target.y - 34)) < 5) {
      enemy.captive = target;
      target.state = "abducted";
      this.events.push({ type: "abduct" });
    }
  }

  moveBolts(dt) {
    const pilot = this.ship;
    for (const bolt of this.bolts) {
      bolt.x += bolt.vx * dt;
      bolt.life -= dt;
      const target = this.enemies.find(enemy => !enemy.gone && near(enemy, bolt, enemy.size * .4));
      if (!target || bolt.life <= 0) continue;
      bolt.life = 0;
      target.gone = true;
      this.events.push({ type: "hit", x: target.x, y: target.y });
      if (target.captive) {
        target.captive.state = "falling";
        this.events.push({ type: "release" });
      }
    }
    if (pilot.invulnerable === 0 && this.enemies.some(enemy => !enemy.gone && near(enemy, pilot, 33, 26))) {
      pilot.hull--;
      pilot.invulnerable = 2;
      this.events.push({ type: "damage", x: pilot.x, y: pilot.y });
    }
    this.enemies = this.enemies.filter(enemy => !enemy.gone);
    this.bolts = this.bolts.filter(bolt => bolt.life > 0 && bolt.x >= -30 && bolt.x < WORLD + 30);
  }

  moveCrew(dt) {
    const pilot = this.ship;
    for (const person of this.crew) {
      if (person.state === "falling") {
        person.y = moveToward(person.y, ground(person.x) - 7, dt * 155);
        if (person.y >= ground(person.x) - 7) person.state = "ground";
      }
      if (person.state === "ground" && !pilot.cargo && near(person, pilot, 33, 28)) {
        person.state = "cargo";
        pilot.cargo = person;
        this.events.push({ type: "pickup" });
      }
    }
    if (pilot.cargo && near(pilot, { x: PAD, y: ground(PAD) - 21 }, 32, 38)) {
      pilot.cargo.state = "rescued";
      pilot.cargo = null;
      this.rescued++;
      this.events.push({ type: "rescue" });
    }
  }
}
