const mongoose = { isValidObjectId: (value) => typeof value === "string" && /^[a-f\d]{24}$/i.test(value) };
export default mongoose;
