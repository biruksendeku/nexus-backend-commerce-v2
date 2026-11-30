import bcrypt from "bcryptjs";

export const generateHash = async (raw, salt = 10) => {
  return bcrypt.hash(raw, Number(salt) || 10);
};

export default generateHash;
