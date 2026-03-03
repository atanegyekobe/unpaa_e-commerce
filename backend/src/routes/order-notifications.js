const express = require("express");
const auth = require("../middleware/auth");
const orderNotificationController = require("../controllers/orderNotificationController");

const router = express.Router();

router.get("/", auth, orderNotificationController.list);
router.get("/unread/count", auth, orderNotificationController.getUnreadCount);
router.post("/read-all", auth, orderNotificationController.markAllAsRead);
router.post("/:id/read", auth, orderNotificationController.markAsRead);

module.exports = router;
