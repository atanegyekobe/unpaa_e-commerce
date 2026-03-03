const express = require("express");
const router = express.Router();
const couponController = require("../controllers/couponController");
const auth = require("../middleware/auth");
const requireRole = require("../middleware/requireRole");

// Admin routes
router.get("/", auth, requireRole("admin"), couponController.getAllCoupons);
router.get("/:id", auth, requireRole("admin"), couponController.getCouponById);
router.post("/", auth, requireRole("admin"), couponController.createCoupon);
router.put("/:id", auth, requireRole("admin"), couponController.updateCoupon);
router.delete(
  "/:id",
  auth,
  requireRole("admin"),
  couponController.deleteCoupon
);

// User route - validate coupon
router.post("/validate", auth, couponController.validateCoupon);

module.exports = router;
