import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';

import { App } from '../App';

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>
  );
}

describe('Admin app routing', () => {
  it('renders the dashboard at /', () => {
    renderAt('/');

    expect(screen.getByRole('heading', { level: 1, name: /^tổng quan$/i })).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: /điều hướng quản trị/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: /việc cần xử lý/i })).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent(/chưa có mục nào cần xử lý/i);
  });

  it('renders the review queue empty state at /content/queue', () => {
    renderAt('/content/queue');

    expect(screen.getByRole('heading', { level: 1, name: /hàng đợi duyệt/i })).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 2, name: /chưa có nội dung chờ duyệt/i })
    ).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent(/hàng đợi đang trống/i);
  });

  it('renders the not-found page for an unknown route', () => {
    renderAt('/khong-ton-tai');

    expect(
      screen.getByRole('heading', { level: 1, name: /không tìm thấy trang/i })
    ).toBeInTheDocument();
  });

  it('does not display invented metric values', () => {
    renderAt('/');

    const metrics = within(screen.getByRole('main')).getAllByRole('listitem');

    expect(metrics).toHaveLength(4);
    expect(metrics.every((metric) => metric.textContent?.includes('Chưa có dữ liệu'))).toBe(true);
  });
});
