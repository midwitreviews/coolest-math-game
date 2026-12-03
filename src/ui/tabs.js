// Tab registry: department, unlock rule, lock text, view module, badge.
import { readyCount } from '../systems/hydro.js';
import { jammedCount } from '../systems/automation.js';
import { currentBoss } from '../systems/boss.js';

export const DEPTS = ['Service', 'Supply', 'Engineering', 'Security', 'Science', 'Command'];
export const TABS = [
  // pinned: shown above the department groups
  { id: 'boss', name: 'Current Boss', icon: '💀', dept: 'Command', pinned: true, unlocked: () => true, badge: (s, now, force) => { const b = currentBoss(s); return !!b && s.boss.hp !== null && force >= s.boss.hp && !b.cert; } },
  { id: 'incident', name: 'Incident', icon: '🚨', dept: 'Command', pinned: true, hideLocked: true, unlocked: s => !!s.incidents.active, lock: 'Incidents appear after the Ch2 Cert', badge: s => !!s.incidents.active, badgeRed: true },
  { id: 'bar', name: 'Bar', icon: '🍸', dept: 'Service', job: 'bar', unlocked: () => true },
  { id: 'kitchen', name: 'Snack Extruder', icon: '🌭', dept: 'Service', job: 'kitchen', unlocked: s => !!s.unlocks.kitchen, lock: 'Defeat 1.3a The Health Inspector' },
  { id: 'hydro', name: 'Hydroponics', icon: '🌱', dept: 'Service', job: 'hydro', unlocked: () => true,
    badge: (s, now) => readyCount(s, now) > 0 || s.hydro.trays.some(t => !t) },
  { id: 'shop', name: 'Cargo Shop', icon: '📦', dept: 'Supply', unlocked: () => true },
  { id: 'quartermaster', name: "Quartermaster's Guess", icon: '📋', dept: 'Supply', job: 'quartermaster', unlocked: s => !!s.unlocks.quartermaster, lock: 'Defeat 1.4 The Pedantic Auditor' },
  { id: 'courier', name: 'Pod Courier', icon: '🛰️', dept: 'Supply', job: 'courier', unlocked: s => !!s.unlocks.courier, lock: 'Defeat the Ch2 Cert' },
  { id: 'refinery', name: 'Refinery', icon: '🔥', dept: 'Engineering', job: 'refinery', unlocked: s => !!s.unlocks.refinery, lock: 'Defeat 2.2a The Misaligned Satellite' },
  { id: 'fabricator', name: 'Fabricator', icon: '🏗️', dept: 'Engineering', unlocked: s => !!s.unlocks.fabricator, lock: 'Defeat 2.2a The Misaligned Satellite' },
  { id: 'turret', name: 'Point Defense', icon: '☄️', dept: 'Security', job: 'turret', unlocked: s => !!s.unlocks.turret, lock: 'Defeat the Ch1 Cert (The Gala)' },
  { id: 'manuals', name: 'Training Manuals', icon: '📚', dept: 'Science', unlocked: () => true },
  { id: 'automation', name: 'Automation', icon: '⚙️', dept: 'Science', unlocked: s => !!s.unlocks.fabricator, lock: 'Defeat 2.2a (needs the Fabricator)',
    badge: s => jammedCount(s) > 0, badgeRed: true },
  { id: 'crew', name: 'Crew File', icon: '💳', dept: 'Command', unlocked: () => true },
  { id: 'settings', name: 'Settings', icon: '⚙', dept: 'Command', unlocked: () => true },
];
export function tabById(id) { return TABS.find(t => t.id === id); }
