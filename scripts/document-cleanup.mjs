export async function runRetentionCleanup({ Application, deleteAsset, days, execute = false, now = new Date(), log = () => {} }) {
  const retentionDays = Number(days);
  if (!Number.isInteger(retentionDays) || retentionDays <= 0) return { disabled: true, candidates: 0, deleted: 0, failed: 0 };
  const cutoff = new Date(now.getTime() - retentionDays * 86_400_000);
  const applications = await Application.find({ createdAt: { $lte: cutoff } }).select("documents payment.bankSlip").lean();
  const candidates = [];
  for (const application of applications) {
    for (const [key, asset] of [...(application.documents || []).map((value, index) => [String(index), value]), ...(application.payment?.bankSlip ? [["bankSlip", application.payment.bankSlip]] : [])]) {
      if (asset?.publicId && !asset.deletedAt) candidates.push({ application, key, asset });
    }
  }
  for (const candidate of candidates) log({ applicationId: String(candidate.application._id), key: candidate.key, action: execute ? "delete" : "would-delete" });
  if (!execute) return { disabled: false, candidates: candidates.length, deleted: 0, failed: 0 };
  let deleted = 0;
  let failed = 0;
  for (const { application, key, asset } of candidates) {
    try {
      if (!await deleteAsset(asset)) { failed += 1; continue; }
      const deletedAt = new Date();
      const result = key === "bankSlip"
        ? await Application.updateOne({ _id: application._id, "payment.bankSlip.publicId": asset.publicId, "payment.bankSlip.deletedAt": null }, { $set: { "payment.bankSlip.deletedAt": deletedAt } })
        : await Application.updateOne({ _id: application._id, "documents.publicId": asset.publicId, "documents.deletedAt": null }, { $set: { "documents.$.deletedAt": deletedAt } });
      if (result.modifiedCount) deleted += 1; else failed += 1;
    } catch { failed += 1; }
  }
  return { disabled: false, candidates: candidates.length, deleted, failed };
}

export async function runOrphanCleanup({ ApplicationUpload, deleteAsset, execute = false, now = new Date(), log = () => {} }) {
  const uploads = await ApplicationUpload.find({ consumedBy: null, expiresAt: { $lte: now } }).select("publicId resourceType kind expiresAt").lean();
  for (const upload of uploads) log({ uploadId: String(upload._id), kind: upload.kind, expiresAt: upload.expiresAt, action: execute ? "delete" : "would-delete" });
  if (!execute) return { candidates: uploads.length, deleted: 0, failed: 0 };
  let deleted = 0;
  let failed = 0;
  for (const upload of uploads) {
    try {
      if (!await deleteAsset(upload)) { failed += 1; continue; }
      const result = await ApplicationUpload.deleteOne({ _id: upload._id, consumedBy: null, expiresAt: { $lte: now } });
      if (result.deletedCount) deleted += 1; else failed += 1;
    } catch { failed += 1; }
  }
  return { candidates: uploads.length, deleted, failed };
}
