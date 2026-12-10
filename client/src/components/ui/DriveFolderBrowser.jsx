import { useState, useEffect, useRef } from "react";
import { Search, X, Share2, Folder as FolderGlyph, FileText } from "lucide-react";
import api from "../../api/axios";
import FolderPeek from "./FolderPeek";

// Icons
const FolderIcon = () => (
  <svg width="40" height="40" viewBox="0 0 40 40" fill="none">
    <path d="M4 10C4 8.89543 4.89543 8 6 8H16L20 12H34C35.1046 12 36 12.8954 36 14V30C36 31.1046 35.1046 32 34 32H6C4.89543 32 4 31.1046 4 30V10Z" fill="#0284c7" fillOpacity="0.15" stroke="#0284c7" strokeWidth="1.5"/>
  </svg>
);

const FileIcon = ({ mimeType }) => {
  const getEmoji = () => {
    if (!mimeType) return "📄";
    if (mimeType.includes("pdf")) return "📕";
    if (mimeType.includes("image")) return "🖼️";
    if (mimeType.includes("video")) return "🎬";
    if (mimeType.includes("audio")) return "🎵";
    if (mimeType.includes("spreadsheet") || mimeType.includes("excel") || mimeType.includes("sheet")) return "📊";
    if (mimeType.includes("presentation") || mimeType.includes("powerpoint") || mimeType.includes("slide")) return "📽️";
    if (mimeType.includes("document") || mimeType.includes("word")) return "📝";
    if (mimeType.includes("zip") || mimeType.includes("archive") || mimeType.includes("compressed")) return "📦";
    return "📄";
  };
  return <span className="text-3xl">{getEmoji()}</span>;
};

const ShareButton = ({ label, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className="cursor-pointer shrink-0 inline-flex items-center gap-1.5 min-h-[36px] px-3 rounded-lg text-xs font-semibold
      text-[#0369a1] dark:text-[#38bdf8] bg-white dark:bg-slate-800 border border-sky-200 dark:border-sky-800
      hover:bg-sky-50 dark:hover:bg-sky-950/40 active:bg-sky-100 dark:active:bg-sky-900/40 transition-colors
      focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0284c7]"
  >
    <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
    {label}
  </button>
);

const formatFileSize = (bytes) => {
  if (!bytes) return "-";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1048576).toFixed(1)} MB`;
};

const defaultLoadItems = (folderId) => api.get(`/archives/drive/folder/${folderId}`);

/**
 * loadItems(folderId, path): returns an axios promise with `{ items }`.
 *   `path` is the folder ids below the root, outermost first.
 * onShare({ item, path }): when set, shows share buttons. `path` is the chain
 *   of folder ids from the root down to the folder that contains `item`.
 * searchItems(query): when set, a query of 2+ letters searches every
 *   subfolder (server side) instead of only the open folder. Resolves to
 *   `{ data: { results: [{ ...item, path: [{ id, name }] }], truncated } }`.
 */
const MIN_DEEP_QUERY = 2;

export default function DriveFolderBrowser({ rootFolderId, rootFolderName, loadItems = defaultLoadItems, onShare, searchItems }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [breadcrumbs, setBreadcrumbs] = useState([{ id: rootFolderId, name: rootFolderName || "Root" }]);
  const [previewFile, setPreviewFile] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState("all"); // 'all' | 'folder' | 'file'

  const [deep, setDeep] = useState({ status: "idle", results: [], truncated: false, message: "" });
  const deepRequest = useRef(0);
  // File picked from search results; opened once its folder has loaded.
  const pendingPreview = useRef(null);

  const currentFolderId = breadcrumbs[breadcrumbs.length - 1].id;
  const currentPath = breadcrumbs.slice(1).map((c) => c.id);
  const trimmedQuery = searchQuery.trim();
  const deepMode = Boolean(searchItems) && trimmedQuery.length >= MIN_DEEP_QUERY;

  useEffect(() => {
    fetchFolder(currentFolderId);
  }, [currentFolderId]);

  useEffect(() => {
    if (!deepMode) return undefined;
    const id = ++deepRequest.current;
    const t = setTimeout(() => {
      setDeep((d) => ({ ...d, status: "loading" }));
      searchItems(trimmedQuery)
        .then((res) => {
          if (id !== deepRequest.current) return;
          setDeep({ status: "done", results: res.data.results || [], truncated: Boolean(res.data.truncated), message: "" });
        })
        .catch((err) => {
          if (id !== deepRequest.current) return;
          setDeep({ status: "error", results: [], truncated: false, message: err.response?.data?.message || "Pencarian gagal. Coba lagi." });
        });
    }, 400);
    return () => clearTimeout(t);
  }, [deepMode, trimmedQuery]);

  // Jump to where a search result lives: open the folder itself, or open the
  // file's folder and then preview the file.
  const openSearchResult = (item) => {
    const root = breadcrumbs[0];
    const chain = [root, ...item.path.map((p) => ({ id: p.id, name: p.name }))];
    setSearchQuery("");
    setTypeFilter("all");
    if (item.isFolder) {
      setBreadcrumbs([...chain, { id: item.id, name: item.name }]);
      return;
    }
    if (chain[chain.length - 1].id === currentFolderId) {
      setBreadcrumbs(chain);
      setPreviewFile(item);
    } else {
      pendingPreview.current = item;
      setBreadcrumbs(chain);
    }
  };

  const fetchFolder = async (folderId) => {
    setLoading(true);
    setError("");
    setPreviewFile(null);
    try {
      const res = await loadItems(folderId, breadcrumbs.slice(1).map((c) => c.id));
      setItems(res.data.items || []);
      if (pendingPreview.current) {
        setPreviewFile(pendingPreview.current);
        pendingPreview.current = null;
      }
    } catch (err) {
      setError(err.response?.data?.message || "Gagal memuat isi folder.");
      setItems([]);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenFolder = (folder) => {
    setBreadcrumbs((prev) => [...prev, { id: folder.id, name: folder.name }]);
    setSearchQuery("");
    setTypeFilter("all");
  };

  const handleBreadcrumbClick = (index) => {
    setBreadcrumbs((prev) => prev.slice(0, index + 1));
    setPreviewFile(null);
    setSearchQuery("");
    setTypeFilter("all");
  };

  const handleOpenFile = (file) => {
    setPreviewFile(file);
  };

  const handleBackToFolder = () => {
    setPreviewFile(null);
  };

  // In search mode the type pills count the search results, not the open folder.
  const countSource = deepMode && deep.status === "done" ? deep.results : items;
  const folderCount = countSource.filter((i) => i.isFolder).length;
  const fileCount = countSource.length - folderCount;

  const filteredItems = items.filter((item) => {
    if (typeFilter === "folder" && !item.isFolder) return false;
    if (typeFilter === "file" && item.isFolder) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      const matchName = item.name?.toLowerCase().includes(q);
      const matchMime = item.mimeType ? item.mimeType.toLowerCase().includes(q) : false;
      return matchName || matchMime;
    }
    return true;
  });

  const folderItems = filteredItems.filter((i) => i.isFolder);
  const fileItems = filteredItems.filter((i) => !i.isFolder);

  // A slip picked from a folder peek: open that subfolder, or open the
  // folder and then preview the file once it has loaded.
  const handlePeekPick = (folder, child) => {
    setSearchQuery("");
    setTypeFilter("all");
    if (child.isFolder) {
      setBreadcrumbs((prev) => [...prev, { id: folder.id, name: folder.name }, { id: child.id, name: child.name }]);
    } else {
      pendingPreview.current = child;
      setBreadcrumbs((prev) => [...prev, { id: folder.id, name: folder.name }]);
    }
  };

  // If previewing a file
  if (previewFile) {
    return (
      <div className="space-y-3">
        {/* Back button + file name */}
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <button
            onClick={handleBackToFolder}
            className="cursor-pointer flex items-center gap-1.5 px-3 py-1.5 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-lg text-sm text-slate-800 dark:text-slate-200 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0284c7]"
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M10 4L6 8L10 12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
            Kembali
          </button>
          <div className="flex-1 min-w-0 flex items-center gap-2 text-sm text-slate-800 dark:text-slate-200 font-medium">
            <FileIcon mimeType={previewFile.mimeType} />
            <span className="truncate">{previewFile.name}</span>
          </div>
          {onShare && (
            <ShareButton
              label="Bagikan file ini"
              onClick={() => onShare({ item: previewFile, path: currentPath })}
            />
          )}
        </div>

        {/* File preview iframe */}
        <div className="rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700 relative h-[55vh] sm:h-[520px]">
          <iframe
            src={previewFile.previewUrl}
            className="w-full h-full"
            title={previewFile.name}
            allow="autoplay"
          />
          <div className="absolute top-0 right-0 w-16 h-16 z-10 bg-transparent cursor-not-allowed" title="Pop-out dibatasi" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Breadcrumbs */}
      <div className="flex items-center gap-2 flex-wrap px-1 py-1.5 bg-slate-50 dark:bg-slate-800/60 rounded-lg border border-slate-200 dark:border-slate-700/50">
        <div className="flex-1 min-w-0 flex items-center gap-1 flex-wrap">
        {breadcrumbs.map((crumb, i) => (
          <div key={`${crumb.id}-${i}`} className="flex items-center gap-1">
            {i > 0 && <span className="text-slate-600 text-xs">/</span>}
            <button
              onClick={() => handleBreadcrumbClick(i)}
              className={`cursor-pointer px-2.5 py-1.5 rounded-lg text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0284c7] ${
                i === breadcrumbs.length - 1
                  ? "bg-[#0284c7]/10 dark:bg-[#0284c7]/20 text-[#0284c7] dark:text-[#38bdf8] font-semibold border border-[#0284c7]/20 dark:border-[#38bdf8]/30"
                  : "text-slate-700 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700/50"
              }`}
            >
              {i === 0 ? "📁" : ""} {crumb.name}
            </button>
          </div>
        ))}
        </div>
        {/* The root folder is shared from the archive itself; only subfolders get this button. */}
        {onShare && breadcrumbs.length > 1 && (
          <ShareButton
            label="Bagikan folder ini"
            onClick={() =>
              onShare({
                item: { id: currentFolderId, name: breadcrumbs[breadcrumbs.length - 1].name, isFolder: true },
                path: currentPath.slice(0, -1),
              })
            }
          />
        )}
      </div>

      {/* Search & Filter Bar */}
      {!loading && !error && (items.length > 0 || searchItems) && (
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={searchItems ? "Cari file atau folder, termasuk di semua subfolder" : "Cari file atau folder di folder ini"}
              aria-label={searchItems ? "Cari file atau folder, termasuk di semua subfolder" : "Cari file atau folder di folder ini"}
              className="w-full min-h-[40px] bg-slate-50 dark:bg-slate-800/80 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-lg pl-9 pr-10 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#0284c7] placeholder-slate-500 transition-all [&::-webkit-search-cancel-button]:hidden"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Hapus pencarian"
                className="cursor-pointer absolute right-1 top-1/2 -translate-y-1/2 w-9 h-9 flex items-center justify-center rounded-md text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0284c7]"
                title="Hapus pencarian"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Type Filter Pills */}
          <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800/80 p-1 rounded-lg border border-slate-200 dark:border-slate-700/60 shrink-0 text-xs overflow-x-auto max-w-full">
            <button
              type="button"
              onClick={() => setTypeFilter("all")}
              className={`cursor-pointer px-2.5 py-1 rounded-md font-medium transition-colors ${
                typeFilter === "all"
                  ? "bg-white dark:bg-slate-700 text-[#0284c7] dark:text-[#38bdf8] shadow-xs"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
              }`}
            >
              Semua ({countSource.length})
            </button>
            <button
              type="button"
              onClick={() => setTypeFilter("folder")}
              className={`cursor-pointer px-2.5 py-1 rounded-md font-medium transition-colors ${
                typeFilter === "folder"
                  ? "bg-white dark:bg-slate-700 text-[#0284c7] dark:text-[#38bdf8] shadow-xs"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
              }`}
            >
              📁 Folder ({folderCount})
            </button>
            <button
              type="button"
              onClick={() => setTypeFilter("file")}
              className={`cursor-pointer px-2.5 py-1 rounded-md font-medium transition-colors ${
                typeFilter === "file"
                  ? "bg-white dark:bg-slate-700 text-[#0284c7] dark:text-[#38bdf8] shadow-xs"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
              }`}
            >
              📄 File ({fileCount})
            </button>
          </div>
        </div>
      )}

      {/* Content */}
      {deepMode && !loading && !error ? (
        <DeepResults
          deep={deep}
          query={trimmedQuery}
          rootName={breadcrumbs[0].name}
          typeFilter={typeFilter}
          onOpen={openSearchResult}
          onShare={onShare}
          onClear={() => setSearchQuery("")}
        />
      ) : loading ? (
        <div className="flex items-center justify-center py-16">
          <div className="text-center space-y-3">
            <div className="animate-spin w-8 h-8 border-2 border-[#0284c7] border-t-transparent rounded-full mx-auto" />
            <div className="text-sm text-slate-500 dark:text-slate-500">Memuat isi folder...</div>
          </div>
        </div>
      ) : error ? (
        <div className="p-4 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 rounded-lg text-red-600 dark:text-red-400 text-sm text-center font-medium">
          {error}
        </div>
      ) : items.length === 0 ? (
        <div className="flex items-center justify-center py-16">
          <div className="text-center space-y-2">
            <div className="text-4xl" aria-hidden="true">📂</div>
            <div className="text-slate-600 dark:text-slate-400 text-sm">Folder ini kosong</div>
          </div>
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12 text-center space-y-2 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-dashed border-slate-200 dark:border-slate-700">
          <div className="w-10 h-10 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400">
            <Search className="w-5 h-5" />
          </div>
          <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
            Tidak ada berkas atau folder ditemukan
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm">
            {searchQuery.trim()
              ? `Tidak ditemukan berkas atau folder yang cocok dengan kata kunci "${searchQuery}".`
              : "Tidak ada item pada filter tipe yang dipilih."}
          </p>
          <button
            type="button"
            onClick={() => { setSearchQuery(""); setTypeFilter("all"); }}
            className="cursor-pointer text-xs text-[#0284c7] dark:text-[#38bdf8] hover:underline font-semibold mt-1"
          >
            Reset Pencarian & Filter
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {folderItems.length > 0 && (
            // Top padding leaves room for the slips that rise out of the first row.
            <ul aria-label="Folder" className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-x-4 gap-y-6 pt-28 -mt-24 pointer-events-none [&>li]:pointer-events-auto">
              {folderItems.map((item) => (
                <li key={item.id}>
                  <FolderPeek
                    name={item.name}
                    sublabel={item.isShortcut ? "Folder, pintasan" : "Folder"}
                    loadPreview={() => loadItems(item.id, [...currentPath, item.id]).then((res) => res.data.items || [])}
                    onOpen={() => handleOpenFolder(item)}
                    onPick={(child) => handlePeekPick(item, child)}
                    onShare={onShare ? () => onShare({ item, path: currentPath }) : undefined}
                  />
                </li>
              ))}
            </ul>
          )}
          {fileItems.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {fileItems.map((item) => (
              <div
                key={item.id}
                className="flex items-stretch rounded-xl border border-slate-200 dark:border-slate-700/60 bg-white dark:bg-slate-800/80
                  hover:border-[#0284c7]/40 transition-colors duration-150 overflow-hidden"
              >
              <button
                onClick={() => item.isFolder ? handleOpenFolder(item) : handleOpenFile(item)}
                className="flex-1 min-w-0 cursor-pointer flex items-center gap-3 p-3
                  hover:bg-slate-50 dark:hover:bg-slate-700/60 transition-colors duration-150
                  text-left group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#0284c7]"
              >
                {/* Icon */}
                <div className="flex-shrink-0">
                  {item.isFolder ? <FolderIcon /> : <FileIcon mimeType={item.mimeType} />}
                </div>
  
                {/* Info */}
                <div className="flex-1 min-w-0">
                  <div className="text-sm text-slate-800 dark:text-slate-200 font-medium truncate group-hover:text-[#0284c7] transition-colors">
                    {item.name}
                  </div>
                  <div className="flex items-center gap-2 mt-0.5">
                    {item.isFolder ? (
                      <span className="text-[10px] text-slate-500 dark:text-slate-500 uppercase tracking-wider font-medium">
                        Folder {item.isShortcut ? "• Pintasan" : ""}
                      </span>
                    ) : (
                      <>
                        <span className="text-[10px] text-slate-500 dark:text-slate-500">{formatFileSize(item.size)}</span>
                        <span className="text-[10px] text-slate-400" aria-hidden="true">•</span>
                        <span className="text-[10px] text-slate-500 dark:text-slate-500 truncate">
                          {item.isShortcut ? "Pintasan • " : ""}{item.mimeType?.split("/").pop()?.split(".").pop()}
                        </span>
                      </>
                    )}
                  </div>
                </div>
  
                {/* Arrow */}
                <div className="flex-shrink-0 opacity-70 sm:opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity">
                  {item.isFolder ? (
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M6 4L10 8L6 12" stroke="#0284c7" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
                  ) : (
                    <span className="text-[10px] text-[#0284c7] dark:text-[#38bdf8] font-semibold">Preview</span>
                  )}
                </div>
              </button>
              {onShare && (
                <button
                  type="button"
                  onClick={() => onShare({ item, path: currentPath })}
                  aria-label={`Bagikan ${item.isFolder ? "folder" : "file"} ${item.name}`}
                  title={`Bagikan ${item.isFolder ? "folder" : "file"} ini`}
                  className="cursor-pointer shrink-0 w-11 flex items-center justify-center border-l border-slate-200 dark:border-slate-700/60
                    text-slate-500 dark:text-slate-400 hover:text-[#0284c7] dark:hover:text-[#38bdf8] hover:bg-sky-50 dark:hover:bg-sky-950/40 active:bg-sky-100 dark:active:bg-sky-900/40
                    transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#0284c7]"
                >
                  <Share2 className="w-4 h-4" aria-hidden="true" />
                </button>
              )}
              </div>
            ))}
          </div>
          )}
        </div>
      )}

      {/* Item count & Footer */}
      {!loading && !deepMode && items.length > 0 && (
        <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center justify-between px-1 pt-1 border-t border-slate-100 dark:border-slate-800">
          <span>
            {searchQuery.trim() || typeFilter !== "all"
              ? `Menampilkan ${filteredItems.length} dari total ${items.length} item`
              : `${folderCount} folder, ${fileCount} file`}
          </span>
          {(searchQuery.trim() || typeFilter !== "all") && (
            <button
              type="button"
              onClick={() => { setSearchQuery(""); setTypeFilter("all"); }}
              className="cursor-pointer text-xs text-[#0284c7] dark:text-[#38bdf8] hover:underline font-medium"
            >
              Tampilkan Semua ({items.length})
            </button>
          )}
        </div>
      )}
    </div>
  );
}

// Results of a search across every subfolder. Each row shows where the item
// lives, because the same name can exist in several folders.
function DeepResults({ deep, query, rootName, typeFilter, onOpen, onShare, onClear }) {
  if (deep.status === "idle" || deep.status === "loading") {
    return (
      <div className="flex items-center justify-center gap-3 py-12 text-sm text-slate-600 dark:text-slate-400" role="status">
        <div className="animate-spin w-5 h-5 border-2 border-[#0284c7] border-t-transparent rounded-full motion-reduce:animate-none" aria-hidden="true" />
        Mencari "{query}" di semua subfolder...
      </div>
    );
  }
  if (deep.status === "error") {
    return (
      <div role="alert" className="p-4 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 rounded-lg text-sm text-red-700 dark:text-red-300">
        {deep.message}
      </div>
    );
  }

  const results = deep.results.filter((r) =>
    typeFilter === "folder" ? r.isFolder : typeFilter === "file" ? !r.isFolder : true
  );

  if (results.length === 0) {
    return (
      <div className="py-10 text-center space-y-2">
        <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">Tidak ada yang cocok dengan "{query}"</p>
        <p className="text-xs text-slate-600 dark:text-slate-400">Sudah dicari di folder ini dan semua subfoldernya.</p>
        <button
          type="button"
          onClick={onClear}
          className="cursor-pointer text-xs text-[#0369a1] dark:text-[#38bdf8] font-semibold underline underline-offset-2 hover:no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0284c7] rounded"
        >
          Hapus pencarian
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <p className="text-xs text-slate-600 dark:text-slate-400" aria-live="polite">
        {results.length} hasil untuk "{query}" di semua subfolder
        {deep.truncated && ". Hasil dibatasi, persempit kata kunci kalau yang dicari belum muncul."}
      </p>
      <ul className="divide-y divide-slate-100 dark:divide-slate-700/60 border border-slate-200 dark:border-slate-700/60 rounded-xl overflow-hidden bg-white dark:bg-slate-800/80">
        {results.map((r) => {
          const location = [rootName, ...r.path.map((p) => p.name)].join(" / ");
          return (
            <li key={`${r.id}-${location}`} className="flex items-stretch">
              <button
                type="button"
                onClick={() => onOpen(r)}
                className="flex-1 min-w-0 flex items-center gap-3 px-3 py-2.5 text-left cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-700/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#0284c7]"
              >
                {r.isFolder
                  ? <FolderGlyph className="w-5 h-5 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true" />
                  : <FileText className="w-5 h-5 shrink-0 text-slate-500 dark:text-slate-400" aria-hidden="true" />}
                <span className="min-w-0">
                  <span className="block text-sm font-medium text-slate-900 dark:text-slate-100 truncate">{r.name}</span>
                  <span className="block text-xs text-slate-600 dark:text-slate-400 truncate" title={location}>di {location}</span>
                </span>
                <span className="ml-auto shrink-0 text-xs font-semibold text-[#0369a1] dark:text-[#38bdf8]">
                  {r.isFolder ? "Buka folder" : "Lihat"}
                </span>
              </button>
              {onShare && (
                <button
                  type="button"
                  onClick={() => onShare({ item: r, path: r.path.map((p) => p.id) })}
                  aria-label={`Bagikan ${r.isFolder ? "folder" : "file"} ${r.name}`}
                  title={`Bagikan ${r.isFolder ? "folder" : "file"} ini`}
                  className="cursor-pointer shrink-0 w-11 flex items-center justify-center border-l border-slate-100 dark:border-slate-700/60 text-slate-500 dark:text-slate-400 hover:text-[#0284c7] dark:hover:text-[#38bdf8] hover:bg-sky-50 dark:hover:bg-sky-950/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#0284c7]"
                >
                  <Share2 className="w-4 h-4" aria-hidden="true" />
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
