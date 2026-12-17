interface Metric {
  label: string;
  hint: string;
}

/**
 * Operational metrics. Values are intentionally empty: no mock data may be shown as
 * if it were real (AGENTS.md section 3.4). The admin API lands in Phase 3/6.
 */
const METRICS: Metric[] = [
  { label: 'Người dùng', hint: 'Tổng số tài khoản đã đăng ký' },
  { label: 'Khoá học', hint: 'Số khoá học đã xuất bản' },
  { label: 'Lượt ghi danh', hint: 'Tổng số lượt đăng ký học' },
  { label: 'Doanh thu tháng', hint: 'Thanh toán đã xác minh (VND)' },
];

export function DashboardPage() {
  return (
    <div>
      <h1 className="text-2xl">Tổng quan</h1>
      <p className="mt-2 max-w-2xl text-sm text-ink-muted">
        Số liệu vận hành sẽ hiển thị khi API quản trị và dữ liệu thật sẵn sàng. Trang này không hiển
        thị số liệu giả.
      </p>

      <ul className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {METRICS.map((metric) => (
          <li
            key={metric.label}
            className="rounded-lg border border-slate-200 bg-surface p-5 shadow-card"
          >
            <p className="text-xs font-medium uppercase tracking-wide text-ink-subtle">
              {metric.label}
            </p>
            <p className="mt-3 text-2xl font-semibold text-ink-subtle">
              <span aria-hidden="true">—</span>
              <span className="sr-only">Chưa có dữ liệu</span>
            </p>
            <p className="mt-1 text-xs text-ink-subtle">{metric.hint}</p>
          </li>
        ))}
      </ul>

      <section className="mt-8 rounded-lg border border-slate-200 bg-surface p-6 shadow-card">
        <h2 className="text-lg">Việc cần xử lý</h2>
        <p role="status" className="mt-2 text-sm text-ink-muted">
          Chưa có mục nào cần xử lý.
        </p>
      </section>
    </div>
  );
}
