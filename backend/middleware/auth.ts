import { Request, Response, NextFunction } from "express";
import { verifyJWT } from "../utils/crypto.js";

// Extend Express Request interface to store authenticated user details
declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        email: string;
        name: string;
      };
    }
  }
}

export const authenticateToken = (req: Request, res: Response, next: NextFunction): void => {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1]; // Bearer <token>

  if (!token) {
    res.status(401).json({ error: "Access token is missing or invalid" });
    return;
  }

  const decoded = verifyJWT(token);
  if (!decoded) {
    res.status(403).json({ error: "Token is expired or invalid" });
    return;
  }

  req.user = {
    id: decoded.id,
    email: decoded.email,
    name: decoded.name
  };

  next();
};
