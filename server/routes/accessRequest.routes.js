const router = require("express").Router();
const {
  createAccessRequest, getAllAccessRequests, getMyAccessRequests,
  approveAccessRequest, rejectAccessRequest,
  checkoutAccessRequests, approveAccessBatch, rejectAccessBatch,
} = require("../controllers/accessRequest.controller");
const verifyToken = require("../middleware/auth");
const requireRole = require("../middleware/role");

router.post("/", verifyToken, createAccessRequest);
router.post("/checkout", verifyToken, checkoutAccessRequests);
router.get("/my", verifyToken, getMyAccessRequests);
router.get("/", verifyToken, requireRole("admin", "ketua"), getAllAccessRequests);
router.put("/batch/:batchId/approve", verifyToken, requireRole("admin", "ketua"), approveAccessBatch);
router.put("/batch/:batchId/reject", verifyToken, requireRole("admin", "ketua"), rejectAccessBatch);
router.put("/:id/approve", verifyToken, requireRole("admin", "ketua"), approveAccessRequest);
router.put("/:id/reject", verifyToken, requireRole("admin", "ketua"), rejectAccessRequest);

module.exports = router;
