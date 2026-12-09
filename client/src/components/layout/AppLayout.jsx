import { useState } from "react";
import { Outlet } from "react-router-dom";
import { Menu, FolderArchive, Moon, Sun } from "lucide-react";
import Sidebar from "./Sidebar";
import Avatar from "../ui/Avatar";
import { useAuth } from "../../contexts/AuthContext";
import { useTheme } from "../../contexts/ThemeContext";

export default function AppLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user } = useAuth();
  const { isDarkMode, toggleTheme } = useTheme();

  return (
    <div className="flex min-h-screen bg-slate-50 dark:bg-slate-950">
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="flex-1 min-w-0 lg:ml-64 flex flex-col min-h-screen">
        {/* Mobile top bar carries the same navy as the sidebar it opens. */}
        <header className="lg:hidden sticky top-0 z-20 bg-[#082f49] px-2 py-1.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <button
              onClick={() => setSidebarOpen(true)}
              aria-label="Buka menu navigasi"
              aria-expanded={sidebarOpen}
              className="w-11 h-11 shrink-0 flex items-center justify-center text-sky-100 hover:text-white hover:bg-white/10 rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300"
            >
              <Menu className="w-5 h-5" aria-hidden="true" />
            </button>
            <div className="w-7 h-7 shrink-0 rounded-md bg-sky-400 text-[#082f49] flex items-center justify-center" aria-hidden="true">
              <FolderArchive className="w-4 h-4" />
            </div>
            <span className="font-bold text-white text-sm truncate">SIMPAR UKM</span>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              onClick={toggleTheme}
              aria-label={`Ganti ke tema ${isDarkMode ? "terang" : "gelap"}`}
              className="w-11 h-11 flex items-center justify-center text-sky-100 hover:text-white hover:bg-white/10 rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300"
            >
              {isDarkMode ? <Moon className="w-4 h-4" aria-hidden="true" /> : <Sun className="w-4 h-4" aria-hidden="true" />}
            </button>
            {user?.name && <Avatar src={user?.avatar_url} name={user.name} size="sm" title={user.name} className="mr-1.5" />}
          </div>
        </header>

        <main className="flex-1 px-4 py-5 sm:px-6 sm:py-6 lg:px-8 lg:py-8 max-w-7xl mx-auto w-full">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
