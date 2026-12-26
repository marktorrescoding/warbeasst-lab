"""Put balance's general questions on top of the page: python3 balance/questions.py <questions.json> [ids to hold back ...]

Each question has id, what, facts, choices, advice. The section "Questions for you" in next.json is written anew;
a question written by hand there (one whose id balance's file does not have) is kept, after balance's own.
"""
import json
import sys


def main(source, *held):
    with open(source) as file:
        asked = [each for each in json.load(file) if each['id'] not in held]
    with open('balance/next.json') as file:
        page = json.load(file)
    rows = [{'id': each['id'], 'what': each['what'], 'facts': each['facts'], 'choices': each['choices'], 'advice': each['advice']} for each in asked]
    ids = {each['id'] for each in rows}
    section = next(each for each in page['sections'] if each['title'] == 'Questions for you')
    section['rows'] = rows + [each for each in section['rows'] if each['id'] not in ids]
    with open('balance/next.json', 'w') as file:
        json.dump(page, file, indent=2, ensure_ascii=False)
        file.write('\n')
    print(len(section['rows']), 'questions')


if __name__ == '__main__':
    main(*sys.argv[1:])
