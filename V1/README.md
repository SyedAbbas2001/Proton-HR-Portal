# Proton Effect HR Portal

Keep employee records, emergency contacts and joining dates in one place, and generate an **experience letter (PDF)** automatically from the date of joining.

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
   - `/employees/<id>`: profile page with employment, contact and emergency contact details
   - `/letters`: **Experience Letters** has its own sidebar section with its own employee list (search + status filter)
5. **Experience letter:** go to **Experience Letters** in the sidebar and click **Generate letter** on an employee. A dialog asks:
   - **Currently working:** the letter says the employee is still employed, service counted up to today.
   - **Has left the company:** pick the **last working date**. The letter shows joining date to last working date. A checkbox lets you also save that date and mark the employee as *Resigned*.

   The letter is deliberately **not** offered inside the Employees pages, and the last working date is **not** part of the add/edit form: you only need it at the moment you issue a letter.
6. **Marking someone active again:** row menu (the three dots) > *Mark as active*. This clears the saved last working date.

---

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
lib/letter.js                         experience letter layout and text       <-- edit here to change the letter
lib/letterhead.js                     letter header: band, strip and logo (vector)
lib/utils.js                          small helpers (initials, downloads...)
models/Employee.js                    employee fields (schema)                <-- add new fields here
models/User.js, userSchema.mjs        user accounts (hashed password, role, lock, session version)
scripts/seed.mjs                      `npm run seed`: first admin / password reset
app/layout.jsx                        root layout + Inter font
app/globals.css                       design system (colors and components, see :root at the top)
app/login/page.jsx                    login page (no sidebar)
app/change-password/page.jsx          forced password change after the first login
app/(dashboard)/settings/             account details + change password
app/(dashboard)/layout.jsx            wraps pages with sidebar + top bar
app/(dashboard)/dashboard/            dashboard page
app/(dashboard)/employees/            table, profile, add and edit pages
app/(dashboard)/letters/              experience letters page (employee list + generate)
app/(dashboard)/**/loading.jsx        page skeletons shown while a page loads
app/api/login, logout                 login / logout
app/api/account/me, password          who am I / change my password
app/api/employees/route.js            GET list, POST add
app/api/employees/[id]/route.js       GET, PUT (edit), PATCH (mark active), DELETE
app/api/employees/[id]/experience-letter/route.js   POST: generates the PDF
components/                           Sidebar, Topbar, Modal, Toast, LetterModal, EmployeeForm, Skeletons,
                                      EmployeesProvider (shared employee list), Pagination...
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

<<<<<<< HEAD
- **Colors:** in `app/globals.css` under `:root` (e.g. `--brand` for the orange accent, `--ink` for the sidebar). Letter colors (`ORANGE`, `NAVY`) are at the top of `lib/letterhead.js`; there each channel is the hex value divided by 255.
- **Letter text:** the `paragraphs.push(...)` lines in `lib/letter.js`.
- **Letter design (letterhead):** the header (orange band, navy strip, PROTON / EFFECT logo) is in `lib/letterhead.js`. It was redrawn as vector shapes from the supplied design, so it stays sharp when printed. The logo word "PROTON" was traced from a small screenshot, so it is a close copy, not the original artwork. If you get the official logo as an SVG or a large PNG, send it and the logo part can be replaced with the real file. Page layout (title position, margins, signature) is in `lib/letter.js`.
=======
- **Colors:** in `app/globals.css` under `:root` (e.g. `--brand` for the orange accent, `--ink` for the sidebar). Letter colors are at the top of `lib/letter.js` (`BRAND`, `NAVY`, `TEAL`); there each channel is between 0 and 1 (divide the hex value by 255).
- **Letter text:** the `paragraphs.push(...)` lines in `lib/letter.js`.
>>>>>>> origin/main
- **New field** (e.g. blood group): add it to `models/Employee.js`, then to `FIELDS` in `lib/employee.js`, then add an input in `components/EmployeeForm.jsx`.
- **Font:** Inter is loaded with `next/font` in `app/layout.jsx`. Swap it for any other Google font there.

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
  - Session cookie is `httpOnly`, `sameSite=lax` and `secure` in production. Security headers (frame blocking, nosniff, HSTS...) are set in `next.config.mjs`.
- **Security: what is still your job**
  - Always use HTTPS (Vercel does this for you). Keep `AUTH_SECRET` and `MONGODB_URI` private, and never commit `.env.local`.
  - The portal stores CNIC numbers, phone numbers and emergency contacts. Limit who has the admin password and the Atlas login.
  - Changing `AUTH_SECRET` signs everybody out (use this if a cookie ever leaks).
  - `scripts/seed.mjs` also works as the "forgot password" recovery, so whoever can run it against your database can take over the admin account. Treat access to `.env.local` accordingly.
  - There is one role (`admin`) for now. The `role` and `active` fields already exist in the user model, so a Users page (add HR staff, deactivate leavers) can be added later.
- **Non-Latin names on the letter:** the built-in PDF fonts only support English (Latin) characters, so Urdu characters won't appear on the letter (accented names like "Zoë" are printed as "Zoe"). To support Urdu names you need to embed a Unicode font (with `@pdf-lib/fontkit`).
- **Backups:** the Atlas free tier has no automatic backups. Export important data from time to time.
<<<<<<< HEAD
- **Signature image / stamp on the letter:** not added yet (the signature is a line with the signatory's name). A signature or stamp PNG can be placed in `lib/letter.js` with `pdf.embedPng(...)`.
=======
- **Logo/signature on the letter:** the letter is text-only for now. A logo or signature image can be added in `lib/letter.js` with `pdf.embedPng(...)`. On Vercel it's best to embed the image in the code (base64) or fetch it from a URL.
>>>>>>> origin/main
