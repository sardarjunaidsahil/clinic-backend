const success = (res, data, message = "Success", code = 200) =>
  res.status(code).json({ success: true, message, data });
const error = (res, message = "Error", code = 500) =>
  res.status(code).json({ success: false, message });
const paginated = (res, data, total, page, limit) =>
  res.status(200).json({
    success: true,
    data,
    total,
    page: +page,
    limit: +limit,
    pages: Math.ceil(total / limit),
  });
module.exports = { success, error, paginated };
