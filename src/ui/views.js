// View registry (filled at boot to avoid import-order problems).
export const VIEWS = {};
export function registerViews(map) { Object.assign(VIEWS, map); }
