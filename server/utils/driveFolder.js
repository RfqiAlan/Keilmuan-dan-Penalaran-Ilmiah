const { google } = require("googleapis");

const FOLDER_MIME = "application/vnd.google-apps.folder";
const SHORTCUT_MIME = "application/vnd.google-apps.shortcut";

const isDriveConfigured = () =>
  Boolean(process.env.GOOGLE_CLIENT_EMAIL && process.env.GOOGLE_PRIVATE_KEY);

const getReadonlyDrive = () => {
  const auth = new google.auth.GoogleAuth({
    credentials: {
      client_email: process.env.GOOGLE_CLIENT_EMAIL,
      private_key: process.env.GOOGLE_PRIVATE_KEY.replace(/\\n/g, "\n"),
    },
    scopes: ["https://www.googleapis.com/auth/drive.readonly"],
  });
  return google.drive({ version: "v3", auth });
};

const filePreviewUrl = (fileId) => `https://drive.google.com/file/d/${fileId}/preview`;

// Drive IDs are [A-Za-z0-9_-]; rejecting anything else keeps the id safe to
// interpolate into the Drive `q` query string.
const isValidDriveId = (id) => typeof id === "string" && /^[A-Za-z0-9_-]{5,200}$/.test(id);

/**
 * List the direct children of a Drive folder. Shortcuts are resolved to their
 * target, so `id` is always the real file/folder id.
 */
const listFolderItems = async (folderId, drive = getReadonlyDrive()) => {
  if (!isValidDriveId(folderId)) {
    const err = new Error("ID folder tidak valid.");
    err.code = 400;
    throw err;
  }

  const response = await drive.files.list({
    q: `'${folderId}' in parents AND trashed = false`,
    fields: "files(id, name, mimeType, size, createdTime, modifiedTime, iconLink, thumbnailLink, shortcutDetails)",
    orderBy: "folder,name",
    pageSize: 200,
    supportsAllDrives: true,
    includeItemsFromAllDrives: true,
  });

  const items = (response.data.files || []).map((file) => {
    const isShortcut = file.mimeType === SHORTCUT_MIME;
    const targetId = isShortcut && file.shortcutDetails?.targetId ? file.shortcutDetails.targetId : file.id;
    const targetMimeType = isShortcut && file.shortcutDetails?.targetMimeType ? file.shortcutDetails.targetMimeType : file.mimeType;
    const isFolder = targetMimeType === FOLDER_MIME;

    return {
      id: targetId,
      shortcutId: isShortcut ? file.id : null,
      name: file.name,
      mimeType: targetMimeType,
      isFolder,
      isShortcut,
      size: file.size ? parseInt(file.size) : null,
      createdTime: file.createdTime,
      modifiedTime: file.modifiedTime,
      iconLink: file.iconLink,
      thumbnailLink: file.thumbnailLink,
      previewUrl: isFolder ? null : filePreviewUrl(targetId),
    };
  });

  items.sort((a, b) => {
    if (a.isFolder && !b.isFolder) return -1;
    if (!a.isFolder && b.isFolder) return 1;
    return a.name.localeCompare(b.name);
  });

  return items;
};

/**
 * Walk `path` (folder ids, outermost first) down from `rootId`, checking that
 * every step is a real child folder of the previous one. Returns the id of the
 * deepest folder, or null if the chain is broken.
 *
 * Checking by listing parents (instead of reading each item's `parents`) is
 * deliberate: it also accepts shortcuts whose target lives outside the root.
 */
const resolveFolderPath = async (rootId, path, drive = getReadonlyDrive()) => {
  let current = rootId;
  for (const folderId of path) {
    if (!isValidDriveId(folderId)) return null;
    const children = await listFolderItems(current, drive);
    const match = children.find((c) => c.id === folderId && c.isFolder);
    if (!match) return null;
    current = folderId;
  }
  return current;
};

/**
 * Search every folder below `rootId` (breadth first) for items whose name
 * contains `query`. Each result carries `path`: the folders between the root
 * and the item, as [{ id, name }], so the client can open its location and
 * the shared-link path check accepts it.
 *
 * Drive has no "descendant of" query, so this walks the tree. Limits keep a
 * huge or cyclic tree (shortcuts can loop) from hanging the request.
 */
const searchFolderTree = async (rootId, query, drive = getReadonlyDrive(), opts = {}) => {
  const { maxFolders = 250, maxResults = 100, concurrency = 8 } = opts;
  const needle = query.trim().toLowerCase();
  const results = [];
  const visited = new Set([rootId]);
  let queue = [{ id: rootId, path: [] }];
  let scanned = 0;
  let truncated = false;

  while (queue.length > 0) {
    const next = [];
    for (let i = 0; i < queue.length; i += concurrency) {
      if (scanned >= maxFolders) { truncated = true; break; }
      const batch = queue.slice(i, Math.min(i + concurrency, i + maxFolders - scanned));
      scanned += batch.length;
      const listings = await Promise.all(batch.map((f) => listFolderItems(f.id, drive).then(
        (items) => ({ folder: f, items }),
        () => ({ folder: f, items: [] }) // one unreadable subfolder should not fail the search
      )));
      for (const { folder, items } of listings) {
        for (const item of items) {
          if (item.name.toLowerCase().includes(needle)) {
            if (results.length >= maxResults) { truncated = true; break; }
            results.push({ ...item, path: folder.path });
          }
          if (item.isFolder && !visited.has(item.id)) {
            visited.add(item.id);
            next.push({ id: item.id, path: [...folder.path, { id: item.id, name: item.name }] });
          }
        }
      }
    }
    if (scanned >= maxFolders && next.length > 0) truncated = true;
    queue = scanned >= maxFolders || results.length >= maxResults ? [] : next;
  }

  results.sort((a, b) => {
    if (a.isFolder !== b.isFolder) return a.isFolder ? -1 : 1;
    return a.path.length - b.path.length || a.name.localeCompare(b.name);
  });
  return { results, truncated, foldersScanned: scanned };
};

const parsePathParam = (raw) => {
  if (!raw) return [];
  const list = Array.isArray(raw) ? raw : String(raw).split(",");
  return list.map((s) => s.trim()).filter(Boolean);
};

module.exports = {
  isDriveConfigured,
  getReadonlyDrive,
  listFolderItems,
  resolveFolderPath,
  searchFolderTree,
  parsePathParam,
  filePreviewUrl,
  isValidDriveId,
};
