# IIMaspirant_full_stack

Comprehensive Full-Stack Platform for MBA / IIM Aspirants featuring CBT Mock Tests, Student Analytics, Community, Leaderboard, Calendar, and an Admin Management Console.

## Project Structure

```
├── backend/          # Express.js + MongoDB backend API
│   ├── src/
│   │   ├── controllers/
│   │   ├── models/
│   │   ├── routes/
│   │   └── middleware/
│   └── server.js
├── frontend/         # Vite + React 19 + Tailwind CSS frontend
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   └── ...
└── README.md
```

## Features

- **Interactive CBT Mock Engine**: Authentic CAT/MBA examination testing environment with sectional timers, palette navigation, and instant scorecards.
- **Dynamic Leaderboard & Improvement Tracker**: Tracks overall percentiles, mock scores, and percentage growth.
- **Admin Control Center**: Manage questions, mock tests, student approvals, events, and alumni sessions.
- **Student Dashboard**: Personalized performance analytics, calendar, alumni mentorship schedules, and study targets.
- **Protected Multi-Role Authentication**: JWT-based authentication with role verification.

## Getting Started

### 1. Backend Setup

```bash
cd backend
npm install
# Set up your .env file with PORT, MONGO_URI, JWT_SECRET, etc.
npm run dev
```

### 2. Frontend Setup

```bash
cd frontend
npm install
# Set up your .env file with VITE_API_URL
npm run dev
```
