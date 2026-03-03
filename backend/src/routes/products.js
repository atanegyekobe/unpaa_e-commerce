const express = require("express");
const auth = require("../middleware/auth");
const requireRole = require("../middleware/requireRole");
const upload = require("../config/multer");
const variantRoutes = require("./variants");
const {
  list,
  getById,
  create,
  update,
  remove,
  bulkUpdatePrice,
  bulkUpdateCategory,
  bulkUpdateStock,
  bulkUpdateStatus,
  bulkDelete,
} = require("../controllers/productController");

const router = express.Router();

// Variant sub-routes
router.use("/:productId/variants", variantRoutes);

// Bulk operations
router.patch("/bulk/price", auth, requireRole("admin"), bulkUpdatePrice);
router.patch("/bulk/category", auth, requireRole("admin"), bulkUpdateCategory);
router.patch("/bulk/stock", auth, requireRole("admin"), bulkUpdateStock);
router.patch("/bulk/status", auth, requireRole("admin"), bulkUpdateStatus);
router.delete("/bulk", auth, requireRole("admin"), bulkDelete);

// Single operations
router.get("/", list);
router.get("/:id", getById);
router.post("/", auth, requireRole("admin"), upload.single("image"), create);
router.patch(
  "/:id",
  auth,
  requireRole("admin"),
  upload.single("image"),
  update
);
router.delete("/:id", auth, requireRole("admin"), remove);

module.exports = router;
