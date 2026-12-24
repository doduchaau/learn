# Gộp hai bộ OCR của lời thoại thành loi-thoai.json (đề-câu => các lượt lời) và in chỗ hai bộ đọc khác nhau.
# python -I gop-loi-thoai.py <thư mục nguồn toeic-2026>
# sua-thoai.json, cho những chỗ đã soát bằng mắt: {"đề-câu": {"text": [[sai, đúng], …], "voices": […], "cut": "hết ở câu này", "script": [[giọng, lời], …]}}
import sys, os, re, json, difflib

sys.stdout.reconfigure(encoding='utf-8')
root = sys.argv[1]
block = json.load(open(f'{root}/tach/khoi.json', encoding='utf-8'))
fix = json.load(open(f'{root}/sua-thoai.json', encoding='utf-8')) if os.path.exists(f'{root}/sua-thoai.json') else {}
tess = {}
for i in range(5):
    names = open(f'{root}/tach/thoai/tess/ds-{i}').read().split()
    texts = open(f'{root}/tach/thoai/tess/ds-{i}.txt', encoding='utf-8').read().split('=====')
    tess |= {n.split('/')[1][:-4]: [l.strip() for l in t.split('\n') if l.strip()] for n, t in zip(names, texts)}

norm = lambda s: re.sub(r'\W', '', s.lower())
TAG = re.compile(r'^([MWVw][W]?[123Il]?)$')
TESS_TAG = r'^[^\w]*([MWwV][123iIl]?|[Ww]{2,3}|VW|WN|M GCn)[\W_]*\s+(?=\S)'
GLUED = {'0ur': 'Our', '0n': 'On', '0ne': 'One', '0K': 'OK', '0h': 'Oh', '1n': 'In', '1f': 'If', "1t's": "It's", '1t': 'It', '1s': 'Is', '1nstead': 'Instead', "1et's": "let's", '1et': 'let', '10ts': 'lots', "1'll": "I'll", "1'd": "I'd", "1'm": "I'm"}


def tidy(s, a, b):
    s = s.replace('’', "'").replace('‘', "'").replace('“', '"').replace('”', '"')
    s = re.sub(r"(?<=[A-Za-z]')(?:II|1I|lI|1l|Il)(?= )", 'll', s)
    s = re.sub(r"\bI ?, ?m\b|\bI ' m\b", "I'm", s)
    for n in range(a, b + 1):  # số câu in nhỏ trước đoạn chứa đáp án
        s = re.sub(rf'(?<![\w$£:.,-]){n}\s?(?:\||l|1)(?=[\s\'"])', 'I', s, count=1) if re.search(rf'(?<![\w$£:.,-]){n}\s?(?:\||l|1)[\s\']', s) else s
        s = re.sub(rf'(?<![\w$£:,-]){n}([01][A-Za-z\']+)', lambda m: GLUED.get(m[1], m[0]), s, count=1)
        s = re.sub(rf'(?<![\w$£:,-]){n}[\s,]*(?=["\']?[A-Za-z])', '', s, count=1)
    s = re.sub(r'(?<![A-Za-z])[l|1](?=(?: [a-z]|\'(?:m|ll|ve|d)\b))', 'I', s)
    s = re.sub(r'\bMn ', 'Mr. ', s)
    s = re.sub(r'\b0K\b', 'OK', s)
    s = re.sub(r'(\d) ,OOO', r'\1,000', s)
    s = re.sub(r'([a-z])- ([a-z])', r'\1-\2', s)
    s = re.sub(r' ([?,.!;:])', r'\1', s)
    s = re.sub(r"(?<=[A-Za-z]')(?:II|1I|lI|1l|Il)\b", 'll', s)
    return re.sub(r'\s+', ' ', s).strip()


def who(voice):
    m = re.match(r'([MW])\W*(Am|Br|Au|Cn)', voice.replace(' ', ''))
    return f'{m[1]}-{m[2]}'


out, diff = {}, []
for key in sorted(block, key=lambda k: [int(x) for x in k.split('-')]):
    t, no = (int(x) for x in key.split('-'))
    v, tl = block[key], tess[key]
    last = no + 2 if no >= 32 else no
    rows = [(' '.join(w[4] for w in sorted(ws)), sorted(ws)) for _, ws in v['lines']]
    turns = []
    if no < 32:
        voices = fix.get(key, {}).get('voices') or [who(x) for x in v['voices']]
        for s, ws in rows:
            if m := re.match(r'^\(([A-D])\)?\s*(.*)', s):
                turns.append([voices[-1], f'({m[1]}) {m[2]}'])
            elif not turns:
                turns.append([voices[0], s])
            elif re.search('[A-Za-z]', s):
                turns[-1][1] += ' ' + s
        if len(turns) != 4:
            diff.append(f'{key}: {len(turns)} lượt, cần 4')
        other = ' '.join(tl)
    else:
        voices = fix.get(key, {}).get('voices') or [who(x) for x in v['voices']]
        if no >= 71:
            m = re.match(rf'^\W*([MW]\s?\W?\s?(?:Am|Br|Au|Cn))\W*(.*)', rows[0][0] if rows else '')
            m2 = re.match(r'^\W*([MW]\s?\W?\s?(?:Am|Br|Au|Cn))\b', tl[0])
            code = who((m or m2)[1]) if m or m2 else None
            if not code:
                diff.append(f'{key}: thiếu mã giọng {rows[0][0]!r} {tl[0]!r}')
            body = ' '.join([m[2] if m else rows[0][0]] + [s for s, _ in rows[1:]])
            turns.append([code, body])
        else:
            left = sorted(w[0][0] for _, w in rows)
            for s, ws in rows:
                near = max(tl, key=lambda x: difflib.SequenceMatcher(None, norm(x), norm(s)).ratio())
                same = difflib.SequenceMatcher(None, norm(near), norm(s)).ratio() > .7
                a = ws[0][4] if TAG.match(ws[0][4]) and len(ws) > 1 and ws[1][0] - ws[0][0] > 26 else None
                b = re.match(TESS_TAG, near) if same else None
                if a:
                    s = ' '.join(w[4] for w in ws[1:])
                tag = b[1] if b else a
                if tag or not turns:
                    if not tag:
                        diff.append(f'{key}: lượt đầu không có nhãn {s!r}')
                    turns.append([(tag or '?').upper().replace('V', 'W')[:1] + re.sub(r'\D', '', re.sub(r'[iIl]', '1', (tag or '')[1:])), s])
                else:
                    turns[-1][1] += ' ' + s
            for turn in turns:
                sex, k = turn[0][0], int(turn[0][1:] or 1)
                own = [x for x in voices if x[0] == sex]
                if not own:
                    diff.append(f'{key}: nhãn {turn[0]} không khớp giọng {voices}')
                if k > len(own):
                    diff.append(f'{key}: nhãn {turn[0]} mà chỉ có giọng {voices}')
                turn[0] = own[min(k, len(own)) - 1] if own else f'{sex}-Am'
            for x, y in zip(turns, turns[1:]):
                if x[0] == y[0]:
                    diff.append(f'{key}: hai lượt liền cùng giọng {x[0]} … {y[1][:40]!r}')
        other = ' '.join(tl)
    text = []
    for w, s in turns:
        s = tidy(s, no, last)
        text.append([w, s])
    text = fix.get(key, {}).get('script') or text
    if cut := fix.get(key, {}).get('cut'):
        text[-1][1] = text[-1][1].split(cut)[0] + cut
    for wrong, right in fix.get(key, {}).get('text', []):
        hit = 0
        for row in text:
            if wrong in row[1]:
                row[1], hit = row[1].replace(wrong, right, 1), 1
                break
        if not hit:
            print('sửa tay không khớp', key, wrong)
    out[key] = [{'who': w, 'text': s} for w, s in text]
    A = re.sub(r"\([A-D]\)", ' ', ' '.join(s for _, s in text)).split()
    B = re.sub(r"\([A-D]\)", ' ', tidy(re.sub(r'(?:^|(?<=\s))\W?[MW]-(?:Am|Br|Au|Cn)\s', ' ', ' '.join(re.sub(TESS_TAG, '', x) for x in tl)), no, last)).split()
    for op, a, b, c, d in difflib.SequenceMatcher(None, [norm(x) for x in A], [norm(x) for x in B], autojunk=False).get_opcodes():
        x, y = norm(''.join(A[a:b])), norm(''.join(B[c:d]))
        junk = re.sub(r"^[^A-Za-z]+", '', ' '.join(B[c:d]))
        pron = lambda z: re.sub(r'(?:pil|pll|vil|vll|1ll|ill|ll)$', 'ill', z)
        if op != 'equal' and x != y and not (x and y.endswith(x) and len(y) - len(x) < 5) and norm(junk) != x and not (x == 'i' and not junk) and pron(norm(junk)) != pron(x) and not (op == 'insert' and not junk):
            diff.append(f"{key}: {' '.join(A[max(0, a - 1):b + 1])} || {' '.join(B[max(0, c - 1):d + 1])}")
json.dump(out, open(f'{root}/tach/loi-thoai.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(len(out), 'khối;', len(diff), 'chỗ khác nhau')
print('\n'.join(diff))
print('--- chữ số dính chữ hoặc ký tự lạ')
for k, rows in out.items():
    for row in rows:
        for m in re.finditer(r"\bI I+\b|'1|[^\x00-\x7Féêáíñçèàöüó£€—–]+|(?<![\w-])\d+(?!(?:st|nd|rd|th|B|A|D|[AP]M|s|K)\b)[A-Za-z]\w*|[|*_~#]|\b\d\d,? (?=[A-Z])", row['text']):
            print(k, '…' + row['text'][max(0, m.start() - 25):m.end() + 20])
