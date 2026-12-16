/**
 * Dev upload API: saves multipart uploads under project/data/uploads/
 * Run: npm run server   (default port 3001; CRA proxy forwards /api)
 */
const path = require("path");
const fs = require("fs");
const express = require("express");
const cors = require("cors");
const multer = require("multer");

const app = express();
const PORT = process.env.UPLOAD_SERVER_PORT || 3001;

const uploadsDir = path.join(__dirname, "..", "data", "uploads");
fs.mkdirSync(uploadsDir, { recursive: true });

const storage = multer.diskStorage({
  destination(_req, _file, cb) {
    cb(null, uploadsDir);
  },
  filename(_req, file, cb) {
    const ext = path.extname(file.originalname) || "";
    const base = path.basename(file.originalname, ext).replace(/[^\w.\- ]/g, "_").slice(0, 120) || "file";
    const stamp = `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
    cb(null, `${stamp}-${base}${ext}`);
  },
});

const upload = multer({ storage });

app.use(cors());
app.use(express.json());

app.post("/api/upload", upload.single("file"), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "No file uploaded" });
    }
    const id = path.parse(req.file.filename).name;
    const meta = {
      type: req.body.type || "",
      company: req.body.company || "",
      date: req.body.date || "",
      notes: req.body.notes || "",
      storedFilename: req.file.filename,
      originalName: req.file.originalname,
      uploadedAt: new Date().toISOString(),
    };
    fs.writeFileSync(path.join(uploadsDir, `${id}.meta.json`), JSON.stringify(meta, null, 2), "utf8");
    return res.json({ ok: true, filename: req.file.filename, id });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: err.message || String(err) });
  }
});

app.listen(PORT, () => {
  console.log(`Upload API listening on http://localhost:${PORT}`);
  console.log(`Files -> ${uploadsDir}`);
});
