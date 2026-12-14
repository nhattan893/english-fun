# Tạo sẵn file giọng đọc (mp3) cho web bằng Kokoro-82M: chạy trên máy, miễn phí, không cần mạng khi đọc.
#
# Cài một lần:
#   pip install kokoro-onnx soundfile numpy   (và có ffmpeg)
#   tải kokoro-v1.0.onnx và voices-v1.0.bin từ
#   https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0  vào thư mục MODEL_DIR
# Chạy (ở thư mục gốc repo):
#   node tools/voices/collect.mjs 3-11 > /tmp/jobs.json
#   MODEL_DIR=/tmp/tts python3 tools/voices/make-voices.py /tmp/jobs.json 3-11
# Kết quả: audio/voice/<vai>/<mã>.mp3 và audio/voice/3-11.json (bảng câu -> file) mà js/speech.js đọc.
# Câu đã có file thì bỏ qua (xoá file để tạo lại). Tiếng cười "Ha ha" không đưa cho máy đọc:
# bỏ hẳn, chỉ đọc phần lời; nếu có thu âm thật audio/voice/laugh/<vai>.wav thì chèn file đó.
import hashlib, json, os, re, subprocess, sys, tempfile
import numpy as np, soundfile as sf
from kokoro_onnx import Kokoro

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, 'audio', 'voice')
SR = 24000
VOICES = {k: v for k, v in json.load(open(os.path.join(ROOT, 'tools', 'voices', 'voices.json'))).items() if not k.startswith('_')}
md = os.environ.get('MODEL_DIR', '/tmp/tts')
K = Kokoro(os.path.join(md, 'kokoro-v1.0.onnx'), os.path.join(md, 'voices-v1.0.bin'))
LAUGH = re.compile(r"\b(ha|he|hee|hi)(?:[\s,-]+\1)+\b[!.]?\s*", re.I)

# Ngắt nghỉ theo dấu câu (14/12/2026): Kokoro đọc cả đoạn nhiều câu gần như liền một hơi
# ("Hello! My name is Nam. Nice to meet you!" chỉ nghỉ ~0,08 giây). Nên tách câu ra đọc riêng
# rồi chèn khoảng lặng: hết câu (. ! ?) nghỉ PAUSE_END, dấu phẩy/chấm phẩy/hai chấm nghỉ PAUSE_COMMA.
PAUSE_END, PAUSE_COMMA, PAUSE_TAIL = 0.42, 0.2, 0.08
ABBR = re.compile(r"\b(Mr|Mrs|Ms|Dr|St|Mt)\.", re.I)
SPLIT = re.compile(r"([.!?…]+[\"')\]]*|[,;:])\s+(?=\S)")

def segments(text):
    """Tách lời thành [(đoạn, khoảng nghỉ sau đoạn)] theo dấu câu."""
    t = ABBR.sub(lambda m: m.group(1) + '\u2024', text)   # Mr. -> Mr․ (không coi là hết câu)
    out, pos = [], 0
    for m in SPLIT.finditer(t):
        chunk = t[pos:m.end()].strip()
        if re.search(r'[a-z0-9]', chunk, re.I):
            out.append([chunk, PAUSE_COMMA if m.group(1) in ',;:' else PAUSE_END])
        elif out: out[-1][0] += ' ' + chunk
        pos = m.end()
    rest = t[pos:].strip()
    if rest:
        if re.search(r'[a-z0-9]', rest, re.I) or not out: out.append([rest, PAUSE_TAIL])
        else: out[-1][0] += ' ' + rest
    if out: out[-1][1] = PAUSE_TAIL
    return [(c.replace('\u2024', '.'), p) for c, p in out]

def is_split(text):
    return len(segments(LAUGH.sub('', text).strip() or text)) > 1

def tts(role, text, speed=None):
    v = VOICES[role]
    a, _ = K.create(text, voice=v['voice'], speed=speed or v['speed'], lang='en-us')
    return trim(a)

def trim(a, th=0.01):
    idx = np.where(np.abs(a) > th)[0]
    return a[max(0, idx[0] - 240):idx[-1] + 1200] if len(idx) else a

def resample(a, f):   # f > 1: cao hơn và nhanh hơn (như tua băng)
    n = int(len(a) / f)
    return np.interp(np.linspace(0, len(a) - 1, n), np.arange(len(a)), a).astype(np.float32)

def giggle(role):
    """Tiếng cười khúc khích: 4 tiếng "ha" ngắn, cao rồi thấp dần, nhỏ dần, nhiều hơi."""
    base = tts(role, 'Hah!', speed=1.25)
    rng = np.random.default_rng(7)
    out = []
    for i, (f, amp) in enumerate([(1.16, 1.0), (1.09, 0.85), (1.03, 0.7), (0.97, 0.5)]):
        s = resample(base, f)
        s = s[: int(len(s) * 0.75)]
        env = np.abs(s); k = 240; env = np.convolve(env, np.ones(k) / k, 'same')
        noise = rng.standard_normal(len(s)).astype(np.float32)
        noise = noise - np.convolve(noise, np.ones(6) / 6, 'same')        # bỏ âm trầm: tiếng hơi
        s = (s + 0.6 * noise * env) * amp
        fade = int(0.03 * SR); s[-fade:] *= np.linspace(1, 0, fade)
        out += [s, np.zeros(int(0.045 * SR), np.float32)]
    return np.concatenate(out + [np.zeros(int(0.12 * SR), np.float32)])

def laugh_clip(role):
    real = os.path.join(OUT, 'laugh', role + '.wav')
    if os.path.exists(real):
        a, sr = sf.read(real, dtype='float32')
        if a.ndim > 1: a = a.mean(1)
        return resample(a, sr / SR) if sr != SR else a, True
    return giggle(role), False

def render(role, text):
    parts, pos = [], 0
    for m in LAUGH.finditer(text):
        if text[pos:m.start()].strip(): parts.append(('say', text[pos:m.start()].strip()))
        parts.append(('laugh', None)); pos = m.end()
    if text[pos:].strip(): parts.append(('say', text[pos:].strip()))
    shift = VOICES[role].get('shift', 1.0)
    out = []
    for kind, t in parts:
        if kind == 'say':
            for chunk, pause in segments(t):
                out.append(np.concatenate([tts(role, chunk), np.zeros(int(pause * SR), np.float32)]))
        else:
            # Người dùng thấy tiếng cười ghép nghe quái dị (08/12): mặc định bỏ, chỉ đọc phần lời.
            # Có thu âm thật audio/voice/laugh/<vai>.wav thì mới chèn tiếng cười.
            if os.path.exists(os.path.join(OUT, 'laugh', role + '.wav')):
                clip, _ = laugh_clip(role); out.append(resample(clip, 1 / shift))
        if kind != 'say' and out: out.append(np.zeros(int(PAUSE_END * SR), np.float32))
    a = np.concatenate(out)
    return a, shift

def save_mp3(a, shift, path):
    with tempfile.NamedTemporaryFile(suffix='.wav') as w:
        sf.write(w.name, a, SR)
        af = f'asetrate={int(SR * shift)},aresample={SR},atempo={1 / shift:.4f},' if shift != 1 else ''
        af += 'highpass=f=70,loudnorm=I=-16:TP=-1.5:LRA=11,aresample=24000'
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', w.name, '-af', af, '-ac', '1', '-ar', '24000',
                        '-c:a', 'libmp3lame', '-b:a', '48k', path], check=True)

def main(jobs_file, default_pack=None):
    jobs = json.load(open(jobs_file))
    packs = {}
    for j in jobs: packs.setdefault(j.get('pack') or default_pack, []).append(j)
    for pack, pj in packs.items():
        idx_path = os.path.join(OUT, pack + '.json')
        index = json.load(open(idx_path)) if os.path.exists(idx_path) else {}
        for j in pj:
            role, text = j['role'], j['text']
            h = hashlib.sha1(f'{VOICES[role]}|{text}'.encode()).hexdigest()[:10]
            multi = is_split(text)   # câu có ngắt nghỉ: tên file đuôi -p (đổi tên để điện thoại không dùng bản cũ đọc liền)
            rel = f'{role}/{h}{"-p" if multi else ""}.mp3'; path = os.path.join(OUT, rel)
            old = index.get(role, {}).get(text)
            if old and os.path.exists(os.path.join(OUT, old)) and (not multi or old.endswith('-p.mp3')):
                continue   # đã có (kể cả bản -v2 đặt tên tay)
            if not os.path.exists(path):
                os.makedirs(os.path.dirname(path), exist_ok=True)
                save_mp3(*render(role, text), path)
                print('+', rel, text, flush=True)
            index.setdefault(role, {})[text] = rel
        json.dump(index, open(idx_path, 'w'), ensure_ascii=False, indent=0, sort_keys=True)
        print(len(pj), 'câu ->', idx_path, flush=True)

if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else None)
