# Parent–Teacher Communication App (`mobile-app-project`)

A full-stack, cross-platform mobile and web application built with **Expo (React Native)**, a **PHP (PDO) RESTful API**, and a **MySQL 8** relational database.

It bridges the communication gap between **parents**, **teachers**, and **school administrators** by bringing student attendance, academic progress, direct messaging, and school announcements into one organized platform tailored for secondary schools (supporting **O-Level S.1–S.4** and **A-Level S.5–S.6** streams with **Ugandan UNEB grading**).

---

## What the Project Does

The application provides three role-based portals behind a unified JWT-authenticated login screen:

### 1. Parent Portal (`(parent)`)
- **Dashboard (`index.jsx`)**: Displays a personalized greeting, a switcher for multiple linked children, quick attendance percentages, latest assessment grades, and recent school announcements.
- **Student Profile & History (`student-profile.jsx`)**: Shows detailed student records, admission numbers, assigned class/stream, homeroom teacher, and academic history.
- **Academic Progress (`progress.jsx`)**: Lets parents track their children's subject marks, UNEB grades, and teacher remarks.
- **Attendance History (`attendance.jsx`)**: Provides day-by-day attendance logs (present, absent, late) with teacher remarks.
- **Direct Messaging (`messaging.jsx`)**: 1-on-1 chat with teachers and school staff, complete with unread message badges.
- **School Feed & Notifications (`notifications.jsx`)**: Displays school-wide and class-specific announcements plus an in-app notification center.

### 2. Teacher Portal (`(teacher)`)
- **Multi-Class Stream Switcher (`TeacherClassContext` / `ActiveClassSelector`)**: Allows teachers assigned to multiple classes (e.g., *Senior 1 East*, *Senior 3 Science*, *Senior 5 PCM*) to switch their active class context across screens.
- **Roll-Call Attendance (`attendance.jsx`)**: Stream-scoped student roster with search filtering, batch attendance submission (`record_batch_attendance.php`), and automated parent alerts.
- **Marks & Progress / UNEB Gradebook (`progress.jsx`)**: Stream-scoped assessment entry (`BOT`, `MOT`, `EOT`, `Continuous`) with live Ugandan UNEB grade calculation (**O-Level `D1–F9`** and **A-Level `A–F`**) and recent post logs.
- **Parent Chat Inbox (`messaging.jsx`)**: Direct messaging with parents and school contacts.
- **Noticeboard (`notifications.jsx`)**: View school bulletins and publish class-scoped announcements to parents.

### 3. Admin Hub (`(admin)`)
- **System Overview (`index.jsx`)**: Live dashboard metrics for total classes, students, teachers, parents, and staff, plus quick creation of S.1–S.6 class streams.
- **User & Academic Management**: Dedicated screens to manage **Teachers** (`teachers.jsx`), **Parents** (`parents.jsx`), **Students** (`students.jsx`), classes, and parent–student / teacher–class links.
- **System Bulletins (`notifications.jsx`)**: Broadcast announcements targeted to everyone, parents only, or teachers only.

### Shared Features
- **Authentication & Security**: Email/password login with PHP `password_verify()` (Bcrypt) and JWT bearer tokens stored via `AsyncStorage`, plus quick demo login buttons on the login screen.
- **Near-Real-Time Sync (`SyncContext.jsx`)**: Polls unread message and notification counts every 15 seconds to keep tab badges and the notification modal up to date.
- **Self-Service Profile Management (`ProfileEditModal.jsx`)**: Users can update their profile details and change their password.

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Mobile & Web Frontend** | React Native `0.88.0`, React `19.3.0`, Expo SDK `~58.0.0`, Expo Router (file-based routing) |
| **Backend API** | PHP `8.2` (PDO REST API, custom JWT helper, CORS & role-based auth middleware) |
| **Database** | MySQL `8` (`InnoDB`, 19 normalized tables with foreign keys and audit logging) |
| **Deployment Config** | Docker (`Dockerfile`) and Render blueprint (`render.yaml`) for API + static web export |

---

## Repository Structure

```text
.
├── parent-teacher-app/             # Expo (React Native) mobile & web client
│   ├── app.json                    # Expo app metadata & router configuration
│   ├── package.json                # Frontend dependencies and run scripts
│   └── src/
│       ├── app/
│       │   ├── login.jsx           # Login screen with API auth & demo role buttons
│       │   ├── (parent)/           # Parent tabs & student profile screens
│       │   ├── (teacher)/          # Teacher tabs (attendance, UNEB marks, chat, notices)
│       │   └── (admin)/            # Admin hub & user/class management screens
│       ├── components/             # Reusable UI, modals (notifications, profile, OTP), tabs
│       ├── constants/              # API base URL auto-detection (api.js) & theme tokens
│       ├── context/                # AuthContext, SyncContext, TeacherClassContext, ThemeContext
│       └── services/               # REST API client wrappers (api.js, auth.js, parent.js, notifications.js)
│
├── parent-teacher-backend/         # PHP REST API & database assets
│   ├── index.php                   # Root health & DB connectivity endpoint
│   ├── config/database.php         # PDO MySQL connection (Render env vars + local XAMPP fallback)
│   ├── helpers/response.php        # Standardized JSON response helpers
│   ├── middleware/auth.php         # JWT bearer authentication & role checks
│   ├── models/                     # Database query helpers (users, students, attendance, progress, etc.)
│   ├── api/                        # Modular endpoints (auth, parent, teacher, admin, attendance, progress, messaging, notifications)
│   ├── sql/parent_teacher_app.sql  # Full MySQL schema (19 tables) + demo seed data
│   ├── scripts/                    # Database audit, migration, and API test scripts
│   └── Dockerfile                  # PHP 8.2 Apache container setup
│
├── PROJECT_ROADMAP.md              # 28-phase architectural specification & progress checklist
├── render.yaml                     # Render deployment configuration (backend Docker + static web)
└── README.md                       # Project overview (this file)
```

---

## Getting Started (Local Development)

### Prerequisites
- **Node.js** and **npm**
- **XAMPP** (or any local Apache + PHP 8+ + MySQL 8 server)
- **Expo Go** on Android/iOS (or a web browser / emulator)

### 1. Set Up the Database & PHP Backend
1. Start **Apache** and **MySQL** in XAMPP.
2. Place or symlink `parent-teacher-backend/` inside your Apache web root (e.g., `htdocs/parent-teacher-backend`), so the API is reachable at `http://localhost/parent-teacher-backend/api`.
3. Import `parent-teacher-backend/sql/parent_teacher_app.sql` into MySQL (via phpMyAdmin or the MySQL CLI). This creates the `parent_teacher_app` database, all 19 tables, and sample demo data.
4. Check `parent-teacher-backend/config/database.php` if your MySQL credentials differ from the local defaults (`host: 127.0.0.1`, `db: parent_teacher_app`, `user: root`, password `root` or empty `''`).
5. Verify the backend is running by visiting `http://localhost/parent-teacher-backend/index.php` or `http://localhost/parent-teacher-backend/api/health.php`.

### 2. Run the Expo Frontend
1. Install dependencies:
   ```bash
   cd parent-teacher-app
   npm install
   ```
2. Start the Expo development server:
   ```bash
   npx expo start
   ```
3. Launch the app:
   - Press `w` for **Web** (connects to `http://localhost/parent-teacher-backend/api`).
   - Scan the QR code with **Expo Go** on a phone connected to the same Wi-Fi network (`src/constants/api.js` automatically detects your PC's local IP from Metro, with a configurable fallback IP).

---

## Demo Accounts

The seed script (`parent_teacher_app.sql`) includes ready-to-use demo accounts (password for all accounts is `password`):

| Role | Email | Password | Seeded Profile |
| :--- | :--- | :--- | :--- |
| **Admin** | `admin@example.com` | `password` | System Administrator |
| **Teacher** | `teacher@example.com` | `password` | Sarah Connor (`EMP10024`) |
| **Parent** | `parent@example.com` | `password` | John Doe Sr. (Parent of Jimmy & Alice) |
