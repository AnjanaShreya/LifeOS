# Nexus Life Management (LifeOS) - Multi-Root Project

Welcome to Nexus Life Management. This project is structured with separate roots for the **Frontend** and **Backend** to run and deploy them independently.

---

## 🛠️ Tech Stack & Directory Structure

```
LifeOS/
├── backend/            # Express REST API Server
│   ├── server.ts       # Backend entry point
│   ├── server/         # Controllers, DB, Middleware, Routes, Utils
│   └── package.json    # Backend dependencies & dev tools
│
└── frontend/           # React 19 Client Applet (Vite 6)
    ├── src/            # Components, Views, Utilities, Context
    ├── index.html      # Client page entry
    └── package.json    # Frontend dependencies & build config
```

### Backend:
* **Express & Node.js:** Pure API server responding on port `3000`.
* **CORS:** Configured via `cors` middleware to accept client connections.
* **Google Gen AI SDK (`@google/genai`):** Context-aware workspace intelligence.
* **Development Runner:** `tsx` for execution.
* **Production Build:** Bundled to ESM using `esbuild`.

### Frontend:
* **React 19 & Vite 6:** Modern, reactive, and responsive user interface.
* **Tailwind CSS & Motion:** Sleek, glassmorphic styling and micro-animations.
* **Recharts:** Interactive financial and schedules visualizations.

---

## 💾 Database & Data Storage

This application utilizes a PostgreSQL database.
* **Database Engine:** PostgreSQL (Neon Serverless PostgreSQL recommended).
* **ORM:** Prisma ORM for database migrations and query building.
* **Security & Encryption:**
  * **AES-256-CBC:** Critical columns, such as financial transaction descriptions and notes, are encrypted prior to being stored in the database.
  * **PBKDF2 Hashing:** User passwords are encrypted with standard PBKDF2 cryptography.
  * **JWT:** Secure login sessions are verified on every API request.

---

## 🔑 Environment Variables Setup

Configure separate `.env` files in both the frontend and backend folders. You can use their respective `.env.example` templates.

### Backend (`/backend/.env`)
| Key | Description | Example / Default Value |
|---|---|---|
| `PORT` | Port where the API server will listen. | `3000` |
| `GROQ_API_KEY` | **Required.** Groq API Key for the Llama-3 AI features. | `YOUR_GROQ_API_KEY` |
| `JWT_SECRET` | Secret passphrase used to sign and verify user JWT sessions. | `nexus-super-secret-key-13579` |
| `ENCRYPTION_KEY` | 32-byte hex key used to encrypt database records. | `f4b1d6f7a8e9c0b1a2d3e4f5a6b7c8d9e0f1a2b3c4d5e6f7a8b9c0d1e2f3a4b5` |
| `CORS_ORIGIN` | Authorized origins for API client requests (separated by commas). | `http://localhost:5173` |
| `DATABASE_URL` | Neon PostgreSQL Connection string. | `postgresql://user:pass@host/db?sslmode=require` |

### Frontend (`/frontend/.env`)
| Key | Description | Example / Default Value |
|---|---|---|
| `VITE_API_URL` | The absolute URL of the backend API server. | `http://localhost:3000` |

---

## 🚀 How to Run the App (Separate Commands)

To run the full stack, you need to open two terminals and run the frontend and backend separately.

### 1. Run the Backend API
1. Navigate to the backend directory:
   ```bash
   cd backend
   ```
2. Install backend dependencies:
   ```bash
   npm install
   ```
3. Copy the template and add your environment variables:
   ```bash
   cp .env.example .env
   ```
4. Run the API in development mode:
   ```bash
   npm run dev
   ```
   *The server starts on `http://localhost:3000`.*

---

### 2. Run the Frontend UI
1. Navigate to the frontend directory:
   ```bash
   cd frontend
   ```
2. Install frontend dependencies:
   ```bash
   npm install
   ```
3. Copy the template and edit env configs:
   ```bash
   cp .env.example .env
   ```
4. Run the UI client in development mode:
   ```bash
   npm run dev
   ```
   *The client starts on `http://localhost:5173`.*

---

## 📦 Production Builds

* **Backend Production:**
  ```bash
  cd backend
  npm run build
  npm start
  ```
* **Frontend Production:**
  ```bash
  cd frontend
  npm run build
  npm run preview
  ```
