import * as React from 'react';
import { NavLink, Outlet, useNavigate, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Database,
  PlusCircle,
  UploadCloud,
  Users,
  Settings,
  Menu,
  X,
  Search,
  Bell,
  ExternalLink,
} from 'lucide-react';
import { useAdminAuth } from '@org/internal-sdk';
import { ProfilePopover } from '../components/profile-popover';

interface NavItem {
  label: string;
  headerTitle?: string;
  path: string;
  icon: React.ComponentType<{ className?: string }>;
  external?: boolean;
}

interface NavGroup {
  groupName: string;
  items: NavItem[];
}

const CMS_URL = (
  import.meta.env.VITE_CMS_URL || 'http://localhost:3001'
).replace(/\/$/, '');

const navGroups: NavGroup[] = [
  {
    groupName: 'Overview',
    items: [
      {
        label: 'Dashboard',
        headerTitle: 'Dashboard',
        path: '/dashboard',
        icon: LayoutDashboard,
      },
    ],
  },
  {
    groupName: 'Knowledge Base',
    items: [
      {
        label: 'All Chunks',
        headerTitle: 'Knowledge Base',
        path: '/chunks',
        icon: Database,
      },
      {
        label: 'Add Chunk',
        headerTitle: 'Add Knowledge Chunk',
        path: '/chunks/new',
        icon: PlusCircle,
      },
      {
        label: 'Bulk Upload',
        headerTitle: 'Bulk Knowledge Upload',
        path: '/chunks/upload',
        icon: UploadCloud,
      },
    ],
  },
  {
    groupName: 'Manage',
    items: [
      {
        label: 'Users',
        headerTitle: 'Users',
        path: '/users',
        icon: Users,
      },
      {
        label: 'Settings',
        headerTitle: 'Settings',
        path: '/settings',
        icon: Settings,
      },
    ],
  },
  {
    groupName: 'Content Studio',
    items: [
      {
        label: 'Payload CMS',
        path: `${CMS_URL}/admin`,
        icon: ExternalLink,
        external: true,
      },
    ],
  },
];

export function DashboardLayout() {
  const { user, logout } = useAdminAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);

  const allItems = navGroups.flatMap((g) => g.items).filter((i) => !i.external);
  const sortedItems = [...allItems].sort(
    (a, b) => b.path.length - a.path.length,
  );
  const matchedItem =
    sortedItems.find((item) => location.pathname === item.path) ||
    sortedItems.find((item) => location.pathname.startsWith(item.path));

  const pageTitle =
    matchedItem?.headerTitle || matchedItem?.label || 'Admin Console';

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-[#fafafa] text-zinc-900 flex flex-col md:flex-row font-sans antialiased text-[13px]">
      {/* Mobile Topbar */}
      <header className="md:hidden bg-[#fafafa] border-b border-zinc-200 px-4 py-2.5 flex items-center justify-between sticky top-0 z-30">
        <div className="flex items-center gap-2">
          <div className="w-5 h-5 rounded bg-zinc-900 flex items-center justify-center text-white text-[9px] font-bold">
            PA
          </div>
          <span className="text-[13px] font-semibold text-zinc-900 tracking-tight">
            Portfolio Admin
          </span>
        </div>
        <div className="flex items-center gap-2">
          <ProfilePopover user={user} onLogout={handleLogout} />
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-1.5 text-zinc-600 hover:text-zinc-900 rounded-md hover:bg-zinc-200/50"
            aria-label="Toggle menu"
          >
            {mobileMenuOpen ? (
              <X className="w-4 h-4" />
            ) : (
              <Menu className="w-4 h-4" />
            )}
          </button>
        </div>
      </header>

      {/* Slender Classic Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-56 bg-[#fafafa] border-r border-zinc-200/80 flex flex-col transition-transform duration-200 ease-in-out md:static md:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex flex-col flex-1">
          <div className="h-12 px-4 flex items-center gap-2 border-b border-zinc-200/60">
            <div className="w-5 h-5 rounded bg-zinc-900 flex items-center justify-center text-white text-[9px] font-bold shrink-0">
              PA
            </div>
            <span className="text-[13px] font-semibold text-zinc-900 tracking-tight">
              Portfolio Admin
            </span>
          </div>

          <nav className="p-3 space-y-3 flex-1 overflow-y-auto custom-scrollbar">
            {navGroups.map((group) => (
              <div key={group.groupName} className="space-y-0.5">
                <div className="px-2.5 pt-1 pb-1 text-[11px] font-normal text-zinc-400 select-none">
                  {group.groupName}
                </div>
                {group.items.map((item) => {
                  const Icon = item.icon;
                  if (item.external) {
                    return (
                      <a
                        key={item.path}
                        href={item.path}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center justify-between gap-2.5 px-2.5 py-1.5 rounded-md text-[12.5px] text-zinc-600 hover:text-zinc-900 hover:bg-zinc-200/40 font-normal transition-colors"
                      >
                        <span className="flex items-center gap-2.5">
                          <Icon className="w-3.5 h-3.5 stroke-[1.6] shrink-0 text-zinc-500" />
                          <span>{item.label}</span>
                        </span>
                      </a>
                    );
                  }

                  const isExact =
                    item.path === '/dashboard' || item.path === '/chunks';
                  return (
                    <NavLink
                      key={item.path}
                      to={item.path}
                      end={isExact}
                      onClick={() => setMobileMenuOpen(false)}
                      className={({ isActive }) =>
                        `flex items-center gap-2.5 px-2.5 py-1.5 rounded-md text-[12.5px] transition-colors ${
                          isActive
                            ? 'bg-zinc-200/70 text-zinc-950 font-medium'
                            : 'text-zinc-600 hover:text-zinc-900 hover:bg-zinc-200/40 font-normal'
                        }`
                      }
                    >
                      <Icon className="w-3.5 h-3.5 stroke-[1.6] shrink-0 text-zinc-500" />
                      <span>{item.label}</span>
                    </NavLink>
                  );
                })}
              </div>
            ))}
          </nav>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 bg-white min-h-screen">
        <header className="hidden md:flex h-12 border-b border-zinc-200/80 bg-white px-6 items-center justify-between sticky top-0 z-20">
          <div className="text-[13px] font-medium text-zinc-900">
            {pageTitle}
          </div>

          <div className="flex items-center gap-3">
            <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded border border-zinc-200 bg-zinc-50 text-[11px] text-zinc-400 select-none">
              <Search className="w-3 h-3 text-zinc-400" />
              <span>K</span>
            </div>

            <button
              type="button"
              className="p-1 text-zinc-400 hover:text-zinc-700 transition-colors"
              aria-label="Notifications"
            >
              <Bell className="w-3.5 h-3.5" />
            </button>

            <ProfilePopover user={user} onLogout={handleLogout} />
          </div>
        </header>

        <main className="flex-1 p-6 max-w-7xl w-full mx-auto bg-white">
          <Outlet />
        </main>
      </div>

      {mobileMenuOpen && (
        <div
          className="fixed inset-0 bg-zinc-900/20 z-30 md:hidden backdrop-blur-xs"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}
    </div>
  );
}
