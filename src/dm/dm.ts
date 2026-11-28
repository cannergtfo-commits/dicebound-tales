// DM voice. The persona file is swappable: drop in another JSON with the same shape.
import lyra from './persona.lyra.json';
import { pick, rand } from '../engine/dice';
import type { Mood } from '../engine/types';

export interface PersonaLine { mood: Mood; text: string }
export interface Persona {
  id: string; name: string; title: string; about: string;
  portraits: Record<Mood, string>;
  lines: Record<string, PersonaLine[]>;
  pipEffect?: string;
}

let persona: Persona = lyra as unknown as Persona;
export function setPersona(p: Persona) { persona = p; }
export function getPersona(): Persona { return persona; }

export type DmCategory = keyof typeof lyra.lines;

let sceneTags: string[] = [];
let sceneVars: Record<string, string> = {};
/** Where the story is right now (tale id, mission, scene art). Lines tagged `cat@tag` are preferred here. */
export function setDmScene(tags: (string | undefined)[], vars: Record<string, string> = {}) {
  sceneTags = tags.filter((t): t is string => !!t);
  sceneVars = { ...vars };
}
export function dmScene() { return { tags: [...sceneTags], vars: { ...sceneVars } }; }

/**
 * Pick a line for an event. Context-specific variants (`checkSuccess@stealth`, `combatStart@undead`,
 * `adventureStart@ilsavel`...) win most of the time when they exist. Lines whose {placeholders}
 * can't be filled are skipped.
 */
export function dmLine(cat: string, vars: Record<string, string> = {}, tags: (string | undefined)[] = []): PersonaLine | null {
  const v = { ...sceneVars, ...vars };
  const usable = (l: PersonaLine) => [...l.text.matchAll(/\{(\w+)\}/g)].every((m) => !!v[m[1]]);
  const all = [...tags.filter((t): t is string => !!t), ...sceneTags];
  const specific = [...new Set(all)].flatMap((t) => persona.lines[`${cat}@${t}`] ?? []).filter(usable);
  const base = (persona.lines[cat] ?? []).filter(usable);
  const pool = specific.length && (!base.length || rand() < 0.7) ? specific : base;
  if (!pool.length) return null;
  const l = pick(pool);
  return { mood: l.mood, text: l.text.replace(/\{(\w+)\}/g, (_, k) => v[k] ?? '') };
}
export function portraitFor(mood: Mood): string { return persona.portraits[mood] ?? persona.portraits.smug; }
