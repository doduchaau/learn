# Tách câu 32–200 của mười đề từ TSV của OCR và ảnh trang, theo toạ độ hai cột.
# python -I tach-cau.py <thư mục ocr> <cau.json> [thư mục lưu ảnh từng câu để đọc lại bằng Tesseract]
# In ra các câu thiếu số, thiếu phương án hoặc thiếu chỗ trống để soát bằng mắt.
import sys, os, re, json
import cv2, numpy as np

GAP = 793  # khoảng cách hai cột, ảnh rộng 2000
BLANK = '-------'
# Part 5 và 6 luôn nằm đúng trang; giới hạn dải câu để khỏi nhầm số trong bài đọc.
FIXED = {2: (101, 108), 3: (109, 120), 4: (121, 130), 5: (131, 134), 6: (135, 138), 7: (139, 142), 8: (143, 146)}


def words(ocr, kind, page):
    rows = open(f'{ocr}/{kind}/{page}.tsv', encoding='utf-8').read().splitlines()[1:]
    out = []
    for r in rows:
        if r:
            _, x, y, w, h, t = r.split('\t')
            out.append([int(x), int(y), int(w), int(h), t])
    return out


def image(ocr, kind, page):
    return cv2.imdecode(np.fromfile(f'{ocr}/{kind}/trang-{page}.png', np.uint8), cv2.IMREAD_GRAYSCALE)


def anchors(ws, lo, hi):
    """Số câu ở lề trái mỗi cột: {số: (cột, mép phải, y)} và mép phải của cột trái."""
    cand = []
    for x, y, w, h, t in ws:
        m = re.fullmatch(r'(\d{2,3})[.,:]?', t)
        if m and lo <= int(m[1]) <= hi and y < 2350:
            cand.append((int(m[1]), x + w, y + h / 2))
    best = (0, None)
    for _, e, _ in cand:
        for left in (e, e - GAP):
            if 200 < left < 400:
                n = sum(min(abs(c[1] - left), abs(c[1] - left - GAP)) < 14 for c in cand)
                best = max(best, (n, left))
    left = best[1]
    if left is None:
        return {}, None
    found = {}
    for no, e, y in cand:
        for col in (0, 1):
            if abs(e - left - GAP * col) < 14 and (no not in found or 131 <= no <= 146):  # Part 6: số dưới chỗ trống đứng trước số câu
                found[no] = (col, e, y)
    return found, left


def blanks(img):
    """Các dãy gạch ------- trên trang."""
    ink = (img < 150).astype('uint8')
    _, _, st, _ = cv2.connectedComponentsWithStats(ink, connectivity=8)
    d = sorted([(x, y, w, h) for x, y, w, h, a in st[1:] if 5 <= w <= 18 and 1 <= h <= 7], key=lambda s: s[0])
    out, used = [], set()
    for i, s in enumerate(d):
        if i in used:
            continue
        run, cur = [i], s
        for j in range(i + 1, len(d)):
            g = d[j][0] - cur[0] - cur[2]
            if g > 12:
                break
            if j not in used and 0 <= g and abs(d[j][1] - cur[1]) <= 3:
                run.append(j)
                cur = d[j]
        if len(run) >= 5:
            used |= set(run)
            out.append([s[0], int(s[1]) - 14, cur[0] + cur[2] - s[0], 32, BLANK])
    return out


def lines(ws):
    out = []
    for w in sorted(ws, key=lambda w: w[1] + w[3] / 2):
        c = w[1] + w[3] / 2
        if out and abs(c - out[-1][0]) < 17:
            out[-1][1].append(w)
        else:
            out.append([c, [w]])
    return [(c, sorted(l)) for c, l in out]


OPTION = re.compile(r'^[(\[{]\s?([A-Da-d8O0Q€¢G])\s?[)\]}]?[.,]?$|^([A-D8])[)\]}]$')


def parse(ls):
    """Dòng chữ của một câu -> câu hỏi, bốn phương án, y của dòng cuối."""
    prompt, opts, last, height = [], [], None, None
    for c, l in ls:
        toks = [w[4] for w in l]
        m = re.match(r'^(\([A-D]\))(.+)$', toks[0])
        if m:
            toks = [m[1], m[2]] + toks[1:]
        if len(opts) == 4 and last and c - last > 62:
            break
        if OPTION.match(toks[0]) and len(opts) < 4:
            opts.append(toks[1:])
        elif opts:
            opts[-1] += toks
        else:
            prompt += toks
        last = c
    return ' '.join(prompt), [' '.join(o) for o in opts], last


def pages():
    for t in range(1, 11):
        for p in range(7, 14):
            yield t, 'listening', 14 * (t - 1) + p, (32, 70) if p < 11 else (71, 100)
        for p in range(2, 30):
            yield t, 'reading', 30 * (t - 1) + p, FIXED.get(p, (147, 200))


def main():
    ocr, target = sys.argv[1:3]
    crops = sys.argv[3] if len(sys.argv) > 3 else None
    only = {int(x) for x in sys.argv[4].split(',')} if len(sys.argv) > 4 else None
    result = json.load(open(target, encoding='utf-8')) if only and os.path.exists(target) else {}
    fix = f'{ocr}/moc-tay.json'  # mốc số câu nhập tay: {"đề-câu": [trang, cột, y]}
    manual = json.load(open(fix)) if os.path.exists(fix) else {}
    for t, kind, page, (lo, hi) in pages():
        if only and t not in only:
            continue
        ws = words(ocr, kind, page)
        found, left = anchors(ws, lo, hi)
        for key, (p, col, y) in manual.items():
            a, b = map(int, key.split('-'))
            if a == t and p == page and lo <= b <= hi:
                left = left or 294
                found[b] = (col, left + GAP * col, y)
        if not found:
            continue
        img = image(ocr, kind, page)
        if any(n <= 130 and n > 100 for n in found):
            bl = blanks(img)
            hit = lambda w, b: w[0] + w[2] / 2 > b[0] - 4 and w[0] + w[2] / 2 < b[0] + b[2] + 4 and abs(w[1] + w[3] / 2 - b[1] - 16) < 18
            ws = [w for w in ws if not any(hit(w, b) for b in bl)] + bl
        foot = min([w[1] for w in ws if w[1] > 2250 and w[4] in ('GO', 'TEST', 'NEXT')] + [2380])
        order = sorted(found.items(), key=lambda f: (f[1][0], f[1][2]))
        if [n for n, _ in order] != sorted(found):
            print(f'đề {t} trang {page}: số câu không theo thứ tự', [n for n, _ in order])
        for i, (no, (col, e, y)) in enumerate(order):
            end = order[i + 1][1][2] - 20 if i + 1 < len(order) and order[i + 1][1][0] == col else foot
            x0, x1 = left + GAP * col + 8, left + GAP * col + (GAP - 78 if col == 0 else 700)
            mine = [w for w in ws if x0 <= w[0] + w[2] / 2 and w[0] >= x0 - 6 and w[0] < x1 and y - 20 <= w[1] + w[3] / 2 < end]
            prompt, opts, last = parse(lines(mine))
            result[f'{t}-{no}'] = {'page': page, 'kind': kind, 'col': col, 'y': y, 'left': left, 'prompt': prompt, 'options': opts}
            if crops and last:
                c = img[int(y) - 24:int(min(last + 26, end + 14)), max(0, x0 - 4):x1 + 10]
                cv2.imencode('.png', cv2.copyMakeBorder(c, 20, 20, 20, 20, cv2.BORDER_CONSTANT, value=255))[1].tofile(f'{crops}/{t}-{no}.png')
    json.dump(result, open(target, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    for t in sorted(only or range(1, 11)):
        miss = [n for n in range(32, 201) if f'{t}-{n}' not in result]
        few = [n for n in range(32, 201) if len(result.get(f'{t}-{n}', {'options': 'abcd'})['options']) != 4]
        empty = [n for n in range(32, 201) if f'{t}-{n}' in result and '' in result[f'{t}-{n}']['options']]
        hole = [n for n in range(101, 131) if result.get(f'{t}-{n}', {'prompt': BLANK})['prompt'].count(BLANK) != 1]
        bare = [n for n in range(32, 201) if f'{t}-{n}' in result and (result[f'{t}-{n}']['prompt'] == '') != (131 <= n <= 146)]
        print(f'đề {t}: thiếu số {miss}; thiếu phương án {few}; phương án rỗng {empty}; chỗ trống {hole}; câu hỏi {bare}')


sys.stdout.reconfigure(encoding='utf-8')
if __name__ == '__main__':
    main()
