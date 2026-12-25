import mongoose from "mongoose";

const BrandingSchema = new mongoose.Schema({
  key: { type: String, unique: true, default: "default" },
  lightLogo: { type: String, default: "" },
  darkLogo: { type: String, default: "" },
}, { timestamps: true });

export default mongoose.models.Branding || mongoose.model("Branding", BrandingSchema);
