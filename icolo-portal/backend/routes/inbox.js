import express from "express";
import Idea from "../models/Idea.js";
import IdeaMessage from "../models/IdeaMessage.js";
import Gig from "../models/Gig.js";
import GigMessage from "../models/GigMessage.js";
import { requireUser } from "../middleware/currentUser.js";

const router = express.Router();

// Returns the current user's private conversations (idea threads + gig threads),
// newest activity first. Used by the Messages tab.
router.get("/", requireUser, async (req, res) => {
  const me = req.user._id.toString();
  const isAdmin = req.user.role === "admin";
  const convos = {};

  // ----- Idea threads -----
  let ideaFilter = {};
  if (!isAdmin) {
    const mine = await Idea.find({ submittedBy: me }).select("_id");
    ideaFilter = { idea: { $in: mine.map((i) => i._id) } };
  }
  const ideaMsgs = await IdeaMessage.find(ideaFilter)
    .sort({ createdAt: 1 })
    .populate({ path: "idea", select: "title submittedBy", populate: { path: "submittedBy", select: "name" } });

  for (const m of ideaMsgs) {
    if (!m.idea) continue;
    const id = m.idea._id.toString();
    convos["idea:" + id] = {
      key: "idea:" + id,
      kind: "idea",
      refId: id,
      title: m.idea.title,
      counterpart: isAdmin ? m.idea.submittedBy?.name || "Submitter" : "Admin",
      last: { text: m.text, at: m.createdAt },
    };
  }

  // ----- Gig threads -----
  const myGigs = await Gig.find({ postedBy: me }).select("_id");
  const myGigIds = myGigs.map((g) => g._id.toString());

  const gigMsgs = await GigMessage.find({
    $or: [{ gig: { $in: myGigs.map((g) => g._id) } }, { applicant: me }],
  })
    .sort({ createdAt: 1 })
    .populate({ path: "gig", select: "title postedBy", populate: { path: "postedBy", select: "name" } })
    .populate("applicant", "name");

  for (const m of gigMsgs) {
    if (!m.gig) continue;
    const gid = m.gig._id.toString();
    const aid = m.applicant?._id?.toString();
    const iAmOwner = myGigIds.includes(gid);
    const iAmApplicant = aid === me;
    if (!iAmOwner && !iAmApplicant) continue;

    convos["gig:" + gid + ":" + aid] = {
      key: "gig:" + gid + ":" + aid,
      kind: "gig",
      refId: gid,
      applicantId: aid,
      title: m.gig.title,
      counterpart: iAmOwner ? m.applicant?.name || "Applicant" : m.gig.postedBy?.name || "Owner",
      last: { text: m.text, at: m.createdAt },
    };
  }

  const list = Object.values(convos).sort(
    (a, b) => new Date(b.last.at) - new Date(a.last.at)
  );
  res.json(list);
});

export default router;
