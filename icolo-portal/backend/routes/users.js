import express from "express";
import User from "../models/User.js";

const router = express.Router();

// List all users (no passwords - toJSON strips them)
router.get("/", async (req, res) => {
  const users = await User.find().sort({ createdAt: -1 });
  res.json(users);
});

// Get one user
router.get("/:id", async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) return res.status(404).json({ error: "User not found" });
  res.json(user);
});

// Create a user (STEP 1: just name + password)
router.post("/", async (req, res) => {
  try {
    const { name, password, department, role } = req.body;
    if (!name || !password) {
      return res.status(400).json({ error: "name and password are required" });
    }
    const user = await User.create({ name, password, department, role });
    res.status(201).json(user);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Promote / demote (we'll lock this behind admin auth later)
router.patch("/:id/role", async (req, res) => {
  const { role } = req.body;
  const user = await User.findByIdAndUpdate(
    req.params.id,
    { role },
    { new: true }
  );
  if (!user) return res.status(404).json({ error: "User not found" });
  res.json(user);
});

// Delete a user
router.delete("/:id", async (req, res) => {
  await User.findByIdAndDelete(req.params.id);
  res.json({ ok: true });
});

export default router;
