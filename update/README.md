# Proton Effect HR Portal

Keep employee records, emergency contacts, joining dates and documents in one place, and generate **company letters (PDF)** in the company letter format: experience, employment (bank), confirmation, probation extension, salary increment, offer, internship, warning and termination letters.

**Stack:** Next.js 15 (App Router) + MongoDB Atlas (Mongoose) + pdf-lib + jose (login) + lucide-react (icons) + nextjs-toploader (progress bar)

---

## 1. Setup (first time)

**You need:** Node.js 18.18 or newer (check with `node -v`) and a free MongoDB Atlas account.

### Step 1: Create a MongoDB Atlas database
1. Sign up at https://www.mongodb.com/cloud/atlas and create a **free (M0)** cluster.
2. Under **Database Access**, create a user (note the username and password).
3. Under **Network Access**, add your IP (for testing, `0.0.0.0/0` also works).
4. Go to **Connect > Drivers** and copy the connection string. It looks like:
   `mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/`
   Add the database name at the end, e.g. `.../hr_portal?retryWrites=true&w=majority`
   (if your password contains characters like `@` or `#`, URL-encode them).

### Step 2: Environment file
```bash
cp .env.example .env.local
```
Open `.env.local` and fill in the values:

| Variable | What it is |
|---

## 2. How it works

```
Browser (login) --> middleware.js (cookie check) --> page / API
```

1. **Login:** `/login` sends the username and password to `/api/login`. The server looks the user up in the database and checks the password against its **bcrypt hash** (the real password is never stored). If correct, a signed `httpOnly` cookie (`hr_session`, 8 hours) is set.
2. **Two gates:** `middleware.js` checks the cookie before every request (pages redirect to `/login`, APIs return `401`). Every employee API **also** re-checks the user in the database (`lib/session.js`), so a deactivated user or a session from before a password change stops working immediately.
3. **Dashboard layout:** every page inside `app/(dashboard)/` is wrapped by the sidebar and top bar (`components/DashboardShell.jsx`). `/login` lives outside that folder, so it has no sidebar.
4. **Pages:**
   - `/dashboard`: totals, headcount by department, recent hires, work anniversaries
   - `/employees`: searchable, sortable, paginated table with filters, CSV export, Edit button and a row menu (view, mark active, delete)
   - `/employees/new` and `/employees/<id>/edit`: the add/edit form (one component, `EmployeeForm.jsx`)
   - `/employees/<id>`: profile page with employment, contact and emergency contact details, and the employee's **documents**
   - `/letters`: **Letters** has its own sidebar section with an employee list (search + status filter). Each employee has a **Generate letter** button.
5. **Letters:** go to **Letters** in the sidebar and click **Generate letter** on an employee.
   1. Choose the **letter type** from the list.
   2. Fill in the few fields that letter needs (the dialog shows only those).
   3. **Preview** shows the PDF without changing anything. **Download PDF** saves it.

   | Letter type | What HR fills in |
   |---|---|
   | Experience letter | Currently working, or has left (last working date) |
   | Employment letter (bank / verification) | Monthly salary, full/part-time, what it is issued for, CNIC on/off |
   | Confirmation letter (after probation) | Effective date, new salary (optional) |
   | Probation extension letter | Original end date, extended by 1 to 12 months, review date (optional), general / with a reason |
   | Salary increment letter | Effective date, new salary, monthly or annual |
   | Offer letter | Position, grade, joining date, work arrangement, probation, starting salary. Add the candidate as an employee first (use the tentative joining date) |
   | Internship certificate | Start date, end date, department |
   | Warning letter | Warning or final warning, general / with the details written by HR |
   | Termination letter | General / with a reason written by HR, effective date, optional note |

   - **General or with a reason:** the probation extension, warning and termination letters come in two kinds. *General* uses standard wording. *With a reason* adds a box where HR writes the reason or details, printed as written (a blank line starts a new paragraph).
   - **Salary, CNIC, reasons and notes are only used to make the letter. They are not saved in the database.**
   - **Status:** an experience letter for someone who has left, and a termination letter (once its effective date has come), can also record the exit and mark the employee as Resigned / Terminated. A checkbox in the dialog controls this, and Preview never changes anything.
   - **Date and signature:** the letter date defaults to today. Every letter is signed by **Bina Nadeem** with her signature image and the same job title (*Senior Manager Operations and Customer Relations*, as on the experience letter).
   - The letter fonts support English only: if the text has other characters (such as Urdu) the dialog warns you and does not create the letter.
   - **One template for every letter**, the same as the experience letter: logo and contact details at the top (the email is a clickable link), the date on the right, a centered underlined title (for example TO WHOM IT MAY CONCERN, WARNING LETTER), the text, "Regards,", the signature image, name and job title. No letter has a footer. Letters are A4. Pronouns are neutral (they / their) because the portal does not store gender.

6. **Resigning or terminating (no letter needed to record it):** on the Employees list, open the row menu (three dots) and choose **Mark as resigned** or **Mark as terminated**. The employee profile has the same buttons. One dialog handles both: pick *Resignation* or *Termination*, set the last working date, and for a termination optionally type a **reason** (it is printed on the termination letter). Terminating can **download the termination letter straight away** (the box is ticked by default, untick it to skip). Use **Edit exit details** to correct the date, reason or type, and **Mark as active** to undo (this clears the exit details). Employees show a **Resigned** or **Terminated** badge, and the Employees page can filter by either.

---

### Employee documents (CNIC, degrees, forms)

Documents are a **flexible list**, not fixed fields: each employee can have as many as needed (up to 30), and every document has its own **type** (CNIC, Degree / Transcript, Certificate, CV, Contract, Photo, Other) and an optional **title** (e.g. "Front side", "BS Computer Science").

- **On the Add employee form:** the *Documents* section lets you pick many files at once (or drag them in). A type is guessed from the file name and can be changed. They are uploaded right after the employee is saved. If one file fails, the employee is still saved and you land on their profile to retry.
- **Later:** the profile page (and the Edit page) have a *Documents* card to **view**, **download**, **delete** and **add more** any time.
- **Preview:** click a document's thumbnail (or **Preview**) to open it in a full-screen viewer, both **before saving** (on the Add employee form and in the Add documents dialog) and **after saving** (employee profile). Images can be clicked to zoom, PDFs open in the browser's own PDF viewer. Use the left/right arrow keys (or the side buttons) to move between documents, and **Esc** to close. The viewer also has *Open in new tab* and *Download*. On some phones the browser can't show a PDF inside the page: use *Open in new tab* there.
- **Thumbnails:** when an image is added, the browser makes a tiny picture (about 10-15 KB) that is saved with the document, so the profile shows thumbnails without loading every full image. Documents uploaded before this feature fall back to loading the image itself. PDFs show an icon.
- **Allowed files:** PDF, JPG, PNG, WEBP, **up to 4 MB each**. Big photos (phone cameras make 3-8 MB) are **shrunk automatically in the browser** before upload (readable CNIC/degree quality, usually under 2 MB). PDFs can't be shrunk: a PDF over 4 MB must be compressed or uploaded as photos. The 4 MB limit exists because Vercel rejects requests above 4.5 MB.
- **Privacy:** files are stored **inside your MongoDB database** (a separate `employeedocuments` collection), never in a public folder or public URL. They can only be opened by a logged-in user, through `/api/employees/<id>/documents/<docId>`, with `no-store` caching. A file's real type is checked from its first bytes, so a program renamed to `.jpg` is rejected. Deleting an employee also deletes their documents.
- **Add or rename a document type:** edit the list at the top of `lib/documentTypes.js`.
- **Storage size:** the free Atlas tier has 512 MB. With shrunk photos (about 0.3-2 MB each) that is hundreds of documents. If the portal grows a lot, the files can be moved to S3 or Cloudflare R2 later: only `app/api/employees/[id]/documents/` needs to change.

### Loading experience (progress bar + skeletons)

- **Top progress bar:** a thin orange bar runs across the top of the screen on every page change (`nextjs-toploader`, configured in `app/layout.jsx`). Use `useRouter` from `nextjs-toploader/app` instead of `next/navigation` if you call `router.push(...)` in code, so the bar shows for that too.
- **Skeleton loaders:** each page has its own skeleton in `components/Skeletons.jsx` (dashboard, employees table, letters table, profile, forms). They appear in two places: as `loading.jsx` next to each page (shown the moment you click a link) and inside the page while its data loads.
- **Shared data:** `components/EmployeesProvider.jsx` loads the employee list once and shares it with the Dashboard, Employees and Letters pages. After the first load, switching between them is instant, and the list refreshes quietly in the background (and whenever you add, edit, delete or generate a letter that changes someone).
- **Dev vs production:** with `npm run dev`, Next.js compiles each page the **first time** you open it, which can feel slow. For the real speed, run `npm run build` and then `npm start`. Deployed on Vercel it is always the fast production build.

---

## 3. Folder guide

```
middleware.js                         login guard
lib/nav.js                            sidebar menu (add new modules here)
lib/db.js                             MongoDB connection (cached)
lib/auth.js                           create / verify the login token + cookie helpers
lib/session.js                        who is logged in (checks the database)
lib/lockout.js                        failed-attempt counter and 15 minute lock
lib/passwordPolicy.mjs                the password rules (server, form and seed script all use it)
lib/duration.js                       years-months calculation + date formatting
lib/employee.js                       clean form data + date validation
lib/letterTypes.js                   ALL letter types: their fields and wording      <-- add or change a letter here
lib/letter.js                         draws any letter as a PDF (layout only: header, date, paragraphs, signature)
lib/letterhead.js                     letter header: logo + contact details (edit the contact lines here)
lib/letterAssets.js                   the logo and signature images, embedded as text (server only)
lib/signatories.js                    who signs the letters (name + job titles)
lib/pdfText.js                        checks/cleans text for the PDF fonts (English only)
lib/pdfWidth.js                      measures text exactly as it is drawn (keeps word spacing right)
lib/utils.js                          small helpers (initials, downloads...)
lib/documentTypes.js                  document types, size limit, file-name type guess
lib/files.js                          checks a file's real type from its bytes (server)
lib/prepareFile.js, uploadDocuments.js  shrink big photos + upload files one by one (browser)
models/Employee.js                    employee fields (schema)                <-- add new fields here
models/User.js, userSchema.mjs        user accounts (hashed password, role, lock, session version)
models/EmployeeDocument.js            uploaded documents (file bytes + type, title, name, size)
scripts/seed.mjs                      `npm run seed`: first admin / password reset
app/layout.jsx                        root layout + Inter font
app/globals.css                       design system (colors and components, see :root at the top)
app/login/page.jsx                    login page (no sidebar)
app/change-password/page.jsx          forced password change after the first login
app/(dashboard)/settings/             account details + change password
app/(dashboard)/layout.jsx            wraps pages with sidebar + top bar
app/(dashboard)/dashboard/            dashboard page
app/(dashboard)/employees/            table, profile, add and edit pages
app/(dashboard)/letters/              letters page (employee list + generate)
app/(dashboard)/**/loading.jsx        page skeletons shown while a page loads
app/api/login, logout                 login / logout
app/api/account/me, password          who am I / change my password
app/api/employees/route.js            GET list, POST add
app/api/employees/[id]/route.js       GET, PUT (edit), PATCH (resigned / terminated / active), DELETE
app/api/employees/[id]/letter/route.js              POST: generates a letter PDF (experience or termination)
app/api/employees/[id]/documents/                   GET list, POST upload; [docId]: GET view/download, DELETE
components/                           Sidebar, Topbar, Modal, Toast, LetterModal, ExitModal, EmployeeForm, Skeletons, DocumentPreview (viewer),
                                      EmployeesProvider (shared employee list), Pagination,
                                      DocumentPicker (choose many files), DocumentsCard (list/view/delete)...
```

> `(dashboard)` is a Next.js *route group*: the brackets mean the folder name is **not** part of the URL. `app/(dashboard)/employees/page.jsx` is served at `/employees`.

---

## Adding a new module later (e.g. Leave, Attendance, Payroll)

1. Add an item in `lib/nav.js`:
   ```js
   { label: "Leave", href: "/leave", icon: CalendarDays }   // icons come from lucide-react
   ```
2. Create the page `app/(dashboard)/leave/page.jsx` and start with:
   ```jsx
   import PageHeader from "@/components/PageHeader";
   export default function LeavePage() {
     return <PageHeader title="Leave" description="Leave requests and balances." />;
   }
   ```
3. Optional: add `app/(dashboard)/leave/loading.jsx` with a skeleton (copy one from `components/Skeletons.jsx`) so the page shows instantly when clicked.
4. If it needs data: add a model in `models/` and API routes under `app/api/leave/`. The login guard already protects every `/api/*` route.

The sidebar, top bar title, login protection and layout all work automatically. Reusable pieces: `PageHeader`, `Modal`, `ConfirmDialog`, `StatusBadge`, `Pagination`, `useToast()`, `useEmployees()`, and the CSS classes `.card`, `.table`, `.btn`, `.field`, `.badge` in `globals.css`.

---

## 4. Customizing

- **Colors:** in `app/globals.css` under `:root` (e.g. `--brand` for the orange accent, `--ink` for the sidebar). Letter colors (`ORANGE`, `NAVY`) are at the top of `lib/letterhead.js`; there each channel is the hex value divided by 255.
- **Letter wording and fields:** `lib/letterTypes.js`. Each letter type has its `fields` (what HR fills in) and `build` (the paragraphs; `**word**` makes a word bold). Page layout (margins, sizes) is at the top of `lib/letter.js`.
- **Add a new letter type:** copy a similar entry in `LETTER_TYPES` in `lib/letterTypes.js`, give it a new `id`, `label`, `group`, `fields` and `build`. It then appears in the dialog automatically. If a letter should have a *general / with a reason* choice, reuse `VARIANT` and `reasonField()` as the warning letter does.
- **Letter header (logo and contact details):** `lib/letterhead.js`. Change `CONTACT` (email, social handle, website) there. The logo image is in `lib/letterAssets.js` (`LOGO`, a transparent PNG as base64).
- **Company name in the letters:** the `COMPANY_NAME` setting in `.env.local` / Vercel. It is printed as "employed with <company>". Set it to `Proton Effect Business Solutions`.
- **Who signs and the job title:** `lib/signatories.js` (one name and one job title for all letters). To change the signer, edit it there and replace the signature image (transparent PNG, base64) in `SIGNATURES` in `lib/letterAssets.js`.
- **New field** (e.g. blood group): add it to `models/Employee.js`, then to `FIELDS` in `lib/employee.js`, then add an input in `components/EmployeeForm.jsx`.
- **Font:** Inter is loaded with `next/font` in `app/layout.jsx`. Swap it for any other Google font there.

---

## Local customizations (keep these when updating)

These small edits were made by hand and are part of the project. When applying an update, make sure they are not overwritten:

| File | What was changed |
|---|---|
| `components/Sidebar.jsx` | The brand area shows the "P" mark plus the Proton Effect logo image (white version, linked from the Proton Effect website, 120x35) |
| `components/AuthLayout.jsx` | The left panel of the login page shows that logo (200x60) with the text "Manage employee details." |
| `app/login/page.jsx` | Subtitle is "For the HR team." |
| `app/(dashboard)/dashboard/page.jsx` | Subtitle is "A quick look at team." |
| `app/(dashboard)/employees/page.jsx` | Subtitle ends with "... in team" |

The logo is loaded from `https://proton-effect-website.vercel.app/assets/images/ProtonEffect%20logo.png`. If that image is ever moved or removed, put a copy of the logo in `public/` and change the `src` in the two files above.

---

## 5. Deploying (Vercel)

1. Push the code to GitHub (`.env.local` is git-ignored, don't commit it).
2. Import the repo at https://vercel.com.
3. In **Settings > Environment Variables**, add all the values from `.env.local`.
4. In Atlas **Network Access**, allow `0.0.0.0/0` (Vercel's IPs change).
5. Deploy.

---

## 6. Things to keep in mind

- **Security: what is built in**
  - Passwords are stored only as **bcrypt hashes** (cost 12). Nobody, including you, can read them back.
  - **Lockout:** 5 wrong passwords in a row lock the account for 15 minutes (the same applies to guessing the "current password" in Settings).
  - **Same error for wrong username and wrong password**, and equal response time, so attackers can't find out which usernames exist.
  - **Forced password change** on first login with the seeded/temporary password.
  - **Password rules:** at least 10 characters, a letter and a number, not your username, not a common password.
  - **Changing the password signs out every other browser** (the current one stays signed in).
  - Session cookie is `httpOnly`, `sameSite=lax` and `secure` in production. Security headers (frame blocking, nosniff, HSTS...) are set in `next.config.mjs`. Frame blocking is `SAMEORIGIN`: other websites can't embed the portal, but the portal can show its own PDFs in the document preview.
- **Security: what is still your job**
  - Always use HTTPS (Vercel does this for you). Keep `AUTH_SECRET` and `MONGODB_URI` private, and never commit `.env.local`.
  - The portal stores CNIC numbers, phone numbers and emergency contacts. Limit who has the admin password and the Atlas login.
  - Changing `AUTH_SECRET` signs everybody out (use this if a cookie ever leaks).
  - `scripts/seed.mjs` also works as the "forgot password" recovery, so whoever can run it against your database can take over the admin account. Treat access to `.env.local` accordingly.
  - There is one role (`admin`) for now. The `role` and `active` fields already exist in the user model, so a Users page (add HR staff, deactivate leavers) can be added later.
- **Non-Latin characters on the letter:** the built-in PDF fonts only support English (Latin) characters, so Urdu characters won't appear on the letter (accented names like "Zoë" are printed as "Zoe"). To support Urdu names you need to embed a Unicode font (with `@pdf-lib/fontkit`).
- **Backups:** the Atlas free tier has no automatic backups. Export important data from time to time.