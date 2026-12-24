import { i18n } from '@/core/env';
import { loadBranding } from '@/core/export/branding';
import { EXPORT_THEME } from '@/core/export/export-theme';
import { type ExportOptions, loadExportOptions } from '@/core/export/options';
import { blobToBase64, escapeHtml, formatDate } from '@/core/export/utils';
import { calloutAccent, isBlock, stepNumbers, tint, variantLabel } from '@/core/guides/blocks';
import type { Guide, Screenshot, Step } from '@/core/guides/types';
import { renderScreenshot } from '@/core/screenshot/render';

export async function exportGuideAsHTMLSlides(
  guide: Guide,
  steps: Step[],
  screenshots: Map<string, Screenshot>,
  options?: ExportOptions,
): Promise<string> {
  const opts = options ?? (await loadExportOptions());
  const brand = await loadBranding();
  const accent = brand.accent;
  const numbers = stepNumbers(steps);
  const slides: string[] = [];
  const tocItems: string[] = [];

  slides.push(`<section class="slide cover">
      <h1>${escapeHtml(guide.title)}</h1>
      ${guide.description ? `<p class="desc">${escapeHtml(guide.description)}</p>` : ''}
      <p class="meta">${escapeHtml(formatDate(guide.createdAt))}</p>
      <p class="hint">クリック／→キーで進みます</p>
    </section>`);
  tocItems.push('<li><button type="button" data-goto="0">表紙</button></li>');

  for (const step of steps) {
    const index = slides.length;
    if (isBlock(step)) {
      if (step.blockType === 'heading') {
        slides.push(`<section class="slide heading"><h2>${escapeHtml(step.description)}</h2></section>`);
        tocItems.push(`<li><button type="button" data-goto="${index}">${escapeHtml(step.description)}</button></li>`);
      } else {
        const callout = calloutAccent(step);
        slides.push(`<section class="slide">
      <div class="callout" role="note" aria-label="${escapeHtml(variantLabel(step.calloutVariant ?? 'info'))}" style="border-left:4px solid ${callout};background:${tint(callout)};">
        <p>${escapeHtml(step.description)}</p>
      </div>
    </section>`);
      }
      continue;
    }

    const number = numbers.get(step.id) ?? 0;
    const screenshot = opts.screenshots ? screenshots.get(step.id) : undefined;
    let imgHtml = '';
    if (screenshot) {
      const rendered = await renderScreenshot(screenshot);
      const b64 = await blobToBase64(rendered);
      const altText = screenshot.edits?.alt || i18n.t('export.stepLabel', [String(number)]);
      imgHtml = `<div class="shot"><img src="data:${rendered.type};base64,${b64}" alt="${escapeHtml(altText)}" /></div>`;
    }
    slides.push(`<section class="slide">
      <div class="step-head"><span class="step-num" style="color:${accent};">${String(number).padStart(2, '0')}</span><p class="step-title">${escapeHtml(step.description)}</p></div>
      ${imgHtml}
    </section>`);
    tocItems.push(
      `<li><button type="button" data-goto="${index}">${String(number).padStart(2, '0')} ${escapeHtml(step.description)}</button></li>`,
    );
  }

  const total = slides.length;
  return `<!DOCTYPE html>
<html lang="ja">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(guide.title)}</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: 'Yu Gothic', 'YuGothic', 'BIZ UDPGothic', 'Hiragino Kaku Gothic ProN', 'Noto Sans JP', sans-serif; color: ${EXPORT_THEME.ink}; background: #F2F2F2; font-size: ${EXPORT_THEME.bodyFontPx}px; line-height: ${EXPORT_THEME.bodyLineHeight}; letter-spacing: ${EXPORT_THEME.bodyLetterSpacingEm}em; }
    .slide { display: none; max-width: 960px; margin: 24px auto 88px; padding: 40px 44px; background: #fff; border: 1px solid #D9D9D9; min-height: 70vh; cursor: pointer; }
    .slide.active { display: block; }
    .cover h1 { font-size: 38px; font-weight: 700; line-height: 1.2; overflow-wrap: anywhere; }
    .cover .desc { font-size: 16px; color: #4D4D4D; margin-top: 16px; white-space: pre-wrap; }
    .cover .meta { margin-top: 32px; color: #4D4D4D; }
    .cover .hint { margin-top: 48px; color: ${accent}; font-weight: 700; }
    .heading h2 { font-size: 30px; font-weight: 700; padding-bottom: 12px; border-bottom: 3px solid #1A1A1A; white-space: pre-wrap; }
    .step-head { display: flex; gap: 16px; align-items: baseline; border-top: 1px solid #1A1A1A; padding-top: 10px; margin-bottom: 16px; }
    .step-num { font-size: 24px; font-weight: 700; }
    .step-title { flex: 1; font-size: 20px; font-weight: 700; line-height: 1.5; overflow-wrap: anywhere; white-space: pre-wrap; }
    .shot { border: 2px solid ${EXPORT_THEME.screenshotBorder}; background: #fff; display: flex; align-items: center; justify-content: center; overflow: hidden; }
    .shot img { display: block; max-width: 100%; max-height: 62vh; }
    .callout { padding: 18px 22px; border-radius: 8px; }
    .callout p { font-size: 18px; white-space: pre-wrap; }
    nav.bar { position: fixed; left: 0; right: 0; bottom: 0; display: flex; gap: 10px; align-items: center; justify-content: center; padding: 12px; background: #fff; border-top: 2px solid #1A1A1A; }
    nav.bar button { font: inherit; font-size: 15px; font-weight: 700; padding: 8px 20px; border: 2px solid #1A1A1A; background: #fff; color: #1A1A1A; cursor: pointer; }
    nav.bar button:disabled { opacity: .35; cursor: default; }
    nav.bar .progress { min-width: 90px; text-align: center; font-weight: 700; }
    #toc { display: none; position: fixed; inset: 0; background: rgba(26,26,26,.5); }
    #toc.open { display: block; }
    #toc .panel { max-width: 640px; max-height: 84vh; overflow: auto; margin: 6vh auto; background: #fff; padding: 28px 32px; border: 2px solid #1A1A1A; }
    #toc h2 { font-size: 20px; margin-bottom: 14px; }
    #toc ol { list-style: none; }
    #toc li button { font: inherit; display: block; width: 100%; text-align: left; padding: 8px 10px; border: none; background: none; cursor: pointer; overflow-wrap: anywhere; }
    #toc li button:hover { background: #E8ECFF; }
  </style>
</head>
<body>
  ${slides.join('\n  ')}
  <div id="toc" role="dialog" aria-label="${escapeHtml(i18n.t('export.toc'))}">
    <div class="panel">
      <h2>${escapeHtml(i18n.t('export.toc'))}</h2>
      <ol>${tocItems.join('')}</ol>
    </div>
  </div>
  <nav class="bar">
    <button type="button" id="home">最初から</button>
    <button type="button" id="tocBtn">${escapeHtml(i18n.t('export.toc'))}</button>
    <button type="button" id="prev">← 前へ</button>
    <span class="progress" id="progress"></span>
    <button type="button" id="next">次へ →</button>
  </nav>
  <script>
    var slides = Array.prototype.slice.call(document.querySelectorAll('.slide'));
    var total = ${total};
    var current = 0;
    function show(i) {
      current = Math.max(0, Math.min(total - 1, i));
      slides.forEach(function (s, j) { s.classList.toggle('active', j === current); });
      document.getElementById('progress').textContent = (current + 1) + ' / ' + total;
      document.getElementById('prev').disabled = current === 0;
      document.getElementById('next').disabled = current === total - 1;
      window.scrollTo(0, 0);
    }
    function next() { show(current + 1); }
    function prev() { show(current - 1); }
    document.getElementById('next').addEventListener('click', next);
    document.getElementById('prev').addEventListener('click', prev);
    document.getElementById('home').addEventListener('click', function () { show(0); });
    var toc = document.getElementById('toc');
    document.getElementById('tocBtn').addEventListener('click', function () { toc.classList.add('open'); });
    toc.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-goto]');
      if (btn) { toc.classList.remove('open'); show(Number(btn.dataset.goto)); }
      else if (e.target === toc) { toc.classList.remove('open'); }
    });
    document.body.addEventListener('click', function (e) {
      if (e.target.closest('nav.bar') || e.target.closest('#toc') || e.target.closest('a')) return;
      next();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'PageDown') { e.preventDefault(); next(); }
      else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); prev(); }
      else if (e.key === 'Home') { show(0); }
      else if (e.key === 'Escape') { toc.classList.remove('open'); }
    });
    show(0);
  </script>
</body>
</html>`;
}
