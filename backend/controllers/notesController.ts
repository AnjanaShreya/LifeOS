import { Request, Response } from "express";
import prisma from "../db/prisma.js";

export const getNotes = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }

    const notes = await prisma.note.findMany({
      where: { userId }
    });
    res.json(notes);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const addNote = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    const { workspaceId, title, content, tags } = req.body;
    if (!userId) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }
    if (!workspaceId || !title) {
      res.status(400).json({ error: "Missing required fields (workspaceId, title)" });
      return;
    }

    const newNote = await prisma.note.create({
      data: {
        id: "note_" + Math.random().toString(36).substr(2, 9),
        userId,
        workspaceId,
        title,
        content: content || "",
        tags: tags || []
      }
    });

    res.status(201).json(newNote);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const updateNote = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    const { id } = req.params;
    const { title, content, tags, workspaceId } = req.body;
    if (!userId) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }

    const note = await prisma.note.findFirst({
      where: { id, userId }
    });
    if (!note) {
      res.status(404).json({ error: "Note not found" });
      return;
    }

    const updated = await prisma.note.update({
      where: { id },
      data: {
        title: title !== undefined ? title : note.title,
        content: content !== undefined ? content : note.content,
        tags: tags !== undefined ? tags : note.tags,
        workspaceId: workspaceId !== undefined ? workspaceId : note.workspaceId
      }
    });

    res.json(updated);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const deleteNote = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    const { id } = req.params;
    if (!userId) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }

    const note = await prisma.note.findFirst({
      where: { id, userId }
    });
    if (!note) {
      res.status(404).json({ error: "Note not found" });
      return;
    }

    await prisma.note.delete({
      where: { id }
    });

    res.json({ message: "Note deleted successfully" });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};
