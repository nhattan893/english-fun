# Tải hình Fluent Emoji 3D (Microsoft, giấy phép MIT) cho mọi emoji dùng trong web.
# Chạy: python3 tools/fetch-fluent.py <thư mục clone fluentui-emoji (chỉ cần metadata.json)>
# Kết quả: art/emoji/<mã>.webp và js/art-index.js (danh sách hình đã có)
import json, glob, os, re, sys, io, urllib.request, urllib.parse
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FE = sys.argv[1]
RAW = 'https://raw.githubusercontent.com/microsoft/fluentui-emoji/main/assets/'
norm = lambda s: s.replace('️', '')
key = lambda s: '-'.join('%x' % ord(c) for c in norm(s))
gmap = {}
for f in glob.glob(FE + '/assets/*/metadata.json'):
    d = json.load(open(f)); folder = os.path.basename(os.path.dirname(f))
    gmap[norm(d['glyph'])] = (folder, 'unicodeSkintones' in d)
src = ''
for pat in ('content/*.js', 'js/*.js'):
    for f in glob.glob(os.path.join(ROOT, pat)):
        if f.endswith('art-index.js'): continue
        src += open(f, encoding='utf-8').read()
src += open(os.path.join(ROOT, 'tools', 'extra-glyphs.txt'), encoding='utf-8').read()
# tách từng emoji (gồm chuỗi ZWJ và keycap)
EMO = re.compile(r'(?:[0-9#*]️?⃣)|(?:[\U0001F000-\U0001FAFF☀-➿⬀-⯿←-⇿⌀-⏿〰〽㊗㊙](?:️)?(?:[\U0001F3FB-\U0001F3FF])?(?:‍[\U0001F000-\U0001FAFF☀-➿⬀-⯿♀♂⚕⚖✈❤](?:️)?)*)')
found = sorted(set(norm(m) for m in EMO.findall(src)))
out = os.path.join(ROOT, 'art', 'emoji'); os.makedirs(out, exist_ok=True)
have, miss = [], []
for g in found:
    if g not in gmap: miss.append(g); continue
    folder, skin = gmap[g]
    k = key(g); dst = os.path.join(out, k + '.webp')
    if not os.path.exists(dst):
        sub = 'Default/3D/' if skin else '3D/'
        name = folder.lower().replace(' ', '_').replace('-', '_')
        name = re.sub(r'[^a-z0-9_]', '', name)
        url = RAW + urllib.parse.quote(folder + '/' + sub)
        cands = [url + name + ('_3d_default.png' if skin else '_3d.png')]
        data = None
        for u in cands:
            try: data = urllib.request.urlopen(u, timeout=30).read(); break
            except Exception as e: pass
        if data is None:
            # đoán tên file sai: thử liệt kê bằng git ls-tree
            import subprocess
            ls = subprocess.run(['git', '-C', FE, 'ls-tree', '--name-only', 'HEAD', 'assets/' + folder + '/' + sub], capture_output=True, text=True).stdout.split()
            pngs = [p for p in ls if p.endswith('.png')]
            if pngs:
                try: data = urllib.request.urlopen(RAW + urllib.parse.quote(pngs[0][len('assets/'):]), timeout=30).read()
                except Exception: pass
        if data is None: miss.append(g); continue
        im = Image.open(io.BytesIO(data)).convert('RGBA'); im.thumbnail((160, 160), Image.LANCZOS)
        im.save(dst, 'WEBP', quality=86, method=6)
    have.append(k)
with open(os.path.join(ROOT, 'js', 'art-index.js'), 'w', encoding='utf-8') as f:
    f.write('// Tự tạo bởi tools/fetch-fluent.py: danh sách emoji đã có hình Fluent 3D trong art/emoji/\n')
    f.write('export const EMOJI_ART = new Set(' + json.dumps(have) + ');\n')
print('có hình:', len(have), ' thiếu:', ' '.join(miss))
