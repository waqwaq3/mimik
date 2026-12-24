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
    const actionMark =
      step.action === 'input'
        ? '<span class="action-mark" role="img" aria-label="キー入力"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><rect x="2" y="6" width="20" height="12" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M6 14h.01M18 14h.01M9 14h6"/></svg></span>'
        : step.action === 'auxclick'
          ? '<span class="right-chip">右クリック</span>'
          : '';
    slides.push(`<section class="slide">
      <div class="step-head"><span class="step-num">${String(number).padStart(2, '0')}</span>${actionMark}<p class="step-title">${escapeHtml(step.description)}</p></div>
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
    :root { --ink: ${EXPORT_THEME.ink}; --muted: ${EXPORT_THEME.muted}; --hair: ${EXPORT_THEME.hair}; --accent: ${accent}; --accent-ink: #FFFFFF; --surface: #FFFFFF; --bg: #F2F2F2; --focus: #FFD43D; --md-primary: ${accent}; --md-on-primary: #FFFFFF; --md-primary-container: #E8ECFF; --md-on-primary-container: ${accent}; --md-surface: #FEFBFF; --md-surface-container: #F3EDF7; --md-surface-container-high: #ECE6F0; --md-on-surface: #1D1B20; --md-on-surface-variant: #49454F; --md-outline: #79747E; --md-outline-variant: #CAC4D0; --md-elevation-1: 0 1px 2px rgba(0,0,0,.3), 0 1px 3px 1px rgba(0,0,0,.15); --md-elevation-2: 0 1px 2px rgba(0,0,0,.3), 0 2px 6px 2px rgba(0,0,0,.15); --md-elevation-3: 0 4px 8px 3px rgba(0,0,0,.15), 0 1px 3px rgba(0,0,0,.3); }
    body { font-family: 'Yu Gothic', 'YuGothic', 'BIZ UDPGothic', 'Hiragino Kaku Gothic ProN', 'Noto Sans JP', sans-serif; color: var(--ink); background: var(--md-surface-container); font-size: ${EXPORT_THEME.bodyFontPx}px; line-height: ${EXPORT_THEME.bodyLineHeight}; letter-spacing: ${EXPORT_THEME.bodyLetterSpacingEm}em; }
    #progressBar { position: fixed; top: 0; left: 0; right: 0; height: 6px; background: #D3E3FD; z-index: 30; }
    #progressFill { height: 100%; width: 0; background: var(--accent); border-radius: 0 999px 999px 0; transition: width .3s cubic-bezier(.2,0,0,1); }
    header.top { position: fixed; top: 6px; left: 0; right: 0; z-index: 20; display: flex; align-items: center; gap: 16px; padding: 12px 24px; background: var(--md-surface-container); color: var(--md-on-surface); box-shadow: var(--md-elevation-1); }
    header.top .doc-title { flex: 1; font-weight: 700; font-size: 15px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    header.top .progress { font-weight: 700; color: var(--muted); font-variant-numeric: tabular-nums; }
    .slide { display: none; max-width: 1280px; margin: 88px auto 104px; padding: 32px 36px; background: var(--md-surface); color: var(--md-on-surface); border-radius: 28px; min-height: 72vh; cursor: pointer; box-shadow: var(--md-elevation-2); }
    .slide.active { display: block; }
    .cover h1 { font-size: 38px; font-weight: 700; line-height: 1.3; overflow-wrap: anywhere; }
    .cover .desc { font-size: 16px; color: var(--muted); margin-top: 16px; white-space: pre-wrap; }
    .cover .meta { margin-top: 32px; color: var(--muted); }
    .cover .hint { display: inline-block; margin-top: 48px; padding: 12px 28px; background: var(--accent); color: #FFFFFF; font-weight: 700; border-radius: 999px; box-shadow: 0 2px 6px rgba(60,64,67,.35); }
    .heading h2 { font-size: 30px; font-weight: 700; padding-bottom: 12px; border-bottom: 3px solid var(--ink); white-space: pre-wrap; }
    .step-head { display: flex; gap: 14px; align-items: center; padding: 16px 20px; margin-bottom: 20px; background: var(--md-surface-container); border-radius: 20px; }
    .step-num { font-size: 22px; font-weight: 700; background: var(--accent); color: #FFFFFF; border-radius: 999px; padding: 4px 16px; font-variant-numeric: tabular-nums; box-shadow: 0 2px 5px rgba(60,64,67,.35); }
    .action-mark { display: inline-flex; color: var(--md-primary); background: var(--md-primary-container); border-radius: 12px; padding: 6px; }
    .right-chip { background: #FFD43D; color: #1A1A1A; border: 1.5px solid #1A1A1A; border-radius: 999px; padding: 4px 16px; font-size: 14px; font-weight: 700; white-space: nowrap; box-shadow: var(--md-elevation-1); }
    .step-title { flex: 1; font-size: 20px; font-weight: 700; line-height: 1.5; overflow-wrap: anywhere; white-space: pre-wrap; }
    .shot { border: 2px solid ${EXPORT_THEME.screenshotBorder}; border-radius: 12px; background: #fff; display: flex; align-items: center; justify-content: center; overflow: hidden; box-shadow: 0 1px 3px rgba(60,64,67,.25); }
    .shot img { display: block; width: 100%; max-height: 72vh; object-fit: contain; }
    .callout { padding: 18px 22px; border-radius: 8px; }
    .callout p { font-size: 18px; white-space: pre-wrap; }
    nav.bar { position: fixed; left: 0; right: 0; bottom: 0; display: flex; gap: 10px; align-items: center; justify-content: center; padding: 12px; background: var(--md-surface-container); box-shadow: var(--md-elevation-2); }
    nav.bar button { font: inherit; font-size: 15px; font-weight: 700; line-height: 1.4; padding: 12px 28px; border: none; border-radius: 999px; background: var(--md-primary-container); color: var(--md-on-primary-container); cursor: pointer; box-shadow: var(--md-elevation-1); transition: box-shadow .2s cubic-bezier(.2,0,0,1), background .2s; }
    nav.bar button:active:not(:disabled) { box-shadow: var(--md-elevation-1); filter: brightness(.94); }
    nav.bar button:hover:not(:disabled) { box-shadow: 0 2px 6px rgba(60,64,67,.35); }
    nav.bar button.primary { background: var(--md-primary); color: var(--md-on-primary); padding: 14px 36px; box-shadow: var(--md-elevation-2); }
    nav.bar button:hover:not(:disabled) { text-decoration: underline; text-underline-offset: 3px; }
    nav.bar button:disabled { opacity: .35; cursor: default; }
    button:focus-visible { outline: 3px solid var(--focus); outline-offset: 2px; box-shadow: 0 0 0 5px var(--ink); }
    #toc { display: none; position: fixed; inset: 0; background: rgba(26,26,26,.5); z-index: 40; }
    #toc.open { display: block; }
    #toc .panel { max-width: 640px; max-height: 84vh; overflow: auto; margin: 6vh auto; background: var(--md-surface-container-high); color: var(--md-on-surface); padding: 28px 32px; border-radius: 28px; box-shadow: var(--md-elevation-3); }
    #toc h2 { font-size: 20px; margin-bottom: 14px; }
    #toc ol { list-style: none; }
    #toc li button { font: inherit; display: block; width: 100%; text-align: left; padding: 10px 12px; border: none; border-bottom: 1px solid var(--hair); background: none; cursor: pointer; overflow-wrap: anywhere; }
    #toc li button { border-radius: 12px; }
    #toc li button:hover { background: var(--md-primary-container); }
    #toc li button[aria-current="true"] { background: var(--md-primary-container); color: var(--md-on-primary-container); font-weight: 700; }
    @media (prefers-reduced-motion: reduce) { #progressFill { transition: none; } }
  </style>
</head>
<body>
  <div id="progressBar" role="progressbar" aria-label="進捗" aria-valuemin="1" aria-valuemax="${total}" aria-valuenow="1"><div id="progressFill"></div></div>
  <header class="top"><span class="doc-title">${escapeHtml(guide.title)}</span><span class="progress" id="progress"></span></header>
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
    <button type="button" id="next" class="primary">次へ →</button>
  </nav>
  <script>
    var slides = Array.prototype.slice.call(document.querySelectorAll('.slide'));
    var total = ${total};
    var current = 0;
    function show(i) {
      current = Math.max(0, Math.min(total - 1, i));
      slides.forEach(function (s, j) { s.classList.toggle('active', j === current); });
      document.getElementById('progress').textContent = (current + 1) + ' / ' + total;
      document.getElementById('progressFill').style.width = ((current + 1) / total * 100) + '%';
      document.getElementById('progressBar').setAttribute('aria-valuenow', String(current + 1));
      document.querySelectorAll('#toc [data-goto]').forEach(function (b) {
        if (Number(b.dataset.goto) === current) b.setAttribute('aria-current', 'true');
        else b.removeAttribute('aria-current');
      });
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
