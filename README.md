# IIMaspirant - CAT & MBA Preparation Platform (Dashboard Main)

An all-in-one ed-tech platform and management portal designed for CAT / IIM aspirants. Features authentic CBT Mock Test engines, comprehensive multi-mock cumulative analytics, personalized study dashboards, alumni mentorship networking, and a full-featured administrative control panel powered by Google Firebase. Enhanced with the **Ponytail Senior Developer Optimization Suite** for minimalist, high-performance, and resilient architecture.

---

## 🚀 Key Features

### 👨‍🎓 Aspirant & Student Features
- **Authentic CBT Mock Test Engine**:
  - Full-screen CAT-standard interface with section-wise timers (VARC, DILR, QA).
  - Question palette navigation (Mark for Review, Save & Next, Clear Response).
  - Built-in anti-cheat screen shielding and dynamic watermark protection.
  - Immediate scorecard generation with detailed answer explanations and accuracy breakdowns.
- **Cumulative Multi-Mock Leaderboard**:
  - Aggregates scores across $N$ mock tests attempted by each aspirant.
  - Multi-mock percentile calculation, average percentage, accuracy metrics, and trajectory progress delta ($\Delta$).
  - Dynamic podium ranking and global search.
- **Student Dashboard & Analytics**:
  - Target exam countdown timers and daily study milestones.
  - Enrolled courses viewer with progress tracking and lecture materials.
  - Alumni meet registrations and interactive Google Meet advisory events.
- **Student Authentication & Review Workflow**:
  - Clean Email/Password & Google Sign-In options.
  - Approval workflow: newly registered students are placed in `Pending` review until confirmed by an administrator.

### 🛡️ Admin Control Console
- **Student Directory & Access Management**:
  - View all student profiles, exam targets, and enrollment details in real-time.
  - **Approve Login**: Instant account activation and verification in Firestore.
  - **Revoke Access**: Revokes access and immediately terminates active student sessions.
  - **Add / Remove Students**: Direct management with full database synchronization.
  - **Course Assignment**: Grant or revoke specific course modules per student.
- **Mock Test Builder**:
  - Create and configure mock tests with custom sections, passages, images, question options, positive/negative marking rules, and explanations.
- **Course & Curriculum Management**:
  - Create and edit video lectures, section outlines, durations, pricing, and instructors.
- **Calendar & Alumni Meet Scheduler**:
  - Schedule official exam milestones, registration deadlines, and alumni webinars.

---

## ⚡ Ponytail Senior Developer Suite Integrated

This repository is equipped with the **Ponytail** agent optimization framework:
- **`AGENTS.md`**: Universal senior-developer guidelines enforcing YAGNI, native web standards, root-cause fixes, zero bloat, and minimal diffs.
- **Skills (`skills/`)**: Includes `/ponytail`, `/ponytail-audit`, `/ponytail-review`, `/ponytail-debt`, `/ponytail-gain`, and `/ponytail-help`.
- **Slash Commands (`commands/`)**: Pre-configured agent commands for AI tools (Antigravity, Cursor, Claude, Windsurf, OpenCode).

---

## 🛠️ Tech Stack

- **Frontend**: React 19, Vite, Tailwind CSS, Lucide / Material Symbols icons
- **Backend & Database**: Firebase Authentication, Google Cloud Firestore
- **Deployment**: Vite build, Rollup bundler, Hostinger-ready `.htaccess`

---

## 📁 Repository Structure

```
.
├── .agents/                 # Ponytail agent skills & configurations
├── .cursor/                 # Cursor AI senior-dev rule sets
├── commands/                # Ponytail slash commands
├── skills/                  # Ponytail skill definitions
├── AGENTS.md                # Senior developer guidelines
├── Hostinger_Deployment_Guide.pdf # Step-by-step PDF guide
├── frontend/
│   ├── public/              # Static assets & .htaccess
│   ├── src/
│   │   ├── components/      # UI components (AdminViews, StudentDashboard, LocalAuthCard, etc.)
│   │   ├── context/         # App state & context providers
│   │   ├── services/        # Firebase Firestore & Auth integration service
│   │   ├── utils/           # Utility functions & formatters
│   │   ├── data.js          # Default datasets & constants
│   │   ├── firebase.js      # Firebase configuration & initialization
│   │   ├── App.jsx          # Root application component & routing
│   │   └── main.jsx         # Application entry point
│   ├── package.json
│   └── vite.config.ts
├── package.json
└── README.md
```

---

## ⚡ Quick Start

### 1. Clone & Navigate
```bash
git clone https://github.com/ayushhmsr/dashboard_main.git
cd dashboard_main
```

### 2. Install Dependencies
```bash
cd frontend
npm install
```

### 3. Run Development Server
```bash
npm run dev
```

### 4. Build for Production
```bash
npm run build
```

---

## 📄 License
All rights reserved © 2026 [IIMaspirant.in](https://iimaspirant.in)
