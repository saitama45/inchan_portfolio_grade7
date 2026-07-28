# Grade 7 Living Portfolio

A bright, responsive student portfolio that combines:

- A public React/Vite website
- A private Google-authenticated manager
- Google Drive storage for documents, images, presentations, and videos
- Google Sheets metadata with draft, published, and archived states
- A read-only Google Apps Script feed
- GitHub-to-Render deployment and full-page Google Sites embedding

The included content uses a fictional student, Alex Rivera. Replace it only after a parent or
teacher has reviewed what is safe to publish.

## Local development

1. Install Node.js 22 or newer.
2. Run `npm install`.
3. Copy `.env.example` to `.env.local` if you are connecting Google services.
4. Run `npm run dev`.

Without Google environment values, the public site displays fictional sample portfolio entries and
the manager displays setup instructions.

## Commands

```text
npm run dev       Start the development server
npm run test      Run the non-destructive unit tests
npm run build     Create the Render production bundle
npm run preview   Preview the production bundle locally
```

See [SETUP.md](SETUP.md) for Google, GitHub, Render, and Google Sites configuration.

## Privacy model

- New uploads and attached Drive copies begin private.
- Only the configured Google account can access the metadata Sheet and portfolio Drive folder.
- Publishing creates an `anyone with the link` read-only permission for that one file.
- Unpublishing removes the recorded public permission.
- Archiving hides an entry without deleting its Drive file.
- OAuth access tokens remain in browser memory and are never saved to GitHub or browser storage.

Never publish a minor's home address, phone number, personal email, school schedule, student ID, or
other sensitive identifying information.
