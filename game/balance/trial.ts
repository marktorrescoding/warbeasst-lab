import { species, STATS } from '../src/rules/species.ts';
import type { SpeciesId, Stat } from '../src/rules/species.ts';
import { counted, detail, pill, sentence, text } from './html.ts';
import type { Cell, Column, Tone } from './html.ts';
import { isOff, judge } from './players.ts';
import type { Verdict } from './players.ts';
import type { Band, Tried } from './results.ts';
import { abilityOf, capital, NOT_YET, round, SOON } from './words.ts';

// The second set of numbers: what was measured in the test version, with changes that are not in the game yet.
export const TRIAL_COLUMN: Column = { title: SOON, about: NOT_YET, number: true };
export const trialCell = (tried: Tried | undefined, { player }: { readonly player: string }, band: Band | undefined, limit: number): Cell => {
  if (tried === undefined || tried.percent === null) return counted(null);
  const { percent, plusMinus, provisional = false } = tried;
  const verdict = judge(tried, band, limit);
  const marks = [...(player === 'strong' && isOff(verdict) ? [pill(...verdict)] : []), ...(provisional ? [pill('Provisional', 'quiet')] : [])];
  return { html: `${marks.length === 0 ? '' : `<span class="marks">${marks.join('')}</span> `}${round(percent)}%${plusMinus === null ? '' : ` <small>±${round(plusMinus)}</small>`}`, by: percent };
};

type Line = Readonly<Record<Stat, number>>;
const sum = (line: Line): number => STATS.reduce((all, stat) => all + line[stat], 0);
const statChanges = (now: Line, coming: Line | undefined): string[] => {
  const changed = coming === undefined ? [] : STATS.filter((stat) => round(now[stat]) !== round(coming[stat])).map((stat) => `${stat} ${round(coming[stat])}, now ${round(now[stat])}`);
  return coming === undefined || changed.length === 0 ? [] : [...changed, `${round(sum(coming))} points, now ${round(sum(now))}`];
};
// The stripe beside a row: the worst of what is said in it.
export const worstOf = (verdicts: readonly Verdict[]): Tone | undefined => {
  const tones = new Set(verdicts.map(([, tone]) => tone));
  return (['bad', 'warn'] as const).find((tone) => tones.has(tone));
};
// What the suggested change does to an ability, and why it is suggested. `name` is the ability as the game has it.
const abilityChange = (name: string, tried: Tried | undefined): string[] => {
  const note = tried?.note === undefined || tried.note === '' ? [] : [detail('Note:', text(tried.note))]; // also where nothing is suggested: why not
  if (tried?.ability === undefined) return note;
  const { name: other, text: words } = tried.ability;
  const renamed = other !== '' && other.toLowerCase() !== name.toLowerCase();
  return [detail(`${SOON}, ${renamed ? `${capital(other)} instead of ${name}` : name}:`, sentence([words.replace(/\.$/, '')])), ...note];
};
// What is different about this animal in the test version. Empty once the game has it.
export const changesOf = (id: SpeciesId, now: Line, tried: Tried | undefined): string[] => {
  const stats = statChanges(now, tried?.stats);
  return [...abilityChange(abilityOf(species(id).special).name, tried), ...(stats.length === 0 ? [] : [detail(`${SOON}, stats:`, sentence(stats))])];
};
// What the row of a special cross gets from the suggested changes: a word beside its name, a cell under their heading, and what unfolds.
type Trying = { readonly player: string; readonly crosses?: readonly (Tried & { readonly id: string })[] | undefined };
export const crossTrial = (id: string, ability: string, trial: Trying | undefined, band: Band | undefined, limit: number): { readonly about: string; readonly cells: Cell[]; readonly more: string[] } => {
  if (trial?.crosses === undefined) return { about: '', cells: [], more: [] };
  const tried = trial.crosses.find((row) => row.id === id);
  return { about: tried?.ability === undefined ? '' : 'changes', cells: [trialCell(tried, trial, band, limit)], more: abilityChange(ability, tried) };
};
