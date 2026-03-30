const express = require("express");
const router = express.Router();
const Vote = require("../models/Vote");

// Cast Vote
router.post("/cast", async (req, res) => {
    try {
        const vote = new Vote(req.body);
        await vote.save();
        res.json({ message: "Vote Casted" });
    } catch (err) {
        res.json(err);
    }
});

// Get Votes
router.get("/", async (req, res) => {
    const votes = await Vote.find();
    res.json(votes);
});

module.exports = router;