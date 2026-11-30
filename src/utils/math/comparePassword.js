import bcrypt from "bcryptjs";

export const comparePassword = async (raw, saved) => {
  if (!raw || !saved) return false;
  return bcrypt.compare(raw, saved);
};

export default comparePassword;
