import mongoose from "mongoose";

const messageSchema = new mongoose.Schema(
  {
    channel: { type: String, default: "general" },
    sender: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    text: { type: String, required: true },
  },
  { timestamps: true }
);

export default mongoose.model("Message", messageSchema);
