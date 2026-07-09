import { Request, Response } from "express";
import prisma from "../db/prisma.js";

export const getReminders = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }

    const reminders = await prisma.reminder.findMany({
      where: { userId }
    });
    res.json(reminders);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const addReminder = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    const { title, dueDate, category, amount } = req.body;
    if (!userId) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }
    if (!title || !dueDate) {
      res.status(400).json({ error: "Missing required fields (title, dueDate)" });
      return;
    }

    const newRem = await prisma.reminder.create({
      data: {
        id: "rem_" + Math.random().toString(36).substr(2, 9),
        userId,
        title,
        dueDate,
        category: category || "General",
        amount: amount !== undefined ? parseFloat(amount) : null,
        isCompleted: false
      }
    });

    res.status(201).json(newRem);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const toggleReminder = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    const { id } = req.params;
    if (!userId) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }

    const currentRem = await prisma.reminder.findFirst({
      where: { id, userId }
    });
    if (!currentRem) {
      res.status(404).json({ error: "Reminder not found" });
      return;
    }

    const updated = await prisma.reminder.update({
      where: { id },
      data: {
        isCompleted: !currentRem.isCompleted
      }
    });

    res.json(updated);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const deleteReminder = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    const { id } = req.params;
    if (!userId) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }

    const currentRem = await prisma.reminder.findFirst({
      where: { id, userId }
    });
    if (!currentRem) {
      res.status(404).json({ error: "Reminder not found" });
      return;
    }

    await prisma.reminder.delete({
      where: { id }
    });

    res.json({ message: "Reminder deleted successfully" });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const updateReminder = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    const { id } = req.params;
    const { title, dueDate, category, isCompleted, amount } = req.body;

    if (!userId) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }

    const currentRem = await prisma.reminder.findFirst({
      where: { id, userId }
    });
    if (!currentRem) {
      res.status(404).json({ error: "Reminder not found" });
      return;
    }

    const updated = await prisma.reminder.update({
      where: { id },
      data: {
        title: title !== undefined ? title : currentRem.title,
        dueDate: dueDate !== undefined ? dueDate : currentRem.dueDate,
        category: category !== undefined ? category : currentRem.category,
        isCompleted: isCompleted !== undefined ? isCompleted : currentRem.isCompleted,
        amount: amount !== undefined ? (amount === null ? null : parseFloat(amount)) : currentRem.amount,
      }
    });

    res.json(updated);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};
