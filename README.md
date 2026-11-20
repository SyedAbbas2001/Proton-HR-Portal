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
|---|---|
| `MONGODB_URI` | The connection string from above |
| `HR_USERNAME` / `HR_PASSWORD` | The HR login. **Use a strong password** |
| `AUTH_SECRET` | Long random text. Generate with: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` |
| `COMPANY_NAME` | Name in the letter header (default: Proton Effect) |
| `HR_SIGNATORY` | Name/designation under the signature on the letter |

### Step 3: Run it
```bash
npm install
npm run dev
```
Open http://localhost:3000, sign in, and add your first employee.

---

## 2. How it works

```
Browser (login) --> middleware.js (cookie check) --> page / API
```

1. **Login:** `/login` sends the username and password to `/api/login`. If correct, a signed cookie (`hr_session`, valid for 8 hours) is set.
2. **middleware.js** checks the cookie before every request. Without it, pages redirect to `/login` and APIs return `401`. So **nobody can see data without logging in**.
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
lib/auth.js                           create / verify the login token
lib/duration.js                       years-months calculation + date formatting
lib/employee.js                       clean form data + date validation
lib/letter.js                         experience letter PDF design and text   <-- edit here to change the letter
lib/utils.js                          small helpers (initials, downloads...)
models/Employee.js                    employee fields (schema)                <-- add new fields here
app/layout.jsx                        root layout + Inter font
app/globals.css                       design system (colors and components, see :root at the top)
app/login/page.jsx                    login page (no sidebar)
app/(dashboard)/layout.jsx            wraps pages with sidebar + top bar
app/(dashboard)/dashboard/            dashboard page
app/(dashboard)/employees/            table, profile, add and edit pages
app/(dashboard)/letters/              experience letters page (employee list + generate)
app/(dashboard)/**/loading.jsx        page skeletons shown while a page loads
app/api/login, logout                 login / logout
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

- **Colors:** in `app/globals.css` under `:root` (e.g. `--brand` for the orange accent, `--ink` for the sidebar). Letter colors are at the top of `lib/letter.js` (`BRAND`, `NAVY`, `TEAL`); there each channel is between 0 and 1 (divide the hex value by 255).
- **Letter text:** the `paragraphs.push(...)` lines in `lib/letter.js`.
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

- **Security:** this app stores CNIC numbers, phone numbers and emergency contacts. Always run it over HTTPS (Vercel does this for you) and don't share `HR_PASSWORD`. There is currently one shared admin account; if several HR people need their own logins, the next step is NextAuth or a users collection.
- **Non-Latin names on the letter:** the built-in PDF fonts only support English (Latin) characters, so Urdu characters won't appear on the letter (accented names like "Zoë" are printed as "Zoe"). To support Urdu names you need to embed a Unicode font (with `@pdf-lib/fontkit`).
- **Backups:** the Atlas free tier has no automatic backups. Export important data from time to time.
- **Logo/signature on the letter:** the letter is text-only for now. A logo or signature image can be added in `lib/letter.js` with `pdf.embedPng(...)`. On Vercel it's best to embed the image in the code (base64) or fetch it from a URL.
