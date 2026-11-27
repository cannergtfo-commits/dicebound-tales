// DM voice. The persona file is swappable: drop in another JSON with the same shape.
import lyra from './persona.lyra.json';
import { pick } from '../engine/dice';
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

export function dmLine(cat: string, vars: Record<string, string> = {}): PersonaLine | null {
  const lines = persona.lines[cat];
  if (!lines || !lines.length) return null;
  const l = pick(lines);
  return { mood: l.mood, text: l.text.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '') };
}
export function portraitFor(mood: Mood): string { return persona.portraits[mood] ?? persona.portraits.smug; }
