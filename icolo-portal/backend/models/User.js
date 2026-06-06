import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    // Stored in plain text for STEP 1 only. We replace this with hashing
    // + JWT + 2FA in the auth step. Do not ship this to production as-is.
    password: { type: String, required: true },
    department: { type: String, default: "" },
    role: { type: String, enum: ["member", "admin"], default: "member" },
  },
  { timestamps: true }
);

// Never send the password back to the client.
userSchema.methods.toJSON = function () {
  const obj = this.toObject();
  delete obj.password;
  return obj;
};

export default mongoose.model("User", userSchema);
