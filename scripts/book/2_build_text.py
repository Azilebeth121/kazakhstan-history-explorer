"""Turns the raw page text read by 1_read_pages.py into public/book/v{1-4}.json.

Only layout is touched: the running header and the printed page number are dropped,
and the lines of a paragraph are joined (a word split by a line-end hyphen is rejoined).
No word of the book text is rewritten.
"""
import json, os, re, glob, statistics, sys
RAW = sys.argv[1] if len(sys.argv) > 1 else '/tmp/book/raw'
OUT = os.path.join(os.path.dirname(__file__), '..', '..', 'public', 'book')
# Volume 4's printed numbers are unreadable in the photos; the exam map gives book page = PDF page - 5.
MAP_OFFSET = {'v4': -5}
HEADER = re.compile(r'^(\d{1,3}\s+)?[IVXІПШУЦ1-9]{1,5}\s*(тарау|бөлім|болім|бөлiм)\b.{0,90}$', re.I)

def printed_number(lines):
    for cand in (lines[:2] + lines[-2:]):
        m = re.fullmatch(r'(\d{1,3})', cand.strip())
        if m: return int(m.group(1))
    for cand in lines[:2]:
        m = re.match(r'^(\d{1,3})\s+\D', cand) or re.search(r'\D\s(\d{1,3})$', cand)
        if m and HEADER.match(cand.strip()) : return int(m.group(1))
    return None

def paragraphs(text):
    blocks = [b for b in re.split(r'\n\s*\n', text) if b.strip()]
    out = []
    for i, block in enumerate(blocks):
        lines = [l.strip() for l in block.split('\n') if l.strip()]
        if len(lines) == 1:
            only = lines[0]
            if re.fullmatch(r'\d{1,3}', only) and (i == 0 or i >= len(blocks) - 1): continue
            if i <= 1 and HEADER.match(only): continue
        joined = lines[0]
        for line in lines[1:]:
            if re.search(r'\w-$', joined) and re.match(r'[a-zа-яәғқңөұүһі]', line):
                joined = joined[:-1] + line
            else:
                joined += ' ' + line
        letters = sum(ch.isalpha() for ch in joined)
        if letters < 0.5 * len(joined.replace(' ', '')): continue  # stray marks read from maps and pictures
        out.append(joined)
    return out

os.makedirs(OUT, exist_ok=True)
for vol in ('v1', 'v2', 'v3', 'v4'):
    files = sorted(glob.glob(f'{RAW}/{vol}/*.txt'))
    pages, offsets = {}, {}
    for f in files:
        n = int(os.path.basename(f)[:-4]); text = open(f, encoding='utf8').read()
        lines = [l for l in text.split('\n') if l.strip()]
        pn = printed_number(lines) if lines else None
        if pn is not None and abs(pn - n) <= 12: offsets[n] = pn - n
        pages[n] = paragraphs(text)
    data = {}
    for n in sorted(pages):
        near = [offsets[k] for k in sorted(offsets, key=lambda k: abs(k - n))[:7]]
        off = MAP_OFFSET.get(vol, statistics.mode(near) if near else 0)
        data[str(n)] = {'b': n + off, 'p': pages[n]}
    json.dump(data, open(f'{OUT}/{vol}.json', 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
    print(vol, len(data), 'pages', os.path.getsize(f'{OUT}/{vol}.json') // 1024, 'KB', 'offsets', sorted(set(v['b'] - int(k) for k, v in data.items())))
