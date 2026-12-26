"""Rebuilds src/ga-data.json from the official Alliance SwissPass list (new edition every December).

Run: uvx --from pdfplumber python scripts/update-ga.py [local.pdf]
"""
import datetime, io, json, re, sys, urllib.request
import pdfplumber

URL = 'https://www.allianceswisspass.ch/awb'
if len(sys.argv) > 1:
    pdf_bytes = open(sys.argv[1], 'rb').read()
else:
    pdf_bytes = urllib.request.urlopen(urllib.request.Request(URL, headers={'User-Agent': 'Mozilla/5.0'}), timeout=60).read()

def clean(cell):
    text = re.sub(r'\s+', ' ', (cell or '').replace('\n', '¶'))
    text = re.sub(r'(?<=[a-zäöüéè])-¶(?=[a-zäöüéè])', '', text)       # hyphenated line break
    text = re.sub(r'(?<=\w)-¶(?=\w)', '-', text).replace('¶', ' ')
    return re.sub(r'\s+', ' ', text).strip()

operators, edition, rows = {}, None, 0
with pdfplumber.open(io.BytesIO(pdf_bytes)) as pdf:
    edition = re.search(r'Ausgabe\s+(\d\d)\.(\d\d)\.(\d{4})', pdf.pages[0].extract_text())
    ga_col = None
    for page in pdf.pages:
        for table in page.extract_tables():
            for raw in table:
                row = [clean(c) for c in raw]
                if row[0] == 'Initialen' and any(c.startswith('T654 GA') for c in row):
                    ga_col = next(i for i, c in enumerate(row) if c.startswith('T654 GA'))
                    assert row[1:4] == ['Code', row[2], 'Linie/Stadtnetz'], row
                    continue
                if ga_col is None or len(row) <= ga_col or not re.fullmatch(r'\d{2,5}', row[1]):
                    continue
                ga, name, line = row[ga_col], row[2], row[3]
                assert ga in ('ja', 'nein'), row
                rows += 1
                # Fare networks are ticket types, not operators.
                if re.match(r'(Tarifverbund|Communauté tarifaire|Tariffa Integrata|Zürcher Verkehrs-?verbund|Z-Pass)', name):
                    continue
                if line.startswith('T601 '):  # remark about another tariff
                    line = ''
                entry = operators.setdefault(row[1].lstrip('0'), {'name': name, 'rows': []})
                entry['rows'].append([line, ga == 'ja'])
assert edition and rows > 250, f'Layout changed? edition={edition} rows={rows}'
d, m, y = map(int, edition.groups())
# The list follows the timetable year, which starts on the Sunday after the second Saturday in December.
dec1 = datetime.date(y + 1, 12, 1)
second_saturday = dec1 + datetime.timedelta(days=(5 - dec1.weekday()) % 7 + 7)
end = second_saturday if datetime.date(y, m, d).month == 12 else second_saturday.replace(year=y)
json.dump({'edition': f'{y}-{m:02}-{d:02}', 'until': end.isoformat(), 'source': URL, 'operators': operators},
          open('src/ga-data.json', 'w'), ensure_ascii=False, indent=0)
print(f'{rows} rows, {len(operators)} operators, edition {y}-{m:02}-{d:02}, until {end}')
