import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;
const __dirname = path.dirname(fileURLToPath(import.meta.url));

app.use(
  cors({
    origin: process.env.CLIENT_ORIGIN || "*",
  })
);
app.use(express.json());

// Simple Mongoose schema & model
const noteSchema = new mongoose.Schema(
  {
    text: { type: String, required: true, trim: true },
  },
  { timestamps: true }
);
const Note = mongoose.model("Note", noteSchema);

// Health check endpoint (useful for AWS load balancers / verifying deployment)
app.get("/api/health", (req, res) => {
  const dbReady = mongoose.connection.readyState === 1;
  res.json({ ok: true, dbConnected: dbReady });
});

// Require an active DB connection for /api/notes routes
app.use("/api/notes", (req, res, next) => {
  if (mongoose.connection.readyState !== 1) {
    return res.status(503).json({ error: "Database not connected. Check MONGO_URI in server/.env" });
  }
  next();
});

// Get all notes
app.get("/api/notes", async (req, res) => {
  try {
    const notes = await Note.find().sort({ createdAt: -1 });
    res.json(notes);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Create a note
app.post("/api/notes", async (req, res) => {
  try {
    const text = req.body.text?.trim();
    if (!text) return res.status(400).json({ error: "Text is required" });
    const note = await Note.create({ text });
    res.status(201).json(note);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Delete a note
app.delete("/api/notes/:id", async (req, res) => {
  try {
    await Note.findByIdAndDelete(req.params.id);
    res.json({ deleted: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Serve built React frontend when deployed as a single app on EC2
const clientDistPath = path.join(__dirname, "..", "client", "dist");
app.use(express.static(clientDistPath));
app.get("*", (req, res, next) => {
  if (req.path.startsWith("/api")) return next();
  res.sendFile(path.join(clientDistPath, "index.html"), (err) => {
    if (err) res.status(404).send("Frontend build not found. Run npm run build in client/.");
  });
});

async function start() {
  if (!process.env.MONGO_URI) {
    console.warn("Warning: MONGO_URI is not set. Set it in server/.env before using database routes.");
  } else {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("Connected to MongoDB");
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server listening on port ${PORT}`);
  });
}

start().catch((err) => {
  console.error("Startup failed:", err);
  process.exit(1);
});
