import express from "express";
import cors from "cors";
import path from "path";
import { fileURLToPath } from "url";
import apiRouter from "./routes/api.js";
import * as db from "./data/db.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3010;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

// API routes under /api
app.use("/api", apiRouter);

// serve register as root
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "register.html"));
});

app.listen(PORT, () => console.log(`Server running: http://localhost:${PORT}`));
