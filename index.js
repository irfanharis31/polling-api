const express = require("express");
const db = require("./db");

const app = express();
app.use(express.json());

app.post("/polls", (req, res) => {
    const { question, options } = req.body;

    if (!question || !Array.isArray(options) || options.length < 2) {
        return res.status(400).json({ error: "Invalid poll data" });
    }

    const pollStmt = db.prepare("INSERT INTO polls (question) VALUES (?)");
    const result = pollStmt.run(question);
    const pollId = result.lastInsertRowid;

    const optionStmt = db.prepare(
        "INSERT INTO options (poll_id, text) VALUES (?, ?)"
    );

    const insertMany = db.transaction((opts) => {
        opts.forEach(opt => optionStmt.run(pollId, opt));
    });

    insertMany(options);

    res.status(201).json({ poll_id: pollId });
});

app.get("/polls/:id", (req, res) => {
    const pollId = req.params.id;

    const poll = db.prepare(
        "SELECT id, question FROM polls WHERE id = ?"
    ).get(pollId);

    if (!poll) {
        return res.status(404).json({ error: "Poll not found" });
    }

    const options = db.prepare(`
        SELECT 
            o.id,
            o.text,
            COUNT(v.id) as votes
        FROM options o
        LEFT JOIN votes v ON v.option_id = o.id
        WHERE o.poll_id = ?
        GROUP BY o.id
    `).all(pollId);

    res.json({
        id: poll.id,
        question: poll.question,
        options
    });
});

app.post("/polls/:id/vote", (req, res) => {
    const pollId = req.params.id;
    const { option_id, user_id } = req.body;

    if (!option_id || !user_id) {
        return res.status(400).json({ error: "Missing option_id or user_id" });
    }

    try {
        db.prepare(`
            INSERT INTO votes (poll_id, option_id, user_id)
            VALUES (?, ?, ?)
        `).run(pollId, option_id, user_id);

        res.json({ message: "Vote recorded" });
    } catch (err) {
        if (err.code === "SQLITE_CONSTRAINT_UNIQUE") {
            return res.status(400).json({
                error: "User has already voted on this poll"
            });
        }
        res.status(500).json({ error: "Internal server error" });
    }
});

const PORT = 3000;
app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
