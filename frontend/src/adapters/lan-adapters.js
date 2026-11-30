import { call } from './call.js';

// Starts the Same Wi-Fi signal server inside this app. Resolves to { ip, port }.
export const startLan = async (port) => {
  return call(() => window.api.lan.start(port));
};

export const stopLan = async () => {
  return call(() => window.api.lan.stop());
};
