import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <div>
      <p className="text-sm font-semibold uppercase tracking-wide text-primary-700">404</p>
      <h1 className="mt-2 text-2xl">Không tìm thấy trang</h1>
      <p className="mt-3 max-w-2xl text-sm text-ink-muted">
        Đường dẫn quản trị bạn mở không tồn tại hoặc bạn không có quyền truy cập.
      </p>
      <Link
        to="/"
        className="mt-6 inline-flex items-center justify-center rounded-md bg-primary-700 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-primary-800"
      >
        Về trang tổng quan
      </Link>
    </div>
  );
}
