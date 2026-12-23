/**
 * Tuỳ chọn cho lần ghi chạy ngầm giữa một phiên học (chấm thẻ, báo sai, duyệt nghĩa).
 *
 * Phải nêu tên prop trong `only`: để mảng rỗng thì Inertia hiểu là "tải lại tất cả", danh sách
 * thẻ đến hạn ngắn đi giữa chừng trong khi vị trí vẫn tăng, thế là nhảy cóc thẻ.
 * `async` để lần gửi sau không huỷ lần gửi trước khi người học bấm nhanh.
 */
export const silentVisit = {
  preserveScroll: true,
  preserveState: true,
  async: true,
  only: ['dueCounts'],
};
