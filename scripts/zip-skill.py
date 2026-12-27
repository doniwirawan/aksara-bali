# Packs skills/aksara-bali for download at /skills/aksara-bali.zip.
# Run after editing the skill:  python scripts/zip-skill.py
import pathlib, zipfile
root = pathlib.Path(__file__).resolve().parent.parent
out = root / 'public/skills/aksara-bali.zip'
out.parent.mkdir(exist_ok=True)
with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED) as z:
    for f in sorted((root / 'skills/aksara-bali').rglob('*')):
        if f.is_file():
            # A fixed date and LF endings keep the zip identical on every machine.
            info = zipfile.ZipInfo(f.relative_to(root / 'skills').as_posix(), (2026, 1, 1, 0, 0, 0))
            info.compress_type = zipfile.ZIP_DEFLATED
            z.writestr(info, f.read_bytes().replace(b'\r\n', b'\n'))
print(out)
