# Deployment and Google Setup

Complete these steps using the same personal Gmail account that will manage the portfolio.

## 1. Create private Google storage

1. In Google Drive, create a folder named `Grade 7 Portfolio Files`.
2. Keep the folder **Restricted**. Copy its ID from the URL.
3. Create a blank Google Sheet named `Grade 7 Portfolio Metadata`.
4. Copy the spreadsheet ID from its URL.
5. Do not manually create the `Artifacts` or `Profile` tabs unless desired. The manager creates
   both tabs and their exact header rows after the first successful sign-in.

https://drive.google.com/drive/u/1/folders/1nTda42eQ8n_kwXwsY3jHL55HMVMMbbW-

1dw4g6o_Qz_oNktWz-t9sSLK4kWrGQNI-s4M3Rk8zxz8

The public website never receives permission to browse the account. The signed-in manager uses the
owner's OAuth token, and the public Apps Script feed returns published metadata only.

## 2. Install the read-only Apps Script feed

1. Open the metadata Sheet.
2. Choose **Extensions → Apps Script**.
3. Replace the editor's `Code.gs` content with `apps-script/Code.gs` from this repository.
4. Open **Project Settings**, enable showing the manifest, and replace `appsscript.json` with the
   repository version.
5. Save the project.
6. Choose **Deploy → New deployment → Web app**.
7. Set **Execute as** to yourself.
8. Set **Who has access** to **Anyone**. This endpoint is deliberately read-only and filters for
   `status === "published"`.
9. Deploy, authorize spreadsheet access, and copy the `/exec` URL.

Deployment ID: AKfycbx-em934aq-VqvixMbs3TcLKcoEflk3Uk9NW8bdWZwpuuqZjVwF-RcztYRWhtjk6V7qDg

Web App URL:
https://script.google.com/macros/s/AKfycbx-em934aq-VqvixMbs3TcLKcoEflk3Uk9NW8bdWZwpuuqZjVwF-RcztYRWhtjk6V7qDg/exec

Test the URL by appending `?prefix=testCallback`. A fresh Sheet should return:

```text
testCallback({"items":[],"profile":null,"generatedAt":"..."});
```

### Updating an already-deployed feed

Apps Script serves the code from a saved *version*, not from the editor, so pasting a new `Code.gs`
is not enough. After replacing the file, choose **Deploy → Manage deployments**, click the pencil
icon on the existing deployment, set **Version** to **New version**, and click **Deploy**. This
keeps the same `/exec` URL, so `VITE_PUBLIC_FEED_URL` does not change.

Using **New deployment** instead generates a *different* `/exec` URL, which then has to be copied
into every environment that stores it.

If a personal Gmail deployment does not offer anonymous access, confirm that the Google account is
not parent-managed and that Apps Script web apps are available for the account.

## 3. Configure Google Cloud OAuth

1. Open Google Cloud Console and create a project named `Grade 7 Portfolio`.
2. Enable **Google Drive API** and **Google Sheets API**.
3. Configure the OAuth consent screen:
   - Audience: External
   - Add the portfolio owner's Gmail address as a test user.
   - Add only the scopes requested by the app: profile/email, Google Drive, and Google Sheets.
4. Create an OAuth client of type **Web application**.
5. Add these authorized JavaScript origins, with no trailing slash and no path:
   - `http://localhost:5173`
   - `https://grade-7-living-portfolio.onrender.com`
6. Copy the client ID. A browser OAuth client ID is a public identifier, not a client secret.

Client ID: 797614507499-p629oqhgahjvesv6tqrnau9pjh932h1h.apps.googleusercontent.com

Because this is a single-user personal app, keep the OAuth application in testing mode and sign in
again when Google requests renewed consent. Do not add unknown test users.

## 4. Configure the application

For local work, create `.env.local` from `.env.example`:

```text
VITE_GOOGLE_CLIENT_ID=your-client-id.apps.googleusercontent.com
VITE_DRIVE_FOLDER_ID=the-private-folder-id
VITE_METADATA_SPREADSHEET_ID=the-private-sheet-id
VITE_PUBLIC_FEED_URL=https://script.google.com/macros/s/DEPLOYMENT_ID/exec
```

These values identify resources but do not grant access on their own. Never place OAuth tokens,
Google passwords, API secrets, or deploy hooks in a `VITE_` variable because Vite variables are
included in the public browser bundle.

Run `npm run dev`, open `/manage` directly, and sign in. The account must own or be able to edit the
configured Sheet and folder.

## 5. Create GitHub and Render deployments

1. Create a **private** GitHub repository.
2. Commit this code and push the `main` branch.
3. In Render, create a new Blueprint and select the repository. Render reads `render.yaml`.
4. Add the four environment variables from the previous section to the Render static site.
5. Deploy and copy the generated HTTPS URL.
6. If the Render URL was not known when creating OAuth, add its exact origin to the OAuth client's
   authorized JavaScript origins and wait a few minutes for the change to apply.
7. Open the Render site's `/manage` route and complete a real draft → publish → unpublish test.

The Render configuration intentionally omits `X-Frame-Options` and restrictive
`Content-Security-Policy: frame-ancestors` headers so Google Sites can embed the public app.

## 6. Embed in Google Sites

1. Open the Google Site.
2. Choose **Pages → Add → Full page embed**.
3. Paste the Render root URL, not the `/manage` URL.
4. Preview desktop, tablet, and mobile layouts.
5. Publish the Google Site and confirm that output filters and Drive previews work.

The public header's **Manage** link opens `/manage` in a new tab. If that route is ever placed in an
iframe, it deliberately shows an **Open portfolio manager** button instead of attempting Google
sign-in inside the frame.

## 7. Edit the profile details

The name, tagline, introduction, portrait photo, quick facts, and Profile page cards are edited
from the site itself — no code change or redeploy is needed.

1. Open `/manage` and sign in.
2. Choose the **Profile details** tab.
3. Edit the fields, then choose **Save profile details**.
4. Reload the public site. The header, home page, and Profile page all update.

### Portrait photo

The photo is optional. Without one, the home page keeps its drawn illustration and the Profile
page shows the student's initials.

Uploading works like a portfolio artifact: the image goes into the private Drive folder and is
then granted a single "anyone with the link" permission so the public page can display it. Nothing
else in the folder becomes visible. Replacing or removing the photo revokes that permission and
moves the old file to the Drive trash, but only after the new details are safely saved.

Accepted formats are JPG, PNG, and WebP up to 5 MB. A roughly portrait-shaped image looks best,
since the home page frame is taller than it is wide.

The Sheet stores `photoFileId` and `photoPermissionId`. Only `photoFileId` is published in the
feed — the permission id stays private.

The values are stored as `key` / `value` rows in the `Profile` tab of the metadata Sheet.
`quickFacts` and `sections` are stored as JSON in a single cell each, so prefer editing them in
`/manage` rather than by hand. A malformed cell is ignored rather than breaking the feed, and the
site falls back to `src/data/profile.js` whenever the tab is empty or unreachable.

Profile card icons and colors are restricted to the values the site can actually render, so the
dropdowns in the manager are the authoritative list.

## Publishing behavior

- **Save private draft:** uploads a new file or makes a private copy of an existing Drive file, then
  records private metadata in the Sheet.
- **Publish:** creates a read-only public permission for that file and updates the row to
  `published`. The Apps Script feed then exposes the entry.
- **Unpublish:** removes the recorded public permission and changes the row back to `draft`.
- **Archive:** removes public access when necessary, hides the entry, and retains its Drive file.

Large Drive videos can require additional processing time before their embedded preview is ready.
The public card's download/open behavior remains available once Drive permits access.
