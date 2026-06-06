import express from "express";
import Message from "../models/Message.js";
import { requireUser } from "../middleware/currentUser.js";

const router = express.Router();

// Get messages for a channel (?channel=general)
router.get("/", async (req, res) => {
  const channel = req.query.channel || "general";
  const messages = await Message.find({ channel })
    .populate("sender", "name department")
    .sort({ createdAt: 1 })
    .limit(200);
  res.json(messages);
});

router.post("/", requireUser, async (req, res) => {
  const { channel, text } = req.body;
  if (!text || !text.trim())
    return res.status(400).json({ error: "text is required" });
  const message = await Message.create({
    channel: channel || "general",
    text: text.trim(),
    sender: req.user._id,
  });
  res.status(201).json(await message.populate("sender", "name department"));
});

export default router;
