const mongoose = require("mongoose");

const itemSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    name: String,        // Course Name
    qty: Number          // Duration in months
  },
  { timestamps: true }
);

module.exports = mongoose.model("Item", itemSchema);
