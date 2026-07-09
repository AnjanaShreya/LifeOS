import { Request, Response } from "express";
import prisma from "../db/prisma.js";
import { hashPassword, verifyPassword, signJWT } from "../utils/crypto.js";

export const registerUser = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, password, name, currency } = req.body;
    if (!email || !password || !name) {
      res.status(400).json({ error: "Missing required fields (email, password, name)" });
      return;
    }

    const existing = await prisma.user.findUnique({
      where: { email: email.toLowerCase() }
    });
    if (existing) {
      res.status(400).json({ error: "User already exists with this email" });
      return;
    }

    const userId = "usr_" + Math.random().toString(36).substr(2, 9);
    const passwordHash = hashPassword(password);
    
    const newUser = await prisma.user.create({
      data: {
        id: userId,
        email: email.toLowerCase(),
        passwordHash,
        name,
        profilePic: `https://lh3.googleusercontent.com/aida-public/AB6AXuDoVz4R7VMBCkfL-K0t1zqAWP2O9QnD1XkQOiflEKPUQBlsAZyRw1ByQsMPjjzcJjdVqk3Vxrq4vq55Pz6_u54PtYptbMBpc-g_Au52Claa6uzzC_1QVyQD3yHuoWz0pplPuEzXnQ4s6znBQsFMjCeYCBT0KSpSjcLRz8t7MUgvg8b3JiGxk3A7zdu48o25wzQMSzY3zZVeRvWcU3DevV5JhOHBZhUDFUoh6_NRgHBXuLfjPWdnLidZ2UqI2IakRfRH2BENsM4P`,
        tier: "Pro",
        currency: currency || "USD"
      }
    });

    const token = signJWT({ id: userId, email: newUser.email, name: newUser.name });

    res.status(201).json({
      message: "Account created successfully",
      token,
      user: {
        id: newUser.id,
        email: newUser.email,
        name: newUser.name,
        profilePic: newUser.profilePic,
        tier: newUser.tier,
        currency: newUser.currency
      }
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message || "Registration failed" });
  }
};

export const loginUser = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      res.status(400).json({ error: "Missing email or password" });
      return;
    }

    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase() }
    });
    if (!user) {
      res.status(401).json({ error: "Invalid email or password" });
      return;
    }

    const isValid = verifyPassword(password, user.passwordHash);
    if (!isValid) {
      res.status(401).json({ error: "Invalid email or password" });
      return;
    }

    const token = signJWT({ id: user.id, email: user.email, name: user.name });

    res.json({
      message: "Login successful",
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        profilePic: user.profilePic,
        tier: user.tier,
        currency: user.currency || "USD"
      }
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message || "Login failed" });
  }
};

export const getProfile = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }

    const user = await prisma.user.findUnique({
      where: { id: userId }
    });
    if (!user) {
      res.status(404).json({ error: "User not found" });
      return;
    }

    res.json({
      id: user.id,
      email: user.email,
      name: user.name,
      profilePic: user.profilePic,
      tier: user.tier,
      currency: user.currency || "USD",
      createdAt: user.createdAt.toISOString()
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const updateProfile = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    const { name, profilePic, tier } = req.body;
    if (!userId) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }

    const user = await prisma.user.findUnique({
      where: { id: userId }
    });
    if (!user) {
      res.status(404).json({ error: "User not found" });
      return;
    }

    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: {
        name: name !== undefined ? name : user.name,
        profilePic: profilePic !== undefined ? profilePic : user.profilePic,
        tier: tier !== undefined ? tier : user.tier
      }
    });

    res.json({
      message: "Profile updated successfully",
      user: {
        id: updatedUser.id,
        email: updatedUser.email,
        name: updatedUser.name,
        profilePic: updatedUser.profilePic,
        tier: updatedUser.tier,
        currency: updatedUser.currency || "USD"
      }
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};
