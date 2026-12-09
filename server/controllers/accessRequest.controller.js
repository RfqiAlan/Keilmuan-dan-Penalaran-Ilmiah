const pool = require("../config/db");
const logActivity = require("../middleware/logger");

// POST /api/access-requests
const createAccessRequest = async (req, res) => {
  const { archive_id, reason, evidence } = req.body;
  if (!archive_id || !reason) {
    return res.status(400).json({ message: "Arsip dan alasan permintaan wajib diisi." });
  }
  try {
    const archiveResult = await pool.query("SELECT * FROM archives WHERE id = $1", [archive_id]);
    if (archiveResult.rows.length === 0) return res.status(404).json({ message: "Arsip tidak ditemukan." });

    const existing = await pool.query(
      `SELECT id FROM access_requests WHERE user_id = $1 AND archive_id = $2
       AND status IN ('pending', 'approved') AND (expired_at IS NULL OR expired_at > NOW())`,
      [req.user.id, archive_id]
    );
    if (existing.rows.length > 0) {
      return res.status(409).json({ message: "Anda sudah memiliki permintaan akses aktif untuk dokumen ini." });
    }

    const result = await pool.query(
      `INSERT INTO access_requests (user_id, archive_id, reason, evidence) VALUES ($1, $2, $3, $4) RETURNING *`,
      [req.user.id, archive_id, reason, evidence || null]
    );
    await logActivity(req.user.id, "ajukan_akses_dokumen", "access_requests", `Pengajuan akses dokumen ID: ${archive_id}`);
    res.status(201).json({ message: "Permintaan akses berhasil dikirim.", request: result.rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error." });
  }
};

const MAX_CHECKOUT_ITEMS = 20;

// POST /api/access-requests/checkout
// body: { archive_ids: number[], reason }
// One reason for many archives. Each archive still gets its own
// access_requests row (so access checks stay per archive), grouped by batch_id.
const checkoutAccessRequests = async (req, res) => {
  const { reason } = req.body;
  const ids = [...new Set((Array.isArray(req.body.archive_ids) ? req.body.archive_ids : [])
    .map((id) => parseInt(id)).filter((id) => Number.isInteger(id) && id > 0))];

  if (ids.length === 0) return res.status(400).json({ message: "Pilih minimal satu arsip." });
  if (ids.length > MAX_CHECKOUT_ITEMS) {
    return res.status(400).json({ message: `Maksimal ${MAX_CHECKOUT_ITEMS} arsip dalam satu pengajuan.` });
  }
  if (!reason || !String(reason).trim()) return res.status(400).json({ message: "Alasan peminjaman wajib diisi." });

  const client = await pool.connect();
  try {
    const idList = ids.map((_, i) => `$${i + 1}`).join(", ");
    const archives = (await client.query(
      `SELECT id, title, access_level, approval_status FROM archives WHERE id IN (${idList})`, ids
    )).rows;
    const active = (await client.query(
      `SELECT archive_id, status FROM access_requests
       WHERE archive_id IN (${idList}) AND user_id = $${ids.length + 1}
         AND status IN ('pending', 'approved') AND (expired_at IS NULL OR expired_at > NOW())`,
      [...ids, req.user.id]
    )).rows;

    const toCreate = [];
    const skipped = [];
    for (const id of ids) {
      const a = archives.find((x) => x.id === id);
      if (!a || (a.approval_status && a.approval_status !== "approved")) {
        skipped.push({ archive_id: id, title: a?.title || null, reason: "Arsip tidak tersedia." });
        continue;
      }
      const roles = a.access_level ? a.access_level.split(",") : [];
      if (req.user.role === "admin" || roles.includes(req.user.role)) {
        skipped.push({ archive_id: id, title: a.title, reason: "Anda sudah bisa membuka arsip ini tanpa pengajuan." });
        continue;
      }
      const existing = active.find((r) => r.archive_id === id);
      if (existing) {
        skipped.push({
          archive_id: id, title: a.title,
          reason: existing.status === "pending" ? "Masih menunggu persetujuan dari pengajuan sebelumnya." : "Akses Anda masih aktif.",
        });
        continue;
      }
      toCreate.push(a);
    }

    if (toCreate.length === 0) {
      return res.status(409).json({ message: "Tidak ada arsip yang perlu diajukan.", created: [], skipped });
    }

    await client.query("BEGIN");
    const batch = (await client.query(
      "INSERT INTO access_request_batches (user_id, reason) VALUES ($1, $2) RETURNING id",
      [req.user.id, String(reason).trim()]
    )).rows[0];
    const created = [];
    for (const a of toCreate) {
      const row = (await client.query(
        `INSERT INTO access_requests (user_id, archive_id, reason, batch_id) VALUES ($1, $2, $3, $4) RETURNING *`,
        [req.user.id, a.id, String(reason).trim(), batch.id]
      )).rows[0];
      created.push({ ...row, archive_title: a.title });
    }
    await client.query("COMMIT");

    await logActivity(req.user.id, "ajukan_akses_dokumen", "access_requests",
      `Checkout ${created.length} arsip (pengajuan #${batch.id}): ${created.map((c) => c.archive_title).join(", ")}`);

    res.status(201).json({
      message: `${created.length} arsip berhasil diajukan.`,
      batch_id: batch.id,
      created,
      skipped,
    });
  } catch (err) {
    await client.query("ROLLBACK").catch(() => {});
    console.error("checkoutAccessRequests error:", err);
    res.status(500).json({ message: "Server error." });
  } finally {
    client.release();
  }
};

// GET /api/access-requests
const getAllAccessRequests = async (req, res) => {
  try {
    const { status } = req.query;
    let query = `
      SELECT ar.*, u.name AS user_name, u.email AS user_email,
             a.title AS archive_title, a.category AS archive_category,
             adm.name AS approved_by_name,
             bs.batch_size
      FROM access_requests ar
      LEFT JOIN (SELECT batch_id, COUNT(*)::int AS batch_size FROM access_requests
                 WHERE batch_id IS NOT NULL GROUP BY batch_id) bs ON bs.batch_id = ar.batch_id
      LEFT JOIN users u ON ar.user_id = u.id
      LEFT JOIN archives a ON ar.archive_id = a.id
      LEFT JOIN users adm ON ar.approved_by = adm.id WHERE 1=1
    `;
    const params = [];
    if (status) { params.push(status); query += ` AND ar.status = $${params.length}`; }
    // Keep items of one checkout next to each other.
    query += " ORDER BY ar.created_at DESC, ar.batch_id, ar.id";
    const result = await pool.query(query, params);
    res.json({ requests: result.rows, total: result.rowCount });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error." });
  }
};

// GET /api/access-requests/my
const getMyAccessRequests = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT ar.*,
              a.title AS archive_title,
              a.category AS archive_category,
              a.year AS archive_year,
              a.archive_number,
              a.drive_type,
              a.drive_file_id,
              a.access_level,
              a.preview_url,
              bs.batch_size
       FROM access_requests ar
       LEFT JOIN (SELECT batch_id, COUNT(*)::int AS batch_size FROM access_requests
                  WHERE batch_id IS NOT NULL GROUP BY batch_id) bs ON bs.batch_id = ar.batch_id
       LEFT JOIN archives a ON ar.archive_id = a.id
       WHERE ar.user_id = $1
       ORDER BY ar.created_at DESC`,
      [req.user.id]
    );
    res.json({ requests: result.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error." });
  }
};

const DURATION_HOURS = { "1h": 1, "2h": 2, "4h": 4, "8h": 8, "12h": 12, "1d": 24, "3d": 72, "7d": 168 };

// Unknown values (including "permanent") mean no expiry, as before.
const expiryFromDuration = (duration) => {
  const hours = DURATION_HOURS[duration];
  return hours ? new Date(Date.now() + hours * 60 * 60 * 1000).toISOString() : null;
};

// PUT /api/access-requests/:id/approve
const approveAccessRequest = async (req, res) => {
  const { admin_note, duration = "1d" } = req.body;
  const expiredAt = expiryFromDuration(duration);

  try {
    const result = await pool.query(
      `UPDATE access_requests SET status='approved', admin_note=$1, approved_by=$2,
       approved_at=NOW(), expired_at=$3, updated_at=NOW()
       WHERE id=$4 AND status='pending' RETURNING *`,
      [admin_note, req.user.id, expiredAt, req.params.id]
    );
    if (result.rows.length === 0) return res.status(404).json({ message: "Permintaan tidak ditemukan atau sudah diproses." });
    await logActivity(req.user.id, "setujui_akses_dokumen", "access_requests", `Setujui akses, request ID: ${req.params.id}`);
    res.json({ message: "Permintaan akses disetujui.", request: result.rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error." });
  }
};

// PUT /api/access-requests/:id/reject
const rejectAccessRequest = async (req, res) => {
  const { admin_note } = req.body;
  try {
    const result = await pool.query(
      `UPDATE access_requests SET status='rejected', admin_note=$1, approved_by=$2, updated_at=NOW()
       WHERE id=$3 AND status='pending' RETURNING *`,
      [admin_note, req.user.id, req.params.id]
    );
    if (result.rows.length === 0) return res.status(404).json({ message: "Permintaan tidak ditemukan atau sudah diproses." });
    await logActivity(req.user.id, "tolak_akses_dokumen", "access_requests", `Tolak akses, request ID: ${req.params.id}`);
    res.json({ message: "Permintaan akses ditolak.", request: result.rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error." });
  }
};

// PUT /api/access-requests/batch/:batchId/approve: approve every pending item of one checkout
const approveAccessBatch = async (req, res) => {
  const { admin_note, duration = "1d" } = req.body;
  try {
    const result = await pool.query(
      `UPDATE access_requests SET status='approved', admin_note=$1, approved_by=$2,
       approved_at=NOW(), expired_at=$3, updated_at=NOW()
       WHERE batch_id=$4 AND status='pending' RETURNING id`,
      [admin_note, req.user.id, expiryFromDuration(duration), req.params.batchId]
    );
    if (result.rowCount === 0) return res.status(404).json({ message: "Tidak ada arsip yang menunggu di pengajuan ini." });
    await logActivity(req.user.id, "setujui_akses_dokumen", "access_requests",
      `Setujui ${result.rowCount} arsip dari pengajuan #${req.params.batchId}`);
    res.json({ message: `${result.rowCount} arsip disetujui.`, count: result.rowCount });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error." });
  }
};

// PUT /api/access-requests/batch/:batchId/reject
const rejectAccessBatch = async (req, res) => {
  const { admin_note } = req.body;
  try {
    const result = await pool.query(
      `UPDATE access_requests SET status='rejected', admin_note=$1, approved_by=$2, updated_at=NOW()
       WHERE batch_id=$3 AND status='pending' RETURNING id`,
      [admin_note, req.user.id, req.params.batchId]
    );
    if (result.rowCount === 0) return res.status(404).json({ message: "Tidak ada arsip yang menunggu di pengajuan ini." });
    await logActivity(req.user.id, "tolak_akses_dokumen", "access_requests",
      `Tolak ${result.rowCount} arsip dari pengajuan #${req.params.batchId}`);
    res.json({ message: `${result.rowCount} arsip ditolak.`, count: result.rowCount });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error." });
  }
};

module.exports = {
  checkoutAccessRequests, approveAccessBatch, rejectAccessBatch,
  createAccessRequest, getAllAccessRequests, getMyAccessRequests, approveAccessRequest, rejectAccessRequest };
