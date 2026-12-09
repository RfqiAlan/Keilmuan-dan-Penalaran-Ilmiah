const router = require("express").Router();
const { getShareLinks, getRecipientOptions, createShareLink, revokeShareLink } = require("../controllers/shareLink.controller");
const verifyToken = require("../middleware/auth");
const requireRole = require("../middleware/role");

router.use(verifyToken, requireRole("admin", "sekretaris"));

router.get("/", getShareLinks);
router.get("/recipients", getRecipientOptions);
router.post("/", createShareLink);
router.put("/:id/revoke", revokeShareLink);

module.exports = router;
