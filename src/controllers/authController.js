const UserModel = require("../models/UserModel");
const PasswordResetModel = require("../models/PasswordResetModel");
const { hashPassword, comparePassword } = require("../utils/hashPassword");
const { generateToken } = require("../utils/generateToken");
const { generateResetToken } = require("../utils/generateCode");
const { resetEmail } = require("../services/emailService");
const {
  sendEmail,
  verificationEmail,
  resetOTPEmail,
  passwordChangedEmail,
} = require("../services/emailService");
const { success, error } = require("../utils/formatResponse");
const { query } = require("../database/db");

// ─── REGISTER ───────────────────────────────────────────
const register = async (req, res) => {
  try {
    const { name, email, password, phone } = req.body;
    if (!name || !email || !password)
      return error(res, "Name, email and password required", 400);
    if (password.length < 6)
      return error(res, "Password must be at least 6 characters", 400);

    const exists = await UserModel.findByEmail(email);
    if (exists) return error(res, "Email already registered", 409);

    const hashed = await hashPassword(password);
    const user = await UserModel.create({
      name,
      email,
      password: hashed,
      phone: phone || null,
      role: "PATIENT",
    });

    // Generate 6-digit OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiry = new Date(Date.now() + 10 * 60 * 1000); // 10 min

    await query(
      `
      INSERT INTO email_verifications (user_id, otp, expires_at)
      VALUES ($1, $2, $3)
      ON CONFLICT (user_id) DO UPDATE SET otp=$2, expires_at=$3, verified=false
    `,
      [user.id, otp, expiry],
    );

    // Send OTP email
    verificationEmail(email, name, otp).catch((e) =>
      console.error("OTP email failed:", e.message),
    );
    return success(
      res,
      {
        userId: user.id,
        email: user.email,
        requiresVerification: true,
      },
      "OTP sent to your email. Please verify to complete registration.",
      201,
    );
  } catch (err) {
    console.error("Register error:", err);
    return error(res, err.message);
  }
};

// ─── LOGIN ──────────────────────────────────────────────
const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password)
      return error(res, "Email and password required", 400);

    const user = await UserModel.findByEmail(email);
    if (!user) return error(res, "No account found with this email", 401);
    if (!user.is_active) return error(res, "Account is deactivated", 401);

    const match = await comparePassword(password, user.password);
    if (!match) return error(res, "Incorrect password", 401);

    const token = generateToken({ id: user.id, role: user.role });
    const { password: _, ...safe } = user;
    return success(res, { user: safe, token }, "Login successful");
  } catch (err) {
    console.error("Login error:", err);
    return error(res, err.message);
  }
};

// ─── VERIFY OTP ─────────────────────────────────────────
const verifyOTP = async (req, res) => {
  try {
    const { userId, otp } = req.body;
    if (!userId || !otp) return error(res, "userId and OTP required", 400);

    const r = await query(
      `SELECT * FROM email_verifications WHERE user_id=$1 AND verified=false`,
      [userId],
    );
    const record = r.rows[0];
    if (!record) return error(res, "OTP not found or already used", 400);
    if (new Date(record.expires_at) < new Date())
      return error(res, "OTP has expired. Please register again.", 400);
    if (record.otp !== otp.toString())
      return error(res, "Incorrect OTP. Please try again.", 400);

    await query(
      `UPDATE email_verifications SET verified=true WHERE user_id=$1`,
      [userId],
    );
    await query(`UPDATE users SET is_active=true WHERE id=$1`, [userId]);

    const user = await UserModel.findById(userId);
    const token = generateToken({ id: user.id, role: user.role });
    const { password: _, ...safe } = user;

    return success(
      res,
      { user: safe, token },
      "Email verified! Welcome to Wellness Clinic.",
    );
  } catch (err) {
    console.error("VerifyOTP error:", err);
    return error(res, err.message);
  }
};

// ─── RESEND OTP ─────────────────────────────────────────
const resendOTP = async (req, res) => {
  try {
    const { userId } = req.body;
    if (!userId) return error(res, "userId required", 400);

    const user = await UserModel.findById(userId);
    if (!user) return error(res, "User not found", 404);

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiry = new Date(Date.now() + 10 * 60 * 1000);

    await query(
      `
      INSERT INTO email_verifications (user_id, otp, expires_at)
      VALUES ($1, $2, $3)
      ON CONFLICT (user_id) DO UPDATE SET otp=$2, expires_at=$3, verified=false
    `,
      [userId, otp, expiry],
    );
    verificationEmail(user.email, user.name, otp).catch((e) =>
      console.error("Resend OTP email failed:", e.message),
    );

    return success(res, null, "New OTP sent to your email");
  } catch (err) {
    console.error("ResendOTP error:", err);
    return error(res, err.message);
  }
};

// ─── GET ME ─────────────────────────────────────────────
const getMe = async (req, res) => {
  try {
    const user = await UserModel.findById(req.user.id);
    if (!user) return error(res, "User not found", 404);
    return success(res, user);
  } catch (err) {
    return error(res, err.message);
  }
};

// ─── UPDATE PROFILE ─────────────────────────────────────
const updateProfile = async (req, res) => {
  try {
    const {
      name,
      phone,
      date_of_birth,
      blood_group,
      allergies,
      emergency_contact,
    } = req.body;
    if (!name || !name.trim()) return error(res, "Name is required", 400);

    const updated = await UserModel.update(req.user.id, {
      name: name.trim(),
      phone: phone || null,
      date_of_birth: date_of_birth || null,
      blood_group: blood_group || null,
      allergies: allergies || null,
      emergency_contact: emergency_contact || null,
    });

    if (!updated) return error(res, "Failed to update profile", 500);
    return success(res, updated, "Profile updated successfully");
  } catch (err) {
    console.error("UpdateProfile error:", err.message);
    return error(res, err.message);
  }
};

// ─── FORGOT PASSWORD — sends OTP ────────────────────────
const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return error(res, "Email required", 400);

    const user = await UserModel.findByEmail(email);
    // Always return success (security — don't reveal if email exists)
    if (!user)
      return success(res, null, "If this email exists, an OTP has been sent");

    // Generate 6-digit OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiry = new Date(Date.now() + 10 * 60 * 1000); // 10 min

    // Store in password_resets table (reuse existing table, store otp as token)
    await PasswordResetModel.create(user.id, otp, expiry);

    // Send OTP email
    resetOTPEmail(email, otp).catch((e) =>
      console.error("Reset OTP email failed:", e.message),
    );
    return success(res, { userId: user.id }, "OTP sent to your email");
  } catch (err) {
    console.error("ForgotPassword error:", err);
    return error(res, err.message);
  }
};

// ─── VERIFY RESET OTP ───────────────────────────────────
const verifyResetOTP = async (req, res) => {
  try {
    const { userId, otp } = req.body;
    if (!userId || !otp) return error(res, "userId and OTP required", 400);

    const record = await PasswordResetModel.findByToken(otp);
    if (!record) return error(res, "Invalid OTP", 400);
    if (record.user_id !== userId) return error(res, "Invalid OTP", 400);
    if (PasswordResetModel.isExpired(record))
      return error(res, "OTP has expired. Please try again.", 400);

    // Generate a short-lived reset token to use in next step
    const resetToken = require("crypto").randomBytes(32).toString("hex");
    const expiry = new Date(Date.now() + 5 * 60 * 1000); // 5 min to set new password
    await PasswordResetModel.create(userId, resetToken, expiry);

    return success(res, { resetToken }, "OTP verified. Set your new password.");
  } catch (err) {
    console.error("VerifyResetOTP error:", err);
    return error(res, err.message);
  }
};

// ─── RESET PASSWORD ─────────────────────────────────────

const resetPassword = async (req, res) => {
  try {
    const { token, password } = req.body;
    if (!token || !password)
      return error(res, "Token and password required", 400);

    const record = await PasswordResetModel.findByToken(token);
    if (!record || PasswordResetModel.isExpired(record)) {
      return error(res, "Reset link is invalid or has expired", 400);
    }

    const hashed = await hashPassword(password);
    await UserModel.updatePassword(record.user_id, hashed);
    await PasswordResetModel.delete(token);

    // Send password changed notification
    const changedUser = await UserModel.findById(record.user_id);
    if (changedUser)
      passwordChangedEmail(changedUser.email, changedUser.name).catch(() => {});

    return success(res, null, "Password reset Successfully");
  } catch (err) {
    console.error("ResetPassword error:", err);
    return error(res, err.message);
  }
};

// ─── EXPORTS ────────────────────────────────────────────
module.exports = {
  register,
  login,
  verifyOTP,
  resendOTP,
  getMe,
  updateProfile,
  forgotPassword,
  verifyResetOTP,
  resetPassword,
};
