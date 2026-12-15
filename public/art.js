export const WIDTH = 1200;
export const HEIGHT = 620;
export const WORLD = 3400;
export const PAD = 875;

export function randomSource(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function surface(width, height) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

function shape(ctx, path, fill, stroke, width = 1) {
  const outline = typeof path === "string" ? new Path2D(path) : path;
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill(outline);
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = width;
    ctx.stroke(outline);
  }
  return outline;
}

function ellipse(ctx, x, y, rx, ry, fill) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

function grain(ctx, width, height, count, seed, ink = "#201625", light = "#f8d5ac") {
  const random = randomSource(seed);
  for (let index = 0; index < count; index++) {
    const x = random() * width;
    const y = random() * height;
    ctx.globalAlpha = .06 + random() * .15;
    ctx.fillStyle = random() < .51 ? ink : light;
    ctx.fillRect(x, y, .5 + random() * 2.5, .4 + random() * 1.4);
  }
  ctx.globalAlpha = 1;
}

const color = {
  ink: "#232535", blue: "#3158ad", sky: "#41afce", pale: "#e8e3c1",
  darkBlue: "#185884", teal: "#2b7a78", green: "#558e57", lime: "#a7af60",
  coral: "#f89877", red: "#a04650", yellow: "#e2c652", ochre: "#aa8039",
};

const ring = "M12 30Q12 21 22 20L27 13Q35 12 44 12Q54 7 67 10L80 15Q85 13 89 17L95 33Q99 45 92 50L92 66Q90 84 72 89L66 95 48 93 42 87Q24 80 20 67Q12 66 10 55Q4 48 8 40Z";

function drawRing(ctx) {
  const { blue, ink, coral, lime, green, sky, red } = color;
  const bands = [
    [1, blue], [.93, "#402d67"], [.88, "#d49087"], [.82, red],
    [.74, coral], [.61, lime], [.51, ink], [.44, green], [.36, "#aad2a6"], [.28, sky],
  ];
  for (const [scale, fill] of bands) {
    ctx.save();
    ctx.translate(50 - 50 * scale, 51 - 51 * scale);
    ctx.scale(scale, scale);
    shape(ctx, ring, fill);
    ctx.restore();
  }
  shape(ctx, "M37 45 55 40 64 45 69 62 63 66 47 61 35 51Z", ink, "#303e55", 1.4);
  shape(ctx, "M38 48 51 43 44 49Q51 55 64 57M52 45 64 47M48 52Q56 59 65 61", null, "#bd6d73", 2.8);
  shape(ctx, "M13 35Q13 27 23 24M44 84 52 87 63 87M70 14 82 18", null, "#fae0b393", 1.5);
}

function drawCells(ctx) {
  const { ink, darkBlue, sky, yellow, ochre, pale } = color;
  shape(ctx, "M9 31 17 19Q23 14 33 16L62 18Q69 11 78 19L89 30 95 39 94 49 98 55 94 74Q90 84 82 86L63 85 48 81 25 85 15 77 6 62 5 49Z", darkBlue, ink, 3);
  const cells = [
    "M17 25Q18 18 26 20L35 23 42 34 39 41Q31 42 24 37Z",
    "M50 21Q54 16 64 17Q73 21 72 31L69 40 58 42 51 35Z",
    "M14 43Q22 38 34 44L42 49 37 59Q28 62 17 56Z",
    "M44 43Q50 41 55 47L56 54 50 63 43 58 40 49Z",
    "M62 49Q73 40 85 43Q94 49 89 61L81 66 68 62Z",
    "M19 60Q25 67 39 62L43 68 33 76Q27 79 22 74Z",
    "M60 67Q70 70 85 66L90 73Q86 82 78 81L66 78Z",
  ];
  for (const cell of cells) {
    shape(ctx, cell, yellow, ochre, 6);
    shape(ctx, cell, null, sky, 3);
  }
  shape(ctx, "M21 23 25 22 31 25M54 23 61 21M20 50 25 47 30 48M74 48 82 47 87 52M71 75 79 77 84 75", null, pale, 1.8);
}

function drawPanels(ctx) {
  const { ink, sky, teal, green, ochre, pale } = color;
  shape(ctx, "M7 61 12 51Q9 40 17 31L32 22 42 23 44 16 53 15Q64 18 67 12L78 7 85 15 91 34 93 43 98 45 95 61 89 77 82 84 72 86 62 91 52 90 44 94 29 92 21 86 18 74Z", pale, sky, 2.5);
  shape(ctx, "M15 61 19 42 25 34 37 29 47 29 52 23 60 24 77 17 85 27 89 46 93 49 90 64 83 78 75 83 60 84 47 88 33 86 25 79Z", "#224a68", ink, 3.5);
  shape(ctx, "M23 41 33 36 49 32 65 26 76 23M35 84 53 83 69 80 83 75", null, "#cf5658", 2.5);
  shape(ctx, "M24 46 32 38 43 40 49 52 55 69 37 79 22 66Z", green, ochre, 4);
  shape(ctx, "M47 40 64 34 75 23 83 39 89 49 79 70 73 77 57 68 46 58Z", green, ochre, 4);
  shape(ctx, "M26 46 37 41 43 44M27 66 36 74 52 68M50 42 48 53 58 64 73 73 81 60M70 31 75 29 83 42", null, sky, 2.5);
  shape(ctx, "M26 52 41 51M29 56 43 57M53 48 79 44M52 53 78 52M55 59 74 63", null, teal, 2);
}

function drawCrest(ctx) {
  const { ink, blue, sky, green, ochre, pale } = color;
  const wing = shape(ctx, "M11 85 14 62 15 39 32 20 50 11 63 13 77 5 84 14 82 29 90 41 88 58 83 76 70 80 55 89 10 95Z", "#d16d57", "#344c3f", 3);
  ctx.save();
  ctx.clip(wing);
  const stripes = [blue, "#51a8c7", sky, "#1d5c9a", "#3b3981", "#df994d", "#de673e", "#f29a76"];
  stripes.forEach((shade, index) => {
    shape(ctx, `M8 ${30 + index * 8} Q29 ${36 + index * 8} 70 ${30 + index * 8}`, null, shade, 8.5);
  });
  ctx.restore();
  shape(ctx, "M24 34 39 21 53 20 64 14 78 10 81 28 87 43 84 62 79 76 58 82 38 70 28 55Z", green, ochre, 5);
  shape(ctx, "M25 34 39 23 54 22 65 16 77 12 79 29 85 43 82 61 77 74 58 79 39 68 30 54Z", "#357450", sky, 2.8);
  shape(ctx, "M39 25 42 42 49 50 39 66M54 23 57 36 49 50 62 58 77 72M57 36 76 30M62 58 78 52M49 50 55 74", null, "#83b38c", 1.9);
  shape(ctx, "M42 29 47 26M65 21 75 17M51 51 57 55M80 43 81 48M61 75 70 73", null, pale, 1.5);
  shape(ctx, "M13 91 35 88M18 40 24 33", null, ink, 1.5);
}

const aliens = [drawRing, drawCells, drawPanels, drawCrest].map((draw, index) => {
  const image = surface(200, 200);
  const ctx = image.getContext("2d");
  ctx.scale(2, 2);
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  draw(ctx);
  const flecks = surface(200, 200);
  const texture = flecks.getContext("2d");
  texture.scale(2, 2);
  grain(texture, 100, 100, 2800, index + 87);
  ctx.globalCompositeOperation = "source-atop";
  ctx.drawImage(flecks, 0, 0, 100, 100);
  return image;
});

export function alien(ctx, art, x, y, size, angle) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.shadowColor = "#f0b3a641";
  ctx.shadowBlur = size * .105;
  ctx.drawImage(aliens[art], -size / 2, -size / 2, size, size);
  ctx.restore();
}

export function ship(ctx, x, y, facing, bank, thrust, time, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing * scale, scale);
  ctx.rotate(bank * facing);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  if (thrust) {
    const flicker = 6 * Math.sin(time * 42);
    shape(ctx, `M-19 -4Q-31 -7 ${-43 - flicker} 1L-20 6Z`, "#bd665d", "#774752", 1);
    shape(ctx, `M-20 -2 ${-36 - flicker * .6} 1 -20 4Z`, "#f8ba84");
  }
  shape(ctx, "M-22 5 -15 -5 -6 -7 Q-1 -18 10 -13L18 -6 29 -1 33 3 18 9 3 10 -10 13 -18 10Z", "#fae5c2", "#36243c", 1.8);
  shape(ctx, "M-19 5 -8 4 3 2 17 2 31 3 18 8 3 9 -10 12 -17 9Z", "#e68a71", "#7e4755", 1);
  shape(ctx, "M-5 -6Q1 -17 10 -12L16 -6 9 -2 -2 -3Z", "#4c9db0", "#382940", 1.35);
  shape(ctx, "M-1 -7Q4 -11 9 -10M-17 6 -12 7M19 3 25 3", null, "#fff3ce", 1.3);
  shape(ctx, "M2 5 -2 9 9 9 14 4Z", "#803e56", "#3d2a3c", .8);
  ellipse(ctx, -13, 0, 2.1, 1.2, "#e1ec90");
  ctx.restore();
}

const heightAnchors = [
  [0, 481], [130, 465], [235, 492], [350, 461], [465, 498], [610, 472],
  [735, 507], [820, 497], [930, 497], [1040, 478], [1150, 500],
  [1250, 453], [1370, 480], [1500, 532], [1600, 493], [1730, 465],
  [1860, 489], [2000, 537], [2120, 520], [2230, 473], [2340, 492],
  [2490, 448], [2630, 480], [2780, 520], [2900, 521], [3060, 472],
  [3210, 497], [3340, 455], [WORLD, 473],
];

export function ground(x) {
  const index = heightAnchors.findIndex(([point]) => point >= x);
  if (index <= 0) return heightAnchors[index === 0 ? 0 : heightAnchors.length - 1][1];
  const [left, start] = heightAnchors[index - 1];
  const [right, end] = heightAnchors[index];
  const fraction = (x - left) / (right - left);
  const slope = fraction * fraction * (3 - 2 * fraction);
  const width = Math.min(1, Math.abs(x - PAD) / 100);
  return start + (end - start) * slope + width * (3 * Math.sin(x * .053) + 2 * Math.cos(x * .109));
}

function contours(ctx, top, seed, colors, amount, spacing) {
  const random = randomSource(seed);
  for (let band = 0; band < amount; band++) {
    const path = new Path2D();
    for (let x = 0; x <= ctx.canvas.width; x += 5) {
      const inset = band * spacing;
      const y = top(x) + inset + Math.sin(x * .025 + band) * 4 + Math.sin(x * .009 + band * .44) * (7 + band * .65);
      if (x === 0) path.moveTo(x, y);
      else path.lineTo(x, y);
    }
    shape(ctx, path, null, colors[band % colors.length], spacing * (.38 + random() * .51));
  }
}

function ridgeLayer(seed, baseline, palette) {
  const image = surface(WORLD, HEIGHT);
  const ctx = image.getContext("2d");
  const random = randomSource(seed);
  const profile = [];
  for (let x = 0; x <= WORLD + 160; x += 40) {
    const broad = 26 * Math.sin(x * .009 + seed) + 18 * Math.sin(x * .022 + seed);
    profile.push(baseline + broad + (random() - .5) * 41);
  }
  const top = (x) => {
    const idx = Math.floor(x / 40);
    const mix = (x % 40) / 40;
    return profile[idx] + (profile[idx + 1] - profile[idx]) * mix + Math.sin(x / 10) * 3;
  };
  const ridge = new Path2D();
  ridge.moveTo(0, HEIGHT);
  for (let x = 0; x <= WORLD; x += 4) ridge.lineTo(x, top(x));
  ridge.lineTo(WORLD, HEIGHT);
  ridge.closePath();
  shape(ctx, ridge, palette[0], palette[1], 2);
  ctx.save();
  ctx.clip(ridge);
  contours(ctx, top, seed, palette.slice(1), 11, 10);
  for (let index = 0; index < 350; index++) {
    const x = random() * WORLD;
    const y = top(x) + random() * 115;
    const length = 11 + random() * 35;
    shape(ctx, `M${x} ${y} q${length * .45} -6 ${length} ${-9 - random() * 13}`, null, palette[2], .8 + random() * 2);
  }
  grain(ctx, WORLD, HEIGHT, 26000, seed + 1);
  ctx.restore();
  return image;
}

const farRidges = ridgeLayer(55, 415, ["#4a4268", "#746180", "#5c5078", "#423853", "#585175"]);
const nearRidges = ridgeLayer(67, 469, ["#3a3854", "#555776", "#31344d", "#464764", "#3c4e71"]);

const strata = surface(WORLD, HEIGHT);
{
  const ctx = strata.getContext("2d");
  const random = randomSource(813);
  const crust = new Path2D();
  crust.moveTo(0, HEIGHT);
  for (let x = 0; x <= WORLD; x += 3) crust.lineTo(x, ground(x));
  crust.lineTo(WORLD, HEIGHT);
  crust.closePath();
  shape(ctx, crust, "#514051", "#edaa81", 2);
  ctx.save();
  ctx.clip(crust);
  const layers = [
    "#db9a77", "#bf6d69", "#8a4e62", "#6b4a64", "#c7856d",
    "#d8a164", "#915e61", "#624b63", "#995e77", "#be7291", "#604b6a", "#36364e",
  ];
  contours(ctx, ground, 241, layers, 15, 11);
  for (let index = 0; index < 730; index++) {
    const x = random() * WORLD;
    const y = ground(x) + 3 + random() * 150;
    const w = 4 + random() * 26;
    const h = 3 + random() * 10;
    shape(ctx, `M${x} ${y} l${w * .58} ${-h} ${w * .42} ${h * .75} -${w * .42} ${h * .84}Z`, null, layers[Math.floor(random() * layers.length)] + "a8", 1 + random() * 1.7);
  }
  for (let index = 0; index < 420; index++) {
    const center = [190, 565, 1070, 1510, 2000, 2540, 3100][index % 7];
    const x = center + (random() - .5) * 145;
    const y = ground(x) + 35 + random() * 96;
    ellipse(ctx, x, y, 1 + random() * 3, .6 + random() * 2, ["#cb759a", "#e798ae", "#633c65", "#bc6290"][index % 4]);
  }
  grain(ctx, WORLD, HEIGHT, 74000, 787);
  ctx.restore();
}

const archImage = surface(390, 330);
{
  const ctx = archImage.getContext("2d");
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  const silhouette = shape(ctx,
    "M9 327 30 301 60 280 73 248 81 191 97 150 126 107 146 79 172 53 199 34 222 26 263 14 300 20 338 40 365 66 378 96 369 131 344 152 315 158 291 139 264 107 238 92 208 107 182 133 164 158 149 192 127 229 126 268 142 294 164 327Z",
    "#633e55", "#33283e", 6);
  ctx.save();
  ctx.clip(silhouette);
  const sweep = "M33 331Q89 296 91 259Q96 186 132 141T190 75Q229 37 268 36T346 78Q372 104 345 143";
  [
    ["#9b5b61", 94], ["#d18566", 72], ["#bd694f", 57], ["#e9a86e", 44],
    ["#d37d68", 33], ["#687294", 23], ["#394473", 16], ["#da8a6f", 8], ["#f2c389", 3.5],
  ].forEach(([shade, width]) => shape(ctx, sweep, null, shade, width));
  const facets = [
    "M167 58 198 33 221 26 217 51 192 63Z",
    "M219 50 222 24 264 13 276 30 255 45Z",
    "M271 13 301 18 318 30 306 50 280 33Z",
    "M310 51 324 30 343 43 362 64 346 75Z",
    "M348 78 366 65 380 94 371 119 353 104Z",
    "M350 105 370 123 345 153 320 158 309 149Z",
    "M317 83 335 68 347 83 351 102 328 110 313 101Z",
  ];
  facets.forEach((facet, index) => {
    shape(ctx, facet, ["#669276", "#4c7466", "#527b70", "#669086"][index % 4], "#344a4c", 3);
  });
  shape(ctx, "M176 53 192 46 204 37M234 29 251 24 256 20M299 27 308 34M336 49 349 64M363 86 367 96M353 131 342 143 330 147", null, "#b1b494", 2.5);
  shape(ctx, "M68 280 101 261 121 258M58 295 101 281 128 286M45 314 95 295 139 306M93 194 113 166 143 153M100 185 110 185 131 160M118 222 130 205 139 183", null, "#542e52", 3);
  grain(ctx, 390, 330, 15000, 327);
  ctx.restore();
}

const sky = surface(WIDTH, HEIGHT);
{
  const ctx = sky.getContext("2d");
  const gradient = ctx.createLinearGradient(0, 0, 0, HEIGHT);
  gradient.addColorStop(0, "#281d31");
  gradient.addColorStop(.45, "#4f3048");
  gradient.addColorStop(1, "#87515c");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  const glow = ctx.createRadialGradient(875, 280, 24, 875, 280, 430);
  glow.addColorStop(0, "#d9867077");
  glow.addColorStop(1, "#d9867000");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  const random = randomSource(554);
  for (let i = 0; i < 145; i++) {
    const x = random() * WIDTH;
    const y = random() * 480;
    const radius = .35 + random() * 1.2;
    ctx.globalAlpha = .23 + random() * .53;
    ellipse(ctx, x, y, radius, radius * .68, "#f7d6bd");
  }
  ctx.globalAlpha = 1;
  for (const [x, y, size] of [[670, 145, 6], [1066, 110, 8], [1127, 292, 5], [544, 241, 4], [975, 72, 4], [728, 68, 5]]) {
    shape(ctx, `M${x - size} ${y}h${size * 2}M${x} ${y - size}v${size * 2}`, null, "#ffd9adac", 1.2);
  }
  grain(ctx, WIDTH, HEIGHT, 82000, 114, "#140e1f", "#f6a686");
}

const planet = surface(340, 340);
{
  const ctx = planet.getContext("2d");
  const circle = new Path2D();
  circle.ellipse(170, 170, 104, 104, 0, 0, 2 * Math.PI);
  const gradient = ctx.createLinearGradient(170, 65, 170, 270);
  gradient.addColorStop(0, "#f4bf8b");
  gradient.addColorStop(.45, "#dc907c");
  gradient.addColorStop(1, "#8c5169");
  shape(ctx, circle, gradient, "#f1b693", 3);
  ctx.save();
  ctx.clip(circle);
  const bands = ["#f5bd95", "#b66b75", "#de927e", "#eeb083", "#c27876", "#e3a484", "#a65f72", "#be7775", "#91576d", "#ba7180", "#784760"];
  for (let i = 0; i < bands.length; i++) {
    const y = 77 + i * 17;
    shape(ctx, `M50 ${y}Q110 ${y + 22} 172 ${y + 5}T287 ${y - 6}`, null, bands[i], 8 + i % 3 * 2.6);
  }
  grain(ctx, 340, 340, 18000, 196);
  ctx.restore();
  shape(ctx, "M67 129C27 149 20 173 41 185 69 201 149 195 222 177 294 160 326 134 310 121 304 116 286 115 266 117", null, "#f6bc997d", 1.5);
  shape(ctx, "M70 132C30 155 29 172 49 181 80 194 146 186 220 169 276 155 307 136 305 127", null, "#f6cfaa56", 3.5);
}

export function landscape(ctx, camera, hero = false, scale = 1) {
  const visibleWidth = ctx.canvas.width / scale;
  ctx.drawImage(sky, 0, 0, visibleWidth, HEIGHT);
  const orbitX = hero ? visibleWidth * .755 : visibleWidth * .75 - camera * .033;
  const orbitSize = hero ? 365 : 236;
  ctx.drawImage(planet, orbitX - orbitSize / 2, (hero ? 227 : 173) - orbitSize / 2, orbitSize, orbitSize);
  ctx.drawImage(farRidges, -camera * .35, 0);
  ctx.drawImage(nearRidges, -camera * .63, 0);
  const archX = hero && visibleWidth >= 850 ? PAD + 48 : PAD + 104;
  ctx.drawImage(archImage, archX - camera, ground(archX + 21) - 220, 270, 229);
  ctx.drawImage(strata, -camera, 0);
}

export function pad(ctx, x, time, carrying) {
  const y = ground(PAD);
  const tint = carrying ? "#e4ec8e" : "#9bdfd4";
  const beam = ctx.createLinearGradient(0, y - 73, 0, y);
  beam.addColorStop(0, "#c0ebe200");
  beam.addColorStop(1, carrying ? "#e6eb8244" : "#8fd1cb48");
  shape(ctx, `M${x - 20} ${y} ${x - 12} ${y - 72} ${x + 12} ${y - 72} ${x + 20} ${y}Z`, beam);
  shape(ctx, `M${x - 24} ${y - 6}h48l-4 8h-40z`, "#3c4757", tint, 2);
  shape(ctx, `M${x - 14} ${y - 12}v-8m28 8v-8`, null, tint, 2);
  const bounce = 2 * Math.sin(time * 4);
  shape(ctx, `M${x - 5} ${y - 39 + bounce}l5 5 5-5`, null, tint, 1.6);
  ctx.font = "bold 10px monospace";
  ctx.textAlign = "center";
  ctx.fillStyle = tint;
  ctx.fillText("RESCUE PAD", x, y - 50);
}

export function crew(ctx, x, y, time, beacon = true, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  if (beacon) {
    const radius = 11 + 3 * Math.sin(time * 5 + x);
    ctx.beginPath();
    ctx.arc(0, -3, radius, Math.PI * 1.13, Math.PI * 1.87);
    ctx.strokeStyle = "#eaf28e9c";
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  shape(ctx, "M-3 1 -5 5M2 1 5 5M-3 -3 -6 -1M3 -3 6 -1", null, "#fff0af", 1.65);
  shape(ctx, "M-3 -5H3L4 1 0 2-4 1Z", "#e4e985", "#333146", 1);
  ellipse(ctx, 0, -7, 3.2, 3.6, "#fff0bf");
  shape(ctx, "M-1 -8h3", null, "#526971", 1.1);
  ctx.restore();
}
