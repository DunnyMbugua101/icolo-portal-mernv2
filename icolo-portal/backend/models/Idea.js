import mongoose from "mongoose";

const ratingSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    value: { type: Number, min: 1, max: 5, required: true },
  },
  { _id: false }
);

const ideaSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, default: "" },
    category: { type: String, default: "General" },
    status: {
      type: String,
      enum: ["new", "under_review", "approved", "rejected"],
      default: "new",
    },
    submittedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },

    // Gamification
    adminStars: { type: Number, default: 0 }, // awarded by admins
    ratings: [ratingSchema], // 1-5 stars from any user

    // Attachments
    imageUrl: { type: String, default: null },
    presentationUrl: { type: String, default: null },
    presentationName: { type: String, default: null },
  },
  { timestamps: true }
);

// Virtual: average of user ratings
ideaSchema.virtual("avgRating").get(function () {
  if (!this.ratings || this.ratings.length === 0) return 0;
  const sum = this.ratings.reduce((a, r) => a + r.value, 0);
  return Math.round((sum / this.ratings.length) * 10) / 10;
});

ideaSchema.set("toJSON", { virtuals: true });
ideaSchema.set("toObject", { virtuals: true });

export default mongoose.model("Idea", ideaSchema);
