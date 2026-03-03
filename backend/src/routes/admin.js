const express = require("express");
const auth = require("../middleware/auth");
const requireRole = require("../middleware/requireRole");
const { uploadCsv } = require("../config/multer");
const { summary, analytics, getLowStockAlerts } = require("../controllers/adminController");
const { previewImport, executeImport } = require("../controllers/importController");

const router = express.Router();

router.get("/summary", auth, requireRole("admin"), summary);
router.get("/analytics", auth, requireRole("admin"), analytics);
router.get("/low-stock-alerts", auth, requireRole("admin"), getLowStockAlerts);

// CSV Import routes
router.post("/products/import/preview", auth, requireRole("admin"), uploadCsv.single("file"), previewImport);
router.post("/products/import/execute", auth, requireRole("admin"), executeImport);

module.exports = router;
