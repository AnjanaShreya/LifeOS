import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import apiRouter from "../routes/api.js";

// Load environment variables
dotenv.config();

const app = express();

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

// Mount API Router under both '/api' and '/' to handle Vercel path-prefix stripping variations
app.use("/api", apiRouter);
app.use("/", apiRouter);

// Health check handler
const handleHealth = (req: express.Request, res: express.Response) => {
  res.json({ 
    status: "ok", 
    service: "LifeOS Life Management on Vercel Serverless", 
    timestamp: new Date().toISOString() 
  });
};

app.get("/api/health", handleHealth);
app.get("/health", handleHealth);
app.get("/", handleHealth);

export default app;
