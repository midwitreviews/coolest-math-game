// Chapter gate (SPEC §1.1): one switch, B.content.maxChapter, hides shelved content.
import { B } from '../balance.js';
import { itemDef } from '../content/items.js';

export function chapterOn(ch) { return (ch ?? 1) <= B.content.maxChapter; }
export function itemOn(id) { return id === '§' || chapterOn(itemDef(id).ch); }
