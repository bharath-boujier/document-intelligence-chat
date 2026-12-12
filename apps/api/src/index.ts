import express from "express";
import { checkDatabase } from "./db.js";

const app = express();
const port = Number(process.env.PORT ?? 4000);

app.use(express.json({ limit: "1mb" }));

// Liveness plus a database check. Used to confirm the local setup works.
app.get("/api/health", async (_req, res) => {
  const db = await checkDatabase();
  res.status(db.ok ? 200 : 503).json({
    status: db.ok ? "ok" : "degraded",
    database: db.ok ? "connected" : db.error,
  });
});

app.listen(port, () => {
  console.log(`API listening on http://localhost:${port}`);
});
