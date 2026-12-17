import { Link } from 'react-router-dom';

import { buttonClassName } from '../components/ui/buttonStyles';

export function NotFoundPage() {
  return (
    <section className="container-page py-20 text-center">
      <p className="text-sm font-semibold uppercase tracking-wide text-primary-700">404</p>
      <h1 className="mt-2 text-3xl">Không tìm thấy trang</h1>
      <p className="mt-3 text-sm text-ink-muted">
        Đường dẫn bạn mở không tồn tại hoặc đã được thay đổi.
      </p>
      <Link to="/" className={buttonClassName('primary', 'md', 'mt-6')}>
        Về trang chủ
      </Link>
    </section>
  );
}
