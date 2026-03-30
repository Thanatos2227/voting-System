const express = require("express");
const router = express.Router();
const User = require("../models/User");

// Register
router.post("/register", async (req, res) => {
    try {
        const newUser = new User(req.body);
        await newUser.save();
        res.json({ message: "User Registered" });
    } catch (err) {
        res.json(err);
    }
});

// Login
router.post("/login", async (req, res) => {
    const { username, password } = req.body;

    const user = await User.findOne({ username, password });

    if (user) {
        res.json({ message: "Login Success" });
    } else {
        res.json({ message: "Invalid Credentials" });
    }
});

module.exports = router;