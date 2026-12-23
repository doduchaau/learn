# Liệt kê mỗi trang có những câu nào: python -I muc-luc.py <thư mục tsv>
import sys,glob,re;sys.stdout.reconfigure(encoding='utf-8')
d=sys.argv[1];fs=sorted(glob.glob(d+'/*.tsv'),key=lambda f:int(re.findall(r'(\d+)\.tsv',f)[0]))
for f in fs:
    w=[r.split('\t') for r in open(f,encoding='utf-8').read().split('\n')[1:] if r]
    t=' '.join(x[5] for x in w); q=[int(m) for m in re.findall(r'(?<!\S)(\d{1,3})\.(?=\s|$)',t)]
    q=sorted(set(q)); print(re.findall(r'(\d+)\.tsv',f)[0],len(w),'Q',(q[0],q[-1],len(q)) if q else '-', re.findall(r'PART \d',t), 'opts',t.count('(A)'),t.count('(D)'))
