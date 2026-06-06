import express from "express";
import Project from "../models/Project.js";
import { requireUser } from "../middleware/currentUser.js";
import { notify } from "../lib/notify.js";

const router = express.Router();

const populated = (q) =>
  q
    .populate("owner", "name department")
    .populate("participants", "name department")
    .populate("joinRequests.user", "name department");

// List projects
router.get("/", async (req, res) => {
  const projects = await populated(Project.find()).sort({ createdAt: -1 });
  res.json(projects);
});

// Get one
router.get("/:id", async (req, res) => {
  const project = await populated(Project.findById(req.params.id));
  if (!project) return res.status(404).json({ error: "Project not found" });
  res.json(project);
});

// Create a project — creator becomes owner + first participant
router.post("/", requireUser, async (req, res) => {
  const { title, description } = req.body;
  if (!title) return res.status(400).json({ error: "title is required" });
  const project = await Project.create({
    title,
    description,
    owner: req.user._id,
    participants: [req.user._id],
  });
  res.status(201).json(await populated(Project.findById(project._id)));
});

// Request to join
router.post("/:id/join", requireUser, async (req, res) => {
  const project = await Project.findById(req.params.id);
  if (!project) return res.status(404).json({ error: "Project not found" });

  const uid = req.user._id.toString();
  if (project.owner.toString() === uid)
    return res.status(400).json({ error: "You own this project" });
  if (project.participants.some((p) => p.toString() === uid))
    return res.status(400).json({ error: "Already a participant" });
  if (project.joinRequests.some((r) => r.user.toString() === uid && r.status === "pending"))
    return res.status(400).json({ error: "Request already pending" });

  project.joinRequests.push({ user: req.user._id, message: req.body.message || "" });
  await project.save();
  await notify(project.owner, {
    type: "project",
    text: `${req.user.name} asked to join your project "${project.title}".`,
    link: "/projects",
    actorId: req.user._id,
  });
  res.json(await populated(Project.findById(project._id)));
});

// Owner approves or rejects a join request
router.patch("/:id/requests/:requestId", requireUser, async (req, res) => {
  const { decision } = req.body; // "approved" | "rejected"
  const project = await Project.findById(req.params.id);
  if (!project) return res.status(404).json({ error: "Project not found" });
  if (project.owner.toString() !== req.user._id.toString())
    return res.status(403).json({ error: "Only the project owner can decide" });

  const reqItem = project.joinRequests.id(req.params.requestId);
  if (!reqItem) return res.status(404).json({ error: "Request not found" });

  reqItem.status = decision;
  if (decision === "approved" &&
      !project.participants.some((p) => p.toString() === reqItem.user.toString())) {
    project.participants.push(reqItem.user);
  }
  await project.save();
  await notify(reqItem.user, {
    type: "project",
    text: `Your request to join "${project.title}" was ${decision}.`,
    link: "/projects",
    actorId: req.user._id,
  });
  res.json(await populated(Project.findById(project._id)));
});

// Delete (owner only)
router.delete("/:id", requireUser, async (req, res) => {
  const project = await Project.findById(req.params.id);
  if (!project) return res.status(404).json({ error: "Project not found" });
  if (project.owner.toString() !== req.user._id.toString())
    return res.status(403).json({ error: "Only the owner can delete" });
  await project.deleteOne();
  res.json({ ok: true });
});

export default router;
