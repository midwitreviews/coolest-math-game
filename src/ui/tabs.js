// Tab registry: department, unlock rule, lock text, view module, badge.
import { readyCount } from '../systems/hydro.js';
import { jammedCount } from '../systems/automation.js';
import { currentBoss, bossWaiting, damageFor, bossMaxHP } from '../systems/boss.js';
import { chapterOn } from '../systems/content.js';
import { readyToShip } from '../systems/shipping.js';

export const DEPTS = ['Service', 'Supply', 'Engineering', 'Security', 'Science', 'Command'];
const ALL_TABS = [
  // pinned: shown above the department groups
  { id: 'boss', name: 'Current Boss', icon: '💀', dept: 'Command', pinned: true, unlocked: () => true, badge: (s, now, force) => { const b = currentBoss(s); return !!b && !bossWaiting(s) && s.boss.hp !== null && damageFor(force, bossMaxHP(b)) >= s.boss.hp - 1e-9; } },
  { id: 'incident', ch: 2, name: 'Incident', icon: '🚨', dept: 'Command', pinned: true, hideLocked: true, unlocked: s => !!s.incidents.active, lock: 'Incidents appear after the Ch2 Cert', badge: s => !!s.incidents.active, badgeRed: true },
  { id: 'bar', name: 'Bar', icon: '🍸', dept: 'Service', job: 'bar', unlocked: () => true, badge: s => (s.bar?.seats ?? []).some(Boolean) && !s.bar?.order },
  { id: 'kitchen', off: true, name: 'Snack Extruder', icon: '🌭', dept: 'Service', job: 'kitchen', unlocked: s => !!s.unlocks.kitchen, lock: 'Defeat 1.3a The Health Inspector' },
  { id: 'hydro', name: 'Hydroponics', icon: '🌱', dept: 'Service', job: 'hydro', unlocked: () => true,
    badge: (s, now) => readyCount(s, now) > 0 },
  { id: 'shop', name: 'Cargo Shop', icon: '📦', dept: 'Supply', unlocked: () => true },
  { id: 'shipping', name: 'Shipping Desk', icon: '🚚', dept: 'Supply', job: 'shipping', unlocked: s => !!s.unlocks.shipping, lock: 'Defeat 1.4 The Pedantic Auditor', badge: s => readyToShip(s) },
  { id: 'quartermaster', off: true, name: "Quartermaster's Guess", icon: '📋', dept: 'Supply', job: 'quartermaster', unlocked: s => !!s.unlocks.quartermaster, lock: 'Defeat 1.4 The Pedantic Auditor' },
  { id: 'courier', ch: 3, name: 'Pod Courier', icon: '🛰️', dept: 'Supply', job: 'courier', unlocked: s => !!s.unlocks.courier, lock: 'Defeat the Ch2 Cert' },
  { id: 'refinery', ch: 2, name: 'Refinery', icon: '🔥', dept: 'Engineering', job: 'refinery', unlocked: s => !!s.unlocks.refinery, lock: 'Defeat 2.2a The Misaligned Satellite' },
  { id: 'fabricator', ch: 2, name: 'Fabricator', icon: '🏗️', dept: 'Engineering', unlocked: s => !!s.unlocks.fabricator, lock: 'Defeat 2.2a The Misaligned Satellite' },
  { id: 'turret', ch: 2, name: 'Point Defense', icon: '☄️', dept: 'Security', job: 'turret', unlocked: s => !!s.unlocks.turret, lock: 'Defeat the Ch1 Cert (The Gala)' },
  { id: 'manuals', name: 'Training Manuals', icon: '📚', dept: 'Science', unlocked: () => true },
  { id: 'automation', ch: 2, name: 'Automation', icon: '⚙️', dept: 'Science', unlocked: s => !!s.unlocks.fabricator, lock: 'Defeat 2.2a (needs the Fabricator)',
    badge: s => jammedCount(s) > 0, badgeRed: true },
  { id: 'crew', off: true, name: 'Crew File', icon: '💳', dept: 'Command', unlocked: () => true },
  { id: 'settings', name: 'Settings', icon: '⚙', dept: 'Command', unlocked: () => true },
];
// Shelved chapters have no tab at all (SPEC §1.1).
export const TABS = ALL_TABS.filter(t => chapterOn(t.ch) && !t.off); // crew: mastery is hidden in chapter 1 (§2.4)
export function tabById(id) { return TABS.find(t => t.id === id); }
