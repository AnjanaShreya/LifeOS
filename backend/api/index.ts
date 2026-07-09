import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import apiRouter from "../routes/api.js";

// Load environment variables
dotenv.config();

const app = express();

// Enable CORS
app.use(cors({
  origin: process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(",") : "*",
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
