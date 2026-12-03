import mongoose from "mongoose";

const ProjectSchema = new mongoose.Schema(
  {
    clientId: { type: mongoose.Schema.Types.ObjectId, ref: "Client", required: true },
    title: { type: String, required: true },
    serviceType: { type: String, default: "" },
    status: {
      type: String,
      enum: ["pending", "ongoing", "delivered", "cancelled"],
      default: "pending",
    },
    startDate: { type: Date, default: null },
    dueDate: { type: Date, default: null },
    value: { type: Number, default: 0 },
    description: { type: String, default: "" },
  },
  { timestamps: true }
);

export default mongoose.models.Project || mongoose.model("Project", ProjectSchema);
