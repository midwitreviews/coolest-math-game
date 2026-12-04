// Tab registry: department, unlock rule, lock text, view module, badge.
import { readyCount } from '../systems/hydro.js';
import { currentBoss, bossWaiting, damageFor, bossMaxHP, bossMinHits } from '../systems/boss.js';
import { readyToShip } from '../systems/shipping.js';

export const DEPTS = ['Service', 'Supply', 'Science', 'Command'];
const ALL_TABS = [
  // pinned: shown above the department groups
  { id: 'boss', name: 'Current Boss', icon: '💀', dept: 'Command', pinned: true, unlocked: () => true, badge: (s, now, force) => { const b = currentBoss(s); return !!b && !bossWaiting(s) && s.boss.hp !== null && damageFor(force, bossMaxHP(b), 1, bossMinHits(b)) >= s.boss.hp - 1e-9; } },
  { id: 'bar', name: 'Bar', icon: '🍸', dept: 'Service', job: 'bar', unlocked: () => true, badge: s => (s.bar?.seats ?? []).some(Boolean) && !s.bar?.order },
  { id: 'hydro', name: 'Hydroponics', icon: '🌱', dept: 'Service', job: 'hydro', unlocked: () => true,
    badge: (s, now) => readyCount(s, now) > 0 },
  { id: 'shop', name: 'Cargo', icon: '📦', dept: 'Supply', unlocked: () => true },
  { id: 'shipping', name: 'Shipping', icon: '🚚', dept: 'Supply', job: 'shipping', unlocked: s => !!s.unlocks.shipping, lock: 'Defeat 1.4 The Pedantic Auditor', badge: s => readyToShip(s) },
  { id: 'manuals', name: 'Training Manuals', icon: '📚', dept: 'Science', unlocked: () => true },
  { id: 'settings', name: 'Settings', icon: '⚙', dept: 'Command', unlocked: () => true },
];
export const TABS = ALL_TABS;
export function tabById(id) { return TABS.find(t => t.id === id); }
