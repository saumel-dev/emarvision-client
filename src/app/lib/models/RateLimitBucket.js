import mongoose from "mongoose";

const RateLimitBucketSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true },
    count: { type: Number, required: true, default: 0 },
    resetAt: { type: Date, required: true, index: { expires: 0 } },
  },
  { timestamps: true }
);

export default mongoose.models.RateLimitBucket || mongoose.model("RateLimitBucket", RateLimitBucketSchema);
