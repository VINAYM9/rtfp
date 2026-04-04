const mongoose = require("mongoose");

mongoose.connect("mongodb://localhost:27017/rtfpproj")
.then(() => console.log("MongoDB Connected"))
.catch(err => console.log(err));