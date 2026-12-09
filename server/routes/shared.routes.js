const router = require("express").Router();
const { getSharedLink, getSharedFolderContents, searchSharedFolder } = require("../controllers/shareLink.controller");

// Public: access is decided per link (revoked, expired, login required).
router.get("/:token", getSharedLink);
router.get("/:token/contents", getSharedFolderContents);
router.get("/:token/search", searchSharedFolder);

module.exports = router;
