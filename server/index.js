
import "dotenv/config";

import express from "express";
import cors from "cors";
import fs from "node:fs/promises";
import path from "node:path";

import chatRouter from "./routes/chat.js";

const app = express();

const PORT = Number(process.env.PORT || 3000);
const PROJECTS_DIRECTORY = path.resolve(
  process.cwd(),
  process.env.PROJECTS_DIRECTORY || "projects"
);

app.use(cors({
  origin: "http://localhost:5173"
}));

app.use(express.json({
  limit: "2mb"
}));

app.get("/api/health", (_req, res) => {
  res.json({
    status: "online",
    application: "ADK Code Studio",
    agentFramework: "Google ADK"
  });
});

app.get("/api/projects", async (_req, res) => {
  try {
    await fs.mkdir(PROJECTS_DIRECTORY, { recursive: true });

    const entries = await fs.readdir(PROJECTS_DIRECTORY, {
      withFileTypes: true
    });

    const projects = entries
      .filter((entry) => entry.isDirectory())
      .map((entry) => ({
        id: entry.name,
        name: entry.name
      }));

    res.json({ success: true, projects });
  } catch (error) {
    console.error("Project listing error:", error);

    res.status(500).json({
      error: "Could not list projects."
    });
  }
});

app.use("/api/chat", chatRouter);

app.listen(PORT, () => {
  console.log("");
  console.log("====================================");
  console.log("       ADK CODE STUDIO API");
  console.log("====================================");
  console.log(`Backend: http://localhost:${PORT}`);
  console.log(`Health:  http://localhost:${PORT}/api/health`);
  console.log(`Projects: http://localhost:${PORT}/api/projects`);
  console.log("====================================");
  console.log("");
});
