# Validiary

**Live Demo:** - https://validiary-frontend.vercel.app/

A full-stack personal and family document vault built to securely store, organize, share, and track expiration dates for vital identity, vehicle, business, and health documents.

---

## Key Features

- **AI OCR Document Scanning (`Tesseract.js`)**: Automatically extracts document numbers and detects document types from uploaded images directly in the browser.
- **Role-Based Family Vault (RBAC)**: Invite family or team members with `ADMIN`, `EDITOR`, or `VIEWER` permissions enforced across both the UI and Spring Security APIs.
- **Time-Limited Share Links**: Generate revocable, read-only public links (`/shared/:token`) with custom expiration windows (`10m`, `30m`, `1h`, or `Never Expires`) requiring no recipient login.
- **Vault Health & Privacy Mode**: Tracks vault completeness and upcoming expirations in real time, with one-click masking for sensitive document numbers.
- **Automated Expiry Alerts & Email Reminders**: Scheduled background jobs detect expiring (`<= 30 days`) and expired documents, push in-app notifications, and dispatch HTML alerts via SMTP.
- **Cloudinary Cloud Storage**: Securely uploads images and PDFs to Cloudinary (`validiary_docs`) with automatic asset cleanup on update or deletion.
- **Light & Dark Theme**: Persistent theme switching (`localStorage`) pairing Validiary's Royal Navy Blue (`#002366`) brand identity with high-contrast dark mode surfaces.

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19, TypeScript, Vite, Tailwind CSS, Framer Motion, Axios, React Router, Tesseract.js |
| **Backend** | Java 17, Spring Boot 3.2, Spring Security (Stateless JWT + BCrypt), Spring Mail |
| **Database & Cloud** | MongoDB, Cloudinary SDK, Vercel (Frontend Hosting) |

---

## Project Structure

```text
Validiary/
├── pom.xml                  # Spring Boot dependencies
├── src/                     # Java Spring Boot backend (controllers, security, scheduler, services)
└── validiary-frontend/      # React + TypeScript + Vite frontend (deployed on Vercel)
```

---

## Local Setup

### 1. Clone the Repository
```bash
git clone [https://github.com/Roshan-Lodhi/Validiary.git](https://github.com/Roshan-Lodhi/Validiary.git)
cd Validiary
```

### 2. Start the Backend
Configure MongoDB, JWT, SMTP, and Cloudinary environment variables (or use local defaults in `src/main/resources/application.properties`), then run:
```bash
mvn spring-boot:run
```
The API runs at `http://localhost:8080`.

### 3. Start the Frontend
```bash
cd validiary-frontend
cp .env.example .env
npm install
npm run dev
```
The app runs at `http://localhost:5173`.

---

## Environment Variables

- **Frontend (`validiary-frontend/.env`)**: `VITE_API_BASE_URL` (e.g., `http://localhost:8080/api` or deployed backend URL)
- **Backend**: `PORT`, `MONGODB_URI`, `JWT_SECRET`, `FRONTEND_URL`, `MAIL_HOST`, `MAIL_PORT`, `MAIL_USERNAME`, `MAIL_PASSWORD`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
