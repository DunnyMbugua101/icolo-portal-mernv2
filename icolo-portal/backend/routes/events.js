import express from "express";
import Event from "../models/Event.js";
import { requireUser } from "../middleware/currentUser.js";

const router = express.Router();

router.get("/", async (req, res) => {
  const events = await Event.find()
    .populate("createdBy", "name")
    .sort({ date: 1 });
  res.json(events);
});

router.post("/", requireUser, async (req, res) => {
  const { title, description, date, type } = req.body;
  if (!title || !date)
    return res.status(400).json({ error: "title and date are required" });
  const event = await Event.create({
    title,
    description,
    date,
    type,
    createdBy: req.user._id,
  });
  res.status(201).json(await event.populate("createdBy", "name"));
});

router.delete("/:id", requireUser, async (req, res) => {
  await Event.findByIdAndDelete(req.params.id);
  res.json({ ok: true });
});

export default router;
