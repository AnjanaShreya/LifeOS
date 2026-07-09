import { Request, Response } from "express";
import prisma from "../db/prisma.js";

export const getWorkspaces = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }

    const workspaces = await prisma.workspace.findMany({
      where: { userId }
    });
    res.json(workspaces);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const addWorkspace = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    const { name, description, icon, color } = req.body;
    if (!userId) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }
    if (!name || !description || !icon || !color) {
      res.status(400).json({ error: "Missing required fields" });
      return;
    }

    const newWs = await prisma.workspace.create({
      data: {
        id: "ws_" + Math.random().toString(36).substr(2, 9),
        userId,
        name,
        description,
        icon,
        color
      }
    });

    res.status(201).json(newWs);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const deleteWorkspace = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    const { id } = req.params;
    if (!userId) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }

    const ws = await prisma.workspace.findFirst({
      where: { id, userId }
    });
    if (!ws) {
      res.status(404).json({ error: "Workspace not found" });
      return;
    }

    // Because onDelete: Cascade is defined in schema.prisma, deleting the workspace
    // will automatically delete all associated Notes, SavedLinks, and DocumentMeta
    // records in the database.
    await prisma.workspace.delete({
      where: { id }
    });

    res.json({ message: "Workspace and associated items deleted successfully" });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

// Saved Links controller
export const getLinks = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }

    const links = await prisma.savedLink.findMany({
      where: { userId }
    });
    res.json(links);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const addLink = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    const { workspaceId, title, url, logoUrl } = req.body;
    if (!userId) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }
    if (!workspaceId || !title || !url) {
      res.status(400).json({ error: "Missing required fields" });
      return;
    }

    const newLink = await prisma.savedLink.create({
      data: {
        id: "lnk_" + Math.random().toString(36).substr(2, 9),
        userId,
        workspaceId,
        title,
        url,
        logoUrl: logoUrl || "https://lh3.googleusercontent.com/aida-public/AB6AXuCP99y07luXwJTKUHU6g_yBrcjXyWu3SPRzW1buSSSm3kN9BgQaAWX51IBLrVLkjkCjiDw_ZhS6sS3XYnPhFuNkKGtZF7hgPe6ez1xK1qRzbdo8i75fPw8AOR6xKr5H3dTJbmtztwGdL1J4wzcNY74064K-i6MRsjGEO7567kFNA4qQXmfCMs9wO_Ee1bL8OzsLfPBFrm1dy7ZQRRGOdojwnZTZjFUE_Yd7AQeOP0F0IDuf_3eqwrbimUOxe3m-jtxgc8p9NeX7"
      }
    });

    res.status(201).json(newLink);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const deleteLink = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    const { id } = req.params;
    if (!userId) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }

    const link = await prisma.savedLink.findFirst({
      where: { id, userId }
    });
    if (!link) {
      res.status(404).json({ error: "Link not found" });
      return;
    }

    await prisma.savedLink.delete({
      where: { id }
    });

    res.json({ message: "Link deleted successfully" });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

// Documents Metadata controller
export const getDocuments = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }

    const docs = await prisma.documentMeta.findMany({
      where: { userId }
    });
    res.json(docs);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const addDocument = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    const { workspaceId, fileName, fileType, fileSize } = req.body;
    if (!userId) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }
    if (!workspaceId || !fileName || !fileType) {
      res.status(400).json({ error: "Missing required fields" });
      return;
    }

    const newDoc = await prisma.documentMeta.create({
      data: {
        id: "doc_" + Math.random().toString(36).substr(2, 9),
        userId,
        workspaceId,
        fileName,
        fileType,
        fileSize: fileSize || "50 KB"
      }
    });

    res.status(201).json(newDoc);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const deleteDocument = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    const { id } = req.params;
    if (!userId) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }

    const doc = await prisma.documentMeta.findFirst({
      where: { id, userId }
    });
    if (!doc) {
      res.status(404).json({ error: "Document not found" });
      return;
    }

    await prisma.documentMeta.delete({
      where: { id }
    });

    res.json({ message: "Document deleted successfully" });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};
