"""Dựng các file TSV đi kèm module Content từ nguồn mở.

    python scripts/xay_du_lieu.py <thư mục nguồn> [--tai]

--tai tải nguồn về trước (khoảng 180 MB). Chỉ cần chạy khi muốn lấy bản nguồn mới:
kết quả đã nằm sẵn ở Modules/Content/database/data, và `php artisan hoc:nhap-tu` chỉ đọc từ đó.
Chỉ dùng thư viện chuẩn của Python 3.10 trở lên.

Nguồn: complete-hsk-vocabulary (MIT), CVDICT và CC-CEDICT (CC BY-SA 4.0),
Wiktionary qua kaikki.org (CC BY-SA 4.0), Tatoeba (CC BY 2.0 FR), CEFR-J, Octanove (CC BY-SA 4.0).
"""
import bz2, csv, gzip, json, re, sys, unicodedata, urllib.request
from collections import Counter, defaultdict
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

GITHUB = 'https://raw.githubusercontent.com/'
TATOEBA = 'https://downloads.tatoeba.org/exports/per_language/'
SOURCES = {
    'hsk.json': GITHUB + 'drkameleon/complete-hsk-vocabulary/main/complete.json',
    'cvdict.u8': GITHUB + 'ph0ngp/CVDICT/main/CVDICT.u8',
    'cedict.txt.gz': 'https://www.mdbg.net/chinese/export/cedict/cedict_1_0_ts_utf-8_mdbg.txt.gz',
    'cefrj.csv': GITHUB + 'openlanguageprofiles/olp-en-cefrj/master/cefrj-vocabulary-profile-1.5.csv',
    'octanove.csv': GITHUB + 'openlanguageprofiles/olp-en-cefrj/master/octanove-vocabulary-profile-c1c2-1.0.csv',
    'vi.jsonl.gz': 'https://kaikki.org/dictionary/downloads/vi/vi-extract.jsonl.gz',
    'vien.jsonl': 'https://kaikki.org/dictionary/Vietnamese/kaikki.org-dictionary-Vietnamese.jsonl',
    **{f'{name}.tsv.bz2': f'{TATOEBA}{name[:3]}/{name}.tsv.bz2' for name in (
        'vie_sentences', 'eng_sentences', 'cmn_sentences', 'vie-eng_links', 'vie-cmn_links',
        'cmn-eng_links', 'cmn_transcriptions')},
}
DATA = Path(__file__).resolve().parent.parent / 'Modules/Content/database/data'
HSK = [f'HSK{n}' for n in range(1, 7)]
CEFR = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2']
HAN = re.compile(r'[\u3400-\u9fff\U00020000-\U0003ffff]')


def nfc(text):
    return unicodedata.normalize('NFC', text)


def rows(name):
    """File TSV của module, dòng đầu là tên cột."""
    with open(DATA / name, encoding='utf8', newline='') as handle:
        head, *lines = handle.read().splitlines()
    return [dict(zip(head.split('\t'), line.split('\t'))) for line in lines if line]


def write(name, columns, items):
    with open(DATA / name, 'w', encoding='utf8', newline='\n') as handle:
        handle.write('\t'.join(columns) + '\n')
        for item in items:
            handle.write('\t'.join(re.sub(r'\s+', ' ', str(cell)) for cell in item) + '\n')
    print(f'{name}: {len(items)} dòng')


# --- Nghĩa tiếng Việt --------------------------------------------------------

def dictionary(path):
    """Từ điển dạng CEDICT: khoá "phồn giản [pinyin]" => các mục, mỗi mục là danh sách nét nghĩa."""
    entries = defaultdict(list)
    with (gzip.open if path.suffix == '.gz' else open)(path, 'rt', encoding='utf8') as handle:
        for line in handle:
            match = re.match(r'(\S+ \S+ \[[^\]]+\]) /(.+)/\s*$', line)
            if match:
                entries[match[1]].append(match[2].split('/'))
    return entries


def pieces(gloss):
    """Cắt một dòng giải nghĩa thành các cụm ngắn: "Từ bỏ; bỏ rơi, ruồng bỏ." => ba cụm."""
    gloss = re.sub(r'\([^()]*\)|\[[^\]]*\]', '', re.sub(r'\([^()]*\)', '', nfc(gloss)))
    found = []
    for part in re.split(r'[;,/.:]', gloss):
        part = re.sub(r'\s+', ' ', part).strip(' .-…"“”').lower()
        if (1 < len(part) <= 32 and len(part.split()) <= 6 and not HAN.search(part)
                and not re.search(r'^(xem|như|trạng từ$|đồng nghĩa) |[()\[\]{}+=]', part)):
            found.append(part)
    return found


LEADING = re.compile(r'^(sự|tính|việc|cái|chiếc|con|người|một cách|một|cách|những|các|có tính|bị|được|làm|làm cho) ')


def core(phrase):
    return LEADING.sub('', phrase) or phrase


def english_key(gloss):
    gloss = re.sub(r'\s+', ' ', re.sub(r'\([^)]*\)', '', gloss.strip().lower())).strip(' .!')
    return re.sub(r'^(to be |to |a |an |the )', '', gloss), gloss.startswith('to ')


class Meanings:
    """Chọn nghĩa Anh–Việt bằng ba nguồn độc lập; cụm được nhiều nguồn xác nhận thì đứng trước.

    1. Wiktionary tiếng Việt, mục từ tiếng Anh.
    2. Cặp CC-CEDICT / CVDICT: cùng một mục, bản Anh và bản Việt đặt cạnh nhau.
    3. Wiktionary tiếng Anh, mục từ tiếng Việt, tra ngược.
    """
    POS = {'noun': 'noun', 'name': 'noun', 'verb': 'verb', 'adj': 'adjective', 'adv': 'adverb',
           'prep': 'preposition', 'conj': 'conjunction', 'pron': 'pronoun', 'intj': 'interjection',
           'det': 'determiner', 'num': 'number'}

    def __init__(self, source):
        self.pairs = defaultdict(lambda: defaultdict(float))
        self.entries = defaultdict(list)
        self.reverse = defaultdict(set)
        self._read_pairs(source)
        self._read_reverse(source)
        self._read_entries(source)

    def _read_pairs(self, source):
        vietnamese = dictionary(source / 'cvdict.u8')
        for key, english in dictionary(source / 'cedict.txt.gz').items():
            if len(english) != len(vietnamese.get(key, [])):
                continue
            for left, right in zip(english, vietnamese[key]):
                if len(left) != len(right):
                    continue
                for en, vi in zip(left, right):
                    if re.search(r'^(CL:|surname|variant|old variant|see |used in)', en) or HAN.search(en):
                        continue
                    ens, vis = [english_key(e) for e in en.split(';')], pieces(vi)
                    for i, e in enumerate(ens):
                        for j, v in enumerate(vis[:4]):
                            self.pairs[e][v] += 1 if len(ens) == len(vis) and i == j else .5 / len(vis)

    def _read_reverse(self, source):
        skip = {'obsolete', 'archaic', 'dated', 'rare', 'slang', 'vulgar', 'dialectal'}
        with open(source / 'vien.jsonl', encoding='utf8') as handle:
            for line in handle:
                entry = json.loads(line)
                if entry.get('pos') in ('character', 'romanization', 'syllable'):
                    continue
                for sense in entry['senses']:
                    if skip & set(sense.get('tags', [])):
                        continue
                    for gloss in sense.get('glosses', [])[-1:]:
                        for one in re.split('[;,]', gloss):
                            word, verb = english_key(one)
                            self.reverse[word, verb or entry['pos'] == 'verb'].add(nfc(entry['word']).lower())

    def _read_entries(self, source):
        with gzip.open(source / 'vi.jsonl.gz', 'rt', encoding='utf8') as handle:
            for line in handle:
                if '"lang_code": "en"' not in line:
                    continue
                entry = json.loads(line)
                pos = self.POS.get(entry.get('pos'))
                for sense in entry['senses'] if pos else []:
                    for gloss in sense.get('glosses', [])[-1:]:
                        if not re.match(r'(quá khứ|dạng|số nhiều|phân từ)', gloss.lower()):
                            self.entries[entry['word'].lower()].append((pos, pieces(gloss)))

    def find(self, word, poses):
        """Trả về (nghĩa, số nguồn xác nhận nghĩa đứng đầu)."""
        score, shown, evidence = Counter(), {}, defaultdict(set)

        def add(phrase, value, origin):
            key = core(phrase)
            score[key] += value
            evidence[key].add(origin)
            if key not in shown or value > shown[key][0]:
                shown[key] = (value, phrase)

        seen = Counter()
        for pos, phrases in self.entries.get(word, []):
            if pos not in poses:
                continue
            order, seen[pos] = seen[pos], seen[pos] + 1
            for i, phrase in enumerate(phrases[:5]):
                add(phrase, (1.2, .8, .45, .45)[order] * (1 if i < 3 else .6) * (1 if pos == poses[0] else .7)
                    if order < 4 else .2 * (1 if i < 3 else .6) * (1 if pos == poses[0] else .7), 'wikt')
        for verb in (True, False):
            if verb not in {pos == 'verb' for pos in poses}:
                continue
            weight = 1 if verb == (poses[0] == 'verb') else .6
            votes = self.pairs.get((word, verb), {})
            total = sum(votes.values())
            for phrase, count in votes.items():
                add(phrase, weight * (min(count, 3) * .5 + 1.5 * count / (total + 1)), 'pair')
            for phrase in sorted(self.reverse.get((word, verb), ())):
                add(phrase, weight * 1.3, 'reverse')
        if not score:
            return None, 0

        for key in score:
            score[key] *= (1, 1.8, 2.6)[len(evidence[key]) - 1]
        ranked = sorted(score, key=lambda key: (-score[key], key))
        chosen = []
        for key in ranked:
            if chosen and score[key] < score[ranked[0]] * .4:
                break
            if not any(key in other or other in key for other in chosen):
                chosen.append(key)
            if len(chosen) == 3:
                break
        return ', '.join(shown[key][1] for key in chosen), len(evidence[chosen[0]])


def english_words(source):
    """từ => [cấp thấp nhất, các từ loại]; cùng cách gộp với CefrList bên PHP."""
    words = {}
    for name in ('cefrj.csv', 'octanove.csv'):
        with open(source / name, encoding='utf-8-sig', newline='') as handle:
            for row in csv.DictReader(handle):
                word = row['headword'].split('/')[0].strip()
                if row['CEFR'] not in CEFR or not word or word[0] == "'":
                    continue
                item = words.setdefault(word.lower(), [row['CEFR'], []])
                item[0] = min(item[0], row['CEFR'])
                if row['pos'] not in item[1]:
                    item[1].append(row['pos'])
    return words


def english_meanings(source, words):
    meanings, checked = Meanings(source), {r['term']: r['meaning_vi'] for r in rows('nghia-en-soat.tsv')}
    result, missing = [], []
    for word, (level, poses) in sorted(words.items()):
        if level in ('A1', 'A2'):
            continue
        if word in checked:
            result.append((word, checked[word], 'soạn tay'))
            continue
        meaning, evidence = meanings.find(word, poses)
        if meaning:
            result.append((word, meaning, f'{evidence} nguồn'))
        else:
            missing.append(word)
    write('cefrj-b1-c2-nghia.tsv', ['term', 'meaning_vi', 'doi_chieu'], result)
    print('  chưa có nghĩa:', len(missing), ', '.join(missing))


# --- HSK ---------------------------------------------------------------------

HSK_POS = {'n': 'danh từ', 'v': 'động từ', 'a': 'tính từ', 'd': 'phó từ', 'p': 'giới từ', 'c': 'liên từ',
           'r': 'đại từ', 'm': 'số từ', 'q': 'lượng từ', 't': 'danh từ thời gian', 'f': 'phương vị từ',
           's': 'danh từ nơi chốn', 'u': 'trợ từ', 'y': 'trợ từ ngữ khí', 'e': 'thán từ', 'o': 'từ tượng thanh',
           'i': 'thành ngữ', 'l': 'cụm từ', 'b': 'tính từ khu biệt', 'z': 'từ trạng thái', 'j': 'từ viết tắt'}


PROPER = {'亚洲', '欧洲', '中华', '中华民族', '联合国', '国庆', '元旦'}


def join_pinyin(spaced):
    """"nǚ ér" => "nǚ'ér": viết liền như từ điển, chen dấu phẩy trên khi âm sau mở đầu bằng a, o, e."""
    syllables = spaced.split()
    if syllables[-1] == 'r':
        return join_pinyin(' '.join(syllables[:-1])) + 'r'
    out = syllables[0]
    for syllable in syllables[1:]:
        plain = unicodedata.normalize('NFD', syllable)[0]
        out += ("'" if plain in 'aoe' else '') + syllable
    return nfc(out)


# Nét nghĩa cổ, lóng, chuyên ngành: chỉ gây nhiễu cho người mới học từ đó.
RARE_SENSE = re.compile(r'\((tiếng lóng|lóng|văn cổ|cổ|cũ|văn học|phương ngữ|sinh lý|toán|toán học|ngành in|ngôn ngữ học|vật lý|hóa học'
                        r'|trò chơi[^)]*|Đài Loan[^)]*|tiếng địa phương|khẩu ngữ, thô tục)\)|mại dâm', re.I)


def chinese_meaning(senses):
    chosen, spare = [], []
    for sense in senses:
        # "(LT:個|个[ge4])" và ghi chú có chữ Hán không giúp hiểu nghĩa.
        sense = re.sub(r'\s*\([^()]*(?:LT:|[\u3400-\u9fff])[^()]*\)', '', nfc(sense)).strip()
        if re.match(r'(LT:|họ |biến thể|dạng cũ|xem |dùng trong|còn được|viết tắt của|cũng )', sense, re.I) or HAN.search(sense):
            continue
        for part in re.split(r';(?![^()]*\))', sense):
            rare = RARE_SENSE.search(part)
            # Ghi chú dài làm nghĩa lê thê; ghi chú ngắn ("đỗ (xe)") thì giữ.
            part = re.sub(r'\s*\((?:[^()]{19,}|[^()]*(?:v\.v|\.\.\.)[^()]*|thông tục|khẩu ngữ|tiền tố|dạng kết hợp|hình thức kết hợp)\)', '', part)
            part = re.sub(r'\s+', ' ', part).strip(' ,')
            plain = re.sub(r'\s*\([^()]*\)', '', part).lower().strip()
            if plain and len(part) <= 45 and all(plain != re.sub(r'\s*\([^()]*\)', '', c).lower().strip() for c in chosen + spare):
                (spare if rare else chosen).append(part)
    return chosen or spare


def hsk_lists(source):
    entries = defaultdict(list)
    for key, items in dictionary(source / 'cvdict.u8').items():
        simplified = key.split(' ')[1]
        pinyin = re.search(r'\[(.+)\]', key)[1].lower().replace('u:', 'v')
        for senses in items:
            entries[simplified, pinyin].append((key[key.index('[') + 1].isupper(), senses))

    basic = {r['term'] for r in rows('hsk-1-2.tsv')}
    # Cột reading chỉ điền cho chữ nhiều cách đọc, để cách đọc khớp với nghĩa đã chọn.
    checked = {r['term']: r for r in rows('nghia-zh-soat.tsv')}
    words, classifiers, frequency = [], [], []
    for word in json.loads((source / 'hsk.json').read_text(encoding='utf8')):
        term = word['simplified']
        level = min((int(x[-1]) for x in word['level'] if x.startswith('newest-')), default=9)
        if term not in basic and not 1 <= level <= 6:
            continue
        frequency.append((word['frequency'], term))
        measure = [c for form in word['forms'] for c in form['classifiers']]
        # "個|个[ge4]": lấy chữ giản thể.
        measure = list(dict.fromkeys(re.sub(r'\[.*', '', c).split('|')[-1] for c in measure))
        if measure:
            classifiers.append((term, ' '.join(measure)))
        if term in basic:
            continue

        best = None
        for form in word['forms']:
            numeric = form['transcriptions']['numeric'].lower().replace('ü', 'v').replace('u:', 'v')
            found = entries.get((term, numeric), [])
            if numeric.endswith(' r5'):
                # 聊天儿 chỉ được ghi là "biến thể của 聊天": lấy nghĩa ở mục gốc.
                found = found + entries.get((term[:-1], numeric[:-3]), [])
            for proper, senses in found:
                meaning = chinese_meaning(senses)
                rank = (bool(meaning), not proper, len(meaning))
                if best is None or rank > best[0]:
                    best = (rank, form['transcriptions']['pinyin'], meaning)
        if term in checked:
            best = (None, best[1] if best else word['forms'][0]['transcriptions']['pinyin'], [checked[term]['meaning_vi']])
        if best is None or not best[2]:
            print('  không có nghĩa:', term)
            continue
        pos = dict.fromkeys(HSK_POS[p[0].lower()] for p in word['pos'] if p[0].lower() in HSK_POS)
        reading = checked.get(term, {}).get('reading') or join_pinyin(best[1])
        if term not in PROPER:
            # Nguồn viết hoa theo mục họ người: 张 "Zhāng".
            reading = nfc(unicodedata.normalize('NFD', reading)[0].lower() + unicodedata.normalize('NFD', reading)[1:])
        words.append((f'HSK{max(level, 3)}', term, reading, ', '.join(pos),
                      ', '.join(best[2][:3])))
    words.sort()
    write('hsk-3-6.tsv', ['level', 'term', 'reading', 'pos', 'meaning_vi'], words)
    write('luong-tu.tsv', ['term', 'classifiers'], sorted(classifiers))
    write('tan-suat-zh.tsv', ['term', 'rank'], [(t, i + 1) for i, (_, t) in enumerate(sorted(frequency))])
    every = [tuple(r.values()) for r in rows('hsk-1-2.tsv')] + words
    return {term: {'level': level, 'reading': reading, 'pos': pos, 'meaning': meaning}
            for level, term, reading, pos, meaning in every}


# --- Câu ví dụ Tatoeba -------------------------------------------------------

PER_WORD = 3
PER_WORD_UNMATCHED = 1
# Câu thô tục, bạo lực, tình dục: không hợp để học.
UNFIT = re.compile(r"\b(sex\w*|rap(e|ed|ist)|kill\w*|murder\w*|suicide|fuck\w*|shit\w*|bitch\w*|damn|ass|whore|naked|porn\w*|"
                   r"corpse|penis|breasts?|nazis?|hitler|drugs?|bastard|condoms?|virgin|prostitut\w*)\b|"
                   r"(?<!\w)(địt|đụ|đéo|lồn|cặc|vãi|chết tiệt|mẹ kiếp|khốn nạn|giết|hiếp|tự tử|tự sát|tình dục|làm tình|đồ chó|con đĩ|khỏa thân|khoả thân|tao|mày|chúng mày|thằng|gái điếm)(?!\w)|"
                   r"[杀操屄屌]|自杀|强奸|做爱|妓|性交|他妈|婊", re.I)


def tatoeba(source, name):
    with bz2.open(source / f'{name}.tsv.bz2', 'rt', encoding='utf8') as handle:
        for line in handle:
            yield line.rstrip('\n').split('\t')


def good_translation(text):
    return (6 <= len(text) <= 90 and text[0].isupper() and text[-1] in '.?!'
            and not UNFIT.search(text) and re.search(r'[à-ỹđ]', text, re.I) is not None)


VAGUE = set('sự tính việc cái chiếc con người một các những được bị làm cho có không ra vào lên của và với hoặc ở'.split())


def shows_meaning(meaning, translation):
    """Câu dịch có dùng đúng nét nghĩa đang dạy không: "in case" không minh hoạ được "trường hợp"."""
    plain = ' ' + ' '.join(re.findall(r'[^\W\d_]+', translation.lower())) + ' '
    for phrase in re.split(r'[,;/]', re.sub(r'\([^)]*\)', '', meaning.lower())):
        tokens = [t for t in phrase.split() if t not in VAGUE]
        if tokens and (f' {" ".join(tokens)} ' in plain or f' {core(phrase.strip())} ' in plain):
            return True
    return False


def pick(candidates, words, order):
    """Mỗi từ tối đa ba câu, mỗi câu chỉ minh hoạ một từ. Từ ít câu được chọn trước.

    Câu mà bản dịch không chứa nghĩa đang dạy (thường vì dùng từ đồng nghĩa) chỉ lấy khi từ đó
    chưa có câu nào; riêng câu dịch bắc cầu qua tiếng Anh thì bỏ hẳn cho khỏi lệch nghĩa.
    """
    by_word = defaultdict(list)
    for sentence in candidates:
        for word in sentence['targets']:
            matched = shows_meaning(words[word]['meaning'], sentence['vi'])
            if matched or not sentence['pivot']:
                by_word[word].append((not matched, sentence))
    used, chosen = set(), []
    for word in sorted(by_word, key=lambda w: (len(by_word[w]), w)):
        # Câu có dịch thẳng trước, rồi câu dài vừa phải.
        options = sorted(by_word[word], key=lambda o: (o[0], o[1]['pivot'], abs(o[1]['size'] - 7), o[1]['ref']))
        taken = 0
        for unmatched, sentence in options:
            if taken == (PER_WORD_UNMATCHED if unmatched else PER_WORD) or unmatched and taken:
                break
            if sentence['ref'] not in used:
                used.add(sentence['ref'])
                chosen.append((word, sentence))
                taken += 1
    chosen.sort(key=lambda pair: (order.index(words[pair[0]]['level']), pair[0], pair[1]['ref']))
    return chosen


IRREGULAR = dict(pair.split(':') for pair in (
    'was:be were:be been:be is:be are:be am:be being:be did:do does:do done:do had:have has:have went:go gone:go '
    'said:say got:get gotten:get made:make knew:know known:know thought:think took:take taken:take saw:see seen:see '
    'came:come gave:give given:give found:find told:tell felt:feel left:leave kept:keep began:begin begun:begin '
    'wrote:write written:write brought:bring bought:buy stood:stand heard:hear met:meet ran:run paid:pay sat:sit '
    'spoke:speak spoken:speak lost:lose fell:fall fallen:fall sent:send built:build understood:understand '
    'broke:break broken:break spent:spend grew:grow grown:grow drove:drive driven:drive ate:eat eaten:eat '
    'drank:drink slept:sleep won:win taught:teach caught:catch chose:choose chosen:choose forgot:forget '
    'forgotten:forget sold:sell swam:swim sang:sing sung:sing wore:wear worn:wear stole:steal stolen:steal '
    'threw:throw thrown:throw flew:fly flown:fly drew:draw drawn:draw hid:hide hidden:hide held:hold led:lead '
    'men:man women:woman children:child people:person feet:foot teeth:tooth mice:mouse better:good best:good '
    'worse:bad worst:bad lives:life wives:wife knives:knife leaves:leaf an:a us:we them:they him:he her:she '
    "me:i its:it our:we their:they his:he my:i your:you mine:i yours:you hers:she ours:we theirs:they "
    "won't:will can't:can couldn't:could shan't:shall").split())


def lemma(token, words):
    """Dạng gốc có trong danh sách từ, hoặc None."""
    token = token.lower()
    if token in words:
        return token
    if token in IRREGULAR and IRREGULAR[token] in words:
        return IRREGULAR[token]
    base = re.sub(r"(n't|'s|'re|'m|'ll|'ve|'d|')$", '', token)
    if base != token:
        return lemma(base, words) if base else None
    for ending, repairs in (('ies', ['y']), ('ied', ['y']), ('es', ['', 'e']), ('s', ['']), ('ed', ['', 'e']),
                            ('ing', ['', 'e']), ('er', ['', 'e']), ('est', ['', 'e']), ('ly', [''])):
        if token.endswith(ending) and len(token) > len(ending) + 1:
            stem = token[:-len(ending)]
            options = [stem + r for r in repairs] + ([stem[:-1]] if stem[-1] == stem[-2:-1] else [])
            for option in options:
                if option in words:
                    return option
    return None


# Những từ này khoét ra thì nhiều đáp án cùng đúng, nên không làm từ đích.
FUNCTION_POS = {'determiner', 'pronoun', 'preposition', 'conjunction', 'modal auxiliary', 'be-verb', 'do-verb',
                'have-verb', 'infinitive-to', 'interjection'}


def english_sentences(source, words, vietnamese, by_english):
    meanings = {r['term'].lower(): r['meaning_vi']
                for name in ('cefrj-a1-a2-nghia.tsv', 'cefrj-b1-c2-nghia.tsv') for r in rows(name)}
    counts, candidates, seen = Counter(), [], set()
    for ref, _, text in tatoeba(source, 'eng_sentences'):
        text = nfc(text).replace('’', "'")
        tokens = re.findall(r"[A-Za-z][A-Za-z'-]*", text)
        counts.update(token.lower() for token in tokens)
        if (ref not in by_english or not 4 <= len(tokens) <= 14 or text.lower() in seen or UNFIT.search(text)
                or not re.fullmatch(r"[A-Z][A-Za-z' ,-]*[.?!]", text)):
            continue
        levels, targets = [], []
        for i, token in enumerate(tokens):
            base = lemma(token, words)
            if base is None:
                if i > 0 and token[0].isupper() or token == 'Tom':
                    continue
                levels = None
                break
            levels.append(words[base][0])
            if token.lower() == base and len(base) > 2 and not FUNCTION_POS & set(words[base][1]):
                targets.append(base)
        if not levels:
            continue
        level = max(levels)
        # Từ đích là từ khó nhất câu, và chỉ xuất hiện một lần.
        targets = [t for t in targets if words[t][0] == level and [x.lower() for x in tokens].count(t) == 1]
        translation = next((v for v in by_english[ref] if good_translation(vietnamese[v])), None)
        if targets and translation:
            seen.add(text.lower())
            candidates.append({'ref': f'eng:{ref},vie:{translation}', 'text': text, 'size': len(tokens),
                               'targets': targets, 'pivot': False, 'vi': vietnamese[translation]})

    chosen = pick(candidates, {w: {'level': v[0], 'meaning': meanings.get(w, '')} for w, v in words.items()}, CEFR)
    write('cau-tatoeba-en.tsv', ['level', 'text', 'translation_vi', 'ref'],
          [(words[w][0], english_chunks(s['text'], w), s['vi'], s['ref']) for w, s in chosen])
    ranked = sorted((w for w in words if counts[w]), key=lambda w: (-counts[w], w))
    write('tan-suat-en.tsv', ['term', 'rank'], [(w, i + 1) for i, w in enumerate(ranked)])


def english_chunks(text, target):
    """Câu dài thì gộp đôi các từ quanh từ đích, để bài sắp xếp có nhiều nhất chừng tám mảnh."""
    parts = text.split(' ')
    at = next(i for i, part in enumerate(parts) if part.lower().strip(',.?!') == target)
    size = 1 if len(parts) <= 7 else 2
    group = lambda items: [' '.join(items[i:i + size]) for i in range(0, len(items), size)]
    marked = re.sub(r"^([A-Za-z'-]+)", r'[\1]', parts[at])
    return '|'.join(group(parts[:at]) + [marked] + group(parts[at + 1:]))


TONES = {'1': '\u0304', '2': '\u0301', '3': '\u030c', '4': '\u0300'}


def mark_tones(numeric):
    """"shui4jiao4" => "shuìjiào"."""
    def one(match):
        letters, tone = match[1].replace('u:', 'ü').replace('v', 'ü'), match[2]
        if tone in TONES:
            low = letters.lower()
            at = next((low.index(v) for v in ('a', 'e', 'ou') if v in low),
                      max((i for i, c in enumerate(low) if c in 'iouü'), default=0))
            letters = letters[:at + 1] + TONES[tone] + letters[at + 1:]
        return letters
    return re.sub(r'\s+([,.?!;:])', r'\1', nfc(re.sub(r'([A-Za-zü:]+)([1-5])', one, numeric)))


def segment(text, words):
    """Tách từ theo từ dài nhất, xuôi và ngược, lấy cách ra ít từ hơn."""
    def run(value, longest_at_end):
        out = []
        while value:
            for size in range(min(5, len(value)), 0, -1):
                piece = value[-size:] if longest_at_end else value[:size]
                if size == 1 or piece in words:
                    break
            out.append(piece)
            value = value[:-size] if longest_at_end else value[size:]
        return out[::-1] if longest_at_end else out
    forward, backward = run(text, False), run(text, True)
    return forward if len(forward) < len(backward) else backward


def plain_pinyin(text):
    return re.sub(r'[^a-zü]', '', re.sub('[\u0300\u0301\u0304\u030c]', '', unicodedata.normalize('NFD', text.lower()))
                  .replace('u\u0308', 'ü'))


def is_whole_word(reading, sentence):
    """Từ đích phải đứng riêng trong pinyin: "guānshàng mén" cho thấy 关上门 không chứa từ 上门."""
    words, wanted = [plain_pinyin(w) for w in sentence.split()], plain_pinyin(reading)
    return any(''.join(words[i:j]) == wanted for i in range(len(words)) for j in range(i + 1, min(i + 5, len(words)) + 1))


def chinese_sentences(source, words, vietnamese, by_english):
    direct, through = defaultdict(list), defaultdict(list)
    for vi, zh in tatoeba(source, 'vie-cmn_links'):
        direct[zh].append(vi)
    for zh, en in tatoeba(source, 'cmn-eng_links'):
        through[zh].extend((vi, en) for vi in by_english.get(en, []))
    simplified, pinyin = {}, {}
    for ref, _, script, _, text in tatoeba(source, 'cmn_transcriptions'):
        if script == 'Hans':
            simplified[ref] = text
        elif script == 'Latn':
            pinyin[ref] = text

    names = ('汤姆', '玛丽', '约翰', '杰克', '日本', '日语', '东京', '波士顿', '法国', '法语', '英国', '美国', '北京', '上海')
    known = set(words) | set(names)
    candidates, seen = [], set()
    for ref, _, original in tatoeba(source, 'cmn_sentences'):
        text = nfc(simplified.get(ref, original)).replace('?', '？').replace('!', '！').replace(',', '，')
        if (ref not in direct and ref not in through) or ref not in pinyin or text in seen or UNFIT.search(text):
            continue
        if not re.fullmatch(r'[\u4e00-\u9fff，]{4,20}[。？！]', text):
            continue
        tokens = [t for part in re.split('，', text[:-1]) for t in segment(part, known)]
        if not 3 <= len(tokens) <= 14 or any(t not in known for t in tokens):
            continue
        ranked = [words[t]['level'] for t in tokens if t in words]
        if not ranked:
            continue
        hardest = max(ranked)
        reading = mark_tones(pinyin[ref])
        targets = [t for t in tokens if t in words and words[t]['level'] == hardest and tokens.count(t) == 1 and text.count(t) == 1
                   and not re.search('trợ từ|đại từ|giới từ|liên từ|lượng từ', words[t]['pos'].split(', ')[0])
                   and is_whole_word(words[t]['reading'], reading)]
        links = [(v, '') for v in direct.get(ref, [])] + through.get(ref, [])
        found = next(((v, en) for v, en in links if v in vietnamese and good_translation(vietnamese[v])), None)
        if targets and found:
            seen.add(text)
            candidates.append({
                'ref': f'cmn:{ref},' + (f'eng:{found[1]},' if found[1] else '') + f'vie:{found[0]}',
                'text': text, 'size': len(tokens), 'tokens': tokens, 'targets': targets, 'pivot': bool(found[1]),
                'vi': vietnamese[found[0]], 'reading': reading,
            })
    chosen = pick(candidates, words, HSK)
    write('cau-tatoeba-zh.tsv', ['level', 'text', 'reading', 'translation_vi', 'ref'],
          [(words[w]['level'], chinese_chunks(s, w), s['reading'], s['vi'], s['ref']) for w, s in chosen])


def chinese_chunks(sentence, target):
    """Trả lại dấu câu vào sau từ đứng trước nó, rồi gộp bớt nếu quá tám mảnh."""
    parts, rest = [], sentence['text']
    for token in sentence['tokens']:
        rest = rest[len(token):]
        shown = f'[{token}]' if token == target else token
        while rest and not '\u4e00' <= rest[0] <= '\u9fff':
            shown, rest = shown + rest[0], rest[1:]
        parts.append(shown)
    while len(parts) > 8:
        pairs = [i for i in range(len(parts) - 1) if '[' not in parts[i] + parts[i + 1]]
        at = min(pairs, key=lambda i: len(parts[i] + parts[i + 1]))
        parts[at:at + 2] = [parts[at] + parts[at + 1]]
    return '|'.join(parts)


def download(source):
    source.mkdir(parents=True, exist_ok=True)

    def fetch(item):
        name, url = item
        request = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0 (language-data-builder)'})
        with urllib.request.urlopen(request, timeout=300) as response:
            (source / name).write_bytes(response.read())
        print('đã tải', name)

    with ThreadPoolExecutor(4) as pool:
        list(pool.map(fetch, SOURCES.items()))


def main():
    sys.stdout.reconfigure(encoding='utf8')
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    source = Path(sys.argv[1])
    if '--tai' in sys.argv:
        download(source)

    words = english_words(source)
    english_meanings(source, words)
    chinese = hsk_lists(source)
    vietnamese = {ref: nfc(text) for ref, _, text in tatoeba(source, 'vie_sentences')}
    by_english = defaultdict(list)
    for vi, en in tatoeba(source, 'vie-eng_links'):
        if vi in vietnamese:
            by_english[en].append(vi)
    english_sentences(source, words, vietnamese, by_english)
    chinese_sentences(source, chinese, vietnamese, by_english)


if __name__ == '__main__':
    main()
