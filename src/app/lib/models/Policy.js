import mongoose from "mongoose";

const PolicySectionSchema = new mongoose.Schema({
  title: { type: String, required: true },
  clauses: { type: [String], default: [] },
}, { _id: false });

const PolicySchema = new mongoose.Schema({
  slug: { type: String, required: true, unique: true, index: true },
  title: { type: String, required: true },
  version: { type: Number, default: 1 },
  effectiveDate: { type: Date, default: null },
  lastUpdated: { type: Date, default: Date.now },
  sections: { type: [PolicySectionSchema], default: [] },
}, { timestamps: true });

export default mongoose.models.Policy || mongoose.model("Policy", PolicySchema);
