import { createOverlayRoot } from '@/core/capture/dom/overlay-root';
import { svgElement } from './dom/svg-element';

const DISPLAY_MS = 1200;

const STYLES = `
  :host {
    position: fixed;
    inset: 0;
    z-index: 2147483646;
    pointer-events: none;
  }

  .wrap {
    position: absolute;
    inset: 0;
    background: rgba(0, 0, 0, 0.65);
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .mascot-wrap {
    position: relative;
    width: clamp(120px, 20vw, 250px);
    aspect-ratio: 200 / 150;
  }

  .mascot-wrap svg {
    width: 100%;
    height: 100%;
    display: block;
  }
`;

function buildMascotSVG(): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="20 50 160 120" width="200" height="150">
    <rect x="30" y="95" width="140" height="68" rx="5" fill="#1E1B4B"/>
    <path d="M30 95 L30 80 Q30 60, 100 60 Q170 60, 170 80 L170 95 Z" fill="#3730A3"/>
    <rect x="30" y="93" width="140" height="3" fill="#C7D2FE"/>
    <path d="M68 122 Q76 112 84 122" stroke="#C7D2FE" stroke-width="5" fill="none" stroke-linecap="round"/>
    <path d="M116 122 Q124 112 132 122" stroke="#C7D2FE" stroke-width="5" fill="none" stroke-linecap="round"/>
    <path d="M84 138 Q100 148 116 138" stroke="#C7D2FE" stroke-width="3.5" fill="none" stroke-linecap="round"/>
  </svg>`;
}

export function showStartNotification(): Promise<void> {
  return new Promise((resolve) => {
    const { host, shadow } = createOverlayRoot(STYLES, 'mimik-notification');

    const wrap = document.createElement('div');
    wrap.className = 'wrap';

    const mascotWrap = document.createElement('div');
    mascotWrap.className = 'mascot-wrap';
    mascotWrap.append(svgElement(buildMascotSVG()));

    wrap.appendChild(mascotWrap);
    shadow.appendChild(wrap);
    document.documentElement.appendChild(host);

    setTimeout(() => {
      host.remove();
      resolve();
    }, DISPLAY_MS);
  });
}
