import { type BookStackFetch, defaultBookStackFetch } from '@mimik/core/bookstack/client';

interface DesktopBookStackBridge {
  request: (req: {
    url: string;
    method: string;
    headers: Record<string, string>;
    bodyBase64?: string;
  }) => Promise<{ status: number; text: string }>;
}

function toBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(binary);
}

export function resolveBookStackFetch(): BookStackFetch {
  const bridge = (globalThis as { mimik?: { bookstack?: DesktopBookStackBridge } }).mimik?.bookstack;
  if (!bridge) return defaultBookStackFetch;
  return async (url, init) => {
    const bodyBytes =
      init.body === undefined
        ? undefined
        : typeof init.body === 'string'
          ? new TextEncoder().encode(init.body)
          : init.body;
    return bridge.request({
      url,
      method: init.method,
      headers: init.headers,
      bodyBase64: bodyBytes ? toBase64(bodyBytes) : undefined,
    });
  };
}
