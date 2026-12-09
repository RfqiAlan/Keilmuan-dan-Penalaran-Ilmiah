const router = require("express").Router();
const { getSharedLink, getSharedFolderContents } = require("../controllers/shareLink.controller");

// Public: access is decided per link (revoked, expired, login required).
router.get("/:token", getSharedLink);
router.get("/:token/contents", getSharedFolderContents);

module.exports = router;
