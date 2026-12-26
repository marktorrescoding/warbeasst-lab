"""Put balance's measurements and suggested changes into results.json, each in its own row of the page.

    python3 balance/proposals.py <proposals.tsv> <date YYYY-MM-DD> <commit of the measured rules> [results.json]

The tsv has a heading line and one line for each animal and special cross:
    id  kind  today_percent  today_low  today_high  today_runs  ability_today  ability_proposed
    package_percent  package_low  package_high  package_runs  note
kind is starters, wild, extinct or specials. A line of kind "kind" gives a whole kind its own numbers (id: the kind),
for the ordinary crosses, which have no line of their own. Without a suggested change, ability_proposed is empty.
The "today" numbers become the tables of the strong player; the "package" numbers become the suggested changes.
"""
import csv
import json
import math
import sys

KINDS = ['starters', 'wild', 'extinct', 'crosses', 'specials']


def number(words):
    return None if words.strip() == '' else float(words)


def rate(row, which):
    percent, low, high, runs = (number(row[f'{which}_{name}']) for name in ('percent', 'low', 'high', 'runs'))
    if percent is None:
        return {'percent': None, 'plusMinus': None, 'lives': None}
    return {'percent': percent, 'plusMinus': None if low is None or high is None else round((high - low) / 2, 1), 'lives': None if runs is None else int(runs)}


def pooled(rates):
    """A kind as a whole: the average of its members, with the ± of all their runs together."""
    known = [each for each in rates if each['percent'] is not None and each['lives']]
    if not known:
        return {'percent': None, 'plusMinus': None, 'lives': None}
    runs = sum(each['lives'] for each in known)
    share = sum(each['percent'] for each in known) / len(known) / 100
    return {'percent': round(share * 100, 1), 'plusMinus': round(196 * math.sqrt(share * (1 - share) / runs), 1), 'lives': runs}


def main(source, date, commit, target='balance/results.json'):
    with open(source, newline='') as file:
        rows = list(csv.DictReader(file, delimiter='\t'))
    with open(target) as file:
        results = json.load(file)
    members = [row for row in rows if row['kind'] != 'kind']
    wholes = {row['id']: row for row in rows if row['kind'] == 'kind'}
    unknown = sorted({row['kind'] for row in members} - set(KINDS))
    if unknown:
        raise SystemExit(f'unknown kinds: {unknown}')
    stats = {row['id']: row['stats'] for row in results['crosses'].get('strong', {}).get('rows', [])}

    def table(which, note):
        animals = [{'id': row['id'], **rate(row, which)} for row in members if row['kind'] != 'specials']
        crosses = [{'id': row['id'], **rate(row, which)} for row in members if row['kind'] == 'specials']
        kinds = []
        for kind in KINDS:
            whole = wholes.get(kind)
            kinds.append({'kind': kind, **(rate(whole, which) if whole is not None else pooled([rate(row, which) for row in members if row['kind'] == kind]))})
        return animals, crosses, kinds, note

    def changed(entry, row):
        if row['ability_proposed'].strip() != '':
            entry['ability'] = {'name': '', 'text': row['ability_proposed'].strip()}
            if row['note'].strip() != '':
                entry['note'] = row['note'].strip()
        return entry

    by_id = {row['id']: row for row in members}
    animals, crosses, kinds, _ = table('today', '')
    missing = [each['id'] for each in crosses if each['id'] not in stats]
    if missing:
        raise SystemExit(f'no stats known for {missing}')
    measured = {'date': date, 'commit': commit}
    runs = sum(each['lives'] or 0 for each in animals + crosses)
    note = f'The strong player played {runs:,} runs. Each animal is played on its own, not crossed. Of the mutations it was offered, it took the best one by a fixed list.'
    results['animals']['strong'] = {**measured, 'note': note, 'rows': animals}
    results['crosses']['strong'] = {**measured, 'note': note, 'rows': [{'id': each['id'], 'stats': stats[each['id']], **{key: each[key] for key in ('percent', 'plusMinus', 'lives')}} for each in crosses]}
    results['winRates']['strong'] = {**measured, 'note': note, 'rows': kinds}

    animals, crosses, kinds, _ = table('package', '')
    results['trial'] = {
        'player': 'strong', 'date': date, 'note': 'Every suggested change at once, played by the strong player.',
        'kinds': [each for each in kinds if each['percent'] is not None],
        'animals': [changed(each, by_id[each['id']]) for each in animals],
        'crosses': [changed(each, by_id[each['id']]) for each in crosses],
    }
    # A table of the other player that was measured on older rules would stand beside these as if it were of today.
    for name in ('animals', 'crosses', 'winRates'):
        results[name] = {player: table for player, table in results[name].items() if table.get('commit') == commit}
    results['updated'] = date
    with open(target, 'w') as file:
        json.dump(results, file, indent=2, ensure_ascii=False)
        file.write('\n')
    suggested = sum(1 for row in members if row['ability_proposed'].strip() != '')
    print(f'{len(members)} rows, {suggested} with a suggested change, {runs:,} runs today')


if __name__ == '__main__':
    main(*sys.argv[1:])
