const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const pool = require("../config/db");
const logActivity = require("../middleware/logger");
const {
  isDriveConfigured,
  getReadonlyDrive,
  listFolderItems,
  resolveFolderPath,
  searchFolderTree,
  parsePathParam,
  filePreviewUrl,
} = require("../utils/driveFolder");

const MAX_PATH_DEPTH = 20;
const ALLOWED_EXPIRY_DAYS = [1, 7, 30, 90];

const generateToken = () => crypto.randomBytes(16).toString("base64url");

// A link is usable while it is neither revoked nor past its expiry.
const linkState = (link) => {
  if (link.revoked_at) return "revoked";
  if (link.expires_at && new Date(link.expires_at) <= new Date()) return "expired";
  return "active";
};

// googleapis errors carry a numeric HTTP code; pg errors carry a string SQLSTATE.
const isDriveError = (err) => typeof err.code === "number" || Boolean(err.response);

const driveErrorResponse = (res, err, fallback) => {
  console.error(fallback, err.message);
  if (err.code === 400) return res.status(400).json({ message: err.message });
  if (err.code === 404) return res.status(404).json({ message: "Item Google Drive tidak ditemukan." });
  return res.status(502).json({ message: "Gagal mengakses Google Drive." });
};

// ─── Admin / Sekretaris ────────────────────────────────────────────────

// GET /api/share-links?type=file|folder&status=active|inactive&search=
const getShareLinks = async (req, res) => {
  try {
    const { type, status, search } = req.query;
    const params = [];
    let query = `
      SELECT s.*, a.title AS archive_title, a.archive_number, a.year AS archive_year,
             u.name AS created_by_name
      FROM share_links s
      JOIN archives a ON s.archive_id = a.id
      LEFT JOIN users u ON s.created_by = u.id
      WHERE 1=1
    `;
    if (type === "file" || type === "folder") {
      params.push(type);
      query += ` AND s.target_type = $${params.length}`;
    }
    if (status === "active") {
      query += " AND s.revoked_at IS NULL AND (s.expires_at IS NULL OR s.expires_at > NOW())";
    } else if (status === "inactive") {
      query += " AND (s.revoked_at IS NOT NULL OR (s.expires_at IS NOT NULL AND s.expires_at <= NOW()))";
    }
    if (search) {
      params.push(`%${search}%`);
      query += ` AND (s.target_name ILIKE $${params.length} OR a.title ILIKE $${params.length} OR s.note ILIKE $${params.length})`;
    }
    query += " ORDER BY s.created_at DESC";

    const result = await pool.query(query, params);

    const countResult = await pool.query(
      `SELECT target_type, COUNT(*)::int AS total FROM share_links GROUP BY target_type`
    );
    const counts = { file: 0, folder: 0 };
    countResult.rows.forEach((r) => { counts[r.target_type] = r.total; });

    res.json({
      links: result.rows.map((l) => ({ ...l, state: linkState(l) })),
      counts,
    });
  } catch (err) {
    console.error("getShareLinks error:", err);
    res.status(500).json({ message: "Server error." });
  }
};

// POST /api/share-links
// body: { archive_id, target_id?, path?: [folderId...], note?, require_login?, expires_in_days? }
//  - without target_id: share the archive itself (its file or its root folder)
//  - with target_id: share one file or subfolder inside a folder archive.
//    `path` is the chain of folder ids from the archive root down to the
//    folder that directly contains target_id (empty when it sits in the root).
const createShareLink = async (req, res) => {
  const { archive_id, target_id, note } = req.body;
  const path = parsePathParam(req.body.path);
  const requireLogin = req.body.require_login !== false;
  const expiresInDays = req.body.expires_in_days == null ? null : parseInt(req.body.expires_in_days);

  if (!archive_id) return res.status(400).json({ message: "Arsip wajib dipilih." });
  if (expiresInDays !== null && !ALLOWED_EXPIRY_DAYS.includes(expiresInDays)) {
    return res.status(400).json({ message: "Masa berlaku link tidak valid." });
  }
  if (path.length > MAX_PATH_DEPTH) {
    return res.status(400).json({ message: "Struktur folder terlalu dalam." });
  }

  try {
    const archiveResult = await pool.query("SELECT * FROM archives WHERE id = $1", [archive_id]);
    if (archiveResult.rows.length === 0) return res.status(404).json({ message: "Arsip tidak ditemukan." });
    const archive = archiveResult.rows[0];

    if (archive.approval_status && archive.approval_status !== "approved") {
      return res.status(400).json({ message: "Arsip belum disetujui penuh, jadi belum bisa dibagikan." });
    }

    let target;
    if (!target_id) {
      target = {
        type: archive.drive_type === "folder" ? "folder" : "file",
        driveId: archive.drive_file_id,
        name: archive.title,
        mimeType: null,
      };
    } else {
      if (archive.drive_type !== "folder") {
        return res.status(400).json({ message: "Arsip ini berupa file tunggal, bagikan arsipnya langsung." });
      }
      if (!isDriveConfigured()) return res.status(500).json({ message: "Google Drive belum dikonfigurasi." });

      const drive = getReadonlyDrive();
      const parentId = await resolveFolderPath(archive.drive_file_id, path, drive);
      if (!parentId) {
        return res.status(400).json({ message: "Lokasi folder tidak cocok dengan isi arsip." });
      }
      const siblings = await listFolderItems(parentId, drive);
      const item = siblings.find((s) => s.id === target_id);
      if (!item) {
        return res.status(400).json({ message: "File atau folder tidak ditemukan di dalam arsip ini." });
      }
      target = {
        type: item.isFolder ? "folder" : "file",
        driveId: item.id,
        name: item.name,
        mimeType: item.mimeType,
      };
    }

    const expiresAt = expiresInDays ? new Date(Date.now() + expiresInDays * 86400000) : null;
    const cleanNote = typeof note === "string" && note.trim() ? note.trim().slice(0, 500) : null;

    const result = await pool.query(
      `INSERT INTO share_links
        (token, archive_id, target_type, drive_id, target_name, mime_type, require_login, note, expires_at, created_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       RETURNING *`,
      [generateToken(), archive.id, target.type, target.driveId, target.name, target.mimeType,
        requireLogin, cleanNote, expiresAt, req.user.id]
    );

    await logActivity(req.user.id, "buat_link_berbagi", "share_links",
      `Link ${target.type} "${target.name}" dari arsip ${archive.title}${cleanNote ? ` (${cleanNote})` : ""}`);

    const link = result.rows[0];
    res.status(201).json({
      message: "Link berbagi berhasil dibuat.",
      link: { ...link, archive_title: archive.title, state: linkState(link) },
    });
  } catch (err) {
    if (isDriveError(err)) return driveErrorResponse(res, err, "createShareLink drive error:");
    console.error("createShareLink error:", err);
    res.status(500).json({ message: "Server error." });
  }
};

// PUT /api/share-links/:id/revoke
const revokeShareLink = async (req, res) => {
  try {
    const result = await pool.query(
      `UPDATE share_links SET revoked_at = NOW(), revoked_by = $1
       WHERE id = $2 AND revoked_at IS NULL
       RETURNING *`,
      [req.user.id, req.params.id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ message: "Link tidak ditemukan atau sudah dicabut." });
    }
    const link = result.rows[0];
    await logActivity(req.user.id, "cabut_link_berbagi", "share_links", `Cabut link ${link.target_type} "${link.target_name}"`);
    res.json({ message: "Link berhasil dicabut. Penerima tidak bisa membukanya lagi.", link: { ...link, state: "revoked" } });
  } catch (err) {
    console.error("revokeShareLink error:", err);
    res.status(500).json({ message: "Server error." });
  }
};

// ─── Public (via token) ────────────────────────────────────────────────

// Reads the Bearer token if present. An absent or invalid token means
// "anonymous" here, never an error, so expired sessions still see a clean
// "please log in" message instead of a redirect.
const getOptionalUser = (req) => {
  const header = req.headers["authorization"];
  const token = header && header.split(" ")[1];
  if (!token) return null;
  try {
    return jwt.verify(token, process.env.JWT_SECRET);
  } catch (_) {
    return null;
  }
};

// Loads the link and enforces revoke / expiry / login. Sends the error
// response itself and returns null when access is denied.
const loadUsableLink = async (req, res) => {
  const result = await pool.query(
    `SELECT s.*, a.title AS archive_title, a.year AS archive_year, a.category AS archive_category,
            u.name AS created_by_name
     FROM share_links s
     JOIN archives a ON s.archive_id = a.id
     LEFT JOIN users u ON s.created_by = u.id
     WHERE s.token = $1`,
    [req.params.token]
  );
  if (result.rows.length === 0) {
    res.status(404).json({ code: "NOT_FOUND", message: "Link tidak ditemukan. Periksa kembali alamat yang Anda terima." });
    return null;
  }
  const link = result.rows[0];
  const state = linkState(link);
  if (state === "revoked") {
    res.status(410).json({ code: "REVOKED", message: "Link ini sudah dicabut oleh pengurus." });
    return null;
  }
  if (state === "expired") {
    res.status(410).json({ code: "EXPIRED", message: "Masa berlaku link ini sudah habis." });
    return null;
  }

  const user = getOptionalUser(req);
  // 403 instead of 401: the client treats 401 as "session dead" and redirects.
  if (link.require_login && !user) {
    res.status(403).json({ code: "LOGIN_REQUIRED", message: "Masuk dengan akun anggota untuk membuka link ini." });
    return null;
  }
  return { link, user };
};

// GET /api/shared/:token
const getSharedLink = async (req, res) => {
  try {
    const access = await loadUsableLink(req, res);
    if (!access) return;
    const { link, user } = access;

    await pool.query(
      "UPDATE share_links SET view_count = view_count + 1, last_viewed_at = NOW() WHERE id = $1",
      [link.id]
    );
    if (user) {
      await logActivity(user.id, "buka_link_berbagi", "share_links", `Buka link ${link.target_type} "${link.target_name}"`);
    }

    res.json({
      link: {
        target_type: link.target_type,
        name: link.target_name,
        mime_type: link.mime_type,
        drive_id: link.drive_id,
        preview_url: link.target_type === "file" ? filePreviewUrl(link.drive_id) : null,
        archive_title: link.archive_title,
        archive_year: link.archive_year,
        archive_category: link.archive_category,
        shared_by: link.created_by_name,
        expires_at: link.expires_at,
        require_login: link.require_login,
      },
    });
  } catch (err) {
    console.error("getSharedLink error:", err);
    res.status(500).json({ message: "Server error." });
  }
};

// GET /api/shared/:token/contents?path=folderId,folderId
// Lists a folder inside a shared folder. `path` is relative to the shared
// folder and is verified step by step, so the link never exposes anything
// outside the folder that was shared.
const getSharedFolderContents = async (req, res) => {
  try {
    const access = await loadUsableLink(req, res);
    if (!access) return;
    const { link } = access;

    if (link.target_type !== "folder") {
      return res.status(400).json({ message: "Link ini untuk satu file, bukan folder." });
    }
    if (!isDriveConfigured()) return res.status(500).json({ message: "Google Drive belum dikonfigurasi." });

    const path = parsePathParam(req.query.path);
    if (path.length > MAX_PATH_DEPTH) return res.status(400).json({ message: "Struktur folder terlalu dalam." });

    const drive = getReadonlyDrive();
    const folderId = await resolveFolderPath(link.drive_id, path, drive);
    if (!folderId) {
      return res.status(403).json({ message: "Folder ini berada di luar folder yang dibagikan." });
    }
    const items = await listFolderItems(folderId, drive);
    res.json({ items, folderId });
  } catch (err) {
    if (isDriveError(err)) return driveErrorResponse(res, err, "getSharedFolderContents error:");
    console.error("getSharedFolderContents error:", err);
    res.status(500).json({ message: "Server error." });
  }
};

// GET /api/shared/:token/search?q= : search the whole shared folder tree.
// Results stay inside the shared folder because the walk starts there.
const searchSharedFolder = async (req, res) => {
  const q = String(req.query.q || "").trim();
  if (q.length < 2) return res.status(400).json({ message: "Ketik minimal 2 huruf untuk mencari." });
  try {
    const access = await loadUsableLink(req, res);
    if (!access) return;
    if (access.link.target_type !== "folder") {
      return res.status(400).json({ message: "Link ini untuk satu file, bukan folder." });
    }
    if (!isDriveConfigured()) return res.status(500).json({ message: "Google Drive belum dikonfigurasi." });
    res.json(await searchFolderTree(access.link.drive_id, q));
  } catch (err) {
    console.error("searchSharedFolder error:", err.message);
    res.status(isDriveError(err) ? 502 : 500).json({ message: isDriveError(err) ? "Gagal mencari di Google Drive." : "Server error." });
  }
};

module.exports = {
  searchSharedFolder,
  getShareLinks,
  createShareLink,
  revokeShareLink,
  getSharedLink,
  getSharedFolderContents,
};
