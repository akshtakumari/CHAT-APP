import express from "express";
import connectToDB from "./src/db/db.js";
import cors from "cors";
import http from "http";
import config from "./src/config/config.js";
import userRouter from "./src/routes/userRoutes.js";
import messageRouter from "./src/routes/messageRoutes.js";
import { Server } from "socket.io";

const app = express();

// Connect to DB
connectToDB();

// Create HTTP server
const server = http.createServer(app);

// Socket.io setup
export const io = new Server(server, {
  cors: {
    origin: "*",  // ✅ sab jagah se access allow
    methods: ["GET", "POST", "PUT", "DELETE"],
    credentials: true,
  }
});

// Store userId -> socketId mapping
export const userSocketMap = {};

io.on("connection", (socket) => {
  const userId = socket.handshake.query.userId;

  if (userId) {
    userSocketMap[userId] = socket.id;
    console.log("User connected:", userId);
    io.emit("getOnlineUsers", Object.keys(userSocketMap));
  }

  // Handle disconnection
  socket.on("disconnect", () => {
    if (userId) {
      console.log("User disconnected:", userId);
      delete userSocketMap[userId];
      io.emit("getOnlineUsers", Object.keys(userSocketMap));
    }
  });
});

// Middleware
app.use(express.json({ limit: "9mb" }));
app.use(cors({
  origin: "*",   // ✅ tunnel ya mobile se request allow
  methods: ["GET", "POST", "PUT", "DELETE"],
  credentials: true
}));

// Routes

app.use("/api/status", (req, res) => res.send("server is live"));
app.use("/api/auth", userRouter);
app.use("/api/messages", messageRouter);

// Start server
const PORT = config.PORT;
server.listen(PORT, () => {
  console.log(`🚀 Server is running on port ${PORT}`);
});
