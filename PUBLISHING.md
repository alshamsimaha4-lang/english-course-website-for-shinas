# Publishing guide: Level One English website

For the site helper (college IT). The site uses two free services: Supabase (logins and data) and Netlify (the website). Menu names may change a little.

## Before you start

- Get written college approval to store student IDs, names, groups and writing on an outside service. Both services keep or process data outside Oman.
- Use college accounts, not personal accounts. Turn on two-step login for both services.
- Install Node.js 22 on your computer. Unzip the site files and open a terminal in that folder.

## 1. Create the database (Supabase)

1. Create a new project. Choose the region the college approved. East US (Ohio) is the fastest with free Netlify hosting. Frankfurt is slower. Mumbai is the slowest. The region cannot be changed later.
2. Open **SQL Editor**. Paste and run these files from the `supabase` folder, one at a time, in this order:
   - `migrations/20270101000000_course.sql`
   - `migrations/20270102000000_terms.sql`
   - `migrations/20270103000000_tutor.sql`
   - `seed.sql`
3. In **Authentication**, open the sign-in settings and turn off **Allow new users to sign up**. This is important.
4. In **Authentication > Rate Limits**, raise the limit for sign-ins and token refreshes to 600 in 5 minutes. A whole class logs in through the same Netlify servers.

## 2. Add the keys

1. Copy `site.env.example` and name the copy `site.env`.
2. In Supabase, open **Settings > API Keys**. Copy the project URL, the publishable key and the secret key into `site.env`.
3. Write the part after @ in college emails next to `INSTRUCTOR_EMAIL_DOMAIN`.

The secret key opens all the data. Never email it, share it or put it on GitHub.

## 3. Publish a private test (Netlify)

Run these commands one at a time:

```
npm install
npx netlify-cli login
npx netlify-cli sites:create
npx netlify-cli env:import site.env
npx netlify-cli deploy
```

The last command gives a draft link. Do not share it yet.

## 4. Test with sample accounts

```
npm run account -- instructor name@college-domain "Test Teacher"
npm run account -- student test-01 "Test Student" "Test"
```

Each command shows a first password once. Open the draft link and check:

- Both people can log in and must make a new password.
- The student sees the weekly plan and games, and gets feedback from the writing tutor.
- The student cannot open the draft link with `/instructor` at the end.
- The instructor can change a date, and the student sees the new date.
- After more than one hour, the student is still logged in.

If a page shows an error, stop and do not add real students.

## 5. Open the site

1. When the instructor agrees, run:

```
npx netlify-cli deploy --prod
```

2. In Supabase, open **Authentication > Users** and delete the test accounts.
3. Add the real accounts with the commands in `README.md`. Give each password to the person privately.

## Every week

- Run `npm run backup`. It saves names and student texts in the `backups` folder. Keep this folder private.
- Check the Netlify credits. The free plan has 300 a month, and each `--prod` publish uses 15. If they run out, the site stops until the next month.
- After a holiday, open the Supabase dashboard. A free project pauses after one week without use. Press **Restore** if it is paused.

## End of the term

Save a backup if the college needs one. Then delete the Supabase project and the Netlify site.
