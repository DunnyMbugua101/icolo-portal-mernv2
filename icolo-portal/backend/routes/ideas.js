import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import fs from "fs";
import multer from "multer";
import Idea from "../models/Idea.js";
import IdeaMessage from "../models/IdeaMessage.js";
import { requireUser, requireAdmin } from "../middleware/currentUser.js";
import { notify } from "../lib/notify.js";

const router = express.Router();

// ---------- Upload setup ----------
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const UPLOAD_ROOT = path.join(__dirname, "../uploads");

["images", "presentations"].forEach((d) =>
  fs.mkdirSync(path.join(UPLOAD_ROOT, d), { recursive: true })
);

function diskStorage(subdir) {
  return multer.diskStorage({
    destination: path.join(UPLOAD_ROOT, subdir),
    filename: (req, file, cb) => {
      const safe = file.originalname.replace(/\s+/g, "_");
      cb(null, `${Date.now()}-${safe}`);
    },
  });
}

const uploadImage = multer({
  storage: diskStorage("images"),
  limits: { fileSize: 8 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith("image/")) cb(null, true);
    else cb(new Error("Images only"));
  },
});

const uploadPresentation = multer({
  storage: diskStorage("presentations"),
  limits: { fileSize: 50 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const ok = [".ppt", ".pptx", ".pdf", ".key"].some((ext) =>
      file.originalname.toLowerCase().endsWith(ext)
    );
    if (ok) cb(null, true);
    else cb(new Error("Unsupported file type"));
  },
});

// ---------- Helpers ----------
const populated = (q) =>
  q
    .populate("submittedBy", "name department role")
    .populate("ratings.user", "name");

const chatUnlocked = (idea) => idea.status !== "new";

function canAccessThread(idea, user) {
  if (!user) return false;
  if (user.role === "admin") return true;
  return idea.submittedBy?.toString() === user._id.toString();
}

// ---------- Routes ----------

// Leaderboard — MUST be before /:id
router.get("/leaderboard", async (req, res) => {
  const year = parseInt(req.query.year) || new Date().getFullYear();
  const start = new Date(`${year}-01-01T00:00:00.000Z`);
  const end = new Date(`${year + 1}-01-01T00:00:00.000Z`);

  const ideas = await Idea.find({ createdAt: { $gte: start, $lt: end } })
    .populate("submittedBy", "name department role")
    .populate("ratings.user", "name");

  const map = {};
  for (const idea of ideas) {
    const u = idea.submittedBy;
    if (!u) continue;
    const k = u._id.toString();
    if (!map[k]) {
      map[k] = {
        user: u,
        adminStars: 0,
        totalRatingSum: 0,
        ratingCount: 0,
        count: 0,
      };
    }
    map[k].adminStars += idea.adminStars || 0;
    map[k].count += 1;
    map[k].totalRatingSum += idea.avgRating || 0;
    map[k].ratingCount += idea.ratings?.length || 0;
  }

  const entries = Object.values(map)
    .map((e) => ({
      user: e.user,
      adminStars: e.adminStars,
      count: e.count,
      ratingCount: e.ratingCount,
      avgCommunity:
        e.count > 0
          ? Math.round((e.totalRatingSum / e.count) * 10) / 10
          : 0,
    }))
    .sort((a, b) => b.adminStars - a.adminStars || b.avgCommunity - a.avgCommunity);

  res.json(entries);
});

// List all
router.get("/", async (req, res) => {
  const ideas = await populated(Idea.find()).sort({ createdAt: -1 });
  res.json(ideas);
});

// Get one
router.get("/:id", async (req, res) => {
  const idea = await populated(Idea.findById(req.params.id));
  if (!idea) return res.status(404).json({ error: "Idea not found" });
  res.json(idea);
});

// Create
router.post("/", requireUser, async (req, res) => {
  const { title, description, category } = req.body;
  if (!title) return res.status(400).json({ error: "title is required" });
  const idea = await Idea.create({
    title,
    description,
    category,
    submittedBy: req.user._id,
  });
  res.status(201).json(await populated(Idea.findById(idea._id)));
});

// Upload cover image
router.post("/:id/image", requireUser, uploadImage.single("image"), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: "No file uploaded" });
  const idea = await Idea.findById(req.params.id);
  if (!idea) return res.status(404).json({ error: "Idea not found" });

  const isOwner = idea.submittedBy?.toString() === req.user._id.toString();
  if (!isOwner && req.user.role !== "admin") return res.status(403).json({ error: "Not allowed" });

  // Remove old image file if it exists
  if (idea.imageUrl) {
    const old = path.join(UPLOAD_ROOT, idea.imageUrl.replace(/^\/uploads\//, ""));
    fs.unlink(old, () => {});
  }

  idea.imageUrl = `/uploads/images/${req.file.filename}`;
  await idea.save();
  res.json(await populated(Idea.findById(idea._id)));
});

// Upload presentation
router.post("/:id/presentation", requireUser, uploadPresentation.single("presentation"), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: "No file uploaded" });
  const idea = await Idea.findById(req.params.id);
  if (!idea) return res.status(404).json({ error: "Idea not found" });

  const isOwner = idea.submittedBy?.toString() === req.user._id.toString();
  if (!isOwner && req.user.role !== "admin") return res.status(403).json({ error: "Not allowed" });

  // Remove old presentation file if it exists
  if (idea.presentationUrl) {
    const old = path.join(UPLOAD_ROOT, idea.presentationUrl.replace(/^\/uploads\//, ""));
    fs.unlink(old, () => {});
  }

  idea.presentationUrl = `/uploads/presentations/${req.file.filename}`;
  idea.presentationName = req.file.originalname;
  await idea.save();
  res.json(await populated(Idea.findById(idea._id)));
});

// Update status (admin) — unlocks the private chat
router.patch("/:id/status", requireAdmin, async (req, res) => {
  const { status } = req.body;
  const idea = await Idea.findByIdAndUpdate(req.params.id, { status }, { new: true });
  if (!idea) return res.status(404).json({ error: "Idea not found" });

  await notify(idea.submittedBy, {
    type: "idea",
    text: `Your innovation "${idea.title}" is now ${status.replace("_", " ")}.`,
    link: "/ideas",
    actorId: req.user._id,
  });

  res.json(await populated(Idea.findById(idea._id)));
});

// Admin awards rank stars
router.patch("/:id/admin-stars", requireAdmin, async (req, res) => {
  const stars = Math.max(0, Math.min(5, Number(req.body.stars) || 0));
  const idea = await Idea.findByIdAndUpdate(req.params.id, { adminStars: stars }, { new: true });
  if (!idea) return res.status(404).json({ error: "Idea not found" });
  await notify(idea.submittedBy, {
    type: "idea",
    text: `An admin gave "${idea.title}" a rank of ${stars} star${stars === 1 ? "" : "s"}.`,
    link: "/ideas",
    actorId: req.user._id,
  });
  res.json(await populated(Idea.findById(idea._id)));
});

// Community rating (1–5, one per user, re-rating updates)
router.post("/:id/rate", requireUser, async (req, res) => {
  const value = Math.max(1, Math.min(5, Number(req.body.value)));
  const idea = await Idea.findById(req.params.id);
  if (!idea) return res.status(404).json({ error: "Idea not found" });
  const existing = idea.ratings.find((r) => r.user.toString() === req.user._id.toString());
  if (existing) existing.value = value;
  else idea.ratings.push({ user: req.user._id, value });
  await idea.save();
  res.json(await populated(Idea.findById(idea._id)));
});

// ---- Private admin <-> submitter thread ----

router.get("/:id/messages", requireUser, async (req, res) => {
  const idea = await Idea.findById(req.params.id);
  if (!idea) return res.status(404).json({ error: "Idea not found" });
  if (!canAccessThread(idea, req.user)) return res.status(403).json({ error: "Not allowed" });

  const messages = await IdeaMessage.find({ idea: idea._id })
    .populate("sender", "name role")
    .sort({ createdAt: 1 });
  res.json({ unlocked: chatUnlocked(idea), messages });
});

router.post("/:id/messages", requireUser, async (req, res) => {
  const idea = await Idea.findById(req.params.id);
  if (!idea) return res.status(404).json({ error: "Idea not found" });
  if (!canAccessThread(idea, req.user)) return res.status(403).json({ error: "Not allowed" });
  if (!chatUnlocked(idea))
    return res.status(400).json({ error: "Discussion unlocks after an admin reviews." });
  if (!req.body.text?.trim()) return res.status(400).json({ error: "text is required" });

  const msg = await IdeaMessage.create({
    idea: idea._id,
    sender: req.user._id,
    text: req.body.text.trim(),
  });

  if (req.user.role === "admin") {
    await notify(idea.submittedBy, {
      type: "message",
      text: `New message from an admin about "${idea.title}".`,
      link: "/ideas",
      actorId: req.user._id,
    });
  }

  res.status(201).json(await msg.populate("sender", "name role"));
});

// Delete (owner or admin)
router.delete("/:id", requireUser, async (req, res) => {
  const idea = await Idea.findById(req.params.id);
  if (!idea) return res.status(404).json({ error: "Idea not found" });
  const isOwner = idea.submittedBy?.toString() === req.user._id.toString();
  if (!isOwner && req.user.role !== "admin") return res.status(403).json({ error: "Not allowed" });

  // Clean up uploaded files
  [idea.imageUrl, idea.presentationUrl].forEach((url) => {
    if (url) {
      const p = path.join(UPLOAD_ROOT, url.replace(/^\/uploads\//, ""));
      fs.unlink(p, () => {});
    }
  });

  await IdeaMessage.deleteMany({ idea: idea._id });
  await idea.deleteOne();
  res.json({ ok: true });
});

export default router;
