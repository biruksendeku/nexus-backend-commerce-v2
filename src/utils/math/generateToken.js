import crypto from "node:crypto";

export const generateToken = (num = 32) => {
  return crypto.randomBytes(Number(num) || 32).toString("hex");
};

export default generateToken;
