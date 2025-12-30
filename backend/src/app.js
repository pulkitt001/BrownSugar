import express from "express";
import cors from "cors";
import { db } from "./config/firebase.js";

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Health check
app.get("/", (req, res) => {
  res.send("Brownsugar API running 🚀");
});

// Firebase test route
app.get("/test-firebase", async (req, res) => {
  try {
    await db.collection("test").add({
      message: "Firebase connected",
      createdAt: new Date(),
    });

    res.json({ success: true });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
});

app.get("/health", (req, res) => {
  res.json({ status: "ok" });
});

export default app;
