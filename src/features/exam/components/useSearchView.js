import { useState } from 'react';

const kept = {}; // giữ bộ lọc của từng màn khi sang trang chi tiết rồi quay lại

/**
 * Bộ lọc hai bước: draft là phần đang nhập, view là phần đang áp dụng vào bảng.
 * start: bộ lọc truyền từ màn khác, có thì dùng thay cho bộ lọc đã giữ. Kèm openedBy (key của lần mở màn)
 * thì chỉ dùng một lần, quay lại từ trang chi tiết vẫn giữ bộ lọc đang dùng.
 */
export function useSearchView(name, initial, start) {
  const [view, setView] = useState(() => (start && !(start.openedBy && kept[name]?.openedBy === start.openedBy) ? start : kept[name] ?? initial));
  const [draft, setDraft] = useState(view);
  const apply = (next) => { kept[name] = next; setView(next); };
  const search = (next) => { setDraft(next); apply({ ...next, page: 1 }); };
  return {
    view, draft,
    wrongRange: Boolean(draft.from && draft.to && draft.from > draft.to),
    edit: (values) => setDraft({ ...draft, ...values }),
    search: () => search(draft),
    reset: () => search({ ...initial, openedBy: view.openedBy }),
    /** Lọc ngay, không kéo theo các ô đang nhập dở */
    pick: (values) => { setDraft({ ...draft, ...values }); apply({ ...view, ...values, page: 1 }); },
    goTo: (page) => apply({ ...view, page }),
  };
}
