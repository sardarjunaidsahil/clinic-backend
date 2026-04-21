const ServiceModel = require("../models/ServiceModel");
const { success, error } = require("../utils/formatResponse");
const getServices = async (req, res) => {
  try {
    return success(res, await ServiceModel.findAll());
  } catch (e) {
    return error(res, e.message);
  }
};
const getServiceBySlug = async (req, res) => {
  try {
    const s = await ServiceModel.findBySlug(req.params.slug);
    return s ? success(res, s) : error(res, "Not found", 404);
  } catch (e) {
    return error(res, e.message);
  }
};
const createService = async (req, res) => {
  try {
    return success(res, await ServiceModel.create(req.body), "Created", 201);
  } catch (e) {
    return error(res, e.message);
  }
};
const updateService = async (req, res) => {
  try {
    return success(
      res,
      await ServiceModel.update(req.params.id, req.body),
      "Updated",
    );
  } catch (e) {
    return error(res, e.message);
  }
};
module.exports = {
  getServices,
  getServiceBySlug,
  createService,
  updateService,
};
