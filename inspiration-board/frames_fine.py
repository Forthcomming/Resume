# -*- coding: utf-8 -*-
import cv2, os

src = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'motion', '6662276b22f7f989456559.mp4')
outdir = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'frames_fine')
os.makedirs(outdir, exist_ok=True)

cap = cv2.VideoCapture(src)
fps = cap.get(cv2.CAP_PROP_FPS)
total = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
dur = total / fps
n = 16
for i in range(n):
    t = dur * i / (n - 1)
    cap.set(cv2.CAP_PROP_POS_MSEC, t * 1000)
    ok, frame = cap.read()
    if ok:
        cv2.imwrite(os.path.join(outdir, f'f{i:02d}_{t:.2f}s.png'), frame)
cap.release()
print('done', dur)
