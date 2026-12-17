import { NavLink, Outlet } from 'react-router-dom';

import { env } from '../../config/env';
import { cn } from '../../utils/cn';

interface NavItem {
  to: string;
  label: string;
  end?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'Trang chủ', end: true },
  { to: '/courses', label: 'Khoá học' },
];

export function AppLayout() {
  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-modal focus:rounded-md focus:bg-surface focus:px-4 focus:py-2 focus:text-primary-800"
      >
        Bỏ qua điều hướng
      </a>

      <header className="sticky top-0 z-header border-b border-slate-200 bg-surface/95 backdrop-blur">
        <div className="container-page flex h-16 items-center justify-between gap-4">
          <NavLink to="/" className="flex items-center gap-2 rounded-md py-1 text-primary-800">
            <img src="/favicon.svg" alt="" width={28} height={28} className="h-7 w-7" />
            <span className="text-base font-semibold">{env.appName}</span>
          </NavLink>

          <nav aria-label="Điều hướng chính">
            <ul className="flex items-center gap-1">
              {NAV_ITEMS.map((item) => (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) =>
                      cn(
                        'block rounded-md px-3 py-2 text-sm font-medium transition-colors',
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
        </div>
      </header>

      <main id="main-content" className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-slate-200 bg-surface">
        <div className="container-page flex flex-col gap-1 py-6 text-sm text-ink-subtle sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {new Date().getFullYear()} {env.appName}. Nền tảng học ngoại ngữ theo chuẩn học thuật.
          </p>
          <p>Tiếng Anh · Tiếng Nhật · Tiếng Trung · Tiếng Hàn</p>
        </div>
      </footer>
    </div>
  );
}
