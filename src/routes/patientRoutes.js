const r = require("express").Router();
const { protect } = require("../middleware/authMiddleware");
const UserModel = require("../models/UserModel");
const { success, error } = require("../utils/formatResponse");
r.get("/profile", protect, async (req, res) => {
  try {
    return success(res, await UserModel.findById(req.user.id));
  } catch (e) {
    return error(res, e.message);
  }
});
r.put("/profile", protect, async (req, res) => {
  try {
    return success(
      res,
      await UserModel.update(req.user.id, req.body),
      "Updated",
    );
  } catch (e) {
    return error(res, e.message);
  }
});
module.exports = r;
