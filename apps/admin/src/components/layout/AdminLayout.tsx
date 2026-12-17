import { NavLink, Outlet } from 'react-router-dom';

import { env } from '../../config/env';
import { cn } from '../../utils/cn';

interface NavItem {
  to: string;
  label: string;
  end?: boolean;
}

/**
 * Administration navigation. Only sections with a real page are listed; further
 * management areas are added as their tasks land (Phase 3 and later).
 */
const NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'Tổng quan', end: true },
  { to: '/content/queue', label: 'Hàng đợi duyệt' },
];

export function AdminLayout() {
  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#admin-main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-modal focus:rounded-md focus:bg-surface focus:px-4 focus:py-2 focus:text-primary-800"
      >
        Bỏ qua điều hướng
      </a>

      <header className="border-b border-slate-200 bg-surface">
        <div className="flex h-14 items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-2">
            <img src="/favicon.svg" alt="" width={24} height={24} className="h-6 w-6" />
            <span className="text-sm font-semibold text-primary-800">{env.appName}</span>
            <span className="rounded bg-primary-50 px-2 py-0.5 text-xs font-medium text-primary-800">
              Khu vực quản trị
            </span>
          </div>
          <p className="hidden text-xs text-ink-subtle sm:block">
            Quản lý nội dung, người dùng và vận hành
          </p>
        </div>
      </header>

      <div className="flex flex-1 flex-col lg:flex-row">
        <nav
          aria-label="Điều hướng quản trị"
          className="border-b border-slate-200 bg-surface lg:w-64 lg:shrink-0 lg:border-b-0 lg:border-r"
        >
          <ul className="flex gap-1 overflow-x-auto p-2 lg:flex-col lg:p-3">
            {NAV_ITEMS.map((item) => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    cn(
                      'block whitespace-nowrap rounded-md px-3 py-2 text-sm font-medium transition-colors',
                      isActive
                        ? 'bg-primary-50 text-primary-800'
                        : 'text-ink-muted hover:bg-slate-100 hover:text-ink'
                    )
                  }
                >
                  {item.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        <main id="admin-main" className="flex-1 px-4 py-8 sm:px-6 lg:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
