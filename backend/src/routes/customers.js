const express = require("express");
const router = express.Router();
const customerController = require("../controllers/customerController");
const auth = require("../middleware/auth");
const requireRole = require("../middleware/requireRole");

// All routes are admin-only
router.get(
  "/",
  auth,
  requireRole("admin"),
  customerController.getAllCustomers
);
router.get(
  "/stats",
  auth,
  requireRole("admin"),
  customerController.getCustomerStats
);
router.get(
  "/:id",
  auth,
  requireRole("admin"),
  customerController.getCustomerById
);
router.put(
  "/:id",
  auth,
  requireRole("admin"),
  customerController.updateCustomer
);
router.delete(
  "/:id",
  auth,
  requireRole("admin"),
  customerController.deleteCustomer
);

module.exports = router;
