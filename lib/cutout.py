# Isecanje predmeta (npr. sake) iz jednog kadra: Segment Anything (SAM vit-large, transformers, CUDA ako postoji).
#
#   python lib/cutout.py sam   <kadar.png> <out> <x0,y0,x1,y1 | -> [mask=N] [+x,y ...] [-x,y ...]
#       SAM sa okvirom i/ili tackama (+ = predmet, - = nije predmet). Snima sve 3 maske kao <out>-m0..2.png,
#       bira najbolju (ili mask=N) i pravi zavrsni izrez.
#   python lib/cutout.py merge <kadar.png> <out> <maska.png> [<maska.png> ...]
#       unija maski (npr. saka + palac koji je preko lica) i zavrsni izrez.
#
# Izlaz: <out>.png (RGBA isecen predmet u punom kadru), <out>-frame.png (ceo kadar), <out>.json (obris kao SVG putanja, okvir).
import sys, json
import numpy as np
from PIL import Image
import cv2


def finish(img, m, out, extra=None):
    W, H = img.size
    # najveca povezana komponenta, popunjene rupe
    n, lab, stats, _ = cv2.connectedComponentsWithStats(m, 8)
    if n > 1:
        big = 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))
        m = (lab == big).astype(np.uint8)
    cs, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    m = np.zeros_like(m); cv2.drawContours(m, cs, -1, 1, -1)
    # resa pozadine uz ivicu (npr. zavesa izmedju prstiju): u pojasu od ~12 px unutar ivice izbaci piksele
    # cija je boja (Lab) bliza pozadini oko predmeta nego unutrasnjosti predmeta
    lab_img = cv2.cvtColor(np.asarray(img), cv2.COLOR_RGB2LAB).astype(np.float32)
    k = lambda r: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 1, 2 * r + 1))
    inner = cv2.erode(m, k(12))
    band = (m == 1) & (inner == 0)
    ring = (cv2.dilate(m, k(14)) == 1) & (cv2.dilate(m, k(4)) == 0)
    if ring.sum() > 50 and inner.sum() > 50:
        bg_mu, fg_mu = lab_img[ring].mean(0), lab_img[inner == 1].mean(0)
        dbg = np.linalg.norm(lab_img - bg_mu, axis=2)
        dfg = np.linalg.norm(lab_img - fg_mu, axis=2)
        drop = band & (dbg < dfg * 1.05)
        m[drop] = 0
        print(f'  ociscena resa pozadine: {int(drop.sum())} px')
        n, lab, stats, _ = cv2.connectedComponentsWithStats(m, 8)
        if n > 1:
            m = (lab == 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))).astype(np.uint8)
    # glatka ivica: zatvaranje sitnih zareza, zamucenje + prag, pa meka alfa
    m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5)))
    sm = cv2.GaussianBlur(m.astype(np.float32), (0, 0), 2.2)
    m = (sm > 0.62).astype(np.uint8)   # prag iznad 0.5 = ~1 px uze, bez rese pozadine
    alpha = cv2.GaussianBlur(m.astype(np.float32), (0, 0), 0.9)
    alpha = np.clip(alpha * 255, 0, 255).astype(np.uint8)
    Image.fromarray(np.dstack([np.asarray(img), alpha]), 'RGBA').save(out + '.png')
    img.save(out + '-frame.png')
    cs, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    c = max(cs, key=cv2.contourArea)
    ap = cv2.approxPolyDP(c, 1.2, True)[:, 0, :]
    d = 'M' + 'L'.join(f'{x} {y}' for x, y in ap) + 'Z'
    peri = float(cv2.arcLength(c, True))
    x, y, w, h = cv2.boundingRect(c)
    rgba = Image.open(out + '.png')
    rgba.crop((x, y, x + w, y + h)).save(out + '-crop.png')          # samo predmet (manje za crtanje po frejmu)
    img.save(out + '-frame.jpg', quality=93)
    json.dump({'w': W, 'h': H, 'bbox': [x, y, w, h], 'path': d, 'length': peri, 'area': int(m.sum()), **(extra or {})}, open(out + '.json', 'w'))
    print(f'izrez: okvir {x},{y} {w}x{h}, obris {len(ap)} tacaka, duzina {peri:.0f} px -> {out}.png')


def sam(frame_file, out, box_arg, args):
    import torch
    from transformers import SamModel, SamProcessor
    box = None if box_arg == '-' else [float(v) for v in box_arg.split(',')]
    pick = None
    if args and args[0].startswith('mask='):
        pick = int(args.pop(0)[5:])
    pts, lbl = [], []
    for a in args:
        x, y = [float(v) for v in a[1:].split(',')]
        pts.append([x, y]); lbl.append(1 if a[0] == '+' else 0)
    img = Image.open(frame_file).convert('RGB')
    dev = 'cuda' if torch.cuda.is_available() else 'cpu'
    name = 'facebook/sam-vit-large'
    model = SamModel.from_pretrained(name).to(dev).eval()
    proc = SamProcessor.from_pretrained(name)
    kw = dict(input_boxes=[[box]]) if box else {}
    if pts:
        kw['input_points'] = [[pts]]
        kw['input_labels'] = [[lbl]]
    inp = proc(img, return_tensors='pt', **kw).to(dev)
    with torch.no_grad():
        o = model(**inp, multimask_output=True)
    masks = proc.image_processor.post_process_masks(o.pred_masks.cpu(), inp['original_sizes'].cpu(), inp['reshaped_input_sizes'].cpu(), binarize=False)[0][0]
    scores = o.iou_scores.cpu()[0][0]
    for i in range(masks.shape[0]):
        print(f'  maska {i}: iou {float(scores[i]):.3f}, povrsina {int((masks[i] > 0).sum())} px')
        Image.fromarray(((masks[i] > 0).numpy() * 255).astype(np.uint8)).save(out + f'-m{i}.png')
    k = int(scores.argmax()) if pick is None else pick
    print(f'izabrana maska {k}')
    finish(img, (masks[k] > 0).numpy().astype(np.uint8), out, {'score': float(scores[k])})


def merge(frame_file, out, files):
    img = Image.open(frame_file).convert('RGB')
    m = None
    for f in files:
        a = (np.asarray(Image.open(f).convert('L')) > 127).astype(np.uint8)
        m = a if m is None else (m | a)
    finish(img, m, out)


if __name__ == '__main__':
    mode = sys.argv[1]
    if mode == 'sam':
        sam(sys.argv[2], sys.argv[3], sys.argv[4], sys.argv[5:])
    elif mode == 'merge':
        merge(sys.argv[2], sys.argv[3], sys.argv[4:])
    else:
        sys.exit('nepoznat rezim: ' + mode)
