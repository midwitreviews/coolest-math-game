// Game clock. Debug fast-forward adds to the offset so timestamps stay consistent.
let offset = 0;
export function now() { return Date.now() + offset; }
export function getOffset() { return offset; }
export function setOffset(ms) { offset = ms; }
export function advance(ms) { offset += ms; }
