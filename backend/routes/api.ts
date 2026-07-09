import { Router } from "express";
import { registerUser, loginUser, getProfile, updateProfile } from "../controllers/authController.js";
import { getFinanceItems, addFinanceItem, deleteFinanceItem, updateFinanceItem } from "../controllers/financeController.js";
import { 
  getWorkspaces, addWorkspace, deleteWorkspace,
  getLinks, addLink, deleteLink,
  getDocuments, addDocument, deleteDocument 
} from "../controllers/workspaceController.js";
import { getNotes, addNote, updateNote, deleteNote } from "../controllers/notesController.js";
import { getReminders, addReminder, toggleReminder, deleteReminder, updateReminder } from "../controllers/reminderController.js";
import { chatWithAssistant } from "../controllers/aiController.js";
import { authenticateToken } from "../middleware/auth.js";

const router = Router();

// ==========================================
// AUTH MODULE
// ==========================================
router.post("/auth/register", registerUser);
router.post("/auth/login", loginUser);
router.get("/auth/profile", authenticateToken, getProfile);
router.put("/auth/profile", authenticateToken, updateProfile);

// ==========================================
// FINANCE MODULE
// ==========================================
router.get("/finance", authenticateToken, getFinanceItems);
router.post("/finance", authenticateToken, addFinanceItem);
router.put("/finance/:id", authenticateToken, updateFinanceItem);
router.delete("/finance/:id", authenticateToken, deleteFinanceItem);

// ==========================================
// WORKSPACES MODULE
// ==========================================
router.get("/workspaces", authenticateToken, getWorkspaces);
router.post("/workspaces", authenticateToken, addWorkspace);
router.delete("/workspaces/:id", authenticateToken, deleteWorkspace);

// SAVED LINKS
router.get("/links", authenticateToken, getLinks);
router.post("/links", authenticateToken, addLink);
router.delete("/links/:id", authenticateToken, deleteLink);

// DOCUMENTS METADATA
router.get("/documents", authenticateToken, getDocuments);
router.post("/documents", authenticateToken, addDocument);
router.delete("/documents/:id", authenticateToken, deleteDocument);

// ==========================================
// NOTES MODULE
// ==========================================
router.get("/notes", authenticateToken, getNotes);
router.post("/notes", authenticateToken, addNote);
router.put("/notes/:id", authenticateToken, updateNote);
router.delete("/notes/:id", authenticateToken, deleteNote);

// ==========================================
// REMINDERS MODULE
// ==========================================
router.get("/reminders", authenticateToken, getReminders);
router.post("/reminders", authenticateToken, addReminder);
router.patch("/reminders/:id/toggle", authenticateToken, toggleReminder);
router.put("/reminders/:id", authenticateToken, updateReminder);
router.delete("/reminders/:id", authenticateToken, deleteReminder);

// ==========================================
// AI ASSISTANT MODULE
// ==========================================
router.post("/ai/chat", authenticateToken, chatWithAssistant);

// ==========================================
// SWAGGER OPENAPI 3.0 SPEC DOCUMENTATION
// ==========================================
router.get("/docs", (req, res) => {
  const swaggerSpec = {
    openapi: "3.0.0",
    info: {
      title: "LifeOS Life Management API",
      version: "1.0.0",
      description: "Secure, encrypted REST API backend powering the LifeOS personal dashboard and workspace ecosystem, including JWT auth, AES financial vaults, and AI endpoints."
    },
    servers: [
      {
        url: "/api",
        description: "Standard relative base URL"
      }
    ],
    paths: {
      "/auth/register": {
        post: {
          summary: "Register new account",
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    name: { type: "string" },
                    email: { type: "string" },
                    password: { type: "string" }
                  },
                  required: ["name", "email", "password"]
                }
              }
            }
          },
          responses: {
            "201": { description: "User registered and seeded successfully" }
          }
        }
      },
      "/auth/login": {
        post: {
          summary: "Authenticate credentials",
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    email: { type: "string" },
                    password: { type: "string" }
                  },
                  required: ["email", "password"]
                }
              }
            }
          },
          responses: {
            "200": { description: "Returns profile details and JWT token" }
          }
        }
      },
      "/finance": {
        get: {
          summary: "Get decrypted financial list",
          security: [{ BearerAuth: [] }],
          responses: { "200": { description: "Slices of expenses, bills, subscriptions" } }
        },
        post: {
          summary: "Securely encrypt and log transaction",
          security: [{ BearerAuth: [] }],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    type: { type: "string", enum: ["expense", "bill", "recurring", "subscription", "insurance", "income"] },
                    title: { type: "string" },
                    amount: { type: "number" },
                    category: { type: "string" }
                  }
                }
              }
            }
          }
        }
      },
      "/ai/chat": {
        post: {
          summary: "Contextual chat with LifeOS Groq Assistant",
          security: [{ BearerAuth: [] }],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    message: { type: "string" }
                  }
                }
              }
            }
          }
        }
      }
    },
    components: {
      securitySchemes: {
        BearerAuth: {
          type: "http",
          scheme: "bearer",
          bearerFormat: "JWT"
        }
      }
    }
  };
  res.json(swaggerSpec);
});

export default router;
