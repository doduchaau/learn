# Cắt tranh Part 1, bảng biểu Part 3–4, bài đọc Part 6–7 thành JPEG và ghi danh sách nhóm câu.
# python -I cat-hinh.py <thư mục ocr> <cau.json của tach-cau.py> <thư mục ra> [đề,đề]
# Ra <thư mục ra>/ets-2026-NN/*.jpg và nhom-NN.json. In các đề có nhóm câu không liền mạch hoặc thiếu hình.
import sys, os, re, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.dont_write_bytecode = True
import importlib
import cv2, numpy as np

tach = importlib.import_module('tach-cau')


def trim(img, x0, y0, x1, y1, pad=12):
    """Thu về vừa khít phần có mực, bỏ hạt bụi quét."""
    x0, y0, x1, y1 = (int(max(0, v)) for v in (x0, y0, x1, y1))
    ink = (img[y0:y1, x0:x1] < 170).astype('uint8')
    n, _, st, _ = cv2.connectedComponentsWithStats(ink, connectivity=8)
    st = [s for s in st[1:] if s[4] >= 25]
    if not st:
        return None
    # Mép giấy hiện thành sọc dọc rất mảnh, cao gần hết trang.
    st = [s for s in st if not (s[2] < 14 and s[3] > 0.8 * (y1 - y0) and s[3] > 1200)]
    if not st:
        return None
    a, b = min(s[0] for s in st), min(s[1] for s in st)
    c, d = max(s[0] + s[2] for s in st), max(s[1] + s[3] for s in st)
    return img[max(y0, y0 + b - pad):min(y1, y0 + d + pad), max(x0, x0 + a - pad):min(x1, x0 + c + pad)]


def save(path, img):
    cv2.imencode('.jpg', img, [cv2.IMWRITE_JPEG_QUALITY, 84])[1].tofile(path)


def photos(img):
    """Hai tranh trên một trang Part 1, từ trên xuống."""
    dark = (cv2.GaussianBlur(img, (9, 9), 0) < 238).astype('uint8')
    dark = cv2.morphologyEx(dark, cv2.MORPH_OPEN, np.ones((25, 25), 'uint8'))
    dark = cv2.morphologyEx(dark, cv2.MORPH_CLOSE, np.ones((61, 61), 'uint8'))
    _, _, st, _ = cv2.connectedComponentsWithStats(dark)
    big = sorted([s for s in st[1:] if s[2] > 450 and s[3] > 450], key=lambda s: s[1])
    return [img[s[1]:s[1] + s[3], s[0]:s[0] + s[2]] for s in big]


def header(ws):
    """Dòng "Questions 147-148 refer to…": (đầu, cuối, x, y)."""
    for x, y, w, h, t in ws:
        if t.startswith('Questions') and x < 400:
            line = ' '.join(v[4] for v in sorted(v for v in ws if abs(v[1] - y) < 16 and v[0] > x))
            m = re.match(r'(\d{3})\s?[-–—]\s?(\d{3})', line)
            if 'refer' in line:
                return (int(m[1]), int(m[2]), x, y) if m else (0, 0, x, y)
    return None


def main():
    ocr, cau, out = sys.argv[1:4]
    tests = [int(t) for t in sys.argv[4].split(',')] if len(sys.argv) > 4 else range(1, 11)
    q = json.load(open(cau, encoding='utf-8'))
    for t in tests:
        folder = f'{out}/ets-2026-{t:02}'
        os.makedirs(folder, exist_ok=True)
        base, note = 14 * (t - 1), []
        images = {}
        for i in range(3):
            found = photos(tach.image(ocr, 'listening', base + 3 + i))
            if len(found) != 2:
                note.append(f'tranh {i * 2 + 1}-{i * 2 + 2}: thấy {len(found)}')
            for j, im in enumerate(found[:2]):
                images[str(i * 2 + 1 + j)] = [f'tranh-{i * 2 + 1 + j}.jpg']
                save(f'{folder}/tranh-{i * 2 + 1 + j}.jpg', im)
        for no in range(32, 101, 3):
            v = q[f'{t}-{no}']
            if v['y'] < 330 or [1 for n in range(32, 101) if n < no and (w := q[f'{t}-{n}'])['page'] == v['page'] and w['col'] == v['col']]:
                continue
            ws = tach.words(ocr, 'listening', v['page'])
            if any(w[4] == 'Directions:' for w in ws):
                continue
            x = v['left'] + tach.GAP * v['col']
            im = trim(tach.image(ocr, 'listening', v['page']), x - 75, 90, x + 690, v['y'] - 36)
            if im is None:
                continue
            images[str(no)] = [f'bang-{no}.jpg']
            save(f'{folder}/bang-{no}.jpg', im)
        for no in range(32, 101):
            if 'graphic' in q[f'{t}-{no}']['prompt'] and str(no - (no - 32) % 3) not in images:
                note.append(f'câu {no} nhắc tới hình mà không cắt được')

        groups, cur = [], None
        base = 30 * (t - 1)
        lefts = {0: [], 1: []}
        first = {}
        for no in range(101, 201):
            v = q[f'{t}-{no}']
            lefts[v['page'] % 2].append(v['left'])
            first[v['page']] = min(first.get(v['page'], 9999), v['y'])
        for page in range(base + 5, base + 30):
            ws = tach.words(ocr, 'reading', page)
            h = header(ws)
            if h:
                nums = [n for n in range(131, 201) if q[f'{t}-{n}']['page'] >= page]
                cur = {'from': h[0] or min(nums), 'to': h[1], 'pages': []}
                groups.append(cur)
            left = next((q[f'{t}-{n}']['left'] for n in range(131, 201) if q[f'{t}-{n}']['page'] == page), None)
            left = left or (h[2] + 62 if h else int(np.median(lefts[page % 2])))
            foot = min([w[1] for w in ws if w[1] > 2250 and w[4] in ('GO', 'TEST', 'NEXT')] + [2370]) - 22
            top = h[3] - 14 if h else 110
            im = trim(tach.image(ocr, 'reading', page), left - 122, top, left + 1482, min(first.get(page, 9999) - 24, foot))
            if im is not None and im.shape[0] > 60:
                cur['pages'].append(im)
        no = 131
        for i, g in enumerate(groups):
            if g['from'] != no:
                note.append(f"nhóm {i + 1} bắt đầu ở {g['from']}, cần {no}")
            g['to'] = g['to'] or (groups[i + 1]['from'] - 1 if i + 1 < len(groups) else 200)
            no = g['to'] + 1
            names = [f"bai-{g['from']}-{k + 1}.jpg" for k in range(len(g['pages']))]
            for name, im in zip(names, g['pages']):
                save(f'{folder}/{name}', im)
            if not names:
                note.append(f"nhóm {g['from']} không có bài đọc")
            images[str(g['from'])] = names
            del g['pages']
        if no != 201:
            note.append(f'nhóm cuối dừng ở {no - 1}')
        json.dump({'images': images, 'reading': [[g['from'], g['to']] for g in groups]}, open(f'{out}/nhom-{t:02}.json', 'w'), indent=1)
        print(f'đề {t}:', len(images), 'nhóm có hình;', 'nhóm đọc', ' '.join(f"{g['from']}-{g['to']}" for g in groups), ';', '; '.join(note) or 'ổn')


if __name__ == '__main__':
    main()
