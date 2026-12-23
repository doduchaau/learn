# In chữ OCR của vài trang kèm toạ độ x,y: python -I xem-trang.py <thư mục tsv> 8,142
import sys;sys.stdout.reconfigure(encoding='utf-8')
d=sys.argv[1]
for n in sys.argv[2].split(','):
    L=open(f'{d}/{n}.tsv',encoding='utf-8').read().split('\n');print('###',n,L[0]);c=None
    for r in L[1:]:
        if not r: continue
        i,x,y,w,h,t=r.split('\t')
        if i!=c: print(f'\n{x},{y}| ',end='');c=i
        print(t,end=' ')
    print()
