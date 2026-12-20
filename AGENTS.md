# Project rules

- Book text is generated data, not hand-written: `scripts/book/1_read_pages.py` reads the mapped PDF pages and `scripts/book/2_build_text.py` writes `public/book/v{1-4}.json` (PDF page -> book page + paragraphs). Regenerate instead of editing the JSON, so the text stays exactly what the books say.
- The app loads a volume's JSON on demand (`src/lib/bookPages.ts`); keep book text out of the JS bundle because it is several MB.
