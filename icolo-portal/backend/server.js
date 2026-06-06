import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

import { connectDB } from "./config/db.js";
import { currentUser } from "./middleware/currentUser.js";

import userRoutes from "./routes/users.js";
import ideaRoutes from "./routes/ideas.js";
import projectRoutes from "./routes/projects.js";
import gigRoutes from "./routes/gigs.js";
import eventRoutes from "./routes/events.js";
import messageRoutes from "./routes/messages.js";
import notificationRoutes from "./routes/notifications.js";
import inboxRoutes from "./routes/inbox.js";
import fieldRoutes from "./routes/fields.js";

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors({ origin: process.env.CLIENT_URL || "*" }));
app.use(express.json());

// Serve uploaded files (images, presentations)
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// Resolve the acting user on every request (STEP 1 stand-in for auth)
app.use(currentUser);

// Health check
app.get("/api/health", (req, res) => res.json({ ok: true, time: new Date() }));

app.use("/api/users", userRoutes);
app.use("/api/ideas", ideaRoutes);
app.use("/api/projects", projectRoutes);
app.use("/api/gigs", gigRoutes);
app.use("/api/events", eventRoutes);
app.use("/api/messages", messageRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/inbox", inboxRoutes);
app.use("/api/fields", fieldRoutes);

await connectDB(process.env.MONGO_URI || "mongodb://127.0.0.1:27017/icolo");

app.listen(PORT, () => {
  console.log(`🚀 API running on http://localhost:${PORT}`);
});
