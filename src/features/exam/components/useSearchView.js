import { useState } from 'react';
import { tidyText } from '../data/rules';

const kept = {};

export function useSearchView(name, initial, start) {
  const [view, setView] = useState(() => (start && !(start.openedBy && kept[name]?.openedBy === start.openedBy) ? start : kept[name] ?? initial));
  const [draft, setDraft] = useState(view);
  const apply = (next) => { kept[name] = next; setView(next); };
  const search = (next) => { setDraft(next); apply({ ...next, page: 1 }); };
  return {
    view, draft,
    wrongRange: Boolean(draft.from && draft.to && draft.from > draft.to),
    edit: (values) => setDraft({ ...draft, ...values }),
    search: () => search({ ...draft, ...(draft.query && { query: tidyText(draft.query) }) }),
    reset: () => search({ ...initial, openedBy: view.openedBy }),
    pick: (values) => { setDraft({ ...draft, ...values }); apply({ ...view, ...values, page: 1 }); },
    goTo: (page) => apply({ ...view, page }),
  };
}
