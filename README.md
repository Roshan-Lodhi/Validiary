# Validiary

**Validiary** is a full-stack personal and family document vault built to securely store, organize, share, and monitor expiration dates for vital identity, vehicle, business, and health documents.

---

## Key Features

- **AI OCR Document Scanning (`Tesseract.js`)**: Automatically extracts document numbers and detects types (e.g., PAN Card, Aadhaar Card) directly from uploaded document images in the browser.
- **Role-Based Family Vault (RBAC)**: Invite family or team members with `ADMIN`, `EDITOR`, or `VIEWER` roles. Enforced both in the UI and on the Spring Boot API (`VIEWER` write requests return HTTP `403 Forbidden`).
- **Dynamic Time-Limited Share Links**: Generate revocable, read-only public links (`/shared/:token`) with configurable expiration windows (`10m`, `30m`, `1h`, or `Never Expires`) that require no login for recipients.
- **Vault Health Score & Privacy Mode**: Calculates a live vault completeness and expiration health score, highlights missing core documents, and masks sensitive document numbers behind a toggleable Privacy Mode.
- **Automated Expiry Alerts & SMTP Emails**: A Spring `@Scheduled` job scans for expiring (`<= 30 days`) and expired documents, persists alerts to MongoDB for the monochrome Notification Bell dropdown, and sends formatted HTML expiry alert emails via SMTP (with an `ADMIN`-only `POST /api/notifications/test-trigger` endpoint).
- **Cloudinary Cloud Storage**: Uploads images and PDFs to the `validiary_docs` folder on Cloudinary (`resource_type: auto`), stores HTTPS `secure_url` links, and deletes replaced or removed assets automatically.
- **Persistent Light & Dark Theme**: Global `ThemeContext` persisted to `localStorage` (`validiary-theme`), combining Validiary's `#002366` Royal Navy Blue brand palette in Light mode with high-contrast `#2563eb` / `#09090b` / `#18181b` surfaces in Dark mode.

---

## Tech Stack

### Frontend (`validiary-frontend/`)
- **Framework**: React 19, TypeScript, Vite 8
- **Styling & Motion**: Tailwind CSS v4, Framer Motion, Lucide React icons
- **HTTP, Routing & UX**: Axios, React Router DOM v7, React Hot Toast, Tesseract.js

### Backend (`src/`)
- **Framework**: Java 17, Spring Boot 3.2.3 (Web, Data MongoDB, Security, Mail)
- **Authentication**: Stateless JWT (`jjwt`) + BCrypt password hashing
- **Database & Storage**: MongoDB, Cloudinary Java SDK (`cloudinary-http44`)

---

## Project Directory Structure

```text
Validiary/
├── pom.xml
├── .gitignore
├── README.md
├── src/
│   ├── main/
│   │   ├── java/com/validiary/
│   │   │   ├── config/          # SecurityConfig (JWT + dynamic CORS), CloudinaryConfig, WebConfig
│   │   │   ├── controller/      # Auth, Document, Family, Notification, User REST controllers
│   │   │   ├── dto/             # UserLoginDTO, UserSignupDTO
│   │   │   ├── entity/          # User MongoDB entity
│   │   │   ├── model/           # Document, Notification MongoDB models
│   │   │   ├── repository/      # MongoRepository interfaces
│   │   │   ├── scheduler/       # DocumentScheduler cron job
│   │   │   ├── security/        # JwtFilter, JwtUtils
│   │   │   └── service/         # AuthService, EmailService, FileStorageService
│   │   └── resources/
│   │       └── application.properties
│   └── test/                    # JUnit 5 & MockMvc unit tests
└── validiary-frontend/
    ├── vercel.json              # SPA rewrites for Vercel deployment
    ├── .env.example             # Frontend environment template
    ├── package.json
    └── src/
        ├── api/axiosInstance.ts # Dynamic VITE_API_BASE_URL + JWT interceptor
        ├── components/          # Logo, ThemeToggle
        ├── context/             # ThemeContext (light/dark persistence)
        ├── pages/               # Login, Register, Dashboard, FamilySettings, Profile, SharedDocument
        └── utils/               # Media type detection (image / PDF)
```

---

## Environment Variables

### Frontend (`validiary-frontend/.env`)

| Variable | Description | Default / Example |
| :--- | :--- | :--- |
| `VITE_API_BASE_URL` | Base URL of the Spring Boot API | `http://localhost:8080/api` |

### Backend (Spring Boot Environment Variables)

| Variable | Description | Default |
| :--- | :--- | :--- |
| `PORT` | HTTP server port | `8080` |
| `MONGODB_URI` | MongoDB connection string | `mongodb://localhost:27017/validiary_db` |
| `JWT_SECRET` | HMAC-SHA256 signing secret (32+ characters) | Local dev fallback in `application.properties` |
| `FRONTEND_URL` | Allowed CORS origin(s) in addition to `https://*.vercel.app` | `http://localhost:5173` |
| `MAIL_HOST` | SMTP host for expiry alert emails | `smtp.gmail.com` |
| `MAIL_PORT` | SMTP port | `587` |
| `MAIL_USERNAME` | SMTP username / sender address | `""` |
| `MAIL_PASSWORD` | SMTP password or app password | `""` |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name | `""` |
| `CLOUDINARY_API_KEY` | Cloudinary API key | `""` |
| `CLOUDINARY_API_SECRET` | Cloudinary API secret | `""` |

---

## Local Setup

### 1. Clone the Repository

```bash
git clone https://github.com/Roshan-Lodhi/Validiary.git
cd Validiary
```

### 2. Run the Backend

Ensure MongoDB is running locally (or set `MONGODB_URI`), then export your Cloudinary/SMTP variables if testing uploads and emails:

```bash
mvn clean compile test
mvn spring-boot:run
```

The API starts on `http://localhost:8080`.

### 3. Run the Frontend

```bash
cd validiary-frontend
cp .env.example .env
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

---

## Production Deployment (Vercel + Backend Host)

1. Import `https://github.com/Roshan-Lodhi/Validiary.git` in **Vercel**.
2. Set **Root Directory** to `validiary-frontend`.
3. Set **Framework Preset** to `Vite`, **Build Command** to `npm run build`, and **Output Directory** to `dist`.
4. Add `VITE_API_BASE_URL` pointing to your deployed Spring Boot backend (e.g., `https://your-backend.onrender.com/api`).
5. On your backend host, configure `MONGODB_URI`, `JWT_SECRET`, `FRONTEND_URL`, `MAIL_*`, and `CLOUDINARY_*` environment variables.
