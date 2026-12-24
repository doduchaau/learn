# Gộp hai bộ OCR, đáp án, hình và mp3 thành file đề JSON để nhập bằng `php artisan hoc:nhap-de`.
# python -I dung-de.py <thư mục nguồn toeic-2026>
# Đọc: tach/cau.json, tach/tess.json, dap-an.json, sua-tay.json, de/nhom-NN.json, audio/, tach/loi-thoai.json (nếu có).
# sua-tay.json: {"đề-câu": {"prompt": …, "options": […]}} cho những câu đã soát bằng mắt.
import sys, os, re, json

BLANK = '-------'
words = lambda s: re.sub(r'\W', '', s.lower())


def clean(s):
    s = s.replace('’', "'").replace('‘', "'").replace('“', '"').replace('”', '"')
    s = re.sub(r"(?<![A-Za-z])l(?=[ '])", 'I', s)              # l thường đứng một mình là chữ I
    s = re.sub(r'\bMn ', 'Mr. ', s)
    s = re.sub(r'\bE ?(\d{2,})', r'£\1', s)
    s = re.sub(r'\bparagraph I,', 'paragraph 1,', s)
    s = re.sub(r'^((?:In )?(?:Step|Stage|location)) I$', r'\1 1', s)
    s = re.sub(r'^(Bin|Site|Step|Stage|Table|Floor|Page|Tip|Area)(\d)$', r'\1 \2', s)
    s = re.sub(r'([a-z])- ([a-z])', r'\1-\2', s)                # dấu nối ở cuối dòng
    s = re.sub(r'(?<!-) ([?,.!;:])', r'\1', s)
    s = re.sub(r'(?<=[a-z]) 1[34]\d\.$', '', s)                 # số câu của cột bên lọt vào
    return re.sub(r'\s+', ' ', s).strip()


def merge(win, tess):
    """Windows đọc chuẩn hơn; Tesseract bù cụm ngắn cuối câu và dấu phẩy, dấu chấm sau chỗ trống."""
    if words(tess).startswith(words(win)) and words(tess) != words(win):
        win += ' ' + ' '.join(tess.split()[len(win.split()):])
    if BLANK in win:
        if BLANK + ',' in re.sub(r'[-—–]{3,}', BLANK, tess) and BLANK + ',' not in win:
            win = win.replace(BLANK, BLANK + ',')
        if win.endswith(BLANK):
            win += '.'
    elif tess == win + '.':
        win = tess
    return win


def main():
    root = sys.argv[1]
    load = lambda p, d=None: json.load(open(f'{root}/{p}', encoding='utf-8')) if d is None or os.path.exists(f'{root}/{p}') else d
    raw, tess, keys = load('tach/cau.json'), load('tach/tess.json'), load('dap-an.json')
    fixes, scripts = load('sua-tay.json', {}), load('tach/loi-thoai.json', {})
    notes = []

    def question(t, no):
        k = f'{t}-{no}'
        tp, to = tess[k]
        prompt = merge(clean(raw[k]['prompt']), clean(tp))
        options = [clean(o) for o in raw[k]['options']]
        if 'positions marked' in prompt:
            options = ['[1]', '[2]', '[3]', '[4]']
        elif len(to) == len(options):
            options = [merge(o, clean(b)) for o, b in zip(options, to)]
        prompt = fixes.get(k, {}).get('prompt', prompt)
        options = fixes.get(k, {}).get('options', options)
        if len(options) != 4 or '' in options:
            notes.append(f'{k}: phương án {options}')
        if len(set(options)) != len(options):
            notes.append(f'{k}: phương án trùng nhau {options}')
        ends = sum(o[-1:] in '.?!' for o in options)
        if 0 < ends < 4 and not any(re.search(r'\.M\.$|Inc\.$|Ltd\.$', o) for o in options):
            notes.append(f'{k}: dấu chấm không đều {options}')
        item = {'options': options, 'answer': keys[str(t)][no - 1]}
        return ({'prompt': prompt} if prompt else {}) | item

    for t in range(1, 11):
        folder, plan = f'{root}/de/ets-2026-{t:02}', load(f'de/nhom-{t:02}.json')

        def audio(name):
            name = f'E26-T{t:02}-{name}.mp3'
            if not os.path.exists(f'{folder}/{name}') and os.path.exists(f'{root}/audio/{name}'):
                os.link(f'{root}/audio/{name}', f'{folder}/{name}')
            return {'audio': name}

        def script(no):
            return {'script': scripts[f'{t}-{no}']} if f'{t}-{no}' in scripts else {}

        image = lambda no: {'image': plan['images'][str(no)][0]} if str(no) in plan['images'] else {}
        heard = lambda no, n: {'options': list('ABCD'[:n]), 'answer': keys[str(t)][no - 1], **audio(f'{no:02}'), **script(no)}
        triple = lambda no: {**audio(f'{no}-{no + 2}'), **image(no), **script(no), 'items': [question(t, n) for n in range(no, no + 3)]}
        read = [{'images': plan['images'][str(a)], 'items': [question(t, n) for n in range(a, b + 1)]} for a, b in plan['reading']]
        paper = {
            'slug': f'ets-2026-{t:02}', 'level': 'TOEIC-LR', 'title': f'ETS TOEIC 2026 · Đề {t}',
            'source': 'ETS TOEIC 2026, bản quét sách của chủ dự án, chỉ để tự ôn',
            'parts': {
                'L1': [{**image(no), 'items': [heard(no, 4)]} for no in range(1, 7)],
                'L2': [{'items': [heard(no, 3)]} for no in range(7, 32)],
                'L3': [triple(no) for no in range(32, 71, 3)],
                'L4': [triple(no) for no in range(71, 101, 3)],
                'R5': [{'items': [question(t, no)]} for no in range(101, 131)],
                'R6': read[:4], 'R7': read[4:],
            },
        }
        json.dump(paper, open(f'{folder}/de.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print(len(notes), 'chỗ cần soát')
    print('\n'.join(notes))


sys.stdout.reconfigure(encoding='utf-8')
main()
