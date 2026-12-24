import type { Annotation, ArrowEnd } from './types';
import { DEFAULT_LINE_HEIGHT, FONT_FAMILIES, LINE_WIDTHS } from './types';

export type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

export const TARGET_STROKE = 3.5;
export const TARGET_RADIUS = 6;
export const TARGET_PAD = 4;
export const CURSOR_MARK_SIZE = 36;
export const KEYBOARD_MARK_SIZE = 44;

export function drawRoundedRect(ctx: Ctx, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawArrowEnd(ctx: Ctx, x1: number, y1: number, x2: number, y2: number, width: number, end: ArrowEnd) {
  if (end === 'none') return;
  const angle = Math.atan2(y2 - y1, x2 - x1);
  const size = width * 4;
  ctx.save();
  ctx.translate(x2, y2);
  ctx.rotate(angle);
  ctx.beginPath();
  switch (end) {
    case 'bar':
      ctx.moveTo(0, -size / 2);
      ctx.lineTo(0, size / 2);
      ctx.stroke();
      break;
    case 'arrow':
      ctx.moveTo(-size, -size / 2);
      ctx.lineTo(0, 0);
      ctx.lineTo(-size, size / 2);
      ctx.stroke();
      break;
    case 'arrow-solid':
      ctx.moveTo(0, 0);
      ctx.lineTo(-size, -size / 2);
      ctx.lineTo(-size, size / 2);
      ctx.closePath();
      ctx.fill();
      break;
    case 'circle':
      ctx.arc(0, 0, size / 2, 0, Math.PI * 2);
      ctx.stroke();
      break;
    case 'circle-solid':
      ctx.arc(0, 0, size / 2, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'square':
      ctx.rect(-size / 2, -size / 2, size, size);
      ctx.stroke();
      break;
    case 'square-solid':
      ctx.rect(-size / 2, -size / 2, size, size);
      ctx.fill();
      break;
  }
  ctx.restore();
}

const BLUR_RADIUS = 12;
export const BLUR_MARGIN = BLUR_RADIUS * 2;
const BLUR_CELL = 8;

type Rect = { x: number; y: number; w: number; h: number };

function drawBlurRedaction(ctx: Ctx, a: Rect, originX: number, originY: number) {
  const { width, height } = ctx.canvas;
  const boxX = a.x - originX;
  const boxY = a.y - originY;
  const left = Math.max(0, boxX - BLUR_MARGIN);
  const top = Math.max(0, boxY - BLUR_MARGIN);
  const right = Math.min(width, boxX + a.w + BLUR_MARGIN);
  const bottom = Math.min(height, boxY + a.h + BLUR_MARGIN);
  const inX = Math.max(0, boxX);
  const inY = Math.max(0, boxY);
  const inW = Math.min(width, boxX + a.w) - inX;
  const inH = Math.min(height, boxY + a.h) - inY;
  if (inW <= 0 || inH <= 0) return;

  ctx.beginPath();
  ctx.rect(a.x, a.y, a.w, a.h);
  ctx.clip();

  const cellsX = Math.max(1, Math.ceil(inW / BLUR_CELL));
  const cellsY = Math.max(1, Math.ceil(inH / BLUR_CELL));
  const destX = inX + originX;
  const destY = inY + originY;
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(ctx.canvas, inX, inY, inW, inH, destX, destY, cellsX, cellsY);
  ctx.drawImage(ctx.canvas, inX, inY, cellsX, cellsY, destX, destY, inW, inH);

  ctx.filter = `blur(${BLUR_RADIUS}px)`;
  ctx.drawImage(
    ctx.canvas,
    left,
    top,
    right - left,
    bottom - top,
    left + originX,
    top + originY,
    right - left,
    bottom - top,
  );
}

export function drawCursorMark(ctx: Ctx, x: number, y: number, size: number, color: string, rightClick = false) {
  const s = size / 24;
  const pts: [number, number][] = [
    [2, 1],
    [2, 19],
    [6.5, 15],
    [9.5, 21.5],
    [12.5, 20],
    [9.5, 13.8],
    [15.5, 13.8],
  ];
  ctx.save();
  ctx.beginPath();
  pts.forEach(([px, py], i) => {
    if (i === 0) ctx.moveTo(x + px * s, y + py * s);
    else ctx.lineTo(x + px * s, y + py * s);
  });
  ctx.closePath();
  ctx.fillStyle = rightClick ? '#FFD43D' : '#FFFFFF';
  ctx.strokeStyle = rightClick ? '#1A1A1A' : color;
  ctx.lineWidth = Math.max(1.5, 1.8 * s);
  ctx.lineJoin = 'round';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.35)';
  ctx.shadowBlur = 3 * s;
  ctx.shadowOffsetY = 1.5 * s;
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.stroke();
  ctx.restore();
}

export function drawKeyboardMark(ctx: Ctx, x: number, y: number, size: number, color: string) {
  const w = size * 1.5;
  const h = size;
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.35)';
  ctx.shadowBlur = size * 0.08;
  ctx.shadowOffsetY = size * 0.04;
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1.5, size * 0.06);
  drawRoundedRect(ctx, x, y, w, h, size * 0.18);
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.stroke();
  ctx.fillStyle = color;
  const keyW = w * 0.14;
  const keyH = h * 0.16;
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 4; col++) {
      ctx.fillRect(x + w * 0.1 + col * w * 0.21, y + h * (0.18 + row * 0.28), keyW, keyH);
    }
  }
  ctx.fillRect(x + w * 0.28, y + h * 0.74, w * 0.44, keyH);
  ctx.restore();
}

export function drawAnnotation(ctx: Ctx, a: Annotation, originX: number, originY: number) {
  ctx.save();
  switch (a.type) {
    case 'box':
      ctx.lineWidth = LINE_WIDTHS[a.lineWidth ?? 'ms'];
      if (a.fill && a.fill !== 'transparent') {
        ctx.fillStyle = a.fill;
        drawRoundedRect(ctx, a.x, a.y, a.w, a.h, a.radius ?? 0);
        ctx.fill();
      }
      if (ctx.lineWidth > 0) {
        ctx.strokeStyle = a.color;
        drawRoundedRect(ctx, a.x, a.y, a.w, a.h, a.radius ?? 0);
        ctx.stroke();
      }
      break;
    case 'ellipse':
      ctx.lineWidth = LINE_WIDTHS[a.lineWidth ?? 'ms'];
      ctx.beginPath();
      ctx.ellipse(a.x + a.w / 2, a.y + a.h / 2, Math.abs(a.w / 2), Math.abs(a.h / 2), 0, 0, Math.PI * 2);
      if (a.fill && a.fill !== 'transparent') {
        ctx.fillStyle = a.fill;
        ctx.fill();
      }
      ctx.strokeStyle = a.color;
      ctx.stroke();
      break;
    case 'target':
      ctx.strokeStyle = a.color;
      ctx.lineWidth = TARGET_STROKE;
      if (a.border === 'dashed') ctx.setLineDash([8, 5]);
      drawRoundedRect(
        ctx,
        a.x - TARGET_PAD,
        a.y - TARGET_PAD,
        a.w + TARGET_PAD * 2,
        a.h + TARGET_PAD * 2,
        TARGET_RADIUS + TARGET_PAD,
      );
      ctx.stroke();
      break;
    case 'arrow': {
      const w = LINE_WIDTHS[a.lineWidth ?? 'ms'];
      ctx.strokeStyle = a.color;
      ctx.fillStyle = a.color;
      ctx.lineWidth = w;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(a.x1, a.y1);
      ctx.lineTo(a.x2, a.y2);
      ctx.stroke();
      drawArrowEnd(ctx, a.x1, a.y1, a.x2, a.y2, w, a.end ?? 'arrow-solid');
      break;
    }
    case 'text': {
      const px = a.size;
      const family = FONT_FAMILIES[a.fontFamily ?? 'sans-serif'];
      const style = a.italic ? 'italic ' : '';
      const weight = a.bold ? 700 : 500;
      ctx.fillStyle = a.color;
      ctx.font = `${style}${weight} ${px}px ${family}`;
      const ratio = typeof a.lineHeight === 'number' ? a.lineHeight : DEFAULT_LINE_HEIGHT;
      const lh = px * ratio;
      a.text.split('\n').forEach((line, i) => {
        ctx.fillText(line, a.x, a.y + i * lh);
      });
      break;
    }
    case 'freehand':
      ctx.strokeStyle = a.color;
      ctx.lineWidth = LINE_WIDTHS[a.lineWidth ?? 'md'];
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(a.points[0]!, a.points[1]!);
      for (let i = 2; i < a.points.length; i += 2) ctx.lineTo(a.points[i]!, a.points[i + 1]!);
      ctx.stroke();
      break;
    case 'cursor':
      drawCursorMark(ctx, a.x, a.y, a.size, a.color);
      break;
    case 'keyboard':
      drawKeyboardMark(ctx, a.x, a.y, a.size, a.color);
      break;
    case 'redact':
      if (a.style === 'solid') {
        ctx.fillStyle = '#1E1B4B';
        ctx.fillRect(a.x, a.y, a.w, a.h);
      } else {
        drawBlurRedaction(ctx, a, originX, originY);
      }
      break;
  }
  ctx.restore();
}

export function drawRightClickLabel(ctx: Ctx, x: number, y: number, size: number) {
  const label = '右クリック';
  const fontPx = Math.max(12, size * 0.42);
  ctx.save();
  ctx.font = `700 ${fontPx}px 'Yu Gothic', sans-serif`;
  const w = ctx.measureText(label).width + fontPx * 0.9;
  const h = fontPx * 1.55;
  ctx.shadowColor = 'rgba(0, 0, 0, 0.35)';
  ctx.shadowBlur = size * 0.08;
  ctx.shadowOffsetY = size * 0.04;
  ctx.fillStyle = '#FFD43D';
  ctx.strokeStyle = '#1A1A1A';
  ctx.lineWidth = Math.max(1.5, size * 0.05);
  drawRoundedRect(ctx, x, y, w, h, h / 2);
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.stroke();
  ctx.fillStyle = '#1A1A1A';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + fontPx * 0.45, y + h / 2 + 1);
  ctx.restore();
  return { width: w, height: h };
}
