import Message from "../models/Message.js";
import User from "../models/User.js";
import cloudinary from "../db/cloudinary.js";
import { io, userSocketMap } from "../../server.js";



export const getUserForSidebar = async (req, res) => {
  try {
    const userId = req.user._id;

   
    const filteredUsers = await User.find({ _id: { $ne: userId } }).select("-password");

   
    const unseenMessages = {};

    const promises = filteredUsers.map(async (user) => {
      const messages = await Message.find({
        senderId: user._id,
        receiverId: userId,
        seen: false,
      });

      unseenMessages[user._id] = messages.length; 
    });

    await Promise.all(promises);

    res.status(200).json({
      success: true,
      users: filteredUsers,
      unseenMessages,
    });
  } catch (err) {
    console.error("Error fetching users for sidebar:", err);
    res.status(500).json({ success: false, error: err.message });
  }
};



export const getMessages = async (req, res) => {
    try{
        const { id:selectedUserId } = req.params;
        const myId = req.user._id;

        const message = await Message.find({
            $or: [
                { senderId: myId, receiverId: selectedUserId },
                { senderId: selectedUserId, receiverId: myId }
            ]
        })

        await Message.updateMany({ senderId: selectedUserId, receiverId: myId }, { seen: true });

        res.status(200).json({success: true, messages: message });

    }catch(err){
        console.error("Error fetching messages:", err);
        res.status(500).json({error: err.message});
    }
}




export const markMessageAsSeen = async (req, res) => {
    try{
        const { id: messageId } = req.params;
        await Message.findByIdAndUpdate(messageId, { seen: true });
        res.status(200).json({ success: true });
    }catch(err){
        console.error("Error marking message as seen:", err);
        res.status(500).json({error: err.message});
    }

}



export const sendMessage = async (req, res) => {
    try{
        const { text, image } = req.body;
        const receiverId = req.params.id;
        const senderId = req.user._id;

        let imageUrl;
        if(image){
            const uploadResponse = await cloudinary.uploader.upload(image)
            imageUrl = uploadResponse.secure_url;

        }

        const newMessage = await Message.create({
            senderId,
            receiverId,
            text,
            image: imageUrl
        })

       

        const receiverSocketId = userSocketMap[receiverId];
        if (receiverSocketId) {
            io.to(receiverSocketId).emit("receiveMessage", newMessage);
        }

        res.status(201).json({success: true, newMessage})

    }catch(err){
        console.error("Error sending message:", err);
        res.status(500).json({error: err.message});
    }
}