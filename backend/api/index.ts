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

// Mount API Router under '/api' prefix
app.use("/api", apiRouter);

// Health check endpoint
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", service: "LifeOS Life Management on Vercel Serverless", timestamp: new Date().toISOString() });
});

export default app;
