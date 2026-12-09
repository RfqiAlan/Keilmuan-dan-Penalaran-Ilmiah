import { useState, useEffect } from "react";
import { NavLink, useNavigate, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  Users,
  Package,
  RefreshCw,
  Archive,
  KeyRound,
  ClipboardList,
  TrendingUp,
  Home,
  User,
  Moon,
  Sun,
  LogOut,
  FolderArchive,
  Link2,
  X,
} from "lucide-react";
import { useAuth } from "../../contexts/AuthContext";
import { useTheme } from "../../contexts/ThemeContext";
import api from "../../api/axios";
import Avatar from "../ui/Avatar";

// Grouped by the job the user is doing, so related pages sit together.
const adminNav = [
  { label: "Ringkasan", items: [
    { to: "/admin/dashboard",       icon: LayoutDashboard, label: "Dashboard" },
    { to: "/admin/reports",         icon: TrendingUp,      label: "Laporan" },
  ] },
  { label: "Inventaris", items: [
    { to: "/admin/items",           icon: Package,         label: "Barang" },
    { to: "/admin/borrowings",      icon: RefreshCw,       label: "Peminjaman" },
  ] },
  { label: "Arsip", items: [
    { to: "/admin/archives",        icon: Archive,         label: "Arsip" },
    { to: "/admin/access-requests", icon: KeyRound,        label: "Permintaan Akses" },
    { to: "/admin/share-links",     icon: Link2,           label: "Link Berbagi", roles: ["admin", "sekretaris"] },
  ] },
  { label: "Sistem", items: [
    { to: "/admin/users",           icon: Users,           label: "Pengguna", roles: ["admin"] },
    { to: "/admin/activity-logs",   icon: ClipboardList,   label: "Log Aktivitas" },
  ] },
];

const memberNav = [
  { label: null, items: [
    { to: "/dashboard",             icon: Home,            label: "Dashboard" },
  ] },
  { label: "Barang", items: [
    { to: "/items",                 icon: Package,         label: "Daftar Barang" },
    { to: "/borrowings/my",         icon: RefreshCw,       label: "Peminjaman Saya" },
  ] },
  { label: "Arsip", items: [
    { to: "/archives",              icon: Archive,         label: "Arsip" },
    { to: "/access-requests/my",    icon: KeyRound,        label: "Permintaan Akses" },
  ] },
  { label: "Akun", items: [
    { to: "/profile",               icon: User,            label: "Profil" },
  ] },
];

const roleLabels = {
  admin: "Administrator", ketua: "Ketua UKM", sekretaris: "Sekretaris",
  bendahara: "Bendahara", koordinator: "Koordinator", anggota: "Anggota",
  anggota_bph: "Anggota BPH", alumni: "Alumni",
};

export default function Sidebar({ isOpen, onClose }) {
  const { user, logout } = useAuth();
  const { isDarkMode, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const [badges, setBadges] = useState({});
  const isAdmin = ["admin", "ketua", "sekretaris"].includes(user?.role);
  const groups = (isAdmin ? adminNav : memberNav)
    .map((g) => ({ ...g, items: g.items.filter((item) => !item.roles || item.roles.includes(user?.role)) }))
    .filter((g) => g.items.length > 0);

  useEffect(() => {
    if (!user) return;
    api.get("/dashboard/badges")
      .then((res) => setBadges(res.data || {}))
      .catch(() => {
        // A missing badge count must never block navigation.
      });
  }, [user, location.pathname]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, onClose]);

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 bg-slate-950/60 z-30 lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        aria-label="Navigasi utama"
        className={`
          fixed top-0 left-0 h-full w-64 bg-[#082f49] text-sky-50
          flex flex-col z-40 transition-transform duration-200
          ${isOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}
        `}
      >
        <div className="px-5 pt-5 pb-4 flex items-start justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 shrink-0 rounded-lg bg-sky-400 text-[#082f49] flex items-center justify-center" aria-hidden="true">
              <FolderArchive className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="font-bold text-white leading-tight">SIMPAR UKM</div>
              <div className="text-xs text-sky-200 leading-tight truncate">Keilmuan &amp; Penalaran Ilmiah</div>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Tutup menu"
            className="lg:hidden -mr-2 -mt-1 w-11 h-11 shrink-0 flex items-center justify-center rounded-lg text-sky-200 hover:text-white hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 pb-4">
          {groups.map((group, gi) => (
            <div key={group.label || gi} className={gi > 0 ? "mt-5" : "mt-1"}>
              {group.label && (
                <div className="px-3 mb-1.5 text-xs font-semibold text-sky-300">{group.label}</div>
              )}
              {group.items.map((item) => {
                const Icon = item.icon;
                const count = badges[item.to] || 0;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={onClose}
                    className={({ isActive }) =>
                      `flex items-center gap-3 px-3 min-h-[44px] rounded-lg text-sm transition-colors mb-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 ${
                        isActive
                          ? "bg-white text-[#082f49] font-semibold"
                          : "text-sky-100 hover:bg-white/10 hover:text-white active:bg-white/15"
                      }`
                    }
                  >
                    <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span className="flex-1 truncate">{item.label}</span>
                    {count > 0 && (
                      <span
                        className="inline-flex items-center justify-center min-w-[22px] h-[22px] px-1.5 text-xs font-bold rounded-md bg-orange-400 text-slate-950 tabular-nums"
                        aria-label={`${count} perlu tindakan`}
                      >
                        {count > 99 ? "99+" : count}
                      </span>
                    )}
                  </NavLink>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="border-t border-white/10 p-3 space-y-1">
          <div className="flex items-center gap-3 px-2 py-2">
            <Avatar src={user?.avatar_url} name={user?.name} size="sm" />
            <div className="min-w-0">
              <div className="text-sm font-medium text-white truncate">{user?.name}</div>
              <div className="text-xs text-sky-200">{roleLabels[user?.role] || user?.role}</div>
            </div>
          </div>
          <button
            onClick={toggleTheme}
            className="w-full flex items-center gap-3 px-3 min-h-[44px] rounded-lg text-sm text-sky-100 hover:bg-white/10 hover:text-white active:bg-white/15 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300"
          >
            {isDarkMode ? <Moon className="w-4 h-4" aria-hidden="true" /> : <Sun className="w-4 h-4" aria-hidden="true" />}
            <span>{isDarkMode ? "Tema gelap" : "Tema terang"}</span>
          </button>
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3 min-h-[44px] rounded-lg text-sm text-rose-200 hover:bg-rose-500/20 hover:text-white active:bg-rose-500/30 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300"
          >
            <LogOut className="w-4 h-4" aria-hidden="true" />
            <span>Keluar</span>
          </button>
        </div>
      </aside>
    </>
  );
}
