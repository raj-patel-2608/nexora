import React, { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  ShoppingBag,
  ShoppingCart,
  FileText,
  FolderOpen,
  User,
  Plug,
  Shield,
  Headphones,
  LogOut,
  Bell,
  Users,
  Menu,
  X,
  ChevronDown,
  Boxes,
  CreditCard,
  Briefcase,
  Search,
  PanelLeftClose,
  PanelLeftOpen,
  HelpCircle,
} from 'lucide-react';
import { apiFetch } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import Breadcrumbs from './Breadcrumbs';
import { NexoraLogo } from './ui/Primitives';

export default function Layout({ children }) {
  const { user, logout } = useAuth();
  const { totalCount } = useCart();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [bannerHtml, setBannerHtml] = useState('');
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [quickSearch, setQuickSearch] = useState('');
  const noticeRef = useRef(null);

  const loadNotifications = async () => {
    if (!user) return;
    try {
      const data = await apiFetch('/api/notifications');
      setNotifications(data.notifications || []);
      setUnreadCount(data.unreadCount || 0);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadNotifications();
  }, [user]);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const notice = params.get('notice');
    if (notice && noticeRef.current) {
      noticeRef.current.innerHTML = notice;
    } else if (noticeRef.current) {
      noticeRef.current.innerHTML = '';
    }
  }, [location.search]);

  useEffect(() => {
    const handleMessage = (event) => {
      if (event.data && typeof event.data === 'object') {
        if (event.data.action === 'setBanner' && event.data.html) {
          setBannerHtml(String(event.data.html));
        }
      }
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  const markAllRead = async () => {
    await apiFetch('/api/notifications/read-all', { method: 'POST' });
    loadNotifications();
  };

  const handleLogout = async () => {
    setUserMenuOpen(false);
    await logout();
    navigate('/login');
  };

  const handleQuickSearch = (e) => {
    e.preventDefault();
    navigate(`/products${quickSearch ? `?q=${encodeURIComponent(quickSearch)}` : ''}`);
  };

  const navGroups = [
    {
      label: 'Workspace',
      items: [
        { to: '/', label: 'Overview', icon: LayoutDashboard, show: true },
        { to: '/products', label: 'Catalog', icon: ShoppingBag, show: true },
        { to: '/cart', label: `Cart (${totalCount})`, icon: ShoppingCart, show: true },
        { to: '/orders', label: 'Orders & Invoices', icon: FileText, show: Boolean(user) },
        { to: '/subscriptions', label: 'Subscriptions', icon: CreditCard, show: Boolean(user) },
      ],
    },
    {
      label: 'Operations',
      items: [
        { to: '/documents', label: 'Documents', icon: FolderOpen, show: Boolean(user) },
        { to: '/directory', label: 'Directory', icon: Users, show: Boolean(user) },
        { to: '/integrations', label: 'Integrations', icon: Plug, show: Boolean(user) },
        { to: '/inventory', label: 'Inventory & POs', icon: Boxes, show: user && ['inventory_manager', 'department_manager', 'admin'].includes(user.role) },
        { to: '/employees', label: 'Workforce', icon: Briefcase, show: user && ['sales', 'inventory_manager', 'department_manager', 'support', 'admin'].includes(user.role) },
      ],
    },
    {
      label: 'Administration',
      items: [
        { to: '/support', label: 'Support Desk', icon: Headphones, show: user && ['support', 'admin'].includes(user.role) },
        { to: '/admin', label: 'Admin Console', icon: Shield, show: user && user.role === 'admin' },
        { to: '/profile', label: 'Account & Settings', icon: User, show: Boolean(user) },
      ],
    },
  ];

  if (!user && location.pathname === '/') {
    return (
      <div className="min-h-screen flex flex-col bg-white">
        <div ref={noticeRef} className="empty:hidden bg-indigo-50 border-b border-indigo-200 px-6 py-2 text-xs text-indigo-900" />
        {bannerHtml && (
          <div className="bg-amber-50 border-b border-amber-200 px-6 py-2 text-xs text-amber-900" dangerouslySetInnerHTML={{ __html: bannerHtml }} />
        )}
        {children}
      </div>
    );
  }

  return (
    <div className="min-h-screen flex bg-zinc-50 text-zinc-900">
      {/* Mobile backdrop */}
      {mobileOpen && (
        <div
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-20 bg-zinc-950/30 lg:hidden"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-30 bg-zinc-950 text-zinc-300 border-r border-zinc-800/80 flex flex-col transition-all duration-200 lg:static ${
          collapsed ? 'w-16' : 'w-60'
        } ${mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
      >
        <div className={`h-14 flex items-center ${collapsed ? 'justify-center px-2' : 'justify-between px-4'} border-b border-zinc-800/80`}>
          <Link to="/">
            <NexoraLogo dark compact={collapsed} />
          </Link>
          {!collapsed && (
            <button
              onClick={() => setCollapsed(true)}
              title="Collapse sidebar"
              className="hidden lg:flex p-1 rounded text-zinc-500 hover:text-zinc-200 hover:bg-zinc-900"
            >
              <PanelLeftClose size={15} />
            </button>
          )}
          <button onClick={() => setMobileOpen(false)} className="lg:hidden text-zinc-400 hover:text-white">
            <X size={18} />
          </button>
        </div>

        {!collapsed && (
          <div className="px-3 pt-3 pb-1">
            <div className="px-2.5 py-1.5 rounded-md bg-zinc-900/80 border border-zinc-800 flex items-center justify-between text-[11px]">
              <span className="font-medium text-zinc-200 truncate">NEXORA Corp</span>
              <span className="text-zinc-500 font-mono">US-EAST</span>
            </div>
          </div>
        )}

        <nav className="flex-1 px-2.5 py-3 space-y-5 overflow-y-auto">
          {navGroups.map((group) => {
            const visible = group.items.filter((i) => i.show);
            if (visible.length === 0) return null;
            return (
              <div key={group.label}>
                {!collapsed && (
                  <div className="px-2.5 mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                    {group.label}
                  </div>
                )}
                <div className="space-y-0.5">
                  {visible.map((item) => {
                    const Icon = item.icon;
                    return (
                      <NavLink
                        key={item.to}
                        to={item.to}
                        end={item.to === '/'}
                        onClick={() => setMobileOpen(false)}
                        title={collapsed ? item.label : undefined}
                        className={({ isActive }) =>
                          `flex items-center ${collapsed ? 'justify-center px-0' : 'gap-2.5 px-2.5'} py-1.5 rounded-md text-[13px] font-medium transition-colors ${
                            isActive
                              ? 'bg-zinc-800/90 text-white'
                              : 'text-zinc-400 hover:bg-zinc-900 hover:text-zinc-100'
                          }`
                        }
                      >
                        <Icon size={15} className="shrink-0" />
                        {!collapsed && <span className="truncate">{item.label}</span>}
                      </NavLink>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </nav>

        {collapsed && (
          <button
            onClick={() => setCollapsed(false)}
            title="Expand sidebar"
            className="mx-auto mb-2 p-1.5 rounded text-zinc-500 hover:text-zinc-200 hover:bg-zinc-900 hidden lg:flex"
          >
            <PanelLeftOpen size={15} />
          </button>
        )}

        <div className="p-3 border-t border-zinc-800/80">
          {user ? (
            <div className={`flex items-center ${collapsed ? 'justify-center' : 'justify-between gap-2'}`}>
              {!collapsed && (
                <div className="min-w-0">
                  <div className="text-xs font-medium text-zinc-100 truncate">{user.full_name}</div>
                  <div className="text-[11px] text-zinc-500 capitalize truncate">{user.role.replace(/_/g, ' ')}</div>
                </div>
              )}
              <button
                onClick={handleLogout}
                title="Sign out"
                className="p-1.5 rounded-md text-zinc-400 hover:text-white hover:bg-zinc-900 transition-colors"
              >
                <LogOut size={15} />
              </button>
            </div>
          ) : (
            !collapsed && (
              <div className="flex flex-col gap-1.5">
                <Link
                  to="/login"
                  className="w-full text-center py-1.5 px-3 rounded-md bg-brand-600 hover:bg-brand-500 text-xs font-medium text-white transition-colors"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="w-full text-center py-1.5 px-3 rounded-md border border-zinc-700 hover:bg-zinc-900 text-xs font-medium text-zinc-300 transition-colors"
                >
                  Create Account
                </Link>
              </div>
            )
          )}
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-14 bg-white border-b border-zinc-200/80 flex items-center justify-between px-4 lg:px-8 sticky top-0 z-10">
          <div className="flex items-center gap-3 flex-1 max-w-md">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-1.5 rounded-md text-zinc-600 hover:bg-zinc-100"
            >
              <Menu size={18} />
            </button>
            <form onSubmit={handleQuickSearch} className="relative hidden sm:block w-full max-w-xs">
              <Search size={14} className="absolute left-2.5 top-2.5 text-zinc-400" />
              <input
                type="text"
                value={quickSearch}
                onChange={(e) => setQuickSearch(e.target.value)}
                placeholder="Search catalog, SKUs..."
                className="w-full h-8 pl-8 pr-3 rounded-md border border-zinc-200 bg-zinc-50/70 text-xs text-zinc-800 placeholder:text-zinc-400 focus:outline-none focus:bg-white focus:border-zinc-400 transition-colors"
              />
            </form>
          </div>

          <div className="flex items-center gap-2 relative">
            <Link
              to="/cart"
              className="h-8 px-2.5 rounded-md text-xs font-medium text-zinc-600 hover:bg-zinc-100 flex items-center gap-1.5 transition-colors tabular-nums"
            >
              <ShoppingCart size={14} />
              <span>{totalCount}</span>
            </Link>

            {user && (
              <Link
                to="/orders"
                title="Help & Support"
                className="h-8 w-8 rounded-md text-zinc-500 hover:bg-zinc-100 flex items-center justify-center transition-colors"
              >
                <HelpCircle size={15} />
              </Link>
            )}

            {user && (
              <div className="relative">
                <button
                  onClick={() => {
                    setNotificationsOpen((v) => !v);
                    setUserMenuOpen(false);
                  }}
                  className="h-8 w-8 rounded-md text-zinc-500 hover:bg-zinc-100 flex items-center justify-center relative transition-colors"
                >
                  <Bell size={15} />
                  {unreadCount > 0 && (
                    <span className="w-1.5 h-1.5 rounded-full bg-brand-600 absolute top-1.5 right-1.5"></span>
                  )}
                </button>

                {notificationsOpen && (
                  <div className="absolute right-0 top-10 w-80 bg-white border border-zinc-200 rounded-lg shadow-lg p-3 z-40">
                    <div className="flex items-center justify-between mb-2 pb-2 border-b border-zinc-100">
                      <span className="text-xs font-semibold text-zinc-800">Notifications ({unreadCount})</span>
                      {unreadCount > 0 && (
                        <button onClick={markAllRead} className="text-[11px] text-brand-600 hover:underline">
                          Mark all read
                        </button>
                      )}
                    </div>
                    <div className="space-y-1.5 max-h-64 overflow-y-auto text-xs">
                      {notifications.length === 0 ? (
                        <div className="text-zinc-400 py-4 text-center">You're all caught up</div>
                      ) : (
                        notifications.map((n) => (
                          <div
                            key={n.id}
                            className={`p-2.5 rounded-md border ${
                              n.is_read ? 'bg-white border-zinc-100 text-zinc-500' : 'bg-zinc-50 border-zinc-200 text-zinc-800'
                            }`}
                          >
                            <div className="font-medium">{n.title}</div>
                            <div className="mt-0.5 text-[11px] leading-relaxed">{n.message}</div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {user && (
              <div className="relative pl-1">
                <button
                  onClick={() => {
                    setUserMenuOpen((v) => !v);
                    setNotificationsOpen(false);
                  }}
                  className="flex items-center gap-2 pl-1.5 pr-2 py-1 rounded-md hover:bg-zinc-100 text-xs font-medium text-zinc-700 transition-colors"
                >
                  <div className="w-6 h-6 rounded-full bg-zinc-900 text-white flex items-center justify-center text-[11px] font-semibold">
                    {user.full_name?.charAt(0) || 'U'}
                  </div>
                  <span className="hidden sm:inline">{user.full_name}</span>
                  <ChevronDown size={13} className="text-zinc-400" />
                </button>

                {userMenuOpen && (
                  <div className="absolute right-0 top-10 w-52 bg-white border border-zinc-200 rounded-lg shadow-lg py-1 z-40 text-xs">
                    <div className="px-3 py-2 border-b border-zinc-100">
                      <div className="font-semibold text-zinc-900 truncate">{user.full_name}</div>
                      <div className="text-zinc-400 truncate text-[11px]">{user.email}</div>
                    </div>
                    <Link
                      to="/profile"
                      onClick={() => setUserMenuOpen(false)}
                      className="block px-3 py-2 text-zinc-700 hover:bg-zinc-50"
                    >
                      Account &amp; Settings
                    </Link>
                    <Link
                      to="/subscriptions"
                      onClick={() => setUserMenuOpen(false)}
                      className="block px-3 py-2 text-zinc-700 hover:bg-zinc-50"
                    >
                      Subscription &amp; Billing
                    </Link>
                    <Link
                      to="/orders"
                      onClick={() => setUserMenuOpen(false)}
                      className="block px-3 py-2 text-zinc-700 hover:bg-zinc-50"
                    >
                      Orders &amp; Invoices
                    </Link>
                    <button
                      onClick={handleLogout}
                      className="w-full text-left px-3 py-2 text-rose-600 hover:bg-zinc-50 border-t border-zinc-100"
                    >
                      Sign Out
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </header>

        <div ref={noticeRef} className="empty:hidden bg-indigo-50 border-b border-indigo-200 px-6 py-2 text-xs text-indigo-900" />
        {bannerHtml && (
          <div
            className="bg-amber-50 border-b border-amber-200 px-6 py-2 text-xs text-amber-900"
            dangerouslySetInnerHTML={{ __html: bannerHtml }}
          />
        )}

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1320px] w-full mx-auto">
          <Breadcrumbs />
          {children}
        </main>
      </div>
    </div>
  );
}
