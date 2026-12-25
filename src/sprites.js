import * as THREE from 'three';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawGlow(ctx, x, y, r, color = 'rgba(255, 45, 35, 0.72)') {
  const g = ctx.createRadialGradient(x, y, 2, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(0.4, 'rgba(255, 30, 20, 0.35)');
  g.addColorStop(1, 'rgba(255, 0, 0, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function drawPlate(ctx, cx, cy, w, h, text) {
  ctx.fillStyle = '#111318';
  roundRect(ctx, cx - w / 2, cy - h / 2, w, h, 4);
  ctx.fill();
  ctx.strokeStyle = '#e5e7eb';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold ${Math.round(h * 0.56)}px Consolas, monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, cx, cy + 1);
}

function makeSpriteTexture(w, h, drawFn) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  drawFn(ctx, w, h);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  return tex;
}

function shadeColor(hex, factor) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, Math.max(0, Math.round(((n >> 16) & 255) * factor)));
  const g = Math.min(255, Math.max(0, Math.round(((n >> 8) & 255) * factor)));
  const b = Math.min(255, Math.max(0, Math.round((n & 255) * factor)));
  return `rgb(${r},${g},${b})`;
}

// High-detail 512x512 rear-view Indonesian car/angkot/bus/truck sprite
export function createVehicleSpriteTexture(kind, bodyHex, plateText = 'B 1842 KJP') {
  return makeSpriteTexture(512, 512, (ctx, w, h) => {
    const cx = w * 0.5;
    const groundY = h * 0.94;

    // Grounded soft contact shadow
    const sh = ctx.createRadialGradient(cx, groundY, 20, cx, groundY, w * 0.42);
    sh.addColorStop(0, 'rgba(0,0,0,0.72)');
    sh.addColorStop(0.65, 'rgba(0,0,0,0.32)');
    sh.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = sh;
    ctx.beginPath();
    ctx.ellipse(cx, groundY, w * 0.42, 22, 0, 0, Math.PI * 2);
    ctx.fill();

    if (kind === 'box') {
      // Tires & mudflaps
      ctx.fillStyle = '#14151a';
      roundRect(ctx, 88, groundY - 82, 58, 82, 10);
      ctx.fill();
      roundRect(ctx, w - 146, groundY - 82, 58, 82, 10);
      ctx.fill();
      // Undercarriage & axle
      ctx.fillStyle = '#1f232b';
      ctx.fillRect(110, groundY - 72, w - 220, 32);

      // Aluminum cargo box
      const boxGrad = ctx.createLinearGradient(0, 56, 0, groundY - 68);
      boxGrad.addColorStop(0, '#f3f4f6');
      boxGrad.addColorStop(0.5, '#d1d5db');
      boxGrad.addColorStop(1, '#9ca3af');
      ctx.fillStyle = boxGrad;
      roundRect(ctx, 64, 56, w - 128, groundY - 126, 12);
      ctx.fill();
      ctx.strokeStyle = '#6b7280';
      ctx.lineWidth = 5;
      ctx.stroke();

      // Rear double-door seam & lock bars
      ctx.strokeStyle = '#4b5563';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(cx, 66);
      ctx.lineTo(cx, groundY - 76);
      ctx.stroke();
      ctx.fillStyle = '#64748b';
      ctx.fillRect(cx - 26, 90, 7, groundY - 190);
      ctx.fillRect(cx + 19, 90, 7, groundY - 190);

      // Red-white reflective safety bumper stripe
      for (let x = 76; x < w - 92; x += 28) {
        ctx.fillStyle = ((x / 28) | 0) % 2 === 0 ? '#dc2626' : '#f8fafc';
        ctx.fillRect(x, groundY - 94, 24, 14);
      }

      // Tail lights + glow
      drawGlow(ctx, 118, groundY - 60, 42);
      drawGlow(ctx, w - 118, groundY - 60, 42);
      ctx.fillStyle = '#ff3b30';
      roundRect(ctx, 94, groundY - 68, 48, 18, 4);
      ctx.fill();
      roundRect(ctx, w - 142, groundY - 68, 48, 18, 4);
      ctx.fill();

      drawPlate(ctx, cx, groundY - 56, 86, 28, plateText);
      return;
    }

    if (kind === 'bus') {
      // TransJakarta bus
      ctx.fillStyle = '#121318';
      roundRect(ctx, 76, groundY - 78, 56, 78, 10);
      ctx.fill();
      roundRect(ctx, w - 132, groundY - 78, 56, 78, 10);
      ctx.fill();

      const grad = ctx.createLinearGradient(0, 34, 0, groundY - 46);
      grad.addColorStop(0, '#f8fafc');
      grad.addColorStop(0.55, '#e2e8f0');
      grad.addColorStop(0.56, '#0284c7');
      grad.addColorStop(1, '#0369a1');
      ctx.fillStyle = grad;
      roundRect(ctx, 56, 34, w - 112, groundY - 78, 20);
      ctx.fill();

      // Rear AC pod & dark rear glass
      ctx.fillStyle = '#cbd5e1';
      roundRect(ctx, 130, 18, w - 260, 24, 8);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      roundRect(ctx, 84, 62, w - 168, 124, 10);
      ctx.fill();
      // Orange LED route number
      ctx.fillStyle = '#ffb000';
      ctx.font = 'bold 28px Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('7A LEBAK BULUS', cx, 108);

      // Engine vents
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      for (let vy = groundY - 125; vy < groundY - 75; vy += 10) {
        ctx.fillRect(145, vy, w - 290, 4);
      }

      // Tall vertical brake lights
      drawGlow(ctx, 84, groundY - 110, 48);
      drawGlow(ctx, w - 84, groundY - 110, 48);
      ctx.fillStyle = '#ff2d20';
      roundRect(ctx, 72, groundY - 160, 24, 96, 6);
      ctx.fill();
      roundRect(ctx, w - 96, groundY - 160, 24, 96, 6);
      ctx.fill();

      drawPlate(ctx, cx, groundY - 58, 92, 28, plateText);
      return;
    }

    // Standard MPV / SUV / Sedan / Angkot sculpted proportions
    const isTall = kind === 'angkot' || kind === 'suv';
    const topY = kind === 'angkot' ? 92 : kind === 'suv' ? 116 : kind === 'mpv' ? 132 : 162;
    const shoulderY = topY + (isTall ? 116 : 96);
    const bodyLeft = kind === 'angkot' ? 92 : 66;
    const bodyRight = w - bodyLeft;
    const bodyW = bodyRight - bodyLeft;
    const roofInset = kind === 'angkot' ? 22 : kind === 'suv' ? 36 : 48;

    // Tires
    ctx.fillStyle = '#111217';
    roundRect(ctx, bodyLeft + 10, groundY - 78, 56, 78, 12);
    ctx.fill();
    roundRect(ctx, bodyRight - 66, groundY - 78, 56, 78, 12);
    ctx.fill();

    // Side mirrors
    ctx.fillStyle = shadeColor(bodyHex, 0.82);
    roundRect(ctx, bodyLeft - 14, shoulderY - 16, 30, 18, 6);
    ctx.fill();
    roundRect(ctx, bodyRight - 16, shoulderY - 16, 30, 18, 6);
    ctx.fill();

    // Sculpted upper cabin + lower body silhouette
    const bodyGrad = ctx.createLinearGradient(0, topY, 0, groundY - 34);
    bodyGrad.addColorStop(0, shadeColor(bodyHex, 1.18));
    bodyGrad.addColorStop(0.45, bodyHex);
    bodyGrad.addColorStop(0.75, shadeColor(bodyHex, 0.78));
    bodyGrad.addColorStop(1, shadeColor(bodyHex, 0.55));
    ctx.fillStyle = bodyGrad;

    ctx.beginPath();
    ctx.moveTo(bodyLeft + roofInset, topY);
    ctx.lineTo(bodyRight - roofInset, topY);
    ctx.quadraticCurveTo(bodyRight - roofInset + 16, topY + 6, bodyRight - 6, shoulderY);
    ctx.lineTo(bodyRight, groundY - 52);
    ctx.quadraticCurveTo(bodyRight, groundY - 36, bodyRight - 22, groundY - 36);
    ctx.lineTo(bodyLeft + 22, groundY - 36);
    ctx.quadraticCurveTo(bodyLeft, groundY - 36, bodyLeft, groundY - 52);
    ctx.lineTo(bodyLeft + 6, shoulderY);
    ctx.quadraticCurveTo(bodyLeft + roofInset - 16, topY + 6, bodyLeft + roofInset, topY);
    ctx.closePath();
    ctx.fill();

    // Rear tinted windshield with dusk sky reflection
    const glassGrad = ctx.createLinearGradient(0, topY + 14, 0, shoulderY - 6);
    glassGrad.addColorStop(0, '#3b2d4a');
    glassGrad.addColorStop(0.5, '#191d2b');
    glassGrad.addColorStop(1, '#0c0f17');
    ctx.fillStyle = glassGrad;
    ctx.beginPath();
    ctx.moveTo(bodyLeft + roofInset + 14, topY + 14);
    ctx.lineTo(bodyRight - roofInset - 14, topY + 14);
    ctx.lineTo(bodyRight - 24, shoulderY - 6);
    ctx.lineTo(bodyLeft + 24, shoulderY - 6);
    ctx.closePath();
    ctx.fill();

    // Subtle specular reflection streak on rear glass
    ctx.fillStyle = 'rgba(255, 196, 150, 0.16)';
    ctx.beginPath();
    ctx.moveTo(bodyLeft + roofInset + 24, topY + 18);
    ctx.lineTo(bodyLeft + roofInset + 86, topY + 18);
    ctx.lineTo(bodyLeft + 74, shoulderY - 12);
    ctx.lineTo(bodyLeft + 34, shoulderY - 12);
    ctx.closePath();
    ctx.fill();

    // Rear bumper molding
    ctx.fillStyle = '#1f232c';
    roundRect(ctx, bodyLeft + 6, groundY - 62, bodyW - 12, 26, 8);
    ctx.fill();

    // Angkot white stripe
    if (kind === 'angkot') {
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(bodyLeft + 4, shoulderY + 10, bodyW - 8, 18);
    }

    // Wraparound glowing red LED tail lights
    const tlY = shoulderY + 18;
    const tlW = Math.round(bodyW * 0.24);
    const tlH = 26;
    drawGlow(ctx, bodyLeft + 18 + tlW * 0.5, tlY + tlH * 0.5, 52);
    drawGlow(ctx, bodyRight - 18 - tlW * 0.5, tlY + tlH * 0.5, 52);

    ctx.fillStyle = '#ff2a22';
    roundRect(ctx, bodyLeft + 16, tlY, tlW, tlH, 7);
    ctx.fill();
    roundRect(ctx, bodyRight - 16 - tlW, tlY, tlW, tlH, 7);
    ctx.fill();

    // Bright LED inner core
    ctx.fillStyle = '#ffc7bd';
    roundRect(ctx, bodyLeft + 24, tlY + 7, tlW - 16, 10, 4);
    ctx.fill();
    roundRect(ctx, bodyRight - 24 - (tlW - 16), tlY + 7, tlW - 16, 10, 4);
    ctx.fill();

    // Chrome badge bar & Indonesian license plate
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(cx - 46, tlY + 8, 92, 6);
    drawPlate(ctx, cx, tlY + 52, 86, 28, plateText);
  });
}

// High-detail 512x512 rear-view player motorcycle + Indonesian commuter rider sprite
export function createPlayerBikeSpriteTexture(bikeDef) {
  return makeSpriteTexture(512, 512, (ctx, w, h) => {
    const cx = w * 0.5;
    const groundY = h * 0.94;

    // Grounded shadow
    const sh = ctx.createRadialGradient(cx, groundY, 12, cx, groundY, 92);
    sh.addColorStop(0, 'rgba(0,0,0,0.75)');
    sh.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = sh;
    ctx.beginPath();
    ctx.ellipse(cx, groundY, 86, 18, 0, 0, Math.PI * 2);
    ctx.fill();

    // Wide rear tire
    ctx.fillStyle = '#121318';
    roundRect(ctx, cx - 28, groundY - 130, 56, 130, 22);
    ctx.fill();
    ctx.fillStyle = '#262932';
    ctx.fillRect(cx - 8, groundY - 122, 16, 114);

    // Chrome exhaust muffler on right
    const exhGrad = ctx.createLinearGradient(cx + 30, 0, cx + 68, 0);
    exhGrad.addColorStop(0, '#475569');
    exhGrad.addColorStop(0.5, '#e2e8f0');
    exhGrad.addColorStop(1, '#334155');
    ctx.fillStyle = exhGrad;
    roundRect(ctx, cx + 30, groundY - 112, 30, 74, 10);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(cx + 45, groundY - 52, 9, 0, Math.PI * 2);
    ctx.fill();

    // Rear shocks
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(cx - 32, groundY - 64);
    ctx.lineTo(cx - 24, groundY - 150);
    ctx.moveTo(cx + 32, groundY - 64);
    ctx.lineTo(cx + 24, groundY - 150);
    ctx.stroke();

    // Motorcycle sculpted tail fairing
    const bodyGrad = ctx.createLinearGradient(cx - 64, 0, cx + 64, 0);
    bodyGrad.addColorStop(0, shadeColor(bikeDef.color, 0.65));
    bodyGrad.addColorStop(0.5, shadeColor(bikeDef.color, 1.15));
    bodyGrad.addColorStop(1, shadeColor(bikeDef.color, 0.65));
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.moveTo(cx - 56, groundY - 220);
    ctx.lineTo(cx + 56, groundY - 220);
    ctx.lineTo(cx + 42, groundY - 122);
    ctx.lineTo(cx - 42, groundY - 122);
    ctx.closePath();
    ctx.fill();

    // Rear fender + plate
    ctx.fillStyle = '#181a20';
    roundRect(ctx, cx - 32, groundY - 134, 64, 52, 6);
    ctx.fill();
    drawPlate(ctx, cx, groundY - 110, 62, 22, 'B 4621 EPH');

    // Glowing red tail light
    drawGlow(ctx, cx, groundY - 156, 46);
    ctx.fillStyle = '#ff2d20';
    roundRect(ctx, cx - 30, groundY - 168, 60, 22, 7);
    ctx.fill();
    ctx.fillStyle = '#ffc7bd';
    roundRect(ctx, cx - 18, groundY - 162, 36, 10, 4);
    ctx.fill();

    // Handlebars & mirrors sticking out
    ctx.strokeStyle = '#1e222b';
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - 108, groundY - 275);
    ctx.lineTo(cx + 108, groundY - 275);
    ctx.stroke();
    ctx.fillStyle = '#111318';
    roundRect(ctx, cx - 114, groundY - 318, 32, 20, 6);
    ctx.fill();
    roundRect(ctx, cx + 82, groundY - 318, 32, 20, 6);
    ctx.fill();

    // Rider jeans & boots
    ctx.fillStyle = '#1e3a5f';
    roundRect(ctx, cx - 58, groundY - 245, 34, 118, 12);
    ctx.fill();
    roundRect(ctx, cx + 24, groundY - 245, 34, 118, 12);
    ctx.fill();

    // Rider jacket (dark charcoal with dusk rim highlight & reflective strip)
    const jacGrad = ctx.createLinearGradient(cx - 72, groundY - 340, cx + 72, groundY - 200);
    jacGrad.addColorStop(0, '#334155');
    jacGrad.addColorStop(0.5, '#1e293b');
    jacGrad.addColorStop(1, '#0f172a');
    ctx.fillStyle = jacGrad;
    roundRect(ctx, cx - 64, groundY - 342, 128, 138, 32);
    ctx.fill();

    // Arms reaching out to handlebars
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 26;
    ctx.beginPath();
    ctx.moveTo(cx - 52, groundY - 314);
    ctx.lineTo(cx - 94, groundY - 274);
    ctx.moveTo(cx + 52, groundY - 314);
    ctx.lineTo(cx + 94, groundY - 274);
    ctx.stroke();

    // Subtle reflective safety stripe on jacket back
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(cx - 46, groundY - 256, 92, 7);

    // Glossy white/silver helmet with warm dusk specular highlight
    const helmGrad = ctx.createRadialGradient(cx - 16, groundY - 404, 8, cx, groundY - 386, 52);
    helmGrad.addColorStop(0, '#fff7ed');
    helmGrad.addColorStop(0.45, '#e2e8f0');
    helmGrad.addColorStop(1, '#64748b');
    ctx.fillStyle = helmGrad;
    ctx.beginPath();
    ctx.arc(cx, groundY - 384, 46, 0, Math.PI * 2);
    ctx.fill();
    // Helmet stripe matching bike color
    ctx.fillStyle = bikeDef.color;
    ctx.fillRect(cx - 7, groundY - 428, 14, 72);
  });
}
