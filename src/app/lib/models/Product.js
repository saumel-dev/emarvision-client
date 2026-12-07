import mongoose from "mongoose";

const ProductSchema = new mongoose.Schema(
  {
    productId: { type: String, required: true, unique: true },
    itemType: { type: String, enum: ["product", "service"], required: true, index: true },
    category: { type: String, required: true },
    price: { type: Number, required: true },
    oldPrice: { type: Number, default: null },
    visible: { type: Boolean, default: true },
    coverImage: { type: String, default: "" },
    discountType: { type: String, enum: ["none", "percentage", "fixed"], default: "none" },
    discountValue: { type: Number, default: 0 },
    titleEn: { type: String, required: true },
    titleAr: { type: String, default: "" },
    titleBn: { type: String, default: "" },
    titleHi: { type: String, default: "" },
    titleId: { type: String, default: "" },
    descriptionEn: { type: String, default: "" },
    descriptionAr: { type: String, default: "" },
    descriptionBn: { type: String, default: "" },
    descriptionHi: { type: String, default: "" },
    descriptionId: { type: String, default: "" },
  },
  { timestamps: true }
);

export default mongoose.models.Product ||
  mongoose.model("Product", ProductSchema);
