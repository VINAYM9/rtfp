 const express = require("express");
const mongoose = require("mongoose");
require("./db");

const User = require("./models/User");

const app = express();
app.use(express.json());

// API to save user
app.post("/register", async (req, res) => {
  try {
    const user = new User(req.body);
    await user.save();
    res.send("User Saved Successfully");
  } catch (err) {
    res.send(err);
  }
});

app.listen(3000, () => {
  console.log("Server running on port 3000");
});
fetch("http://localhost:5000/api/health")
  .then(res => res.json())
  .then(data => {
    console.log("Backend response:", data);
  })
  .catch(err => console.log("Error:", err));