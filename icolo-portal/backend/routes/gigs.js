import express from "express";
import Gig from "../models/Gig.js";
import GigMessage from "../models/GigMessage.js";
import { requireUser } from "../middleware/currentUser.js";
import { notify } from "../lib/notify.js";

const router = express.Router();

const populated = (q) =>
  q
    .populate("postedBy", "name department")
    .populate("applicants", "name department")
    .populate("selectedApplicant", "name department");

const isOwner = (gig, user) => gig.postedBy?.toString() === user._id.toString();

router.get("/", async (req, res) => {
  const gigs = await populated(Gig.find()).sort({ createdAt: -1 });
  res.json(gigs);
});

router.post("/", requireUser, async (req, res) => {
  const { title, description, skills } = req.body;
  if (!title) return res.status(400).json({ error: "title is required" });
  const gig = await Gig.create({
    title,
    description,
    skills: Array.isArray(skills)
      ? skills
      : (skills || "").split(",").map((s) => s.trim()).filter(Boolean),
    postedBy: req.user._id,
  });
  res.status(201).json(await populated(Gig.findById(gig._id)));
});

// Apply -> notify owner
router.post("/:id/apply", requireUser, async (req, res) => {
  const gig = await Gig.findById(req.params.id);
  if (!gig) return res.status(404).json({ error: "Gig not found" });
  const uid = req.user._id.toString();
  if (!gig.applicants.some((a) => a.toString() === uid)) {
    gig.applicants.push(req.user._id);
    await gig.save();
    await notify(gig.postedBy, {
      type: "gig",
      text: `${req.user.name} applied to your gig "${gig.title}".`,
      link: "/gigs",
      actorId: req.user._id,
    });
  }
  res.json(await populated(Gig.findById(gig._id)));
});

// Owner picks an applicant -> notify selected + the others, gig becomes filled
router.post("/:id/pick", requireUser, async (req, res) => {
  const gig = await Gig.findById(req.params.id);
  if (!gig) return res.status(404).json({ error: "Gig not found" });
  if (!isOwner(gig, req.user))
    return res.status(403).json({ error: "Only the gig owner can pick" });

  const { applicantId } = req.body;
  if (!gig.applicants.some((a) => a.toString() === applicantId))
    return res.status(400).json({ error: "That person hasn't applied" });

  gig.selectedApplicant = applicantId;
  gig.status = "filled";
  await gig.save();

  await notify(applicantId, {
    type: "gig",
    text: `You were picked for the gig "${gig.title}"!`,
    link: "/gigs",
    actorId: req.user._id,
  });
  for (const a of gig.applicants) {
    if (a.toString() !== applicantId.toString()) {
      await notify(a, {
        type: "gig",
        text: `The gig "${gig.title}" has been filled.`,
        link: "/gigs",
        actorId: req.user._id,
      });
    }
  }

  res.json(await populated(Gig.findById(gig._id)));
});

// Owner can re-open / close manually
router.patch("/:id/status", requireUser, async (req, res) => {
  const gig = await Gig.findById(req.params.id);
  if (!gig) return res.status(404).json({ error: "Gig not found" });
  if (!isOwner(gig, req.user))
    return res.status(403).json({ error: "Only the owner can change status" });
  gig.status = req.body.status;
  if (req.body.status === "open") gig.selectedApplicant = null;
  await gig.save();
  res.json(await populated(Gig.findById(gig._id)));
});

// ---- Per-applicant private chat (owner <-> one applicant) ----

router.get("/:id/messages", requireUser, async (req, res) => {
  const gig = await Gig.findById(req.params.id);
  if (!gig) return res.status(404).json({ error: "Gig not found" });
  const applicantId = req.query.applicant;
  const me = req.user._id.toString();

  // Owner may read any applicant thread; an applicant may read only their own.
  const allowed = isOwner(gig, req.user) || me === applicantId;
  if (!allowed) return res.status(403).json({ error: "Not allowed" });

  const messages = await GigMessage.find({ gig: gig._id, applicant: applicantId })
    .populate("sender", "name")
    .sort({ createdAt: 1 });
  res.json(messages);
});

router.post("/:id/messages", requireUser, async (req, res) => {
  const gig = await Gig.findById(req.params.id);
  if (!gig) return res.status(404).json({ error: "Gig not found" });
  const { applicant, text } = req.body;
  if (!text?.trim()) return res.status(400).json({ error: "text is required" });

  const owner = isOwner(gig, req.user);
  const me = req.user._id.toString();
  const allowed = owner || me === applicant;
  if (!allowed) return res.status(403).json({ error: "Not allowed" });

  const msg = await GigMessage.create({
    gig: gig._id,
    applicant,
    sender: req.user._id,
    text: text.trim(),
  });

  // Notify the other side of this thread.
  if (owner) {
    await notify(applicant, {
      type: "message",
      text: `New message about the gig "${gig.title}".`,
      link: "/gigs",
      actorId: req.user._id,
    });
  } else {
    await notify(gig.postedBy, {
      type: "message",
      text: `${req.user.name} replied about "${gig.title}".`,
      link: "/gigs",
      actorId: req.user._id,
    });
  }

  res.status(201).json(await msg.populate("sender", "name"));
});

router.delete("/:id", requireUser, async (req, res) => {
  const gig = await Gig.findById(req.params.id);
  if (!gig) return res.status(404).json({ error: "Gig not found" });
  if (!isOwner(gig, req.user))
    return res.status(403).json({ error: "Only the owner can delete" });
  await GigMessage.deleteMany({ gig: gig._id });
  await gig.deleteOne();
  res.json({ ok: true });
});

export default router;
