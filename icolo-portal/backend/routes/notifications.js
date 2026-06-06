import express from "express";
import Notification from "../models/Notification.js";
import { requireUser } from "../middleware/currentUser.js";

const router = express.Router();

// List my notifications (newest first) + unread count
router.get("/", requireUser, async (req, res) => {
  const items = await Notification.find({ recipient: req.user._id })
    .sort({ createdAt: -1 })
    .limit(50);
  const unread = items.filter((n) => !n.read).length;
  res.json({ items, unread });
});

// Mark one read
router.patch("/:id/read", requireUser, async (req, res) => {
  await Notification.updateOne(
    { _id: req.params.id, recipient: req.user._id },
    { read: true }
  );
  res.json({ ok: true });
});

// Mark all read
router.patch("/read-all", requireUser, async (req, res) => {
  await Notification.updateMany(
    { recipient: req.user._id, read: false },
    { read: true }
  );
  res.json({ ok: true });
});

export default router;
