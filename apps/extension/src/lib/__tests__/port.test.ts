import { beforeEach, describe, expect, it, type Mock, vi } from 'vitest';
import type { PanelStateUpdate } from '../port/types';

class FakePort {
  received: PanelStateUpdate[] = [];
  broken = false;
  private disconnectHandlers: Array<() => void> = [];

  constructor(public name: string) {}

  onMessage = { addListener: () => {} };

  onDisconnect = {
    addListener: (handler: () => void) => {
      this.disconnectHandlers.push(handler);
    },
  };

  postMessage(message: PanelStateUpdate) {
    if (this.broken) throw new Error('port is gone');
    this.received.push(message);
  }

  disconnect() {
    for (const handler of this.disconnectHandlers) handler();
  }
}

const STATE: PanelStateUpdate = {
  type: 'STATE_UPDATE',
  state: 'IDLE',
  stepCount: 0,
  currentGuideId: null,
  pauseReason: null,
};

const connectListeners: Array<(port: FakePort) => void> = [];

let port: typeof import('../port/setup-port-listener') & typeof import('../port/broadcast-state-to-panel');
let onPanelConnect: Mock<(port: unknown) => void>;

async function loadBackground() {
  connectListeners.length = 0;
  vi.resetModules();

  const { fakeBrowser } = await import('wxt/testing/fake-browser');
  const onConnect = fakeBrowser.runtime.onConnect as unknown as {
    addListener: (handler: (port: FakePort) => void) => void;
  };
  onConnect.addListener = (handler) => {
    connectListeners.push(handler);
  };

  port = {
    ...(await import('../port/setup-port-listener')),
    ...(await import('../port/broadcast-state-to-panel')),
  };
  onPanelConnect = vi.fn<(port: unknown) => void>();
  port.setupPortListener(onPanelConnect);
}

function connect(name: string): FakePort {
  const fake = new FakePort(name);
  for (const listener of connectListeners) listener(fake);
  return fake;
}

beforeEach(loadBackground);

describe('panel ports', () => {
  it('receive state broadcasts', () => {
    const panel = connect('mimik-panel');
    port.broadcastStateToPanel(STATE);
    expect(panel.received).toEqual([STATE]);
    expect(onPanelConnect).toHaveBeenCalledTimes(1);
  });

  it('stop receiving once they disconnect', () => {
    const panel = connect('mimik-panel');
    panel.disconnect();
    port.broadcastStateToPanel(STATE);
    expect(panel.received).toEqual([]);
  });

  it('are dropped when posting to them throws', () => {
    const panel = connect('mimik-panel');
    panel.broken = true;
    port.broadcastStateToPanel(STATE);
    panel.broken = false;
    port.broadcastStateToPanel(STATE);
    expect(panel.received).toEqual([]);
  });
});

describe('unknown ports', () => {
  it('are ignored entirely', () => {
    const stranger = connect('something-else');
    port.broadcastStateToPanel(STATE);
    expect(stranger.received).toEqual([]);
    expect(onPanelConnect).not.toHaveBeenCalled();
  });
});
