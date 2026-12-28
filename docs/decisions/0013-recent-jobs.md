# 13. Only recent jobs

Date: 2026-12-28

- **Jobs from the last 3 days come first.** When a list has fewer than 10 of them, earlier ones follow under their own heading. Nothing over 14 days old is listed. The rules are in `packages/core/src/age.ts`.
- **Why not 3 days only.** On 2026-12-28, after Christmas and a weekend, 7 of 1,113 tech jobs listed for India were that new, and most example students had no job that fits. With 14 days there were 146. The project's owner chose this over a strict limit.
- **The files the site loads leave out older jobs too.** Saved jobs stay in the browser whatever their age. An address of an older job says that it is no longer listed.
- **The date filter is gone.** It offered 24 hours, 7 days and 30 days, which the rule replaces.
- **Refresh asks for the newest published list.** It cannot make companies' boards be read again: that happens about every 30 minutes, and the page says so.
- **Age is the date the source gives,** or when the job was first found if it gives none. Himalayas gives the last change, so a job there can be older than it looks.
