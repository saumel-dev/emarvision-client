import mongoose from "mongoose";

const CategorySchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    slug: { type: String, required: true },
    itemType: { type: String, enum: ["product", "service"], required: true },
  },
  { timestamps: true }
);

CategorySchema.index({ itemType: 1, slug: 1 }, { unique: true });

export default mongoose.models.Category || mongoose.model("Category", CategorySchema);
