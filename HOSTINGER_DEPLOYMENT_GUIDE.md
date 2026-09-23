# 🚀 Complete Hostinger Deployment Guide for IIMaspirant.in

A step-by-step guide to deploying the **IIMaspirant.in (Dashboard Main)** React + Vite Single Page Application (SPA) on Hostinger Web Hosting, Cloud Hosting, or VPS.

---

## 📋 Table of Contents
1. [Pre-Requisites & Project Overview](#1-pre-requisites--project-overview)
2. [Option A: Deploy via Hostinger File Manager (Recommended & Fastest)](#2-option-a-deploy-via-hostinger-file-manager-recommended)
3. [Option B: Deploy via Hostinger Git Auto-Deploy](#3-option-b-deploy-via-hostinger-git-auto-deploy)
4. [Critical Step: Firebase Authorized Domains](#4-critical-step-firebase-authorized-domains)
5. [Single Page Application (SPA) .htaccess Routing](#5-spa-routing--htaccess-reference)
6. [Post-Deployment Verification Checklist](#6-post-deployment-verification-checklist)

---

## 1. Pre-Requisites & Project Overview

- **Repository:** [`https://github.com/ayushhmsr/dashboard_main.git`](https://github.com/ayushhmsr/dashboard_main.git) (Branch: `main`)
- **Framework:** React 19 + Vite + Tailwind CSS
- **Backend / DB:** Google Firebase (Authentication & Cloud Firestore)
- **Target Folder on Hostinger:** `public_html/`
- **Output Directory:** `frontend/dist/`

---

## 2. Option A: Deploy via Hostinger File Manager (Recommended)

This is the simplest, most foolproof method. You build the static assets locally and upload them directly.

### Step 1: Build the Project Locally
Open your terminal in the project root directory and run:
```bash
npm run build
```
*(Or inside the `frontend/` folder: `cd frontend && npm install && npm run build`)*

This compiles all React components, styles, and assets into the **`frontend/dist/`** directory.

### Step 2: Log in to Hostinger hPanel
1. Go to [https://hpanel.hostinger.com](https://hpanel.hostinger.com) and log in.
2. Under **Websites**, find `iimaspirant.in` (or your domain) and click **Manage**.
3. In the search bar or left menu, click **File Manager**.

### Step 3: Open `public_html`
1. Navigate to the **`public_html`** directory.
2. If there is a default file named `default.php` or `index.php`, delete or rename it.

### Step 4: Upload the Contents of `frontend/dist/`
Upload **ALL files and folders from inside `frontend/dist/`** directly into `public_html/`:
- `assets/` (Folder containing compiled JS and CSS)
- `index.html`
- `.htaccess` *(Make sure "Show Hidden Files" is enabled in Hostinger File Manager)*
- `logo.png` & `logo-dark.png`

> 💡 **Tip:** You can zip the contents of `frontend/dist/` into a `dist.zip` file, upload `dist.zip` to `public_html`, and use Hostinger's **Extract** button to unpack it instantly.

---

## 3. Option B: Deploy via Hostinger Git Auto-Deploy

If you prefer deploying automatically from GitHub:

1. In **Hostinger hPanel**, search for **Git** in the left menu.
2. Click **Create Repository** and enter:
   - **Repository URL:** `https://github.com/ayushhmsr/dashboard_main.git`
   - **Branch:** `main`
   - **Install Directory:** `public_html`
3. Click **Create**. Hostinger will pull the repository.
4. If using Hostinger Node.js / SSH Terminal:
   ```bash
   cd public_html
   npm run build
   cp -r frontend/dist/* .
   ```

---

## 4. Critical Step: Firebase Authorized Domains

By default, Firebase blocks authentication (Google Sign-In, Email/Password) from unlisted domain names.

1. Open the [Firebase Console](https://console.firebase.google.com/).
2. Select the project: **`iimaspirant`**.
3. In the left navigation, click **Authentication** $\rightarrow$ go to the **Settings** tab.
4. Click **Authorized domains** $\rightarrow$ click **Add domain**.
5. Add your domain names:
   - `iimaspirant.in`
   - `www.iimaspirant.in`
   - *(Optional: your Hostinger preview URL if testing)*
6. Click **Save**.

---

## 5. SPA Routing & `.htaccess` Reference

Because React uses client-side routing (`/dashboard`, `/admin`, `/mock-test/1`, etc.), Hostinger's Apache server needs rewrite rules to route all subpaths to `index.html`.

The repository already includes this `.htaccess` file inside `frontend/public/.htaccess` (which Vite automatically copies into `frontend/dist/` on build):

```apache
<IfModule mod_rewrite.c>
  RewriteEngine On
  RewriteBase /
  RewriteRule ^index\.html$ - [L]
  RewriteCond %{REQUEST_FILENAME} !-f
  RewriteCond %{REQUEST_FILENAME} !-d
  RewriteRule . /index.html [L]
</IfModule>

# Enable Gzip compression
<IfModule mod_deflate.c>
  AddOutputFilterByType DEFLATE text/html text/plain text/xml text/css text/javascript application/javascript application/json
</IfModule>

# Cache headers for fast performance
<IfModule mod_expires.c>
  ExpiresActive On
  ExpiresByType image/jpg "access plus 1 year"
  ExpiresByType image/jpeg "access plus 1 year"
  ExpiresByType image/png "access plus 1 year"
  ExpiresByType image/svg+xml "access plus 1 year"
  ExpiresByType text/css "access plus 1 month"
  ExpiresByType application/javascript "access plus 1 month"
</IfModule>
```

---

## 6. Post-Deployment Verification Checklist

| # | Item to Test | Expected Result |
|---|---|---|
| 1 | **Home Page** | `https://iimaspirant.in` loads courses, milestones & countdown. |
| 2 | **Page Refresh Test** | Navigating to `/dashboard` and pressing browser Refresh does NOT show a 404 error. |
| 3 | **Student Registration** | Creating a student account sets status to `Pending` and shows approval notice. |
| 4 | **Admin Student Directory** | Admin can approve/revoke students, assign courses, and build mock tests. |
| 5 | **SSL Certificate** | HTTPS green lock icon is active (enable via hPanel $\rightarrow$ Security $\rightarrow$ SSL). |

---

## 📞 Support & Links
- **GitHub Repository:** [ayushhmsr/dashboard_main](https://github.com/ayushhmsr/dashboard_main)
- **Hostinger Support:** [support.hostinger.com](https://support.hostinger.com)
