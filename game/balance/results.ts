import type { Stat } from '../src/rules/species.ts';
import data from './results.json' with { type: 'json' };

// Everything that was measured, and what is being tested: balance writes results.json, the page only reads it. What is a rule is never in it.
// null means not measured. A commit is the last change to the rules that the measured game had. Dates are YYYY-MM-DD.
export const PLAYERS = ['strong', 'usual'] as const; // the targets belong to the strong one
export type Player = (typeof PLAYERS)[number];
export type Both<T> = Readonly<Partial<Record<Player, T | undefined>>>; // each has a table of its own; one who is missing has not been measured
type Percent = number | null;
type Measured = { readonly date: string; readonly commit: string; readonly note: string };
type Alone = Measured & { readonly player: string }; // measured with one player only: this one
type Fights = Alone & { readonly fights: number; readonly plusMinus: { readonly duel: Percent; readonly boss: Percent } };
export type Rate = { readonly percent: Percent; readonly plusMinus: Percent; readonly lives: number | null };
export type Dated = Omit<Measured, 'commit'> & { readonly commit?: string | undefined };
// Without a commit these are proposals, played with rules that are not in the game.
type Line = Readonly<Record<Stat, number>>;
// provisional: this number may still move. stats and ability: only where they differ from the game; an ability without a name keeps its name. note: what else to know about the suggestion.
export type Tried = Rate & { readonly provisional?: boolean | undefined; readonly note?: string | undefined; readonly stats?: Line | undefined; readonly ability?: { readonly name: string; readonly text: string } | undefined };
type Lines = Dated & { readonly rows: readonly (Tried & { readonly id: string; readonly stats: Line })[] }; // one fixed line of stats for each special cross
type Rates<Name extends string> = Measured & { readonly rows: readonly (Rate & Readonly<Record<Name, string>>)[] };
// all: what the kind should win on average. each: what a single one of them should win. few: no more than `most` of them above `over`.
export type Band = readonly number[]; // from, to
export type Target = { readonly goal: string; readonly all: Band; readonly each?: Band | undefined; readonly few?: { readonly over: number; readonly most: number } | undefined };
// Everything measured again in the test version.
type Trial = Dated & { readonly player: string; readonly kinds: readonly (Tried & { readonly kind: string })[]; readonly animals: readonly (Tried & { readonly id: string })[]; readonly crosses?: readonly (Tried & { readonly id: string })[] | undefined };
export type Results = {
  readonly updated: string;
  readonly limit: number; // nothing may win more
  readonly targets: Readonly<Record<string, Target | undefined>>;
  readonly winRates: Both<Rates<'kind'>>;
  readonly animals: Both<Rates<'id'>>;
  readonly crosses: Both<Lines>;
  readonly starters: Alone & { readonly lives: number; readonly rows: readonly { readonly id: string; readonly none: Percent; readonly any: Percent; readonly best: Percent }[] };
  readonly stats: Fights & { readonly rows: readonly { readonly stat: string; readonly duel: Percent; readonly boss: Percent }[] };
  readonly mutations: Fights & { readonly rows: readonly { readonly id: string; readonly duel: Percent; readonly boss: Percent; readonly view: string; readonly change?: string | undefined }[] };
  readonly trial?: Trial | undefined;
  readonly testing: readonly { readonly what: string; readonly since: string }[];
  readonly waiting: readonly { readonly question: string; readonly since: string }[];
};
export const results: Results = data;
