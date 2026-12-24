# Tìm lời thoại tiếng Anh trong transcript.pdf (xen với bản dịch tiếng Hàn) và cắt ảnh từng khối để đọc lại.
# python -I tach-loi-thoai.py <thư mục ocr> <khoi.json> <thư mục ảnh> [đề,đề]
# Khối Part 1, 2: từ mã giọng tới phương án cuối. Khối Part 3, 4: phần giữa hai đường kẻ ngang đầu tiên của khung.
import sys, os, re, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.dont_write_bytecode = True
import importlib
import cv2, numpy as np

tach = importlib.import_module('tach-cau')
VOICE = r'[MW]\s?[-—–.]?\s?(?:Am|Br|Au|Cn)'
RANGES = [(a, a + 2) for a in range(32, 101, 3)]
sys.stdout.reconfigure(encoding='utf-8')


def columns(ocr, page):
    """Hai cột của trang, mỗi cột là danh sách dòng (y giữa, x đầu, [từ])."""
    ws = [w for w in tach.words(ocr, 'transcript', page) if 140 < w[1] < 2400 and w[2] < 1000]
    left = [w for w in ws if w[0] < 990]
    right = [w for w in ws if 990 <= w[0] < 1790]
    return [[(c, l[0][0], l) for c, l in tach.lines(part)] for part in (left, right)]


def rules(img, x0, x1):
    """Toạ độ y các đường kẻ ngang dài trong một cột."""
    ink = (img[:, x0:x1] < 205).astype('uint8')
    ink = cv2.dilate(ink, np.ones((3, 1), 'uint8'))
    ink = cv2.morphologyEx(ink, cv2.MORPH_OPEN, np.ones((1, 90), 'uint8'))
    hit = np.where(cv2.dilate(ink, np.ones((9, 1), 'uint8')).sum(1) > 480)[0]
    out = []
    for y in hit:
        if not out or y - out[-1][1] > 3:
            out.append([y, y])
        else:
            out[-1][1] = y
    return [(a + b) / 2 for a, b in out]


def main():
    ocr, target, crops = sys.argv[1:4]
    only = {int(t) for t in sys.argv[4].split(',')} if len(sys.argv) > 4 else set(range(1, 11))
    os.makedirs(crops, exist_ok=True)
    stream = []
    for page in range(6, 297):
        for col, ls in enumerate(columns(ocr, page)):
            stream += [(page, col, y, x, ws) for y, x, ws in ls]
    # Mốc OCR bỏ sót, nhập tay: [trang, cột, y, x, chữ].
    fix = f'{ocr}/moc-thoai.json'
    for page, col, y, x, t in json.load(open(fix)) if os.path.exists(fix) else []:
        stream = [s for s in stream if not (s[:2] == (page, col) and abs(s[2] - y) < 18)]
        stream.append((page, col, y, x, [[x, y - 14, 60, 28, w] for w in t.split()]))
    stream.sort(key=lambda s: s[:3])
    text = [' '.join(w[4] for w in s[4]) for s in stream]
    heads, want = [], 0
    for i, t in enumerate(text):
        m = re.match(r'^(\d\d)\s?[-–—_]\s?(\d\d\d?)\b', t)
        if m and want < 230:
            pair = (int(m[1]), int(m[2]))
            ahead = [k for k in range(want, min(230, want + 4)) if RANGES[k % 23] == pair]
            if ahead and len(t) < 45:
                for k in range(want, ahead[0]):
                    print('thiếu khối', k // 23 + 1, RANGES[k % 23])
                heads.append((ahead[0], i))
                want = ahead[0] + 1
    out, cache = {}, {}

    def crop(name, *areas):
        parts = []
        for page, x0, y0, y1 in areas:
            if page not in cache:
                cache[page] = tach.image(ocr, 'transcript', page)
            parts.append(cache[page][int(y0):int(y1), max(0, int(x0)):max(0, int(x0)) + 734])
        c = np.vstack(parts)
        cv2.imencode('.png', cv2.copyMakeBorder(c, 20, 20, 20, 20, cv2.BORDER_CONSTANT, value=255))[1].tofile(f'{crops}/{name}.png')

    for k, i in heads:
        t, (a, b) = k // 23 + 1, RANGES[k % 23]
        if t not in only:
            continue
        page, col, y, x, ws = stream[i]
        img = tach.image(ocr, 'transcript', page)
        cache.clear()
        cache[page] = img
        left = x + 20
        rs = [r for r in rules(img, max(0, left - 10), left + 740) if r > y + 12]
        if not rs or rs[0] - y > 90:
            print(f'{t}-{a}: khung lạ, trang {page} cột {col} y {y}', rs[:3])
            continue
        end = rs[1] if len(rs) > 1 else 2330
        inside = [s for s in stream if s[:2] == (page, col) and rs[0] < s[2] < end]
        areas = [(page, left + 6, rs[0] + 6, end - 6 if len(rs) > 1 else inside[-1][2] + 24)]
        if len(rs) < 2:  # khung tràn sang cột sau: lấy tới đường kẻ đầu tiên của cột đó
            page2, col2 = (page, 1) if col == 0 else (page + 1, 0)
            nxt = [s for s in stream if s[:2] == (page2, col2)]
            left2 = min(s[3] for s in nxt if s[2] < 700) + 0
            img2 = tach.image(ocr, 'transcript', page2)
            end2 = next((r for r in rules(img2, max(0, left2 - 10), left2 + 730) if r > 190), 0)
            more = [s for s in nxt if s[2] < end2]
            inside += more
            if more:
                areas.append((page2, left2 - 6, more[0][2] - 24, end2 - 6))
            print(f'{t}-{a}: tràn cột, thêm {len(more)} dòng')
        out[f'{t}-{a}'] = {'page': page, 'voices': re.findall(VOICE, text[i]), 'lines': [[s[2], [w for w in s[4]]] for s in inside]}
        crop(f'{t}-{a}', *areas)

    first32 = {k // 23 + 1: i for k, i in heads if k % 23 == 0}
    last = {k // 23 + 1: i for k, i in heads if k % 23 == 22}
    for t in sorted(only):
        begin = last.get(t - 1, -1) + 1
        zone = range(begin, first32[t])
        singles = [i for i in zone if re.fullmatch(rf'(?:\S{{1,2}}\s)?{VOICE}', text[i])]
        pairs = [i for i in zone if re.search(rf'^(?:\S{{1,2}}\s)?{VOICE}\s?[/lI|]\s?{VOICE}(?:\s\S{{1,5}})?$', text[i])]
        if len(singles) != 6 or len(pairs) != 25:
            print(f'đề {t}: Part 1 thấy {len(singles)}/6, Part 2 thấy {len(pairs)}/25', [(stream[i][0], stream[i][1], int(stream[i][2]), text[i]) for i in pairs][:40] if len(pairs) != 25 else '')
            print('   ', [(stream[i][0], stream[i][1], text[i]) for i in singles] if len(singles) != 6 else '')
        for no, i, n in [(q + 1, i, 4) for q, i in enumerate(singles)] + [(q + 7, i, 3) for q, i in enumerate(pairs)]:
            page, col = stream[i][:2]
            got, seen, prev = [], 0, None
            for s, tx in zip(stream[i + 1:i + 16], text[i + 1:i + 16]):
                if re.match(r'^[\W\d]*$', tx):
                    continue
                if s[:2] != (page, col) and seen == n:
                    break
                opt = re.match(r'^\(([A-D])\)?', tx)
                if seen == n and (s[2] - prev[2] > 45 or s[3] - (775 * s[1]) < label + 25):
                    break
                if opt:
                    seen += 1
                    label = s[3] - 775 * s[1]
                got.append(s)
                prev = s
            if seen != n:
                print(f'{t}-{no}: thấy {seen}/{n} phương án, trang {page} cột {col}')
            if got:
                out[f'{t}-{no}'] = {'page': page, 'voices': re.findall(VOICE, text[i]), 'lines': [[s[2], s[4]] for s in got]}
                areas = []
                for where in sorted({s[:2] for s in got}):
                    part = [s for s in got if s[:2] == where]
                    areas.append((where[0], min(s[3] for s in part) - 8, part[0][2] - 22, part[-1][2] + 22))
                crop(f'{t}-{no}', *areas)
    json.dump(out, open(target, 'w', encoding='utf-8'), ensure_ascii=False)
    print(len(out), 'khối, mỗi đề phải có 54')


main()
