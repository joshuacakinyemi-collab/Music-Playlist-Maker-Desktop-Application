import { call } from './call.js';

export const getProfile = async () => {
  return call(() => window.api.profile.get());
};

export const setProfile = async (updates) => {
  return call(() => window.api.profile.set(updates));
};
