const express = require("express");
const router = express.Router();
const pool = require("../config/db");

// GET all notes
router.get("/", async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT * FROM notes ORDER BY pinned DESC, updated_at DESC"
    );
    res.json(result.rows);
  } catch (err) {
    console.error("GET /notes error:", err.message);
    res.status(500).json({ error: "Failed to fetch notes" });
  }
});

// POST create a new note
router.post("/", async (req, res) => {
  const { title, content, tag, color, pinned, attachment } = req.body;

  if (!title || !content) {
    return res.status(400).json({ error: "Title and content are required" });
  }

  try {
    const result = await pool.query(
      `INSERT INTO notes (title, content, tag, color, pinned, attachment)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [title, content, tag || null, color || "default", pinned || false, attachment || null]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error("POST /notes error:", err.message);
    res.status(500).json({ error: "Failed to create note" });
  }
});

// PUT update an existing note
router.put("/:id", async (req, res) => {
  const { id } = req.params;
  const { title, content, tag, color, pinned, attachment } = req.body;

  try {
    const result = await pool.query(
      `UPDATE notes
       SET title = $1, content = $2, tag = $3, color = $4, pinned = $5, attachment = $6, updated_at = CURRENT_TIMESTAMP
       WHERE id = $7
       RETURNING *`,
      [title, content, tag, color, pinned, attachment, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Note not found" });
    }

    res.json(result.rows[0]);
  } catch (err) {
    console.error("PUT /notes error:", err.message);
    res.status(500).json({ error: "Failed to update note" });
  }
});

// DELETE a note
router.delete("/:id", async (req, res) => {
  const { id } = req.params;

  try {
    const result = await pool.query(
      "DELETE FROM notes WHERE id = $1 RETURNING *",
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Note not found" });
    }

    res.json({ message: "Note deleted", note: result.rows[0] });
  } catch (err) {
    console.error("DELETE /notes error:", err.message);
    res.status(500).json({ error: "Failed to delete note" });
  }
});

module.exports = router;
