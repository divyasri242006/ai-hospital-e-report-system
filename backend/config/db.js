const mongoose = require("mongoose");

const connectDB = async () => {
  const uri = process.env.MONGODB_URI || process.env.MONGO_URI;
  if (!uri) {
    throw new Error("Missing MongoDB connection string. Set MONGODB_URI or MONGO_URI in .env");
  }
  await mongoose.connect(uri);
};

module.exports = connectDB;
