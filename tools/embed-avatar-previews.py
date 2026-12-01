"""Regenerate the inline PNG previews from assets/avatars (requires Pillow)."""

import base64
import io
import json
from pathlib import Path

from PIL import Image


def preview_url(path):
    with Image.open(path) as original:
        portrait = original.convert('RGBA').resize((128, 128), Image.Resampling.LANCZOS)
    portrait = portrait.quantize(colors=256, method=Image.Quantize.FASTOCTREE)
    png = io.BytesIO()
    portrait.save(png, format='PNG', optimize=True)
    return 'data:image/png;base64,' + base64.b64encode(png.getvalue()).decode('ascii')


if __name__ == '__main__':
    project = Path(__file__).resolve().parents[1]
    avatars = sorted((project / 'assets' / 'avatars').glob('*.webp'))
    previews = {path.stem: preview_url(path) for path in avatars}
    if not previews:
        raise ValueError('No source avatars found')
    page = project / 'index.html'
    html = page.read_text(encoding='utf-8')
    marker = '<script type="application/json" id="avatar-previews">'
    start = html.index(marker) + len(marker)
    end = html.index('</script>', start)
    data = json.dumps(previews, indent=2)
    page.write_bytes((html[:start] + data + html[end:]).encode('utf-8'))
