import { Request, Response } from "express";
import prisma from "../db/prisma.js";
import { encrypt, decrypt } from "../utils/crypto.js";

// Helper to decrypt a finance item's title
const decryptFinanceItem = (item: any): any => {
  return {
    ...item,
    title: item.isEncrypted ? decrypt(item.title) : item.title,
    description: item.description && item.isEncrypted ? decrypt(item.description) : item.description
  };
};

export const getFinanceItems = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }

    const items = await prisma.financeItem.findMany({
      where: { userId }
    });

    const decryptedItems = items.map(decryptFinanceItem);
    res.json(decryptedItems);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const addFinanceItem = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    const { 
      type, title, amount, category, dueDate, date, frequency, status, description,
      refundExpectedAmount, refundExpectedDate, refundReason, refundReceived, 
      refundReceivedAmount, refundReceivedDate, refundRefNumber, refundNotes
    } = req.body;
    
    if (!userId) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }
    if (!type || !title || amount === undefined || !category) {
      res.status(400).json({ error: "Missing required fields (type, title, amount, category)" });
      return;
    }

    const encryptedTitle = encrypt(title);
    const encryptedDescription = description ? encrypt(description) : null;

    const newItem = await prisma.financeItem.create({
      data: {
        id: "fin_" + Math.random().toString(36).substr(2, 9),
        userId,
        type,
        title: encryptedTitle,
        amount: Number(amount),
        category,
        dueDate: dueDate || null,
        date: date || new Date().toISOString().split("T")[0],
        frequency: frequency || null,
        status: status || "processed",
        description: encryptedDescription,
        isEncrypted: true,
        refundExpectedAmount: refundExpectedAmount !== undefined ? Number(refundExpectedAmount) : null,
        refundExpectedDate: refundExpectedDate || null,
        refundReason: refundReason || null,
        refundReceived: refundReceived !== undefined ? Boolean(refundReceived) : null,
        refundReceivedAmount: refundReceivedAmount !== undefined ? Number(refundReceivedAmount) : null,
        refundReceivedDate: refundReceivedDate || null,
        refundRefNumber: refundRefNumber || null,
        refundNotes: refundNotes || null
      }
    });

    res.status(201).json(decryptFinanceItem(newItem));
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const updateFinanceItem = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    const { id } = req.params;
    const { 
      type, title, amount, category, dueDate, date, frequency, status, description,
      refundExpectedAmount, refundExpectedDate, refundReason, refundReceived, 
      refundReceivedAmount, refundReceivedDate, refundRefNumber, refundNotes
    } = req.body;

    if (!userId) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }

    const currentItem = await prisma.financeItem.findFirst({
      where: { id, userId }
    });
    if (!currentItem) {
      res.status(404).json({ error: "Item not found" });
      return;
    }

    const encryptedTitle = title !== undefined ? encrypt(title) : currentItem.title;
    const encryptedDescription = description !== undefined 
      ? (description ? encrypt(description) : null) 
      : currentItem.description;

    const updatedItem = await prisma.financeItem.update({
      where: { id },
      data: {
        type: type !== undefined ? type : currentItem.type,
        title: encryptedTitle,
        amount: amount !== undefined ? Number(amount) : currentItem.amount,
        category: category !== undefined ? category : currentItem.category,
        dueDate: dueDate !== undefined ? dueDate : currentItem.dueDate,
        date: date !== undefined ? date : currentItem.date,
        frequency: frequency !== undefined ? frequency : currentItem.frequency,
        status: status !== undefined ? status : currentItem.status,
        description: encryptedDescription,
        refundExpectedAmount: refundExpectedAmount !== undefined ? Number(refundExpectedAmount) : currentItem.refundExpectedAmount,
        refundExpectedDate: refundExpectedDate !== undefined ? refundExpectedDate : currentItem.refundExpectedDate,
        refundReason: refundReason !== undefined ? refundReason : currentItem.refundReason,
        refundReceived: refundReceived !== undefined ? Boolean(refundReceived) : currentItem.refundReceived,
        refundReceivedAmount: refundReceivedAmount !== undefined ? Number(refundReceivedAmount) : currentItem.refundReceivedAmount,
        refundReceivedDate: refundReceivedDate !== undefined ? refundReceivedDate : currentItem.refundReceivedDate,
        refundRefNumber: refundRefNumber !== undefined ? refundRefNumber : currentItem.refundRefNumber,
        refundNotes: refundNotes !== undefined ? refundNotes : currentItem.refundNotes,
      }
    });

    const isNowRefunded = status === "refunded" && currentItem.status !== "refunded";
    if (isNowRefunded) {
      const originalTitlePlain = currentItem.isEncrypted ? decrypt(currentItem.title) : currentItem.title;
      const refundTitle = `Refund: ${originalTitlePlain}`;
      const encryptedRefundTitle = encrypt(refundTitle);
      
      const refundDesc = `Automated refund credit logged for transaction: ${originalTitlePlain}`;
      const encryptedRefundDesc = encrypt(refundDesc);

      await prisma.financeItem.create({
        data: {
          id: "fin_" + Math.random().toString(36).substr(2, 9),
          userId,
          type: "income",
          title: encryptedRefundTitle,
          amount: refundExpectedAmount !== undefined ? Number(refundExpectedAmount) : currentItem.amount,
          category: "Income",
          date: new Date().toISOString().split("T")[0],
          status: "processed",
          description: encryptedRefundDesc,
          isEncrypted: true
        }
      });
    }

    res.json(decryptFinanceItem(updatedItem));
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const deleteFinanceItem = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    const { id } = req.params;
    if (!userId) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }

    const currentItem = await prisma.financeItem.findFirst({
      where: { id, userId }
    });
    if (!currentItem) {
      res.status(404).json({ error: "Item not found" });
      return;
    }

    await prisma.financeItem.delete({
      where: { id }
    });

    res.json({ message: "Item deleted successfully" });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};
