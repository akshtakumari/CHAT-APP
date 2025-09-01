import mongoose from "mongoose";
import config from "../config/config.js";

const connectToDB = async () => {
    try {
        await mongoose.connect(config.MONGO_URI, {
        });

        console.log("✅ MongoDB Connected Successfully");
    } catch (err) {
        console.error("❌ MongoDB Connection Error:", err.message);
        process.exit(1);
    }
};

export default connectToDB;
