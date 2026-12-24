import type { Screenshot, ScreenshotBounds } from '@/core/guides/types';
import {
  CURSOR_MARK_SIZE,
  drawAnnotation,
  drawCursorMark,
  drawKeyboardMark,
  KEYBOARD_MARK_SIZE,
  TARGET_PAD,
} from './draw';
import { resolveTarget, resolveViewport } from './geometry';

interface RenderOptions {
  format?: 'image/webp' | 'image/jpeg' | 'image/png';
  quality?: number;
  viewport?: ScreenshotBounds;
  target?: boolean;
  annotations?: 'all' | 'redactions';
}

export async function imageDimensions(file: Blob): Promise<{ width: number; height: number }> {
  const bitmap = await createImageBitmap(file);
  const { width, height } = bitmap;
  bitmap.close();
  return { width, height };
}

export async function renderScreenshot(screenshot: Screenshot, opts: RenderOptions = {}): Promise<Blob> {
  const { format = 'image/webp', quality = 0.85 } = opts;
  const viewport = opts.viewport ?? resolveViewport(screenshot);
  const bitmap = await createImageBitmap(screenshot.blob);

  const canvas = new OffscreenCanvas(Math.round(viewport.width), Math.round(viewport.height));
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(bitmap, viewport.x, viewport.y, viewport.width, viewport.height, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  ctx.translate(-viewport.x, -viewport.y);

  const target = opts.target === false ? null : resolveTarget(screenshot);
  if (target) {
    drawAnnotation(
      ctx,
      {
        id: 'target',
        type: 'target',
        x: target.x,
        y: target.y,
        w: target.width,
        h: target.height,
        color: target.color,
        border: target.border,
      },
      viewport.x,
      viewport.y,
    );
  }

  const ratio = screenshot.pixelRatio || 1;
  if (target && screenshot.clickPoint && screenshot.edits?.cursorMark !== false) {
    // 枠の右下の外側に置き、要素や枠に被らないようにする
    const size = CURSOR_MARK_SIZE * ratio;
    const x = Math.min(target.x + target.width + TARGET_PAD + 2, viewport.x + viewport.width - size * 0.7);
    const y = Math.min(target.y + target.height + TARGET_PAD + 2, viewport.y + viewport.height - size);
    drawCursorMark(ctx, Math.max(viewport.x, x), Math.max(viewport.y, y), size, target.color);
  }

  if (target && screenshot.edits?.keyboardMark) {
    const size = KEYBOARD_MARK_SIZE * ratio;
    const cursorSpace =
      screenshot.clickPoint && screenshot.edits?.cursorMark !== false ? CURSOR_MARK_SIZE * ratio + 10 : 0;
    const x = Math.min(
      target.x + target.width + TARGET_PAD + 2 - size * 1.5 - cursorSpace,
      viewport.x + viewport.width - size * 1.5,
    );
    const y = Math.min(target.y + target.height + TARGET_PAD + 2, viewport.y + viewport.height - size);
    drawKeyboardMark(ctx, Math.max(viewport.x, x), Math.max(viewport.y, y), size, target.color);
  }

  const only = opts.annotations ?? 'all';
  for (const a of screenshot.edits?.annotations ?? []) {
    if (only === 'redactions' && a.type !== 'redact') continue;
    drawAnnotation(ctx, a, viewport.x, viewport.y);
  }

  return canvas.convertToBlob({ type: format, quality });
}
