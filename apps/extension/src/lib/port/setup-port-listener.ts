import { browser } from '#imports';
import { CARD_PORT_NAME, PORT_NAME } from './constants';
import { panelPorts } from './state';
import type { Port } from './types';

export function setupPortListener(onPanelConnect?: (port: Port) => void) {
  browser.runtime.onConnect.addListener((port) => {
    if (port.name !== PORT_NAME && port.name !== CARD_PORT_NAME) return;

    panelPorts.add(port);
    onPanelConnect?.(port);

    port.onDisconnect.addListener(() => {
      panelPorts.delete(port);
    });
  });
}
