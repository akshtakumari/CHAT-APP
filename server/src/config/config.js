import dotenv from "dotenv";

// Load environment variables
dotenv.config({quiet: true});

const config = Object.freeze({
  PORT: process.env.PORT || 3000,
  MONGO_URI: process.env.MONGODB_URI || ""
});

export default config;

