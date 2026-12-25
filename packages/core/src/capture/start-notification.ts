import { createOverlayRoot } from '@/core/capture/dom/overlay-root';
import { assetUrl } from '@/core/env';

const DISPLAY_MS = 1200;

const STYLES = `
  @property --sweep {
    syntax: '<angle>';
    inherits: false;
    initial-value: 0deg;
  }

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

  .emblem-wrap {
    position: relative;
    width: clamp(140px, 22vw, 260px);
    aspect-ratio: 1;
  }

  .reveal {
    position: absolute;
    inset: 0;
    --sweep: 0deg;
    -webkit-mask-image: conic-gradient(from 0deg at 50% 50%, #000 var(--sweep), transparent var(--sweep));
    mask-image: conic-gradient(from 0deg at 50% 50%, #000 var(--sweep), transparent var(--sweep));
    animation: emblem-sweep 1s linear forwards;
  }

  .disc {
    position: absolute;
    inset: 0;
    border-radius: 50%;
    background: #fff;
  }

  .reveal img {
    position: absolute;
    inset: 11%;
    width: 78%;
    height: 78%;
    display: block;
  }

  .hand {
    position: absolute;
    left: calc(50% - 2px);
    top: 0;
    width: 4px;
    height: 50%;
    border-radius: 2px;
    background: #fff;
    box-shadow: 0 0 6px rgba(0, 0, 0, 0.55);
    transform-origin: 50% 100%;
    animation: hand-sweep 1s linear forwards;
  }

  .pin {
    position: absolute;
    left: calc(50% - 6px);
    top: calc(50% - 6px);
    width: 12px;
    height: 12px;
    border-radius: 50%;
    background: #fff;
    box-shadow: 0 0 6px rgba(0, 0, 0, 0.55);
  }

  @keyframes emblem-sweep {
    to {
      --sweep: 360deg;
    }
  }

  @keyframes hand-sweep {
    to {
      transform: rotate(360deg);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .reveal {
      --sweep: 360deg;
      animation: none;
    }

    .hand {
      display: none;
      animation: none;
    }
  }
`;

export function showStartNotification(): Promise<void> {
  return new Promise((resolve) => {
    const { host, shadow } = createOverlayRoot(STYLES, 'mimik-notification');

    const wrap = document.createElement('div');
    wrap.className = 'wrap';

    const emblemWrap = document.createElement('div');
    emblemWrap.className = 'emblem-wrap';

    const reveal = document.createElement('div');
    reveal.className = 'reveal';

    const disc = document.createElement('div');
    disc.className = 'disc';

    const emblem = document.createElement('img');
    emblem.src = assetUrl('/icon128.png');
    emblem.alt = '';

    reveal.append(disc, emblem);

    const hand = document.createElement('div');
    hand.className = 'hand';

    const pin = document.createElement('div');
    pin.className = 'pin';

    emblemWrap.append(reveal, hand, pin);
    wrap.appendChild(emblemWrap);
    shadow.appendChild(wrap);
    document.documentElement.appendChild(host);

    setTimeout(() => {
      host.remove();
      resolve();
    }, DISPLAY_MS);
  });
}
