const express = require("express");
const auth = require("../middleware/auth");
const requireRole = require("../middleware/requireRole");
const { productDraft } = require("../controllers/aiController");

const router = express.Router();

router.post("/product-draft", auth, requireRole("admin"), productDraft);

module.exports = router;
