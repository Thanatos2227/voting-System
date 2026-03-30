const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
require("dotenv").config();

const app = express();

app.use(cors());
app.use(express.json());

mongoose.connect(process.env.MONGO_URI)
.then(()=>console.log("Database Connected"))
.catch(err=>console.log(err));

app.use("/api/users", require("./routes/userRoutes"));
app.use("/api/votes", require("./routes/voteRoutes"));

app.listen(process.env.PORT, ()=>{
    console.log("Server running on 5000");
});