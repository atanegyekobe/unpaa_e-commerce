const express = require("express");
const variantController = require("../controllers/variantController");
const auth = require("../middleware/auth");
const requireRole = require("../middleware/requireRole");

const router = express.Router({ mergeParams: true });

// All variant routes require authentication
// GET /products/:productId/variants - Get all variants for a product
router.get("/", variantController.getVariantsByProduct);

// GET /products/:productId/variants/:variantId - Get specific variant
router.get("/:variantId", variantController.getVariant);

// GET /products/:productId/variants/search - Get variant by SKU or attributes
router.get("/search", variantController.getVariantBySkuOrAttributes);

// POST /products/:productId/variants - Create variant (admin only)
router.post(
  "/",
  auth,
  requireRole("admin"),
  variantController.createVariant
);

// PATCH /products/:productId/variants/:variantId - Update variant (admin only)
router.patch(
  "/:variantId",
  auth,
  requireRole("admin"),
  variantController.updateVariant
);

// DELETE /products/:productId/variants/:variantId - Delete variant (admin only)
router.delete(
  "/:variantId",
  auth,
  requireRole("admin"),
  variantController.deleteVariant
);

// PATCH /products/:productId/variants/:variantId/stock - Update variant stock (admin only)
router.patch(
  "/:variantId/stock",
  auth,
  requireRole("admin"),
  variantController.updateVariantStock
);

module.exports = router;
