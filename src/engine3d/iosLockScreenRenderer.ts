import type { IPhoneColorVariant, IPhoneModelSpec } from '@/types/iphone';

function hexLuminance(hex: string): number {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return 0.5;
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function drawRoundedPill(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  ctx.beginPath();
  if (typeof ctx.roundRect === 'function') {
    ctx.roundRect(x, y, w, h, r);
  } else {
    const rr = Math.min(r, w * 0.5, h * 0.5);
    ctx.moveTo(x + rr, y);
    ctx.lineTo(x + w - rr, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
    ctx.lineTo(x + w, y + h - rr);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
    ctx.lineTo(x + rr, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
    ctx.lineTo(x, y + rr);
    ctx.quadraticCurveTo(x, y, x + rr, y);
    ctx.closePath();
  }
}

function drawSilkBackdrop(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  model: IPhoneModelSpec,
  color: IPhoneColorVariant,
  screenRole: 'main' | 'outer' | 'inner',
  isLightBase: boolean
): void {
  const [g0, g1, g2] = color.wallpaperGradient;

  // Base silk vertical gradient
  const bgGrad = ctx.createLinearGradient(0, 0, w * 0.35, h);
  bgGrad.addColorStop(0, g0);
  bgGrad.addColorStop(0.54, g1);
  bgGrad.addColorStop(1, g2);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, w, h);

  // Deterministic PRNG per model+color+role
  let seed = 0;
  const seedStr = `${model.id}:${color.id}:${screenRole}`;
  for (let i = 0; i < seedStr.length; i++) {
    seed = (seed * 31 + seedStr.charCodeAt(i)) >>> 0;
  }
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  // OLED depth ambient orbs
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  const orbColors = [g1, g2, g0, '#ffffff'];
  for (let i = 0; i < 4; i++) {
    const ox = (0.16 + rand() * 0.68) * w;
    const oy = (0.18 + rand() * 0.66) * h;
    const r = Math.max(w, h) * (0.34 + rand() * 0.24);
    const rg = ctx.createRadialGradient(ox, oy, 0, ox, oy, r);
    rg.addColorStop(0, i === 3 ? 'rgba(255,255,255,0.22)' : `${orbColors[i]}cc`);
    rg.addColorStop(0.52, `${orbColors[i]}44`);
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, w, h);
  }
  ctx.restore();

  // Layered keynote glass ribbon wave
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-w * 0.1, h * 0.6);
  ctx.bezierCurveTo(
    w * 0.26,
    h * (0.36 + rand() * 0.08),
    w * 0.72,
    h * (0.76 - rand() * 0.08),
    w * 1.1,
    h * 0.42
  );
  ctx.lineTo(w * 1.1, h * 1.1);
  ctx.lineTo(-w * 0.1, h * 1.1);
  ctx.closePath();

  const waveGrad = ctx.createLinearGradient(0, h * 0.34, w, h);
  waveGrad.addColorStop(0, 'rgba(255,255,255,0.18)');
  waveGrad.addColorStop(0.45, `${g2}66`);
  waveGrad.addColorStop(1, 'rgba(0,0,0,0.26)');
  ctx.fillStyle = waveGrad;
  ctx.fill();

  ctx.strokeStyle = isLightBase ? 'rgba(255,255,255,0.48)' : 'rgba(255,255,255,0.24)';
  ctx.lineWidth = Math.max(1.1, w * 0.004);
  ctx.stroke();
  ctx.restore();

  // Secondary delicate upper arc
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-w * 0.1, h * 0.34);
  ctx.bezierCurveTo(
    w * 0.32,
    h * (0.16 + rand() * 0.08),
    w * 0.66,
    h * (0.48 + rand() * 0.05),
    w * 1.1,
    h * 0.24
  );
  ctx.strokeStyle = isLightBase ? 'rgba(255,255,255,0.34)' : 'rgba(255,255,255,0.16)';
  ctx.lineWidth = Math.max(1, w * 0.0028);
  ctx.stroke();
  ctx.restore();

  // Subtle oleophobic edge sheen & OLED vignette
  const vig = ctx.createRadialGradient(
    w * 0.5,
    h * 0.46,
    Math.min(w, h) * 0.24,
    w * 0.5,
    h * 0.5,
    Math.max(w, h) * 0.74
  );
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, isLightBase ? 'rgba(18,22,30,0.16)' : 'rgba(0,0,0,0.38)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, w, h);

  // Subtle top-left diagonal glass glare
  const sheen = ctx.createLinearGradient(0, 0, w * 0.85, h * 0.65);
  sheen.addColorStop(0, 'rgba(255,255,255,0.08)');
  sheen.addColorStop(0.28, 'rgba(255,255,255,0.02)');
  sheen.addColorStop(0.32, 'rgba(255,255,255,0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, w, h);
}

function drawStatusBar(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  inkColor: string,
  classicDots: boolean,
  yOffsetRatio = 0.036
): void {
  const y = h * yOffsetRatio;
  const padX = w * 0.075;
  ctx.save();
  ctx.fillStyle = inkColor;
  ctx.strokeStyle = inkColor;

  if (classicDots) {
    // iOS 8–10 signal dots
    const dotR = Math.max(1.8, w * 0.009);
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.arc(padX + i * dotR * 2.7, y, dotR, 0, Math.PI * 2);
      if (i < 4) ctx.fill();
      else {
        ctx.globalAlpha = 0.45;
        ctx.lineWidth = Math.max(1, dotR * 0.45);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
    }
  } else {
    // Modern cellular bars
    const barW = Math.max(2, w * 0.0085);
    const gap = barW * 0.7;
    for (let i = 0; i < 4; i++) {
      const bh = (i + 1.4) * barW * 0.88;
      drawRoundedPill(ctx, padX + i * (barW + gap), y - bh * 0.5 + barW * 0.6, barW, bh, barW * 0.35);
      ctx.fill();
    }
  }

  // Battery icon top-right
  const batW = Math.max(12, w * 0.058);
  const batH = Math.max(6, batW * 0.48);
  const batX = w - padX - batW;
  const batY = y - batH * 0.5;
  ctx.globalAlpha = 0.6;
  ctx.lineWidth = Math.max(1, batH * 0.14);
  drawRoundedPill(ctx, batX, batY, batW, batH, batH * 0.25);
  ctx.stroke();
  ctx.globalAlpha = 0.92;
  drawRoundedPill(
    ctx,
    batX + batH * 0.16,
    batY + batH * 0.16,
    (batW - batH * 0.32) * 0.82,
    batH * 0.68,
    batH * 0.12
  );
  ctx.fill();
  ctx.fillRect(batX + batW + 1.5, batY + batH * 0.28, Math.max(1.5, batW * 0.08), batH * 0.44);
  ctx.restore();
}

function drawPadlockIcon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  inkColor: string
): void {
  ctx.save();
  ctx.fillStyle = inkColor;
  ctx.strokeStyle = inkColor;
  ctx.lineWidth = Math.max(1.2, size * 0.16);
  // Shackle
  ctx.beginPath();
  ctx.arc(cx, cy - size * 0.14, size * 0.26, Math.PI, 0, false);
  ctx.stroke();
  // Lock body
  drawRoundedPill(ctx, cx - size * 0.36, cy - size * 0.08, size * 0.72, size * 0.56, size * 0.12);
  ctx.fill();
  ctx.restore();
}

function drawQuickActionPills(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  cx: number,
  spanRatio: number,
  yRatio: number,
  isLightBase: boolean
): void {
  const pillR = Math.max(11, Math.min(w, h) * 0.068);
  const offsetX = w * spanRatio;
  const cy = h * yRatio;

  for (const side of [-1, 1]) {
    const px = cx + side * offsetX;
    ctx.save();
    ctx.beginPath();
    ctx.arc(px, cy, pillR, 0, Math.PI * 2);
    ctx.fillStyle = isLightBase ? 'rgba(18,22,30,0.22)' : 'rgba(16,18,24,0.46)';
    ctx.fill();
    ctx.lineWidth = Math.max(1, pillR * 0.055);
    ctx.strokeStyle = isLightBase ? 'rgba(255,255,255,0.45)' : 'rgba(255,255,255,0.22)';
    ctx.stroke();

    // Minimalist icon glyphs
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    if (side === -1) {
      // Flashlight glyph
      const fw = pillR * 0.36;
      const fh = pillR * 0.62;
      drawRoundedPill(ctx, px - fw * 0.5, cy - fh * 0.12, fw, fh * 0.68, fw * 0.22);
      ctx.fill();
      ctx.fillRect(px - fw * 0.72, cy - fh * 0.44, fw * 1.44, fh * 0.26);
    } else {
      // Camera glyph
      const cw = pillR * 0.84;
      const ch = pillR * 0.56;
      drawRoundedPill(ctx, px - cw * 0.5, cy - ch * 0.42, cw, ch, ch * 0.22);
      ctx.fill();
      ctx.fillRect(px - cw * 0.18, cy - ch * 0.64, cw * 0.36, ch * 0.26);
      ctx.beginPath();
      ctx.arc(px, cy - ch * 0.14, ch * 0.22, 0, Math.PI * 2);
      ctx.fillStyle = isLightBase ? 'rgba(18,22,30,0.42)' : 'rgba(16,18,24,0.68)';
      ctx.fill();
    }
    ctx.restore();
  }
}

function drawWidgetStrip(
  ctx: CanvasRenderingContext2D,
  cx: number,
  y: number,
  stripW: number,
  stripH: number,
  inkColor: string
): void {
  const widgetCount = 3;
  const gap = stripW * 0.06;
  const cellW = (stripW - gap * (widgetCount - 1)) / widgetCount;
  const cellR = Math.min(cellW, stripH) * 0.32;

  ctx.save();
  for (let i = 0; i < widgetCount; i++) {
    const x = cx - stripW * 0.5 + i * (cellW + gap);
    drawRoundedPill(ctx, x, y, cellW, stripH, cellR);
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fill();
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.stroke();

    const wcx = x + cellW * 0.5;
    const wcy = y + stripH * 0.5;
    const r = Math.min(cellW, stripH) * 0.26;
    ctx.strokeStyle = inkColor;
    ctx.fillStyle = inkColor;

    if (i === 0) {
      // Activity / Battery ring widget
      ctx.globalAlpha = 0.3;
      ctx.lineWidth = Math.max(1.5, r * 0.3);
      ctx.beginPath();
      ctx.arc(wcx, wcy, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 0.92;
      ctx.beginPath();
      ctx.arc(wcx, wcy, r, -Math.PI * 0.5, Math.PI * 1.15);
      ctx.stroke();
    } else if (i === 1) {
      // Weather sun/temp glyph
      ctx.globalAlpha = 0.9;
      ctx.beginPath();
      ctx.arc(wcx - r * 0.45, wcy, r * 0.42, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = `600 ${Math.max(8, Math.round(stripH * 0.36))}px -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('22°', wcx + r * 0.1, wcy + 0.5);
    } else {
      // Calendar / subtle bars glyph
      ctx.globalAlpha = 0.85;
      drawRoundedPill(ctx, wcx - r, wcy - r * 0.58, r * 2, r * 0.32, r * 0.15);
      ctx.fill();
      ctx.globalAlpha = 0.5;
      drawRoundedPill(ctx, wcx - r, wcy + r * 0.14, r * 1.4, r * 0.32, r * 0.15);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

function drawHomeIndicator(
  ctx: CanvasRenderingContext2D,
  cx: number,
  h: number,
  barW: number,
  isLightBase: boolean
): void {
  const barH = Math.max(2.5, h * 0.0068);
  const barX = cx - barW * 0.5;
  const barY = h - barH * 2.9;
  ctx.fillStyle = isLightBase ? 'rgba(16,18,24,0.42)' : 'rgba(255,255,255,0.74)';
  drawRoundedPill(ctx, barX, barY, barW, barH, barH * 0.5);
  ctx.fill();
}

function drawFoldableInnerDock(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  isLightBase: boolean
): void {
  const dockW = w * 0.48;
  const dockH = h * 0.11;
  const dockX = (w - dockW) * 0.5;
  const dockY = h - dockH - h * 0.055;
  const dockR = dockH * 0.34;

  ctx.save();
  drawRoundedPill(ctx, dockX, dockY, dockW, dockH, dockR);
  ctx.fillStyle = isLightBase ? 'rgba(255,255,255,0.42)' : 'rgba(24,28,38,0.52)';
  ctx.fill();
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = isLightBase ? 'rgba(255,255,255,0.65)' : 'rgba(255,255,255,0.18)';
  ctx.stroke();

  // 6 crisp minimalist app icons inside Dock
  const iconColors = ['#30d158', '#0a84ff', '#ffffff', '#ff9f0a', '#5e5ce6', '#ff375f'];
  const count = iconColors.length;
  const iconSize = dockH * 0.64;
  const gap = (dockW - iconSize * count) / (count + 1);
  for (let i = 0; i < count; i++) {
    const ix = dockX + gap + i * (iconSize + gap);
    const iy = dockY + (dockH - iconSize) * 0.5;
    drawRoundedPill(ctx, ix, iy, iconSize, iconSize, iconSize * 0.24);
    ctx.fillStyle = iconColors[i];
    ctx.globalAlpha = 0.88;
    ctx.fill();
  }
  ctx.restore();
}

function getEraDateLabel(model: IPhoneModelSpec): string {
  const releaseMonth = model.releaseYear === 2016 && model.id === 'iphone-se-1' ? 'March' : 'September';
  const day = 9 + (model.order % 12);
  return `${releaseMonth} ${day}, ${model.releaseYear}`;
}

/**
 * Renders an era-authentic iOS Lock Screen onto the provided 2D canvas context.
 * Safe no-op if `ctx` is null (e.g. jsdom headless unit tests).
 */
export function renderEraIosLockScreen(
  ctx: CanvasRenderingContext2D | null,
  w: number,
  h: number,
  model: IPhoneModelSpec,
  color: IPhoneColorVariant,
  screenRole: 'main' | 'outer' | 'inner'
): void {
  if (!ctx || w <= 0 || h <= 0) return;

  const isLightBase = hexLuminance(color.wallpaperGradient[0]) > 0.58 &&
    hexLuminance(color.wallpaperGradient[1]) > 0.52;
  const inkColor = isLightBase ? 'rgba(16, 18, 24, 0.88)' : 'rgba(255, 255, 255, 0.94)';
  const subtleInk = isLightBase ? 'rgba(16, 18, 24, 0.68)' : 'rgba(255, 255, 255, 0.78)';
  const fontStack = '-apple-system, BlinkMacSystemFont, "SF Pro Display", "Inter", sans-serif';

  drawSilkBackdrop(ctx, w, h, model, color, screenRole, isLightBase);

  // Foldable inner 7.6" panoramic Lock Screen + multitasking Dock
  if (screenRole === 'inner') {
    drawStatusBar(ctx, w, h, inkColor, false, 0.042);
    // Anchor clock cleanly in right pane (0.75) so spine hinge never splits digits
    const cx = w * 0.75;
    const clockY = h * 0.27;
    const clockSize = Math.round(h * 0.165);

    ctx.fillStyle = subtleInk;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `600 ${Math.max(10, Math.round(clockSize * 0.18))}px ${fontStack}`;
    ctx.fillText(getEraDateLabel(model), cx, clockY - clockSize * 0.62);

    ctx.fillStyle = inkColor;
    ctx.font = `700 ${clockSize}px ${fontStack}`;
    ctx.fillText('9:41', cx, clockY);

    drawWidgetStrip(ctx, cx, clockY + clockSize * 0.56, w * 0.28, h * 0.088, inkColor);

    // Subtle left-pane lock card hint
    ctx.save();
    drawRoundedPill(ctx, w * 0.09, h * 0.54, w * 0.32, h * 0.15, h * 0.025);
    ctx.fillStyle = isLightBase ? 'rgba(255,255,255,0.34)' : 'rgba(20,24,34,0.44)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = inkColor;
    ctx.textAlign = 'left';
    ctx.font = `600 ${Math.max(10, Math.round(h * 0.028))}px ${fontStack}`;
    ctx.fillText('iOS Continuity', w * 0.12, h * 0.595);
    ctx.fillStyle = subtleInk;
    ctx.font = `400 ${Math.max(9, Math.round(h * 0.023))}px ${fontStack}`;
    ctx.fillText('Open apps seamlessly', w * 0.12, h * 0.642);
    ctx.restore();

    drawFoldableInnerDock(ctx, w, h, isLightBase);
    drawHomeIndicator(ctx, w * 0.5, h, w * 0.22, isLightBase);
    return;
  }

  // Foldable outer 5.4" compact cover Lock Screen
  if (screenRole === 'outer') {
    drawStatusBar(ctx, w, h, inkColor, false, 0.044);
    const cx = w * 0.5;
    const clockY = h * 0.27;
    const clockSize = Math.round(w * 0.26);

    ctx.fillStyle = subtleInk;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `600 ${Math.max(9, Math.round(clockSize * 0.17))}px ${fontStack}`;
    ctx.fillText(getEraDateLabel(model), cx, clockY - clockSize * 0.66);

    ctx.fillStyle = inkColor;
    ctx.font = `700 ${clockSize}px ${fontStack}`;
    ctx.fillText('9:41', cx, clockY);

    drawWidgetStrip(ctx, cx, clockY + clockSize * 0.56, w * 0.72, h * 0.068, inkColor);
    drawQuickActionPills(ctx, w, h, cx, 0.31, 0.875, isLightBase);
    drawHomeIndicator(ctx, cx, h, w * 0.34, isLightBase);
    return;
  }

  // Standard main screen by iOS era:
  const cx = w * 0.5;
  const order = model.order;

  if (order <= 9) {
    // Era 1: iOS 8–11 (Home Button) — light-weight 9:41, date line, classic unlock footer
    drawStatusBar(ctx, w, h, inkColor, order <= 6, 0.032);
    const clockSize = Math.round(w * 0.255);
    const clockY = h * 0.22;

    ctx.fillStyle = inkColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `200 ${clockSize}px ${fontStack}`;
    ctx.fillText('9:41', cx, clockY);

    ctx.fillStyle = subtleInk;
    ctx.font = `400 ${Math.max(9, Math.round(clockSize * 0.19))}px ${fontStack}`;
    ctx.fillText(getEraDateLabel(model), cx, clockY + clockSize * 0.62);

    // Classic bottom footer
    const footerLabel = order <= 4 ? '›  Slide to unlock' : 'Press home to unlock';
    ctx.fillStyle = subtleInk;
    ctx.font = `400 ${Math.max(9, Math.round(w * 0.044))}px ${fontStack}`;
    ctx.fillText(footerLabel, cx, h * 0.91);
    return;
  }

  if (order <= 26) {
    // Era 2: iOS 11–15 (X through 13 Pro Max) — OLED depth, padlock, centered 9:41, frosted pills
    drawStatusBar(ctx, w, h, inkColor, false, 0.04);
    drawPadlockIcon(ctx, cx, h * 0.105, Math.max(10, w * 0.046), subtleInk);

    const clockSize = Math.round(w * 0.245);
    const clockY = h * 0.21;
    ctx.fillStyle = inkColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `300 ${clockSize}px ${fontStack}`;
    ctx.fillText('9:41', cx, clockY);

    ctx.fillStyle = subtleInk;
    ctx.font = `400 ${Math.max(9, Math.round(clockSize * 0.185))}px ${fontStack}`;
    ctx.fillText(getEraDateLabel(model), cx, clockY + clockSize * 0.62);

    drawQuickActionPills(ctx, w, h, cx, 0.31, 0.88, isLightBase);
    drawHomeIndicator(ctx, cx, h, w * 0.36, isLightBase);
    return;
  }

  // Era 3: iOS 16–27 (14 through 18 Pro Max) — bold lock clock, compact widget strip, frosted pills
  drawStatusBar(ctx, w, h, inkColor, false, 0.036);
  const clockSize = Math.round(w * 0.275);
  const clockY = h * 0.23;

  ctx.fillStyle = subtleInk;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `600 ${Math.max(9, Math.round(clockSize * 0.16))}px ${fontStack}`;
  ctx.fillText(getEraDateLabel(model), cx, clockY - clockSize * 0.62);

  ctx.fillStyle = inkColor;
  ctx.font = `700 ${clockSize}px ${fontStack}`;
  ctx.fillText('9:41', cx, clockY);

  drawWidgetStrip(ctx, cx, clockY + clockSize * 0.56, w * 0.68, h * 0.064, inkColor);
  drawQuickActionPills(ctx, w, h, cx, 0.31, 0.885, isLightBase);
  drawHomeIndicator(ctx, cx, h, w * 0.36, isLightBase);
}
