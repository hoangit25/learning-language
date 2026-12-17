export function ReviewQueuePage() {
  return (
    <div>
      <h1 className="text-2xl">Hàng đợi duyệt</h1>
      <p className="mt-2 max-w-2xl text-sm text-ink-muted">
        Nội dung do biên tập viên gửi duyệt sẽ xuất hiện tại đây để người duyệt quyết định. Người
        duyệt không thể tự duyệt nội dung của chính mình.
      </p>

      <div className="mt-6 rounded-lg border border-dashed border-slate-300 bg-surface px-6 py-12 text-center">
        <h2 className="text-lg">Chưa có nội dung chờ duyệt</h2>
        <p role="status" className="mt-2 text-sm text-ink-muted">
          Hàng đợi đang trống. Khi có nội dung được gửi duyệt, danh sách sẽ hiển thị tác giả, loại
          nội dung và thời điểm gửi.
        </p>
      </div>
    </div>
  );
}
