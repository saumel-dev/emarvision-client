import mongoose from "mongoose";

const CompanySchema = new mongoose.Schema({
  key: { type: String, unique: true, default: "default" },
  legalName: { type: String, default: "", maxlength: 200 },
  crNumber: { type: String, default: "", maxlength: 80 },
  vatNumber: { type: String, default: "", maxlength: 80 },
  nationalAddress: { type: String, default: "", maxlength: 500 },
  supportEmail: { type: String, default: "", maxlength: 254 },
  phone: { type: String, default: "", maxlength: 40 },
  complaintsEmail: { type: String, default: "", maxlength: 254 },
  privacyEmail: { type: String, default: "", maxlength: 254 },
  whatsapp: { type: String, default: "", maxlength: 40 },
  xUrl: { type: String, default: "", maxlength: 500 },
  facebookUrl: { type: String, default: "", maxlength: 500 },
}, { timestamps: true });

export default mongoose.models.Company || mongoose.model("Company", CompanySchema);
