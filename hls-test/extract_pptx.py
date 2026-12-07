import zipfile, re, html, os, glob

folder = r'c:\Users\HP\Desktop\web1\课程ppt'
out = []
for path in sorted(glob.glob(os.path.join(folder, '*.pptx'))):
    name = os.path.basename(path)
    try:
        z = zipfile.ZipFile(path)
        slides = sorted([n for n in z.namelist() if re.match(r'ppt/slides/slide\d+\.xml$', n)],
                        key=lambda x: int(re.search(r'(\d+)', x).group(1)))
        texts = []
        for s in slides:
            x = z.read(s).decode('utf-8', errors='ignore')
            # 提取所有 a:t 文本
            ts = re.findall(r'<a:t>(.*?)</a:t>', x, re.S)
            line = ' '.join(html.unescape(t) for t in ts)
            if line.strip():
                num = re.search(r'(\d+)', s).group(1)
                texts.append('[slide ' + num + '] ' + line)
        out.append('=' * 70)
        out.append('FILE: ' + name)
        out.append('=' * 70)
        out.extend(texts)
    except Exception as e:
        out.append('FILE: ' + name + ' ERROR ' + str(e))

result = '\n'.join(out)
with open(r'c:\Users\HP\Desktop\web1\hls-test\ppt_text.txt', 'w', encoding='utf-8') as f:
    f.write(result)
print('chars:', len(result), 'files:', len(glob.glob(os.path.join(folder, '*.pptx'))))
