// All artwork for The Clockwork Conservatory, drawn in code on canvas.
// No image assets: every gear, orchid, bird and pane is a few path calls.
//
// Determinism is the whole trick of a spot-the-difference game: both panels
// run the exact same drawing code with the exact same seeded random stream,
// so they match pixel for pixel except where a planted difference (variant 1,
// the right-hand copy) deliberately changes one element. Animation time t is
// shared by both panels for the same reason: gears turn together, the
// songbird bobs in sync, fireflies drift as one.

import { PANEL_W, PANEL_H } from './scenes.js';

// Small seeded PRNG (mulberry32). Reset at the start of every panel.
function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function circle(ctx, x, y, r, fill) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
}
function ellipse(ctx, x, y, rx, ry, fill, rot = 0) {
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
}
function line(ctx, x1, y1, x2, y2, stroke, width) {
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
  ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.lineCap = 'round'; ctx.stroke();
}
function roundRect(ctx, x, y, w, h, r, fill) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
}

// A brass gear: toothed rim, optional spokes, hub and axle hole.
function gear(ctx, x, y, r, teeth, fill, dark, rot, spokes = true) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  ctx.beginPath();
  const inner = r * 0.82;
  for (let i = 0; i < teeth; i++) {
    const a = (i / teeth) * Math.PI * 2;
    const step = (Math.PI * 2) / teeth;
    const pts = [
      [inner, a], [r, a + step * 0.18], [r, a + step * 0.45], [inner, a + step * 0.63],
    ];
    for (const [rad, ang] of pts) {
      const px = Math.cos(ang) * rad, py = Math.sin(ang) * rad;
      if (i === 0 && rad === inner && ang === a) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
  }
  ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = dark; ctx.stroke();
  circle(ctx, 0, 0, inner * 0.92, null);
  ctx.strokeStyle = dark; ctx.lineWidth = 2; ctx.stroke();
  if (spokes) {
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      line(ctx, Math.cos(a) * r * 0.2, Math.sin(a) * r * 0.2,
        Math.cos(a) * inner * 0.9, Math.sin(a) * inner * 0.9, dark, r * 0.13);
    }
  }
  circle(ctx, 0, 0, r * 0.24, dark);
  circle(ctx, 0, 0, r * 0.11, fill);
  ctx.restore();
}

// One fern frond: a curving stem with paired leaflets shrinking to the tip.
function frond(ctx, x, y, len, angle, colour) {
  const tipX = x + Math.cos(angle) * len;
  const tipY = y + Math.sin(angle) * len - len * 0.35;
  const midX = x + Math.cos(angle) * len * 0.5;
  const midY = y + Math.sin(angle) * len * 0.5 - len * 0.3;
  ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(midX, midY, tipX, tipY);
  ctx.strokeStyle = colour; ctx.lineWidth = 3; ctx.stroke();
  for (let i = 1; i <= 7; i++) {
    const f = i / 8;
    const px = (1 - f) * (1 - f) * x + 2 * (1 - f) * f * midX + f * f * tipX;
    const py = (1 - f) * (1 - f) * y + 2 * (1 - f) * f * midY + f * f * tipY;
    const size = 23 * (1 - f * 0.72);
    ellipse(ctx, px - size * 0.5, py, size * 0.55, size * 0.2, colour, -0.6);
    ellipse(ctx, px + size * 0.5, py, size * 0.55, size * 0.2, colour, 0.6);
  }
}

function fernPlant(ctx, x, y, scale, colour, dark, bloomColour) {
  // Terracotta pot with a patterned band.
  ctx.beginPath();
  ctx.moveTo(x - 34 * scale, y); ctx.lineTo(x + 34 * scale, y);
  ctx.lineTo(x + 26 * scale, y + 52 * scale); ctx.lineTo(x - 26 * scale, y + 52 * scale);
  ctx.closePath(); ctx.fillStyle = '#b4653a'; ctx.fill();
  roundRect(ctx, x - 38 * scale, y - 10 * scale, 76 * scale, 14 * scale, 4, '#8a4a28');
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(x + i * 14 * scale - 5 * scale, y + 26 * scale);
    ctx.lineTo(x + i * 14 * scale, y + 16 * scale);
    ctx.lineTo(x + i * 14 * scale + 5 * scale, y + 26 * scale);
    ctx.closePath(); ctx.fillStyle = '#e8c39a'; ctx.fill();
  }
  const angles = [-2.5, -2.1, -1.75, -1.45, -1.15, -0.8, -0.45];
  angles.forEach((a, i) => {
    frond(ctx, x, y - 8 * scale, (86 + (i % 3) * 16) * scale, a, i % 2 ? colour : dark);
  });
  if (bloomColour) {
    // The planted bloom: a five-petal flower the fern should not have.
    const bx = x, by = y - 78 * scale;
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
      ellipse(ctx, bx + Math.cos(a) * 13, by + Math.sin(a) * 13, 11, 7, bloomColour, a);
    }
    circle(ctx, bx, by, 7, '#f7d154');
  }
}

// Orchid: arched stem, broad leaves, and a spray of three-lobed blooms.
function orchidPlant(ctx, x, y, scale, bloom, bloomDark, leaf, extraBloom, glow) {
  ctx.beginPath();
  ctx.moveTo(x - 30 * scale, y); ctx.lineTo(x + 30 * scale, y);
  ctx.lineTo(x + 22 * scale, y + 48 * scale); ctx.lineTo(x - 22 * scale, y + 48 * scale);
  ctx.closePath(); ctx.fillStyle = '#31556e'; ctx.fill();
  roundRect(ctx, x - 34 * scale, y - 9 * scale, 68 * scale, 13 * scale, 4, '#223d4f');
  circle(ctx, x, y + 22 * scale, 8 * scale, '#d9a441');
  // Leaves.
  for (const [dx, rot] of [[-26, -0.7], [26, 0.7], [-12, -0.3], [12, 0.3]]) {
    ellipse(ctx, x + dx * scale, y - 14 * scale, 30 * scale, 10 * scale, leaf, rot);
  }
  // Stem arching up.
  ctx.beginPath(); ctx.moveTo(x, y - 6 * scale);
  ctx.quadraticCurveTo(x + 8 * scale, y - 80 * scale, x + 30 * scale, y - 118 * scale);
  ctx.strokeStyle = leaf; ctx.lineWidth = 4 * scale; ctx.stroke();
  const blooms = extraBloom ? 5 : 4;
  for (let i = 0; i < blooms; i++) {
    const f = i / 4;
    const bx = x + (4 + f * 34) * scale;
    const by = y - (58 + f * 62) * scale;
    if (glow) {
      const g = ctx.createRadialGradient(bx, by, 2, bx, by, 34 * scale);
      g.addColorStop(0, glow); g.addColorStop(1, 'rgba(0,0,0,0)');
      circle(ctx, bx, by, 34 * scale, g);
    }
    for (let pIdx = 0; pIdx < 5; pIdx++) {
      const a = (pIdx / 5) * Math.PI * 2 - Math.PI / 2;
      ellipse(ctx, bx + Math.cos(a) * 11 * scale, by + Math.sin(a) * 11 * scale,
        10 * scale, 6.5 * scale, bloom, a);
      ctx.strokeStyle = bloomDark; ctx.lineWidth = 1.4 * scale; ctx.stroke();
    }
    circle(ctx, bx, by, 5.5 * scale, bloomDark);
    circle(ctx, bx, by, 2.4 * scale, '#fff3c4');
  }
  // Buds at the tip.
  circle(ctx, x + 40 * scale, y - 128 * scale, 6 * scale, bloomDark);
  circle(ctx, x + 48 * scale, y - 138 * scale, 4.5 * scale, bloom);
}

// The mechanical songbird: brass body, wind-up key, crest, tail feathers.
function songbird(ctx, x, y, t, crestColour, hat) {
  const bob = Math.sin(t * 2.2) * 2;
  y += bob;
  // Tail.
  for (let i = -1; i <= 1; i++) {
    ctx.save(); ctx.translate(x - 18, y + 8); ctx.rotate(0.7 + i * 0.22);
    ellipse(ctx, -16, 0, 18, 5, i === 0 ? '#2e6f63' : '#3f8f5f');
    ctx.restore();
  }
  ellipse(ctx, x, y, 24, 18, '#e8a13a', -0.25);            // body
  ellipse(ctx, x + 4, y + 5, 15, 10, '#f7d154', -0.25);     // belly
  ellipse(ctx, x - 4, y - 2, 15, 9, '#b4653a', -0.5);       // wing
  circle(ctx, x + 20, y - 14, 13, '#e8a13a');               // head
  // Crest feathers.
  for (let i = -1; i <= 1; i++) {
    line(ctx, x + 16 + i * 4, y - 24, x + 10 + i * 7, y - 38, crestColour, 4);
    circle(ctx, x + 10 + i * 7, y - 38, 3.5, crestColour);
  }
  if (hat) {
    roundRect(ctx, x + 8, y - 34, 26, 5, 2, '#40222e');
    roundRect(ctx, x + 13, y - 52, 16, 20, 2, '#40222e');
    roundRect(ctx, x + 13, y - 38, 16, 5, 1, '#c9973f');
  }
  // Beak, eye, cheek.
  ctx.beginPath(); ctx.moveTo(x + 31, y - 16); ctx.lineTo(x + 44, y - 12);
  ctx.lineTo(x + 31, y - 8); ctx.closePath(); ctx.fillStyle = '#8a4a28'; ctx.fill();
  circle(ctx, x + 23, y - 16, 3.4, '#23403a');
  circle(ctx, x + 24, y - 17, 1.2, '#ffffff');
  circle(ctx, x + 18, y - 8, 4, 'rgba(226,96,63,0.55)');
  // Wind-up key on its back, turning slowly.
  const ka = t * 1.4;
  line(ctx, x - 8, y - 14, x - 16, y - 24, '#8a6420', 3);
  ctx.save(); ctx.translate(x - 18, y - 26); ctx.rotate(ka);
  ellipse(ctx, -7, 0, 7, 4.5, null); ctx.strokeStyle = '#c9973f'; ctx.lineWidth = 3; ctx.stroke();
  ellipse(ctx, 7, 0, 7, 4.5, null); ctx.stroke();
  ctx.restore();
  // Legs.
  line(ctx, x - 2, y + 16, x - 2, y + 26, '#8a6420', 3);
  line(ctx, x + 8, y + 16, x + 8, y + 26, '#8a6420', 3);
}

// A round-eyed owl for the night scene; eyes open or shut.
function owl(ctx, x, y, eyesOpen) {
  ellipse(ctx, x, y, 26, 32, '#6b4f8a');
  ellipse(ctx, x, y + 12, 17, 20, '#cbb8e8');
  for (let i = 0; i < 3; i++) {
    ctx.beginPath(); ctx.arc(x, y + 4 + i * 10, 10 - i * 2, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.strokeStyle = '#6b4f8a'; ctx.lineWidth = 2; ctx.stroke();
  }
  ellipse(ctx, x - 24, y + 2, 9, 20, '#543d6e', 0.25);
  ellipse(ctx, x + 24, y + 2, 9, 20, '#543d6e', -0.25);
  // Ear tufts.
  ctx.beginPath(); ctx.moveTo(x - 20, y - 24); ctx.lineTo(x - 26, y - 40); ctx.lineTo(x - 8, y - 30);
  ctx.closePath(); ctx.fillStyle = '#543d6e'; ctx.fill();
  ctx.beginPath(); ctx.moveTo(x + 20, y - 24); ctx.lineTo(x + 26, y - 40); ctx.lineTo(x + 8, y - 30);
  ctx.closePath(); ctx.fill();
  circle(ctx, x - 11, y - 12, 10, '#f2e9ff');
  circle(ctx, x + 11, y - 12, 10, '#f2e9ff');
  if (eyesOpen) {
    circle(ctx, x - 11, y - 12, 5, '#23403a');
    circle(ctx, x + 11, y - 12, 5, '#23403a');
    circle(ctx, x - 9.5, y - 13.5, 1.6, '#ffffff');
    circle(ctx, x + 12.5, y - 13.5, 1.6, '#ffffff');
  } else {
    ctx.beginPath(); ctx.arc(x - 11, y - 14, 6, 0.1 * Math.PI, 0.9 * Math.PI);
    ctx.strokeStyle = '#23403a'; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.beginPath(); ctx.arc(x + 11, y - 14, 6, 0.1 * Math.PI, 0.9 * Math.PI); ctx.stroke();
  }
  ctx.beginPath(); ctx.moveTo(x - 4, y - 2); ctx.lineTo(x + 4, y - 2); ctx.lineTo(x, y + 4);
  ctx.closePath(); ctx.fillStyle = '#e8a13a'; ctx.fill();
  line(ctx, x - 8, y + 31, x - 8, y + 38, '#e8a13a', 3);
  line(ctx, x + 8, y + 31, x + 8, y + 38, '#e8a13a', 3);
}

function butterfly(ctx, x, y, t, wing, wingDark, spots) {
  const flap = 0.55 + Math.abs(Math.sin(t * 6)) * 0.45;
  const driftY = Math.sin(t * 1.7) * 4;
  y += driftY;
  for (const side of [-1, 1]) {
    ellipse(ctx, x + side * 15 * flap, y - 8, 16 * flap, 11, wing, side * -0.5);
    ellipse(ctx, x + side * 12 * flap, y + 8, 12 * flap, 9, wingDark, side * 0.5);
    if (spots) {
      circle(ctx, x + side * 17 * flap, y - 10, 3.4, '#ffffff');
      circle(ctx, x + side * 10 * flap, y + 8, 2.6, '#ffffff');
    }
  }
  ellipse(ctx, x, y, 4, 14, '#40222e');
  circle(ctx, x, y - 15, 4.5, '#40222e');
  line(ctx, x - 2, y - 18, x - 10, y - 28, '#40222e', 2);
  line(ctx, x + 2, y - 18, x + 10, y - 28, '#40222e', 2);
  circle(ctx, x - 10, y - 28, 2.4, '#40222e');
  circle(ctx, x + 10, y - 28, 2.4, '#40222e');
}

// Hanging lantern on a chain; lit lanterns cast a soft glow.
function lantern(ctx, x, y, t, glassColour, lit) {
  line(ctx, x, 0, x, y - 26, 'rgba(35,64,58,0.7)', 2.5);
  if (lit) {
    const g = ctx.createRadialGradient(x, y, 4, x, y, 62);
    g.addColorStop(0, 'rgba(255,214,120,0.55)');
    g.addColorStop(1, 'rgba(255,214,120,0)');
    circle(ctx, x, y, 62, g);
  }
  ctx.beginPath(); ctx.moveTo(x - 16, y - 18); ctx.lineTo(x + 16, y - 18);
  ctx.lineTo(x + 10, y - 30); ctx.lineTo(x - 10, y - 30);
  ctx.closePath(); ctx.fillStyle = '#8a6420'; ctx.fill();
  roundRect(ctx, x - 15, y - 18, 30, 40, 7, lit ? glassColour : '#5a6672');
  // Flame, flickering the same way in both panels.
  if (lit) {
    const flick = Math.sin(t * 9 + x) * 1.6;
    ellipse(ctx, x + flick * 0.4, y + 2, 6, 11 + flick, '#fff3c4');
    ellipse(ctx, x + flick * 0.4, y + 6, 3.2, 6, '#f4845f');
  }
  ctx.strokeStyle = '#8a6420'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(x - 15, y - 18, 30, 40, 7); ctx.stroke();
  line(ctx, x, y - 18, x, y + 22, '#8a6420', 2);
  roundRect(ctx, x - 11, y + 22, 22, 6, 2, '#8a6420');
}

// Clock face with roman-ish ticks; hands set by hour/minute fractions.
function clockFace(ctx, x, y, r, hourAngle, minuteAngle, rim, face, ink) {
  circle(ctx, x, y, r, rim);
  circle(ctx, x, y, r * 0.88, face);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const big = i % 3 === 0;
    line(ctx, x + Math.cos(a) * r * (big ? 0.68 : 0.76), y + Math.sin(a) * r * (big ? 0.68 : 0.76),
      x + Math.cos(a) * r * 0.84, y + Math.sin(a) * r * 0.84, ink, big ? 4 : 2);
  }
  line(ctx, x, y, x + Math.cos(hourAngle) * r * 0.5, y + Math.sin(hourAngle) * r * 0.5, ink, r * 0.09);
  line(ctx, x, y, x + Math.cos(minuteAngle) * r * 0.74, y + Math.sin(minuteAngle) * r * 0.74, ink, r * 0.06);
  circle(ctx, x, y, r * 0.09, rim);
}

function wateringCan(ctx, x, y, colour, dark) {
  // Body, spout with rose head, arched handle.
  roundRect(ctx, x - 30, y - 22, 60, 46, 9, colour);
  roundRect(ctx, x - 30, y - 22, 60, 12, 6, dark);
  ctx.beginPath(); ctx.moveTo(x - 28, y + 8); ctx.lineTo(x - 58, y - 20);
  ctx.lineTo(x - 48, y - 28); ctx.lineTo(x - 24, y - 6); ctx.closePath();
  ctx.fillStyle = colour; ctx.fill();
  ellipse(ctx, x - 56, y - 26, 10, 6, dark, -0.7);
  ctx.beginPath(); ctx.arc(x + 4, y - 24, 24, Math.PI * 1.05, Math.PI * 1.95);
  ctx.strokeStyle = dark; ctx.lineWidth = 6; ctx.stroke();
  ctx.beginPath(); ctx.arc(x + 34, y, 14, -Math.PI / 2, Math.PI / 2);
  ctx.strokeStyle = dark; ctx.lineWidth = 6; ctx.stroke();
  circle(ctx, x, y + 2, 9, 'rgba(255,255,255,0.35)');
  // A few drops from the rose.
  for (const [dx, dy] of [[-64, -8], [-58, 2], [-68, 4]]) {
    ellipse(ctx, x + dx, y + dy, 2.6, 4, 'rgba(90,170,220,0.85)');
  }
}

// Glass jar holding little stars; count is the planted change in two scenes.
function starJar(ctx, x, y, stars, lidColour) {
  roundRect(ctx, x - 24, y - 34, 48, 62, 10, 'rgba(200,230,240,0.45)');
  ctx.strokeStyle = 'rgba(70,110,120,0.8)'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.roundRect(x - 24, y - 34, 48, 62, 10); ctx.stroke();
  const spots = [[-11, 12], [10, 16], [0, -4], [-12, -16], [12, -12]];
  for (let i = 0; i < stars; i++) {
    const [dx, dy] = spots[i % spots.length];
    drawStar(ctx, x + dx, y + dy, 8, '#f7d154');
  }
  roundRect(ctx, x - 20, y - 44, 40, 12, 4, lidColour);
  line(ctx, x - 15, y - 24, x - 15, y + 16, 'rgba(255,255,255,0.65)', 4);
}

function drawStar(ctx, x, y, r, fill) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    const rad = i % 2 === 0 ? r : r * 0.45;
    const px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
}

// Wooden sign on a post with painted lettering.
function sign(ctx, x, y, text, board, ink) {
  roundRect(ctx, x - 4, y + 14, 8, 58, 3, '#7c4f30');
  roundRect(ctx, x - 56, y - 20, 112, 38, 7, board);
  ctx.strokeStyle = ink; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.roundRect(x - 56, y - 20, 112, 38, 7); ctx.stroke();
  circle(ctx, x - 47, y - 1, 3, ink);
  circle(ctx, x + 47, y - 1, 3, ink);
  ctx.fillStyle = ink;
  ctx.font = 'bold 19px Georgia, "Times New Roman", serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y);
}

function brassKey(ctx, x, y) {
  line(ctx, x, y - 58, x, y - 20, 'rgba(35,64,58,0.7)', 2.5);
  ctx.beginPath(); ctx.arc(x, y - 8, 13, 0, Math.PI * 2);
  ctx.strokeStyle = '#c9973f'; ctx.lineWidth = 6; ctx.stroke();
  line(ctx, x, y + 4, x, y + 34, '#c9973f', 6);
  line(ctx, x, y + 22, x + 13, y + 22, '#c9973f', 5);
  line(ctx, x, y + 33, x + 11, y + 33, '#c9973f', 5);
}

function sun(ctx, x, y, t, rays) {
  const g = ctx.createRadialGradient(x, y, 6, x, y, 86);
  g.addColorStop(0, 'rgba(255,224,130,0.8)');
  g.addColorStop(1, 'rgba(255,224,130,0)');
  circle(ctx, x, y, 86, g);
  for (let i = 0; i < rays; i++) {
    const a = (i / rays) * Math.PI * 2 + t * 0.05;
    line(ctx, x + Math.cos(a) * 40, y + Math.sin(a) * 40,
      x + Math.cos(a) * 56, y + Math.sin(a) * 56, '#f2b33d', 5);
  }
  circle(ctx, x, y, 34, '#ffd95e');
  circle(ctx, x, y, 34, null);
  ctx.strokeStyle = '#e8a13a'; ctx.lineWidth = 3; ctx.stroke();
  circle(ctx, x - 11, y - 4, 3.4, '#8a6420');
  circle(ctx, x + 11, y - 4, 3.4, '#8a6420');
  ctx.beginPath(); ctx.arc(x, y + 3, 13, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.strokeStyle = '#8a6420'; ctx.lineWidth = 3; ctx.stroke();
  circle(ctx, x - 19, y + 6, 5, 'rgba(244,132,95,0.6)');
  circle(ctx, x + 19, y + 6, 5, 'rgba(244,132,95,0.6)');
}

function moon(ctx, x, y, full) {
  const g = ctx.createRadialGradient(x, y, 6, x, y, 80);
  g.addColorStop(0, 'rgba(240,240,200,0.5)');
  g.addColorStop(1, 'rgba(240,240,200,0)');
  circle(ctx, x, y, 80, g);
  circle(ctx, x, y, 34, '#f2ead0');
  circle(ctx, x - 10, y - 8, 6, '#ddd2ae');
  circle(ctx, x + 12, y + 10, 8, '#ddd2ae');
  circle(ctx, x + 6, y - 16, 4.5, '#ddd2ae');
  if (!full) {
    // Crescent: bite out of the disc with sky-coloured overlay is wrong on a
    // gradient, so clip instead: redraw as a crescent path.
    ctx.save();
    ctx.beginPath(); ctx.arc(x, y, 34, 0, Math.PI * 2); ctx.clip();
    ctx.globalCompositeOperation = 'destination-out';
    circle(ctx, x + 22, y - 8, 30, '#000');
    ctx.restore();
    ctx.globalCompositeOperation = 'source-over';
  }
}

function teapot(ctx, x, y, steamCurls) {
  ellipse(ctx, x, y + 6, 36, 28, '#7a3b4f');
  ellipse(ctx, x - 8, y - 2, 20, 14, 'rgba(255,255,255,0.18)', -0.4);
  ctx.beginPath(); ctx.moveTo(x - 32, y); ctx.quadraticCurveTo(x - 56, y - 14, x - 58, y - 26);
  ctx.lineTo(x - 44, y - 28); ctx.quadraticCurveTo(x - 40, y - 12, x - 26, y - 8);
  ctx.closePath(); ctx.fillStyle = '#7a3b4f'; ctx.fill();
  ctx.beginPath(); ctx.arc(x + 38, y + 2, 15, -Math.PI / 2, Math.PI / 2);
  ctx.strokeStyle = '#5d2c3c'; ctx.lineWidth = 7; ctx.stroke();
  ellipse(ctx, x, y - 22, 17, 7, '#5d2c3c');
  circle(ctx, x, y - 29, 6, '#d9a441');
  for (let i = 0; i < steamCurls; i++) {
    const sx = x - 52 + i * 16;
    ctx.beginPath();
    ctx.moveTo(sx, y - 36);
    ctx.bezierCurveTo(sx - 8, y - 52, sx + 8, y - 62, sx, y - 80);
    ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 4; ctx.stroke();
  }
  // Painted flower on the belly.
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    ellipse(ctx, x + Math.cos(a) * 8, y + 8 + Math.sin(a) * 8, 6, 4, '#f2cc8f', a);
  }
  circle(ctx, x, y + 8, 3.6, '#f4845f');
}

function teacup(ctx, x, y, colour) {
  ellipse(ctx, x, y + 16, 26, 6, '#f2e9ff');
  ctx.beginPath(); ctx.moveTo(x - 20, y - 8); ctx.lineTo(x + 20, y - 8);
  ctx.quadraticCurveTo(x + 17, y + 14, x, y + 14);
  ctx.quadraticCurveTo(x - 17, y + 14, x - 20, y - 8);
  ctx.closePath(); ctx.fillStyle = colour; ctx.fill();
  ellipse(ctx, x, y - 8, 20, 5, '#8a5a33');
  ctx.beginPath(); ctx.arc(x + 24, y + 2, 8, -Math.PI / 2, Math.PI / 2);
  ctx.strokeStyle = colour; ctx.lineWidth = 4.5; ctx.stroke();
  drawStar(ctx, x, y + 3, 6, 'rgba(255,255,255,0.85)');
}

function telescope(ctx, x, y, foundStar) {
  // Tripod legs.
  line(ctx, x, y, x - 34, y + 78, '#8a6420', 6);
  line(ctx, x, y, x + 30, y + 78, '#8a6420', 6);
  line(ctx, x, y, x + 2, y + 80, '#6e5018', 6);
  // Tube angled up to the right.
  ctx.save(); ctx.translate(x, y); ctx.rotate(-0.62);
  roundRect(ctx, -14, -13, 104, 26, 9, '#31556e');
  roundRect(ctx, 62, -16, 30, 32, 8, '#c9973f');
  roundRect(ctx, -30, -9, 20, 18, 6, '#c9973f');
  circle(ctx, 92, 0, 11, '#bfe3ff');
  ctx.restore();
  circle(ctx, x, y, 10, '#c9973f');
  if (foundStar) {
    const sx = x + 86, sy = y - 62;
    const g = ctx.createRadialGradient(sx, sy, 1, sx, sy, 30);
    g.addColorStop(0, 'rgba(255,240,170,0.9)');
    g.addColorStop(1, 'rgba(255,240,170,0)');
    circle(ctx, sx, sy, 30, g);
    drawStar(ctx, sx, sy, 15, '#ffe98a');
  }
}

// The glasshouse shell shared by every scene: sky, dome panes, bushes, floor.
function glasshouse(ctx, scene, rng) {
  const p = scene.palette;
  const sky = ctx.createLinearGradient(0, 0, 0, PANEL_H);
  sky.addColorStop(0, p.skyTop); sky.addColorStop(0.55, p.skyMid); sky.addColorStop(1, p.skyLow);
  ctx.fillStyle = sky; ctx.fillRect(0, 0, PANEL_W, PANEL_H);

  // Dome ribs fanning from the top centre, plus two horizontal arcs.
  ctx.strokeStyle = p.mullion; ctx.globalAlpha = 0.55; ctx.lineWidth = 5;
  for (let i = -4; i <= 4; i++) {
    ctx.beginPath();
    ctx.moveTo(PANEL_W / 2 + i * 26, -30);
    ctx.quadraticCurveTo(PANEL_W / 2 + i * 95, 130, PANEL_W / 2 + i * 118, 400);
    ctx.stroke();
  }
  for (const ry of [120, 250]) {
    ctx.beginPath(); ctx.ellipse(PANEL_W / 2, ry - 130, 330, 150, 0, 0.12 * Math.PI, 0.88 * Math.PI);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // Pane sheen: two soft diagonal highlights.
  ctx.fillStyle = p.glass;
  ctx.beginPath();
  ctx.moveTo(70, 0); ctx.lineTo(190, 0); ctx.lineTo(60, 400); ctx.lineTo(0, 400); ctx.lineTo(0, 120);
  ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(430, 0); ctx.lineTo(490, 0); ctx.lineTo(370, 400); ctx.lineTo(330, 400);
  ctx.closePath(); ctx.fill();

  // Bush silhouettes along the back wall (seeded, so identical per panel).
  for (let i = 0; i < 26; i++) {
    const bx = rng() * PANEL_W;
    const br = 26 + rng() * 42;
    circle(ctx, bx, 408 - rng() * 26, br, i % 2 ? p.bush : p.bushDark);
  }

  // Tiled floor with perspective lines.
  ctx.fillStyle = p.floor; ctx.fillRect(0, 404, PANEL_W, PANEL_H - 404);
  ctx.strokeStyle = p.floorLine; ctx.lineWidth = 2.5;
  for (const fy of [428, 454, 482]) line(ctx, 0, fy, PANEL_W, fy, p.floorLine, 2.5);
  for (let i = -5; i <= 5; i++) {
    line(ctx, PANEL_W / 2 + i * 46, 404, PANEL_W / 2 + i * 92, PANEL_H, p.floorLine, 2.5);
  }
  // Woven rug in the middle.
  ellipse(ctx, PANEL_W / 2, 466, 150, 24, 'rgba(122,59,79,0.55)');
  ellipse(ctx, PANEL_W / 2, 466, 118, 17, 'rgba(242,204,143,0.5)');
  ellipse(ctx, PANEL_W / 2, 466, 82, 11, 'rgba(122,59,79,0.45)');
}

// Hanging vines in the top corners, seeded leaves.
function vines(ctx, rng, colour) {
  for (const sideX of [14, PANEL_W - 14]) {
    for (let v = 0; v < 3; v++) {
      const vx = sideX + (sideX < 100 ? v * 22 : -v * 22);
      const len = 90 + rng() * 110;
      ctx.beginPath(); ctx.moveTo(vx, 0);
      ctx.quadraticCurveTo(vx + (rng() - 0.5) * 30, len * 0.6, vx + (rng() - 0.5) * 24, len);
      ctx.strokeStyle = colour; ctx.lineWidth = 3; ctx.stroke();
      for (let i = 1; i <= 6; i++) {
        const f = i / 7;
        ellipse(ctx, vx + (rng() - 0.5) * 26, len * f, 11, 5.5, colour, rng() * 1.6 - 0.8);
      }
    }
  }
}

function shelf(ctx, x, y, w, colour) {
  roundRect(ctx, x - w / 2, y, w, 10, 4, colour);
  ctx.beginPath(); ctx.moveTo(x - w / 2 + 12, y + 10); ctx.lineTo(x - w / 2 + 12, y + 30);
  ctx.lineTo(x - w / 2 + 34, y + 10); ctx.closePath(); ctx.fillStyle = colour; ctx.fill();
  ctx.beginPath(); ctx.moveTo(x + w / 2 - 12, y + 10); ctx.lineTo(x + w / 2 - 12, y + 30);
  ctx.lineTo(x + w / 2 - 34, y + 10); ctx.closePath(); ctx.fill();
}

function smallPot(ctx, x, y, leaf) {
  ctx.beginPath(); ctx.moveTo(x - 17, y); ctx.lineTo(x + 17, y);
  ctx.lineTo(x + 12, y + 26); ctx.lineTo(x - 12, y + 26); ctx.closePath();
  ctx.fillStyle = '#b4653a'; ctx.fill();
  for (const a of [-2.2, -1.6, -1.0]) frond(ctx, x, y - 2, 44, a, leaf);
}

// --- The three scenes -------------------------------------------------------
// `alt` is true for the right-hand copy: each `alt ?` below is one planted
// difference from scenes.js, at the coordinates recorded there.

function drawFernGallery(ctx, scene, alt, t, rng) {
  const p = scene.palette;
  glasshouse(ctx, scene, rng);
  sun(ctx, 88, 82, t, alt ? 12 : 8);                                   // sun-rays
  gear(ctx, 502, 98, 46, 12, alt ? p.copper : p.brass, p.brassDark, t * 0.25); // gear-metal
  gear(ctx, 440, 158, 24, 9, p.brass, p.brassDark, -t * 0.4);
  clockFace(ctx, 302, 94, 36,
    alt ? -Math.PI / 2 + 2.2 : -Math.PI / 2 + 0.9,
    alt ? -Math.PI / 2 + 5.2 : -Math.PI / 2 + 3.6,
    p.brassDark, '#fdf6e0', p.ink);                                    // clock-hands
  lantern(ctx, 178, 118, t, alt ? '#ffb84d' : '#7fd8c9', true);        // lantern-hue
  lantern(ctx, 392, 66, t, '#7fd8c9', true);
  vines(ctx, rng, p.bushDark);
  butterfly(ctx, 214, 208, t, alt ? '#f4845f' : '#7a5fd0', alt ? '#c94f30' : '#543d9e', true); // butterfly
  // Perch branch and the songbird.
  line(ctx, 356, 232, 478, 208, '#7c4f30', 9);
  line(ctx, 420, 222, 452, 196, '#7c4f30', 5);
  for (const [lx, ly] of [[372, 224], [462, 204], [446, 192]]) {
    ellipse(ctx, lx, ly, 13, 6, p.bush, -0.5);
  }
  songbird(ctx, 414, 186, t, alt ? '#e23b3b' : '#2e9e8f', false);      // bird-crest
  sign(ctx, 172, 302, alt ? 'FERN' : 'FERNS', '#fdf6e0', p.ink);       // sign-text
  shelf(ctx, 332, 356, 150, '#7c4f30');
  starJar(ctx, 332, 322, alt ? 4 : 3, p.brass);                        // jar-stars
  smallPot(ctx, 272, 330, p.bush);
  if (!alt) brassKey(ctx, 458, 296);                                   // brass-key (gone in copy)
  else line(ctx, 458, 238, 458, 282, 'rgba(35,64,58,0.7)', 2.5);       // empty string remains
  fernPlant(ctx, 96, 396, 1.05, '#3f8f5f', '#2c6e47', alt ? '#f27bb5' : null); // fern-bloom
  wateringCan(ctx, 252, 432, alt ? '#3a7bd5' : '#3f8f5f', alt ? '#2a5a9e' : '#2c6e47'); // watering-can
  orchidPlant(ctx, 508, 400, 1.0, alt ? '#f27bb5' : '#ffffff', alt ? '#c94f8a' : '#d9a441', '#3f8f5f', false, null); // orchid-pot
  smallPot(ctx, 398, 452, p.bushDark);
  smallPot(ctx, 168, 458, p.bush);
}

function drawOrchidClock(ctx, scene, alt, t, rng) {
  const p = scene.palette;
  glasshouse(ctx, scene, rng);
  // Bunting across the dome.
  ctx.beginPath(); ctx.moveTo(30, 36); ctx.quadraticCurveTo(300, 92, 570, 36);
  ctx.strokeStyle = 'rgba(64,34,46,0.7)'; ctx.lineWidth = 2.5; ctx.stroke();
  const flagColours = ['#f4845f', '#f2cc8f', '#7fb069', '#5f8dd3', '#f27bb5'];
  for (let i = 0; i < 11; i++) {
    const f = (i + 0.5) / 11;
    const fx = 30 + f * 540;
    const fy = 36 + Math.sin(f * Math.PI) * 34;
    ctx.beginPath(); ctx.moveTo(fx - 13, fy); ctx.lineTo(fx + 13, fy); ctx.lineTo(fx, fy + 24);
    ctx.closePath(); ctx.fillStyle = flagColours[i % flagColours.length]; ctx.fill();
  }
  gear(ctx, 92, 92, 42, 11, p.brass, p.brassDark, t * 0.3, !alt);     // gear-left (spokes)
  gear(ctx, 508, 92, 42, 11, alt ? '#2e8f86' : p.brass, alt ? '#1f655e' : p.brassDark, -t * 0.3); // gear-right
  lantern(ctx, 168, 150, t, '#ffd98a', !alt);                          // lantern-lit
  lantern(ctx, 432, 150, t, '#ffd98a', true);
  // The great dial, with a ring of orchid carving dots.
  clockFace(ctx, 300, 196, 92,
    alt ? -Math.PI / 2 + 4.4 : -Math.PI / 2 + 1.5,
    alt ? -Math.PI / 2 + 0.6 : -Math.PI / 2 + 3.1,
    p.brassDark, '#fdf0d5', p.ink);                                    // clock-hands
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    circle(ctx, 300 + Math.cos(a) * 104, 196 + Math.sin(a) * 104, 6,
      i % 2 ? '#f27bb5' : '#f4845f');
  }
  songbird(ctx, 300, 66, t, '#7a3b4f', alt);                           // bird-hat
  butterfly(ctx, 438, 238, t, '#5f8dd3', '#3a5a9e', !alt);             // butterfly (spots)
  butterfly(ctx, 150, 262, t + 2, '#f27bb5', '#c94f8a', true);
  vines(ctx, rng, p.bushDark);
  orchidPlant(ctx, 92, 316, 1.15, alt ? '#9b6dd6' : '#f27bb5', alt ? '#6b439e' : '#c94f8a', '#5b7553', false, null); // orchid-left
  orchidPlant(ctx, 508, 316, 1.15, '#ffffff', '#d9a441', '#5b7553', alt, null); // orchid-right (extra bloom)
  sign(ctx, 300, 338, alt ? 'ORCHID' : 'ORCHIDS', '#fdf0d5', p.ink);   // sign-text
  // Tea table.
  roundRect(ctx, 150, 462, 300, 12, 5, '#7c4f30');
  line(ctx, 172, 474, 166, 492, '#5d3a20', 8);
  line(ctx, 428, 474, 434, 492, '#5d3a20', 8);
  teacup(ctx, 206, 444, alt ? '#3f8f5f' : '#c94f6d');                  // teacup
  teapot(ctx, 300, 424, alt ? 2 : 1);                                  // teapot-steam
  wateringCan(ctx, 452, 448, alt ? '#c0392b' : '#31556e', alt ? '#8e2a20' : '#223d4f'); // watering-can
  smallPot(ctx, 128, 458, p.bush);
}

function drawNightGlasshouse(ctx, scene, alt, t, rng) {
  const p = scene.palette;
  glasshouse(ctx, scene, rng);
  // Stars (seeded: the same sky in both panels).
  for (let i = 0; i < 90; i++) {
    const sx = rng() * PANEL_W, sy = rng() * 330;
    const sr = 0.8 + rng() * 1.8;
    circle(ctx, sx, sy, sr, `rgba(255,255,240,${0.45 + rng() * 0.55})`);
  }
  // A little constellation; the copy adds one star and its link.
  const cons = [[356, 66], [382, 88], [398, 104], [424, 84], [446, 108]];
  ctx.strokeStyle = 'rgba(190,220,255,0.65)'; ctx.lineWidth = 1.8;
  ctx.beginPath();
  cons.forEach(([cx, cy], i) => { if (i === 0) ctx.moveTo(cx, cy); else ctx.lineTo(cx, cy); });
  ctx.stroke();
  for (const [cx, cy] of cons) drawStar(ctx, cx, cy, 6, '#eaf2ff');
  if (alt) {                                                           // constellation
    line(ctx, 398, 104, 398, 140, 'rgba(190,220,255,0.65)', 1.8);
    drawStar(ctx, 398, 148, 8, '#ffe98a');
  }
  moon(ctx, 508, 86, alt);                                             // moon-phase
  gear(ctx, 90, 92, 42, 11, alt ? '#c7ccd6' : p.brass, alt ? '#8a919e' : p.brassDark, t * 0.22); // gear-metal
  clockFace(ctx, 196, 112, 34,
    alt ? -Math.PI / 2 + 5.6 : -Math.PI / 2 + 2.6,
    alt ? -Math.PI / 2 + 1.9 : -Math.PI / 2 + 0.2,
    p.brassDark, '#e8ecf5', '#1d3557');                                // clock-hands
  lantern(ctx, 300, 146, t, alt ? '#b79ced' : '#ffd98a', true);        // lantern-hue
  lantern(ctx, 118, 210, t, '#ffd98a', true);
  vines(ctx, rng, '#1f3d2b');
  // Fireflies drifting (seeded base points, shared drift).
  for (let i = 0; i < 14; i++) {
    const fx = 40 + rng() * 520;
    const fy = 150 + rng() * 220;
    const dx = Math.sin(t * 0.9 + i * 1.7) * 7;
    const dy = Math.cos(t * 1.1 + i * 2.3) * 5;
    const g = ctx.createRadialGradient(fx + dx, fy + dy, 1, fx + dx, fy + dy, 13);
    g.addColorStop(0, 'rgba(255,240,150,0.95)');
    g.addColorStop(1, 'rgba(255,240,150,0)');
    circle(ctx, fx + dx, fy + dy, 13, g);
    circle(ctx, fx + dx, fy + dy, 2.2, '#fff7c4');
  }
  if (alt) {                                                           // firefly (the extra one)
    const g = ctx.createRadialGradient(214, 196, 1, 214, 196, 22);
    g.addColorStop(0, 'rgba(255,240,150,1)');
    g.addColorStop(1, 'rgba(255,240,150,0)');
    circle(ctx, 214, 196, 22, g);
    circle(ctx, 214, 196, 3.4, '#fff7c4');
    ellipse(ctx, 207, 190, 6, 3, 'rgba(255,255,255,0.7)', -0.6);
    ellipse(ctx, 221, 190, 6, 3, 'rgba(255,255,255,0.7)', 0.6);
  }
  // Owl branch.
  line(ctx, 386, 262, 560, 244, '#3a2c22', 10);
  line(ctx, 500, 252, 536, 224, '#3a2c22', 5);
  for (const [lx, ly] of [[404, 254], [540, 240], [528, 222]]) {
    ellipse(ctx, lx, ly, 13, 6, '#1f3d2b', -0.5);
  }
  owl(ctx, 462, 216, !alt);                                            // owl-eyes
  sign(ctx, 150, 292, alt ? 'NIGHTS' : 'NIGHT', '#1d3557', '#f2cc8f'); // sign-text
  telescope(ctx, 128, 380, alt);                                        // telescope (found star)
  orchidPlant(ctx, 302, 386, 1.25,
    alt ? '#5fe3e0' : '#f27bb5', alt ? '#2a9e9b' : '#c94f8a', '#2c6e47', false,
    alt ? 'rgba(95,227,224,0.35)' : 'rgba(242,123,181,0.35)');         // glow-orchid
  fernPlant(ctx, 452, 404, 0.95, '#2c6e47', '#1f3d2b', alt ? '#ffd95e' : null); // fern-bloom
  // Star jar on a stool.
  roundRect(ctx, 512, 478, 56, 9, 4, '#3a2c22');
  line(ctx, 520, 487, 518, 492, '#3a2c22', 6);
  line(ctx, 560, 487, 562, 492, '#3a2c22', 6);
  starJar(ctx, 540, 448, alt ? 2 : 3, p.brass);                        // jar-stars
  // Glowing mushrooms by the telescope.
  for (const [mx, my, ms] of [[66, 472, 1], [88, 480, 0.7], [238, 478, 0.85]]) {
    roundRect(ctx, mx - 3 * ms, my, 6 * ms, 12 * ms, 3, '#e8ecf5');
    ctx.beginPath(); ctx.arc(mx, my, 11 * ms, Math.PI, 0);
    ctx.closePath(); ctx.fillStyle = '#5fe3e0'; ctx.fill();
    circle(ctx, mx - 4 * ms, my - 5 * ms, 2 * ms, '#eaffff');
  }
}

const PAINTERS = {
  'fern-gallery': drawFernGallery,
  'orchid-clock': drawOrchidClock,
  'night-glasshouse': drawNightGlasshouse,
};

// Draw one panel. The caller translates to the panel origin and clips.
// variant 0 = original (left), variant 1 = copy with differences (right).
export function drawScene(ctx, scene, variant, t) {
  const rng = mulberry32(scene.seed);
  PAINTERS[scene.id](ctx, scene, variant === 1, t, rng);
}
