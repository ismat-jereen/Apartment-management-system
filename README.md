# Apartment Management System

A full-stack web application for managing an apartment building, built for a university Web Programming course.

- **Frontend and backend:** Next.js 16 (App Router), React 19, JavaScript (no TypeScript)
- **Database:** MySQL 8 with Prisma ORM 7
- **Styling:** plain CSS (global stylesheet + CSS Modules), Lucide icons
- **Security:** bcrypt password hashing, database sessions in httpOnly cookies, role-based access

Two roles: **Admin** (manages the building) and **Resident** (owner or tenant of a flat).

---

## 1. What you need on your Windows laptop

| Tool | Check it in a terminal |
| --- | --- |
| Node.js 20.19 or newer (24 is fine) | `node -v` |
| npm | `npm -v` |
| MySQL Server 8 or newer + MySQL Workbench | Workbench connects to your local server |
| Git | `git --version` |
| VS Code | - |

You do **not** need XAMPP, PHP or Python.

---

## 2. Set up and run the project (first time)

### Step 1: Put the project folder on your laptop

Unzip `apartment-management-system.zip` to a simple path, for example `C:\Projects\apartment-management-system`.
In VS Code: **File > Open Folder** and choose that folder.
Open a terminal inside VS Code: **Terminal > New Terminal**. All commands below are typed there.

### Step 2: Create the database in MySQL Workbench

Open Workbench, connect to your local server, and run these two lines (lightning button):

```sql
SHOW VARIABLES LIKE 'port';
CREATE DATABASE apartment_db;
```

The first line shows your MySQL port (normally `3306`). The second creates an empty database for this project.

### Step 3: Tell the app your MySQL password

In the VS Code terminal:

```bash
copy .env.example .env
```

Open the new `.env` file and replace `YOUR_PASSWORD` with your MySQL root password (and `3306` if your port is different):

```
DATABASE_URL="mysql://root:YOUR_PASSWORD@localhost:3306/apartment_db"
```

If the password contains special characters, replace them: `@` becomes `%40`, `#` becomes `%23`, `:` becomes `%3A`, `/` becomes `%2F`.
Example: password `Pass@12` is written as `Pass%4012`.

`.env` is never uploaded to GitHub (it is listed in `.gitignore`).

### Step 4: Install the packages

```bash
npm install
```

Downloads Next.js, React, Prisma and the other libraries into `node_modules`, then automatically runs `prisma generate` (creates the database client code). Takes 1 to 3 minutes.

### Step 5: Create the tables

```bash
npx prisma migrate dev
```

Runs the SQL in `prisma/migrations` and creates 7 tables in `apartment_db`: User, Flat, MaintenanceRequest, Notice, Bill, Payment, Session. Refresh the Schemas panel in Workbench to see them.

### Step 6: Add sample data

```bash
npx prisma db seed
```

Creates an admin, 5 residents, 6 flats, bills for last month (paid) and this month (unpaid), maintenance requests and notices. Run it again any time to reset the database to this sample data.

### Step 7: Start the app

```bash
npm run dev
```

Open **http://localhost:3000** in your browser. Stop the server with `Ctrl + C`.

Next time you only need `npm run dev` (MySQL must be running).

---

## 3. Test accounts (after seeding)

| Role | Email | Password | Notes |
| --- | --- | --- | --- |
| Admin | admin@apartment.com | Admin@123 | Full admin panel |
| Resident | karim@example.com | Resident@123 | Tenant of flat A-2, has paid and unpaid bills |
| Resident | rahim@example.com | Resident@123 | Owner of flat A-1 |
| Resident | nusrat@example.com | Resident@123 | Owner of flat A-2 |
| Resident (pending) | sadia@example.com | Resident@123 | Cannot log in until approved |
| Resident (rejected) | tanim@example.com | Resident@123 | Sees a "rejected" message |

---

## 4. A 5-minute demo for your presentation

1. **Register:** open `/register`, sign up as a tenant of flat B-2. You are sent to the login page.
2. **Try to log in** with the new account: "waiting for admin approval".
3. **Log in as admin.** The dashboard shows the new pending approval.
4. **Residents > Pending > Approve.** The resident is approved and placed in flat B-2 automatically.
5. **Bills > Create bills:** Monthly rent, this month, all occupied flats. Then a Utility bill (e.g. Gas, 1080).
6. **Notices > New notice:** publish a notice.
7. **Log out, log in as the new resident.** See the flat, the bills and the notice.
8. **Maintenance:** submit a "Water" problem.
9. **Bills & Payments > Pay now > Confirm payment (simulated)**, then **Print receipt**.
10. **Log in as admin:** Maintenance > open the request > set "In Progress" with a note. Due Reports > see unpaid flats and the total outstanding.

---

## 5. Features and where to find them

### Admin panel (`/admin`)

| Feature | Page |
| --- | --- |
| Dashboard: total flats, residents, pending approvals, collected this month, outstanding bills, recent requests, recent registrations, 6-month payment overview | Dashboard |
| Add, edit, delete, view flats (number, floor, size, rent, owner, current tenant), search and floor filter; payment history per flat | Flats |
| View all residents, search, filter by status; approve or reject registrations; view details; assign or move a resident to a flat; delete account | Residents |
| View all maintenance requests with resident details; filter by status/category; update status (Pending, In Progress, Solved) with a note | Maintenance |
| Create, edit, delete notices; show or hide them for residents | Notices |
| Create monthly rent (uses each flat's rent), service charges and utility bills for all occupied flats or one flat; record a payment; mark a bill unpaid; delete unpaid bills; filter by month, year, type, status, flat | Bills |
| Payment history with search and filters; printable receipts | Payments |
| Monthly due report: pick month and year, see flats with unpaid bills, totals per type, grand total outstanding; filter by type and paid/unpaid; print | Due Reports |

### Resident panel (`/resident`)

| Feature | Page |
| --- | --- |
| Welcome section, personal information, flat card, this month's bills, paid and unpaid totals, maintenance status, recent notices, payment history | Dashboard |
| Flat details with owner and tenant | My Flat |
| Rent, service charges, utility bills, paid/unpaid status, filters, simulated "Pay now", payment history, view and print receipts | Bills & Payments |
| Submit a request (Water, Electricity, Lift, Other), see history, status and admin notes | Maintenance |
| All published notices | Notices |

Payments are **simulated**: no payment gateway, no real money. This is shown on the bills pages, the payment page and every receipt.

---

## 6. Project folder overview

```
apartment-management-system/
├── prisma/
│   ├── schema.prisma          Database tables and relationships
│   ├── migrations/            SQL that creates the tables
│   └── seed.js                Sample data
├── src/
│   ├── proxy.js               Sends logged-out visitors to /login
│   ├── lib/                   Shared helpers
│   │   ├── prisma.js          The one database connection
│   │   ├── auth.js            Sessions, requireAdmin(), requireResident()
│   │   ├── validation.js      Server-side form checks
│   │   ├── format.js          Money, dates and labels
│   │   └── useFormAction.js   React hook used by the forms
│   ├── actions/               Server Actions: code that changes the database
│   │   ├── auth.js            Register, login, logout
│   │   ├── flats.js           Flat CRUD
│   │   ├── residents.js       Approve, reject, assign, delete
│   │   ├── maintenance.js     Submit and update requests
│   │   ├── notices.js         Notice CRUD
│   │   └── bills.js           Bills and simulated payments
│   ├── components/
│   │   ├── layout/            Sidebar + top bar (DashboardShell)
│   │   ├── forms/             Login, Register, Flat, Notice, Maintenance, Generate bills
│   │   ├── ui/                StatCard, StatusBadge, PageHeader, buttons, messages
│   │   └── Receipt.js         Printable receipt
│   └── app/                   Pages: every folder is a URL
│       ├── (auth)/login       /login
│       ├── (auth)/register    /register
│       ├── admin/...          /admin pages (admin only)
│       └── resident/...       /resident pages (residents only)
├── .env.example               Template for your database password
├── prisma.config.mjs          Prisma settings (schema, migrations, seed)
└── package.json               Packages and scripts
```

---

## 7. How it works (short version)

1. The browser asks for a page, e.g. `/admin/flats`.
2. `src/proxy.js` checks that a session cookie exists; if not, it redirects to `/login`.
3. `src/app/admin/layout.js` calls `requireAdmin()`, which looks up the session in the `Session` table and checks the role. Residents are redirected to `/resident`.
4. The page (a Server Component) loads data with Prisma, e.g. `prisma.flat.findMany()`, and returns HTML.
5. Forms call **Server Actions** (functions in `src/actions`). They check the user again, validate the input, write to MySQL with Prisma, and refresh the page.

### Database relationships

- **User** has a role (ADMIN or RESIDENT), resident type (OWNER or TENANT) and registration status (PENDING, APPROVED, REJECTED).
- **Flat** has an optional owner and an optional current tenant, both links to User (`ownerId`, `tenantId`, each unique).
- **MaintenanceRequest** belongs to a resident (User) and their Flat.
- **Notice** belongs to the admin who wrote it.
- **Bill** belongs to a Flat; one bill per flat, type, title, month and year (unique rule).
- **Payment** belongs to exactly one Bill (one-to-one) and has a unique receipt number.
- **Session** belongs to a User and stores the hashed login token.

### Security summary

- Passwords are hashed with bcrypt; plain passwords are never stored.
- Login creates a random session token. The browser keeps it in an **httpOnly** cookie (JavaScript cannot read it); the database keeps only its SHA-256 hash.
- Every admin page and action calls `requireAdmin()`; every resident page and action calls `requireResident()`.
- Residents' queries always use their own user id and flat from the session, never ids from the URL; opening another flat's bill or receipt shows "404 Not found".
- Pending or rejected residents cannot log in; rejecting a resident also logs them out.
- All input is validated on the server. Prisma sends values as query parameters, which prevents SQL injection.
- The database password stays in `.env` on the server; it is never sent to the browser.

---

## 8. Upload the project to GitHub

1. On github.com, click **+ > New repository**, name it `apartment-management-system`, choose Private, and **do not** add a README or .gitignore. Click **Create repository** and copy its URL.
2. In the VS Code terminal (inside the project folder):

```bash
git init
git add .
git commit -m "Apartment Management System"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/apartment-management-system.git
git push -u origin main
```

If Git asks who you are, run these once and commit again:

```bash
git config --global user.name "Your Name"
git config --global user.email "you@example.com"
```

Before pushing, run `git status` and check that `.env` is **not** listed.

---

## 9. Useful commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the app at http://localhost:3000 |
| `npx prisma db seed` | Reset the database to the sample data |
| `npx prisma studio` | Browse and edit the data in your browser |
| `npx prisma migrate dev --name what-changed` | Apply a change you made in `schema.prisma` |
| `npm run build` | Check that the whole project compiles |

---

## 10. Common problems

| Problem | Fix |
| --- | --- |
| `npx : ... running scripts is disabled on this system` | Run once in PowerShell: `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` and answer `Y`. Or switch the VS Code terminal to Command Prompt. |
| `P1000: Authentication failed` | Wrong password in `.env`. Check it and encode special characters. |
| `P1001: Can't reach database server` | MySQL is not running. Press Win+R, type `services.msc`, start **MySQL80**. Check the port. |
| `P1003: Database apartment_db does not exist` | Run `CREATE DATABASE apartment_db;` in Workbench. |
| `pool failed to retrieve a connection from pool` | MySQL is stopped, or the `.env` details are wrong. |
| `datasource.url property is required` | The file must be named exactly `.env` (not `.env.txt`) and sit next to `package.json`. |
| `Cannot find module '.prisma/client'` or `@prisma/client did not initialize` | Run `npx prisma generate`. |
| `Port 3000 is in use` | Another `npm run dev` is running. Close it or use the port Next.js suggests. |
| Seed or migration is in a strange state | Run `npx prisma migrate reset` (deletes all data and recreates the tables), then `npx prisma db seed`. |
