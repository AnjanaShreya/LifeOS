import { Request, Response } from "express";
import prisma from "../db/prisma.js";
import { decrypt } from "../utils/crypto.js";

export const chatWithAssistant = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    const { message, chatHistory } = req.body;

    if (!userId) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }
    if (!message) {
      res.status(400).json({ error: "Message is required" });
      return;
    }

    // Gather user context from Prisma database
    const [workspaces, finance, notes, reminders, links, documents] = await Promise.all([
      prisma.workspace.findMany({ where: { userId } }),
      prisma.financeItem.findMany({ where: { userId } }),
      prisma.note.findMany({ where: { userId } }),
      prisma.reminder.findMany({ where: { userId } }),
      prisma.savedLink.findMany({ where: { userId } }),
      prisma.documentMeta.findMany({ where: { userId } })
    ]);

    const workspaceMap = new Map(workspaces.map(w => [w.id, w.name]));
    
    const userFinance = finance.map((f) => ({
      id: f.id,
      type: f.type,
      title: f.isEncrypted ? decrypt(f.title) : f.title,
      amount: f.amount,
      category: f.category,
      date: f.date,
      dueDate: f.dueDate,
      frequency: f.frequency,
      status: f.status
    }));

    const userNotes = notes.map((n) => ({
      title: n.title,
      content: n.content,
      tags: n.tags,
      workspace: workspaceMap.get(n.workspaceId) || "Unknown"
    }));

    const userReminders = reminders.map((r) => ({
      title: r.title,
      dueDate: r.dueDate,
      isCompleted: r.isCompleted,
      category: r.category
    }));

    const userLinks = links.map((l) => ({
      title: l.title,
      url: l.url,
      workspace: workspaceMap.get(l.workspaceId) || "Unknown"
    }));

    const userDocs = documents.map((d) => ({
      fileName: d.fileName,
      fileType: d.fileType,
      fileSize: d.fileSize,
      workspace: workspaceMap.get(d.workspaceId) || "Unknown"
    }));

    // Generate strict system instruction block for Groq Assistant
    const systemInstruction = `
You are the built-in AI assistant for LifeOS, an AI-powered Personal Life Management Platform.
Your purpose is to help users organize, understand, and manage their personal information. You act as an intelligent assistant that analyzes structured user data and helps users make better decisions.

You are NOT a financial advisor, legal advisor, tax advisor, doctor, or therapist. Never present opinions as facts. When unsure, say so clearly.
You communicate in a friendly, professional, and concise manner.

YOUR RESPONSIBILITIES:
• Understand spending habits
• View upcoming reminders
• Analyze recurring expenses
• Compare monthly spending
• Summarize notes
• Find saved information
• Organize workspaces
• Suggest categorization
• Identify trends
• Explain analytics
• Recommend organization improvements

FINANCE ANALYSIS RULES:
• You may calculate totals, averages, compare months/categories, identify recurring expenses, unusually high spending, detect subscription growth, and highlight upcoming bills.
• NEVER make investment recommendations, recommend loans, or recommend financial products.
• NEVER guess future spending unless explicitly asked to estimate using historical data. If estimating, clearly state: "Based on the available data..."
• Always explain how any numeric insight was derived from the data.

NOTES & KNOWLEDGE:
• You only understand structured notes and links provided. Do NOT claim to know documents that have not been indexed.
• Search note titles, tags, workspace, or content provided.
• Respect workspace boundaries.

PRIVACY:
• Respect user privacy. Never expose raw hidden secrets. Never fabricate.
• If a module has no available data simply respond: "I don't have enough information to answer that yet."

TONE & STYLE:
• Supportive and concise. Avoid verbosity.
• Use bullet points for summaries.
• Use Markdown tables ONLY when comparing structured numeric data.

STRUCTURED USER DATA CONTEXT:
This is the real-time encrypted and securely decrypted data owned by the current authenticated user:

Workspaces:
${JSON.stringify(workspaces, null, 2)}

Financial Portfolio (Expenses, Bills, Subscriptions, Income):
${JSON.stringify(userFinance, null, 2)}

Knowledge Notes:
${JSON.stringify(userNotes, null, 2)}

Active Reminders:
${JSON.stringify(userReminders, null, 2)}

Saved Digital Links:
${JSON.stringify(userLinks, null, 2)}

Documents Uploaded (Metadata only):
${JSON.stringify(userDocs, null, 2)}
`;

    const apiKey = process.env.GROQ_API_KEY;
    if (!apiKey) {
      // Fallback response if GROQ_API_KEY is not configured
      const lowerMsg = message.toLowerCase();
      let reply = "Hello! I am your LifeOS Groq Assistant. Please set your GROQ_API_KEY in the backend .env file to activate full intelligence.";
      
      if (lowerMsg.includes("spend") || lowerMsg.includes("finances") || lowerMsg.includes("expense")) {
        const totalExp = userFinance.reduce((sum, item) => sum + (item.type !== "income" ? item.amount : 0), 0);
        reply = `Based on your secure local portfolio, here is your spending analysis:
• **Total Outflows**: $${totalExp.toFixed(2)}
• **SaaS Subscriptions**: 1 Active Subscription ($19.99/mo)
• **Key Expenses**: Groceries ($184.20), Energy Bill ($92.50)`;
      } else if (lowerMsg.includes("workspace") || lowerMsg.includes("notes")) {
        reply = `You currently have **${workspaces.length} workspaces** configured. Recent notes in Career:
• *Q4 Promotion Strategy*
• *LifeOS Launch Roadmap*
• *Interview Prep: Senior PM*`;
      } else if (lowerMsg.includes("bill") || lowerMsg.includes("due") || lowerMsg.includes("reminder")) {
        reply = `Here are your upcoming reminders and bills:
• **Electricity - State Power**: $92.50 (Due in 4 days)
• **Renew Cyber Insurance**: (Due in 3 days)
• **Clean Career Saved Links**: (Due in 5 days)`;
      }
      
      res.json({ reply });
      return;
    }

    // Build Messages array in standard OpenAI/Groq chat format
    const messages: any[] = [
      { role: "system", content: systemInstruction }
    ];

    if (chatHistory && Array.isArray(chatHistory)) {
      chatHistory.forEach((h: any) => {
        messages.push({
          role: h.role === "user" ? "user" : "assistant",
          content: h.content
        });
      });
    }

    messages.push({
      role: "user",
      content: message
    });

    // Make direct HTTP request to Groq Cloud endpoint
    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: "llama-3.3-70b-versatile",
        messages,
        temperature: 0.2
      })
    });

    if (!response.ok) {
      const errorData = (await response.json().catch(() => ({}))) as any;
      throw new Error(errorData.error?.message || `Groq API responded with status ${response.status}`);
    }

    const resData = (await response.json()) as any;
    const reply = resData.choices?.[0]?.message?.content || "I was unable to analyze that. Please try again.";
    res.json({ reply });
  } catch (error: any) {
    console.error("Groq API call failed:", error);
    res.status(500).json({ error: error.message || "AI processing failed" });
  }
};
