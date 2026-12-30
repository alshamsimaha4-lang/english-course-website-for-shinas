# Level One English website

Shinas Vocational College, Level One English Preparatory Programme, Term 2, 2026–2027.

**Built:** logins, weekly plan, assessment page, vocabulary games, writing tutor (free, fixed rules, no AI), date editing.
**Next:** uploads. Not planned now: exam generator, student list.

- Publish the site: `PUBLISHING.md`
- Use the site: `INSTRUCTOR-GUIDE.md`
- Word copies of both guides, the approved definitions and an offline preview: `docs/`

## Regular jobs

| Job | Command |
|---|---|
| Add an instructor | `npm run account -- instructor <college email> "<name>"` |
| Add a student | `npm run account -- student <student ID> "<name>" "<group>"` |
| Reset a password | `npm run account -- reset <student ID or college email>` |
| Save a backup | `npm run backup` |
| Run the site on this computer | `npm run dev` |

Each command needs `site.env` (see `PUBLISHING.md`, part 2). A first password is shown once and must be changed at the first login.

Each course or term needs its own database.

## Classroom copy (no login, no internet)

`docs/index.html` is one file for students and the smart board. `docs/teacher.html` can also change dates and download new copies.
Student texts stay on the student's own device. `npm run offline` builds both files from the same pages; the course content is in `offline/course.json` (keep it the same as `supabase/seed.sql`).
