import { render, screen } from '@testing-library/react';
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

describe('App routing', () => {
  it('renders the home page at /', () => {
    renderAt('/');

    expect(
      screen.getByRole('heading', { level: 1, name: /học ngoại ngữ theo chuẩn học thuật/i })
    ).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: /điều hướng chính/i })).toBeInTheDocument();
  });

  it('renders the published-catalogue empty state at /courses', () => {
    renderAt('/courses');

    expect(screen.getByRole('heading', { level: 1, name: /^khoá học$/i })).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 2, name: /chưa có khoá học nào được xuất bản/i })
    ).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent(/danh mục khoá học sẽ hiển thị/i);
  });

  it('renders the not-found page for an unknown route', () => {
    renderAt('/duong-dan-khong-ton-tai');

    expect(
      screen.getByRole('heading', { level: 1, name: /không tìm thấy trang/i })
    ).toBeInTheDocument();
  });
});
