const r = require("express").Router();
const upload = require("../middleware/uploadMiddleware");
const { uploadImage } = require("../services/uploadService");
const { protect } = require("../middleware/authMiddleware");
const { adminOnly } = require("../middleware/adminMiddleware");
const { success, error } = require("../utils/formatResponse");
r.post(
  "/image",
  protect,
  adminOnly,
  upload.single("image"),
  async (req, res) => {
    try {
      if (!req.file) return error(res, "No file", 400);
      const result = await uploadImage(
        req.file.buffer,
        req.body.folder || "wellness-clinic",
      );
      return success(res, result, "Uploaded");
    } catch (err) {
      return error(res, err.message);
    }
  },
);
module.exports = r;
