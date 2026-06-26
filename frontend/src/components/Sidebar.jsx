import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  LayoutDashboard,
  Users,
  Utensils,
  Receipt,
  PiggyBank,
  Calculator,
  FileBarChart,
  History,
  UserCircle,
  LogOut,
  Sparkles
} from 'lucide-react';

const Sidebar = ({ isOpen, toggleSidebar }) => {
  const { user, logout } = useAuth();

  const links = [
    { name: 'Dashboard', path: '/', icon: LayoutDashboard, roles: ['admin', 'manager', 'member'] },
    { name: 'Members', path: '/members', icon: Users, roles: ['admin', 'manager', 'member'] },
    { name: 'Meals', path: '/meals', icon: Utensils, roles: ['admin', 'manager', 'member'] },
    { name: 'Expenses', path: '/expenses', icon: Receipt, roles: ['admin', 'manager', 'member'] },
    { name: 'Deposits', path: '/deposits', icon: PiggyBank, roles: ['admin', 'manager', 'member'] },
    { name: 'Monthly Calculation', path: '/calculations', icon: Calculator, roles: ['admin', 'manager', 'member'] },
    { name: 'Reports', path: '/reports', icon: FileBarChart, roles: ['admin', 'manager', 'member'] },
    { name: 'Activity Logs', path: '/logs', icon: History, roles: ['admin'] },
    { name: 'My Profile', path: '/profile', icon: UserCircle, roles: ['admin', 'manager', 'member'] },
  ];

  return (
    <aside
      className={`fixed top-0 bottom-0 left-0 z-40 flex w-64 flex-col border-r border-slate-200 bg-white pt-16 transition-transform duration-200 dark:border-slate-800 dark:bg-slate-900 lg:translate-x-0 ${
        isOpen ? 'translate-x-0' : '-translate-x-full'
      }`}
    >
      {/* Brand logo (visible on desktop sidebar top if needed, but here we place it in Navbar) */}
      <div className="flex flex-col justify-between flex-1 px-4 py-6 overflow-y-auto">
        <nav className="space-y-1">
          {links.map((link) => {
            if (!link.roles.includes(user?.role)) return null;

            return (
              <NavLink
                key={link.path}
                to={link.path}
                onClick={() => {
                  if (window.innerWidth < 1024) toggleSidebar();
                }}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all ${
                    isActive
                      ? 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/50 dark:text-indigo-400'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/50 dark:hover:text-slate-100'
                  }`
                }
              >
                <link.icon className="h-5 w-5" />
                <span>{link.name}</span>
              </NavLink>
            );
          })}
        </nav>

        {/* User Card info & Logout */}
        <div className="mt-auto border-t border-slate-100 pt-4 dark:border-slate-800">
          <div className="mb-4 flex items-center gap-3 rounded-lg bg-slate-50 p-3 dark:bg-slate-800/40">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-indigo-500 text-white font-bold">
              {user?.name?.charAt(0).toUpperCase() || 'U'}
            </div>
            <div className="overflow-hidden">
              <p className="truncate text-xs font-semibold text-slate-800 dark:text-slate-200">
                {user?.name}
              </p>
              <p className="truncate text-[10px] text-slate-500 capitalize dark:text-slate-400">
                {user?.role}
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              logout();
            }}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/20 transition-all"
          >
            <LogOut className="h-5 w-5" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
