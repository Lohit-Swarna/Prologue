# 6. Languages

2026-12-25. Accepted.

- **Seven languages**, listed once in `packages/core/src/languages.ts`. English has no prefix in its
  address. The others do, such as `/es/`, so each page can be shared, prerendered and found by search engines.
- **Each language is two files**: `es.json` for the first page and `es.pages.json` for the others. A page
  loads only its own language, so more languages do not make the site heavier. A test checks that every
  language has every text, with the same placeholders, and that a page loads only its own files.
- **Changing the language loads the page again**, so its texts are there before anything is drawn.
- **A browser that prefers another of our languages is offered it** on English pages. Nobody is redirected.
- **Interview questions are in English.** People can choose to answer in the page's language. Then the
  prepared follow-ups look only at the length of an answer, because their signal words are English.
  Japanese has no spaces, so two of its letters count as a word.
- **The translations were written by an AI model and no native speaker has checked them.** Corrections are welcome.

To add a language: add it to `languages.ts` and `locales.ts`, and write its two files. The tests say what is missing.
