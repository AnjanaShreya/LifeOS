import express from "express";
import apiRouter from "./routes/api.js";
import dotenv from "dotenv";
import cors from "cors";

// Load environment variables
dotenv.config();

async function startServer() {
  const app = express();
  const PORT = process.env.PORT || 3000;

  // Enable CORS
  const allowedOrigins = [
    "http://localhost:5173",
    "capacitor://localhost",
    "http://localhost",
    "https://localhost",
    "https://localhost/",
    "https://life-os-orcin-alpha.vercel.app",
    "https://life-os-orcin-alpha.vercel.app/",
    "https://life-os-backend-zeta.vercel.app",
    "https://life-os-backend-zeta.vercel.app/"
  ];
  if (process.env.CORS_ORIGIN) {
    allowedOrigins.push(...process.env.CORS_ORIGIN.split(","));
  }

  app.use(cors({
    origin: allowedOrigins,
    credentials: true
  }));

  // Enable JSON request parsing
  app.use(express.json());

  // Mount API Router under '/api' prefix
  app.use("/api", apiRouter);

  // Health check endpoint
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", service: "LifeOS Life Management", timestamp: new Date().toISOString() });
  });

  app.listen(Number(PORT), "0.0.0.0", () => {
    console.log(`LifeOS API server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((error) => {
  console.error("Failed to start server:", error);
});
