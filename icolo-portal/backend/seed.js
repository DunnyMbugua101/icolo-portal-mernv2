import dotenv from "dotenv";
import { connectDB } from "./config/db.js";
import User from "./models/User.js";
import Idea from "./models/Idea.js";
import Project from "./models/Project.js";

dotenv.config();

async function run() {
  await connectDB(process.env.MONGO_URI || "mongodb://127.0.0.1:27017/icolo");

  await Promise.all([
    User.deleteMany({}),
    Idea.deleteMany({}),
    Project.deleteMany({}),
  ]);

  const [admin, jane, kevin] = await User.create([
    { name: "Admin", password: "admin", role: "admin", department: "Engineering" },
    { name: "Jane Mwangi", password: "pass", department: "Product" },
    { name: "Kevin Otieno", password: "pass", department: "Operations" },
  ]);

  await Idea.create([
    {
      title: "Liquid cooling pilot",
      description: "Trial direct-to-chip liquid cooling in Hall 2 to cut PUE.",
      category: "Sustainability",
      status: "under_review",
      submittedBy: jane._id,
      adminStars: 4,
      ratings: [{ user: kevin._id, value: 5 }, { user: admin._id, value: 4 }],
    },
    {
      title: "On-call rotation dashboard",
      description: "A single board showing who is on call across all sites.",
      category: "Operations",
      submittedBy: kevin._id,
      ratings: [{ user: jane._id, value: 4 }],
    },
  ]);

  await Project.create({
    title: "Edge site monitoring revamp",
    description: "Rebuild the monitoring stack for the Nairobi edge sites.",
    owner: jane._id,
    participants: [jane._id],
    joinRequests: [{ user: kevin._id, message: "I run the NOC, would love to help." }],
  });

  console.log("🌱 Seed complete. Admin user: name 'Admin', password 'admin'.");
  process.exit(0);
}

run();
