const mongoose = require("mongoose");

const voteSchema = new mongoose.Schema({
    voter: {
        type: String,
        required: true
    },
    candidate: {
        type: String,
        required: true
    }
});

module.exports = mongoose.model("Vote", voteSchema);