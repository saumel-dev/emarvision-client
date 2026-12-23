function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function buildApplicationFilter(params) {
  const service = String(params.get("service") || "").slice(0, 80);
  const stage = String(params.get("stage") || "").slice(0, 80);
  const payment = String(params.get("payment") || "").slice(0, 30);
  const search = String(params.get("q") || "").trim().slice(0, 200);
  const query = {};
  if (service) query.productId = service;
  if (stage) query.stage = stage;
  if (payment) query["payment.status"] = payment;
  if (search) {
    const expression = new RegExp(escapeRegex(search), "i");
    query.$or = [{ trackingCode: expression }, { "applicant.name": expression }, { "applicant.phone": expression }, { "applicant.email": expression }];
  }
  return query;
}

export function escapeCsvCell(value) {
  let text = value == null ? "" : String(value);
  if (/^[\s\u0000-\u001f]*[=+\-@]/u.test(text) || /^[\t\r\n]/u.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""').replace(/[\r\n]+/g, " ")}"`;
}

export function formatRiyadhDate(value) {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Riyadh", year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23",
  }).format(new Date(value));
}
