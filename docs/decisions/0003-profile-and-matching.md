# 3. Profile, CV reading and matching

**Where things live.** The profile is kept in the browser's IndexedDB. A CV is read in the browser, and neither the file nor its text is kept: only its name and the facts taken from it.

**Reading files.** PDF uses `pdfjs-dist` (the legacy build, for older Safari) in a worker served from this site. DOCX uses `fflate` and the browser's own XML parser. Both load only when someone picks a file. Limits: 10 MB, 20 PDF pages, 30 seconds, and 20 MB of unpacked DOCX text. The first bytes decide the file type, not the name.

**Reading facts.** Plain rules in `packages/core/src/cv.ts`, with no AI. Text is only compared with known words, so instructions hidden in a CV do nothing. Projects, coursework, internships and open source count as evidence of a skill. Internships do not count as years of work.

**Matching.** `matchJob` compares skills, career stage, role and place, and gives reasons. A student, intern or fresher is never shown an unlabelled or experienced job as a fit. Knowing React counts as knowing JavaScript. The order stays latest first until someone chooses "Best match".

**Moving data.** The downloaded file is checked field by field when loaded, because it could come from someone else. Only `https` addresses are kept.

## Known limits

- CV headings and dates must be in English. Two-column PDFs can come out in the wrong order.
- The rules were tested on made-up CVs, not on a sample of real ones, so there is no accuracy figure for them.
- "Good fit" is a rule of thumb. It has not been compared with who gets interviews.
- Few companies on the three job platforms we read hire juniors in India. On 25 December 2026, about 330 more employers were checked, and only one had tech internships there. Reading more platforms is the likely fix.
