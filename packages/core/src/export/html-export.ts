import { splitAtShortcut } from '@/core/capture/split-at-shortcut';
import { i18n } from '@/core/env';
import { fitLogo, loadBranding } from '@/core/export/branding';
import { EXPORT_THEME } from '@/core/export/export-theme';
import { type ExportOptions, IMAGE_SCALE_FACTORS, loadExportOptions } from '@/core/export/options';
import {
  blobToBase64,
  escapeHtml,
  extractDomain,
  formatDate,
  LEAD_FONT_PX,
  LEAD_LINE_RATIO,
  LEAD_MARGIN_PX,
  MAX_DESC_LINES,
  MAX_LEAD_LINES,
  MAX_TITLE_LINES,
  stepContext,
} from '@/core/export/utils';
import { actionSteps, calloutAccent, isBlock, stepNumbers, tint, variantLabel } from '@/core/guides/blocks';
import type { Guide, Screenshot, Step } from '@/core/guides/types';
import { dominantRatio, resolveViewport } from '@/core/screenshot/geometry';
import { renderScreenshot } from '@/core/screenshot/render';

const LOGO_MAX_WIDTH = 148;
const LOGO_MAX_HEIGHT = 56;

interface EmbeddedImage {
  type: string;
  b64: string;
}

const imageCache = new WeakMap<Screenshot, { edits: unknown; image: Promise<EmbeddedImage> }>();

function embedScreenshot(screenshot: Screenshot): Promise<EmbeddedImage> {
  const cached = imageCache.get(screenshot);
  if (cached && cached.edits === screenshot.edits) return cached.image;

  const image = renderScreenshot(screenshot).then(async (rendered) => ({
    type: rendered.type,
    b64: await blobToBase64(rendered),
  }));
  image.catch(() => imageCache.delete(screenshot));
  imageCache.set(screenshot, { edits: screenshot.edits, image });
  return image;
}

function titleHtml(step: Step): string {
  const split = splitAtShortcut(step.description, step.action);
  if (!split) return escapeHtml(step.description);
  const [before, key, after] = split.map(escapeHtml);
  return `${before}<kbd style="font:inherit;font-size:.85em;padding:1px 6px;border:1px solid #D9D9D9;border-radius:5px;background:#fff;white-space:nowrap;">${key}</kbd>${after}`;
}

function blockSection(step: Step, headingIndex = 0): string {
  if (step.blockType === 'heading') {
    return `
      <section data-block="heading" id="heading-${headingIndex}" style="margin-bottom:26px;">
        <h2 style="font-size:24px;font-weight:700;line-height:1.3;color:#1A1A1A;white-space:pre-wrap;padding-bottom:10px;border-bottom:2px solid #1A1A1A;">${escapeHtml(step.description)}</h2>
      </section>`;
  }

  const accent = calloutAccent(step);
  const label = variantLabel(step.calloutVariant ?? 'info');
  return `
      <section data-block="callout" role="note" aria-label="${escapeHtml(label)}" style="margin-bottom:52px;padding:14px 18px;border-left:3px solid ${accent};border-radius:8px;background:${tint(accent)};">
        <p style="margin:0;font-size:16px;line-height:1.75;color:#1A1A1A;white-space:pre-wrap;">${escapeHtml(step.description)}</p>
      </section>`;
}

export async function exportGuideAsHTML(
  guide: Guide,
  steps: Step[],
  screenshots: Map<string, Screenshot>,
  options?: ExportOptions,
): Promise<string> {
  const opts = options ?? (await loadExportOptions());
  const brand = await loadBranding();
  const accent = brand.accent;
  const imgWidthPct = Math.round(IMAGE_SCALE_FACTORS[opts.imageScale] * 100);
  const frameRatio = dominantRatio(screenshots);
  const domain = extractDomain(steps);
  const numbers = stepNumbers(steps);
  const stepSections: string[] = [];
  let headingCount = 0;

  for (const step of steps) {
    if (isBlock(step)) {
      stepSections.push(blockSection(step, step.blockType === 'heading' ? ++headingCount : 0));
      continue;
    }

    const number = numbers.get(step.id) ?? 0;
    const screenshot = opts.screenshots ? screenshots.get(step.id) : undefined;
    let imgHtml = '';
    if (screenshot) {
      const { type, b64 } = await embedScreenshot(screenshot);
      const altText = screenshot.edits?.alt || i18n.t('export.stepLabel', [String(number)]);
      const viewport = resolveViewport(screenshot);
      const ratio = frameRatio ?? viewport.width / viewport.height;
      imgHtml = `<div style="width:${imgWidthPct}%;aspect-ratio:${ratio};margin-top:6px;border:2px solid ${EXPORT_THEME.screenshotBorder};box-sizing:border-box;background:#fff;display:flex;align-items:center;justify-content:center;overflow:hidden;"><img src="data:${type};base64,${b64}" alt="${escapeHtml(altText)}" style="display:block;max-width:100%;max-height:100%;" /></div>`;
    }

    const stepNumber = String(number).padStart(2, '0');
    const ctx = opts.stepUrls ? stepContext(step) : null;
    const urlHtml = !ctx
      ? ''
      : ctx.href
        ? `<a href="${escapeHtml(ctx.href)}" target="_blank" rel="noopener" style="font-size:14px;font-weight:400;color:${accent};">${escapeHtml(ctx.label)}</a>`
        : `<span style="font-size:14px;font-weight:400;color:${accent};">${escapeHtml(ctx.label)}</span>`;

    const actionMark =
      step.action === 'input'
        ? '<span role="img" aria-label="キー入力" title="キー入力" style="display:inline-flex;align-self:center;color:' +
          accent +
          ';"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><rect x="2" y="6" width="20" height="12" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M6 14h.01M18 14h.01M9 14h6"/></svg></span>'
        : step.action === 'auxclick'
          ? '<span style="align-self:center;background:#FFD43D;color:#1A1A1A;border:1.5px solid #1A1A1A;border-radius:999px;padding:2px 12px;font-size:13px;font-weight:700;white-space:nowrap;">右クリック</span>'
          : '';
    stepSections.push(`
      <section data-step="${number}" id="step-${number}" style="margin-bottom:13mm;">
        <div style="display:flex;gap:4mm;align-items:baseline;border-top:1px solid #1A1A1A;padding-top:6px;">
          <div style="flex:0 0 auto;font-size:20px;font-weight:700;color:${accent};line-height:1.2;">${stepNumber}</div>
          ${actionMark}
          <p style="flex:1;min-width:0;margin:0;font-size:18px;font-weight:700;line-height:1.5;color:#1A1A1A;overflow-wrap:anywhere;">${titleHtml(step)}${
            urlHtml ? `<span style="color:#4D4D4D;font-weight:400;"> &nbsp;·&nbsp; </span>${urlHtml}` : ''
          }</p>
        </div>
        ${imgHtml}
      </section>`);
  }

  let logoHtml = '';
  if (brand.logo) {
    const { width, height } = fitLogo(brand.logo, LOGO_MAX_WIDTH, LOGO_MAX_HEIGHT);
    logoHtml = `<img src="${brand.logo.dataUrl}" width="${width}" height="${height}" alt="" style="flex-shrink:0;" />`;
  }

  const footerParts: string[] = [];
  footerParts.push(brand.footer ? escapeHtml(brand.footer) : '');
  footerParts.push(brand.attribution ? i18n.t('export.madeWith') : '');
  const footerHtml = footerParts.some(Boolean)
    ? `<footer data-doc-footer="true" style="margin-top:16px;padding-top:20px;border-top:1px solid #D9D9D9;display:flex;justify-content:space-between;gap:16px;font-size:13px;color:#4D4D4D;">
    <span>${footerParts[0]}</span><span>${footerParts[1]}</span>
  </footer>`
    : '';

  const clamp = (n: number) =>
    `display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:${n};line-clamp:${n};overflow:hidden;`;

  const metaValue = 'height:38px;display:flex;align-items:center;margin-top:2px;';
  const metaCell = (label: string, value: string) => `
        <div style="flex:0 0 190px;">
          <div style="font-size:11px;font-weight:700;color:#4D4D4D;letter-spacing:0.06em;">${label}</div>
          <div style="font-size:17px;color:#1A1A1A;${metaValue}">${value}</div>
        </div>`;

  const leadHtml =
    !opts.cover && guide.description
      ? `<p data-lead="true" style="font-size:${LEAD_FONT_PX}px;color:#4D4D4D;line-height:${LEAD_LINE_RATIO};margin-bottom:${LEAD_MARGIN_PX}px;max-width:60ch;overflow-wrap:anywhere;${clamp(MAX_LEAD_LINES)}">${escapeHtml(guide.description)}</p>`
      : '';

  const headerHtml = opts.cover
    ? `<header data-cover="true" style="margin-bottom:56px;">
    <div style="margin-bottom:26px;">
      <div style="display:flex;align-items:flex-end;gap:24px;">
        <div style="flex:1;min-width:0;">
          <h1 style="font-size:38px;font-weight:700;line-height:1.15;overflow-wrap:anywhere;${clamp(MAX_TITLE_LINES)}">${escapeHtml(guide.title)}</h1>
        </div>
        ${logoHtml}
      </div>
      ${guide.description ? `<p style="font-size:16px;color:#4D4D4D;line-height:1.6;margin-top:14px;max-width:60ch;overflow-wrap:anywhere;${clamp(MAX_DESC_LINES)}">${escapeHtml(guide.description)}</p>` : ''}
    </div>
    <div style="border-top:2px solid #1A1A1A;padding-top:18px;display:flex;align-items:baseline;">
      <div style="flex:0 0 190px;">
        <div style="font-size:11px;font-weight:700;color:#4D4D4D;letter-spacing:0.06em;">${i18n.t('export.steps').toUpperCase()}</div>
        <div style="font-size:38px;font-weight:700;color:${accent};line-height:1;${metaValue}">${String(actionSteps(steps).length).padStart(2, '0')}</div>
      </div>
      ${metaCell(i18n.t('export.created').toUpperCase(), formatDate(guide.createdAt))}
      ${
        domain
          ? metaCell(
              i18n.t('export.source').toUpperCase(),
              `<a href="https://${escapeHtml(domain)}" target="_blank" rel="noopener" style="color:${accent};">${escapeHtml(domain)}</a>`,
            )
          : ''
      }
    </div>
  </header>`
    : `<header data-doc-header="true" style="display:flex;align-items:center;gap:16px;margin-bottom:40px;padding-bottom:14px;border-bottom:1px solid #D9D9D9;">
    <h1 style="flex:1;min-width:0;font-size:20px;font-weight:700;line-height:1.2;overflow-wrap:anywhere;${clamp(1)}">${escapeHtml(guide.title)}</h1>
    ${logoHtml}
  </header>`;

  let tocHtml = '';
  if (opts.toc && steps.length > 0) {
    let h = 0;
    const items = steps
      .filter((step) => !isBlock(step) || step.blockType === 'heading')
      .map((step) => {
        if (isBlock(step)) {
          h += 1;
          return `<li style="margin:14px 0 6px;"><a href="#heading-${h}" style="color:#1A1A1A;font-weight:700;">${escapeHtml(step.description)}</a></li>`;
        }
        const n = numbers.get(step.id) ?? 0;
        return `<li style="margin:4px 0 4px 20px;"><a href="#step-${n}" style="color:${accent};">${String(n).padStart(2, '0')}</a> <a href="#step-${n}" style="color:#1A1A1A;">${escapeHtml(step.description)}</a></li>`;
      })
      .join('');
    tocHtml = `<nav data-toc="true" aria-label="${escapeHtml(i18n.t('export.toc'))}" style="margin-bottom:48px;padding:20px 24px;border:1px solid #D9D9D9;border-radius:8px;">
    <h2 style="font-size:20px;font-weight:700;margin-bottom:10px;">${escapeHtml(i18n.t('export.toc'))}</h2>
    <ol style="list-style:none;">${items}</ol>
  </nav>`;
  }

  return `<!DOCTYPE html>
<html lang="ja">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(guide.title)}</title>
  ${guide.description ? `<meta name="description" content="${escapeHtml(guide.description)}">` : ''}
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: 'Yu Gothic', 'YuGothic', 'BIZ UDPGothic', 'Hiragino Kaku Gothic ProN', 'Noto Sans JP', sans-serif; max-width: 860px; margin: 0 auto; padding: 56px 28px; color: ${EXPORT_THEME.ink}; background: #fff; font-size: ${EXPORT_THEME.bodyFontPx}px; line-height: ${EXPORT_THEME.bodyLineHeight}; letter-spacing: ${EXPORT_THEME.bodyLetterSpacingEm}em; }
    a { text-decoration: none; }
  </style>
</head>
<body>
  ${headerHtml}
  ${leadHtml}
  ${tocHtml}

  ${stepSections.join('\n')}
  ${footerHtml}
</body>
</html>`;
}
