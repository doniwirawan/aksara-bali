# Kamus Indonesia–Bali 1975 import

Source: *Kamus Indonesia–Bali* (Balai Penelitian Bahasa Singaraja, 1975), scan on Wikimedia Commons, where the uploader marked it CC0:
https://commons.wikimedia.org/wiki/File:Kamus_Indonesia-Bali.pdf

```sh
uv run --no-project --with pymupdf python -I ../kbi2016/columns.py Kamus_Indonesia-Bali.pdf cols.txt
node parse.mjs cols.txt ../../public/data/kamus-bali.json ../data/kamus-kib1975.json rejects.txt
```

The OCR is rough, so `parse.mjs` favours precision over recall. A headword must be a known Indonesian word or fit the book's alphabetical order, and every Balinese word must be in the Kamus already or recur in the book. Of 14,366 records, 1,277 were kept. The rejects need a human reader.

The book does not mark speech levels, so every form is stored in the `a` (andap) column and the page says so.
