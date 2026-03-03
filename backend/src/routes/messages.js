const express = require("express");
const router = express.Router();
const messageController = require("../controllers/messageController");
const auth = require("../middleware/auth");
const requireRole = require("../middleware/requireRole");

// All authenticated users can access these routes
router.get("/", auth, messageController.getAllMessages);
router.get("/unread/count", auth, messageController.getUnreadCount);
router.get("/:id", auth, messageController.getMessageById);
router.post("/", auth, messageController.createMessage);
router.post("/:id/read", auth, messageController.markAsRead);

// Admin-only: create message to any customer
router.post("/admin/send", auth, requireRole("admin"), messageController.createAdminMessage);

router.post("/:id/replies", auth, messageController.addReply);

// Admin-only routes
router.put(
  "/:id/status",
  auth,
  requireRole("admin"),
  messageController.updateMessageStatus
);
router.delete(
  "/:id",
  auth,
  requireRole("admin"),
  messageController.deleteMessage
);
router.get(
  "/stats/summary",
  auth,
  requireRole("admin"),
  messageController.getMessageStats
);

module.exports = router;
