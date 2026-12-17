export function CoursesPage() {
  return (
    <section className="container-page py-14">
      <h1 className="text-3xl">Khoá học</h1>
      <p className="mt-2 max-w-2xl text-sm text-ink-muted">
        Danh mục khoá học được nhóm theo ngôn ngữ, khung năng lực và chủ đề.
      </p>

      <div className="mt-8 rounded-lg border border-dashed border-slate-300 bg-surface px-6 py-12 text-center">
        <h2 className="text-lg">Chưa có khoá học nào được xuất bản</h2>
        <p role="status" className="mt-2 text-sm text-ink-muted">
          Danh mục khoá học sẽ hiển thị ngay khi nội dung được duyệt và xuất bản.
        </p>
      </div>
    </section>
  );
}
