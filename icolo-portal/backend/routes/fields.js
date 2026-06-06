import express from "express";
import Field from "../models/Field.js";
import { requireAdmin } from "../middleware/currentUser.js";

const router = express.Router();

router.get("/", async (req, res) => {
  const fields = await Field.find().sort({ name: 1 });
  res.json(fields);
});

router.post("/", requireAdmin, async (req, res) => {
  const { name } = req.body;
  if (!name?.trim()) return res.status(400).json({ error: "name is required" });
  try {
    const field = await Field.create({ name: name.trim(), createdBy: req.user._id });
    res.status(201).json(field);
  } catch (e) {
    if (e.code === 11000) return res.status(409).json({ error: "Field already exists" });
    throw e;
  }
});

router.delete("/:id", requireAdmin, async (req, res) => {
  await Field.findByIdAndDelete(req.params.id);
  res.json({ ok: true });
});

export default router;
