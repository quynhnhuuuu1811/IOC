import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import '../exam.css';
import {
  ScanFace,
  Users,
  ClipboardCheck,
  MapPin,
  ChartColumn,
  RotateCcw,
  Download,
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Search,
  X,
  Check,
  Clock3,
  UserRoundCheck,
  UserRoundMinus,
  TriangleAlert,
  Building2,
  Camera,
  CalendarDays,
  UserRoundPlus,
  ArrowLeftRight,
  FileSearch,
  History,
  Eye,
  CheckCheck,
  UserRoundSearch,
  Inbox,
  Scan,
  FileCheck2,
  ClipboardList,
  Paperclip,
  ZoomIn,
  UserRound,
} from 'lucide-react';
import {
  phases,
  status,
  stages,
  reasons,
  decisions,
  code,
  fmt,
  matches,
  areaName,
  byId,
  openCase,
  log,
  resolveCase,
} from '../model.js';
import { useExamData } from '../data/examStore';
import { applyClassic, toClassic } from '../data/classicAdapter';
import { Dialog, Note, SelectField, TextAreaField, TextField } from '../components/Dialog';
const base = '/sat-hach/';
const tones = { ok: 'green', check: 'red', wait: 'amber', absent: 'gray', unresolved: 'purple' };
const ctx = React.createContext(null);
const useExam = () => React.useContext(ctx);
const saveSession = (k, v) => sessionStorage.setItem('exam.v2.' + k, JSON.stringify(v));
function useStored(k, init) {
  const [value, set] = useState(() => JSON.parse(sessionStorage.getItem('exam.v2.' + k) || 'null') ?? init);
  return [
    value,
    (v) => {
      saveSession(k, v);
      set(v);
    },
  ];
}
const labelArea = (db, r) => areaName(db, r.area);
const fmtArea = (db, r) => r.center + ' · ' + labelArea(db, r);
const blank = { center: '', date: '', examId: '', phase: '', area: '' };
const options = (arr) => arr.map((v, i) => [String(i), v]);
function Btn({ icon: I, kind = '', children, ...props }) {
  return (
    <button type="button" className={'xb ' + kind} {...props}>
      {I && <I size={16} />} {children}
    </button>
  );
}
function Tag({ color = 'gray', children }) {
  return <span className={'xtag ' + color}>{children}</span>;
}
function Face({ id, live = false, large = false, blur = false }) {
  return (
    <span className={'xface ' + (live ? 'live ' : '') + (large ? 'large ' : '') + (blur ? 'blurred' : '')}>
      {id ? (
        <img
          alt={live ? 'Ảnh ghi nhận' : 'Ảnh hồ sơ'}
          src={typeof id === 'string' ? id : `${import.meta.env.BASE_URL}exam/avatars/${1 + ((id - 1) % 48)}.svg`}
        />
      ) : (
        <UserRound size={large ? 68 : 20} />
      )}
    </span>
  );
}
function Sel({ value = '', change, items, label, all, icon: I, required = false, ...rest }) {
  return (
    <div className="xsel">
      {I && <I size={16} />}
      <select
        aria-label={label || all}
        value={value}
        onChange={(e) => change(e.target.value)}
        required={required}
        {...rest}
      >
        {all && <option value="">{all}</option>}
        {items.map((x) => {
          const [v, t] = Array.isArray(x) ? x : [x, x];
          return (
            <option key={v} value={v}>
              {t}
            </option>
          );
        })}
      </select>
      <ChevronDown size={14} />
    </div>
  );
}
function Find({ value, change, hint = 'Tìm theo họ tên, số báo danh…' }) {
  return (
    <div className="xfind">
      <Search size={16} />
      <input aria-label={hint} placeholder={hint} value={value} onChange={(e) => change(e.target.value)} />
      {value && <Btn kind="plain" title="Xóa tìm kiếm" icon={X} onClick={() => change('')} />}
    </div>
  );
}
function Title({ title, children }) {
  return (
    <div className="xline xtitle">
      <div className="xrow">
        <h1>{title}</h1>
      </div>
      <div className="xrow">{children}</div>
    </div>
  );
}
function Filters() {
  const { db, f, filter } = useExam();
  const areas = db.areas.filter(
    (a) => (!f.center || a.center === f.center) && (!f.phase || a.phase === f.phase),
  );
  return (
    <div className="xrow xfilters">
      <Sel
        icon={Building2}
        items={db.centers}
        all="Tất cả cơ sở"
        value={f.center}
        change={(center) => filter({ center, area: '' })}
      />
      <label className="xdate">
        <CalendarDays size={16} />
        {fmt(f.date || db.date)}
        <input
          type="date"
          value={f.date || db.date}
          aria-label="Ngày thi"
          onChange={(e) => filter({ date: e.target.value })}
        />
      </label>
      <Sel
        icon={ClipboardList}
        items={db.exams.map((e) => [e.id, e.name])}
        label="Kỳ thi"
        all="Tất cả kỳ thi"
        value={f.examId}
        change={(examId) => filter({ examId })}
      />
      <Sel
        items={phases}
        all="Tất cả phần thi"
        value={f.phase}
        change={(phase) => filter({ phase, area: '' })}
      />
      <Sel
        icon={MapPin}
        all="Tất cả khu vực"
        items={[
          ...areas.map((a) => [a.id, a.name + (!f.center ? ' · ' + a.center : '')]),
          ['0', 'Chưa phân khu vực'],
        ]}
        value={f.area}
        change={(area) => filter({ area })}
      />
      <Btn
        kind="plain"
        icon={RotateCcw}
        title="Đặt lại bộ lọc"
        aria-label="Đặt lại bộ lọc"
        onClick={() => filter(blank)}
      />
    </div>
  );
}
function labeledCells(children, columns) {
  let index = 0;
  function addLabels(nodes) {
    return React.Children.map(nodes, (child) => {
      if (!React.isValidElement(child)) return child;
      if (child.type === React.Fragment) return addLabels(child.props.children);
      return React.cloneElement(child, { 'data-column': columns[index++] });
    });
  }
  return addLabels(children);
}
function Grid({
  columns,
  rows,
  render,
  empty = 'Không có dữ liệu phù hợp',
  select,
  chosen = [],
  per = 8,
  cache,
}) {
  const [page, setPage] = useStored('page.' + cache, 1);
  const ids = rows.map((r) => r.id).join(',');
  const prior = useRef(ids);
  useEffect(() => {
    if (ids !== prior.current) {
      prior.current = ids;
      setPage(1);
    }
  }, [ids]);
  const max = Math.max(1, Math.ceil(rows.length / per)),
    p = Math.min(max, page),
    start = (p - 1) * per;
  const items = rows.slice(start, start + per);
  const all = items.length > 0 && items.every((r) => chosen.includes(r.id));
  return (
    <>
      <div className="xscroll">
        <table>
          <thead>
            <tr>
              {select && (
                <th>
                  <input
                    type="checkbox"
                    aria-label="Chọn cả trang"
                    checked={all}
                    onChange={() =>
                      select(
                        all
                          ? chosen.filter((id) => !items.some((r) => r.id === id))
                          : [...new Set([...chosen, ...items.map((r) => r.id)])],
                      )
                    }
                  />
                </th>
              )}
              {columns.map((s) => (
                <th key={s}>{s}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {items.map((r) => (
              <tr key={r.id} className={chosen.includes(r.id) ? 'selected' : ''}>
                {select && (
                  <td className="xcheck">
                    <input
                      type="checkbox"
                      aria-label={'Chọn dòng ' + r.id}
                      checked={chosen.includes(r.id)}
                      onChange={() =>
                        select(chosen.includes(r.id) ? chosen.filter((i) => i !== r.id) : [...chosen, r.id])
                      }
                    />
                  </td>
                )}
                {labeledCells(render(r), columns)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!rows.length ? (
        <div className="xempty">
          <Inbox />
          {empty}
        </div>
      ) : (
        <div className="xline xpages">
          <span>
            Hiển thị {start + 1}–{start + items.length} trong {rows.length} kết quả
          </span>
          <div className="xrow">
            <Btn title="Trang trước" icon={ChevronLeft} disabled={p === 1} onClick={() => setPage(p - 1)} />
            {Array.from({ length: max }, (_, i) => i + 1)
              .filter((n) => Math.abs(n - p) < 3)
              .map((n) => (
                <Btn key={n} kind={n === p ? 'primary' : ''} onClick={() => setPage(n)}>
                  {n}
                </Btn>
              ))}
            <Btn title="Trang sau" icon={ChevronRight} disabled={p === max} onClick={() => setPage(p + 1)} />
          </div>
        </div>
      )}
    </>
  );
}
function Person({ r }) {
  const { show } = useExam();
  return r ? (
    <button className="xperson" onClick={() => show('person', r.id)}>
      <Face id={r.avatar} />
      <span>
        <b>{r.name}</b>
        <small>
          {r.sbd}
        </small>
      </span>
    </button>
  ) : (
    <span className="xmuted">Chưa xác định</span>
  );
}
function State({ r }) {
  return (
    <Tag color={tones[r.state]}>{r.manual && r.state === 'ok' ? 'Xác thực thủ công' : status[r.state]}</Tag>
  );
}
function Kpis({ active = '', pick }) {
  const { rows } = useExam();
  const cards = [
    ['', 'Tổng lượt thi', Users, 'blue'],
    ['ok', 'Đã xác thực', UserRoundCheck, 'green'],
    ['wait', 'Chờ ghi nhận', Clock3, 'amber'],
    ['check', 'Cần hậu kiểm', FileSearch, 'red'],
    ['absent', 'Vắng mặt', UserRoundMinus, 'gray'],
    ...(rows.some((r) => r.state === 'unresolved')
      ? [['unresolved', 'Chưa xác thực', TriangleAlert, 'purple']]
      : []),
  ];
  return (
    <div className="xstats">
      {cards.map(([key, label, I, color]) => {
        const n = key ? rows.filter((r) => r.state === key).length : rows.length;
        return (
          <button
            key={key}
            disabled={!pick}
            className={'xpanel ' + color + (pick && key === active ? ' picked' : '')}
            onClick={() => pick(key)}
          >
            <span className="xsquare">
              <I size={21} />
            </span>
            <span>
              {label}
              <strong>{n}</strong>
            </span>
            {key && (
              <small>
                {rows.length
                  ? ((100 * n) / rows.length).toLocaleString('vi-VN', { maximumFractionDigits: 1 })
                  : 0}
                %
              </small>
            )}
          </button>
        );
      })}
    </div>
  );
}
function exportCSV(name, rows) {
  const csv = rows
    .map((r) =>
      r
        .map((v) => {
          let t = String(v ?? '');
          if (/^[\s]*[=+@-]/.test(t)) t = "'" + t;
          return '"' + t.replaceAll('"', '""') + '"';
        })
        .join(','),
    )
    .join('\r\n');
  const url = URL.createObjectURL(new Blob(['\ufeff', csv], { type: 'text/csv;charset=utf-8;' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name + '.csv';
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function CaseTag({ c }) {
  return <Tag color={['red', 'blue', 'amber', 'purple', 'green'][c.stage]}>{stages[c.stage]}</Tag>;
}
function Queue() {
  const { db, cases, show, open, revision, f } = useExam();
  const [stage, setStage] = useStored('stage', ''),
    [reason, setReason] = useStored('reason', ''),
    [owner, setOwner] = useStored('owner', ''),
    [q, search] = useStored('caseSearch', ''),
    [ids, set] = useState([]);
  React.useLayoutEffect(() => set([]), [stage, owner, reason, q, revision, f]);
  const list = cases.filter((c) => {
    const r = byId(db.rows, c.row);
    return (
      (!reason || c.reason == reason) &&
      (!owner || c.owner === owner) &&
      matches(q, code(c.id), r?.name, r ? r.sbd : '')
    );
  });
  const filtered = list.filter((c) => !stage || stage == c.stage);
  return (
    <>
      <Title title="Quản lý hậu kiểm">
        <Btn icon={CheckCheck} onClick={() => show('finalize')}>
          Rà soát lượt chờ
        </Btn>
        <Btn
          kind="primary"
          icon={UserRoundPlus}
          disabled={!ids.length || ids.some((id) => byId(db.cases, id).stage === 4)}
          onClick={() => show('assign', ids)}
        >
          Phân công{ids.length ? ' (' + ids.length + ')' : ''}
        </Btn>
      </Title>
      <Filters />
      <section className="xpanel">
        <div className="xtabs">
          {[['', 'Tất cả'], ...options(stages)].map(([key, v]) => (
            <button key={key} className={stage === key ? 'on' : ''} onClick={() => setStage(key)}>
              {v} <em>{list.filter((c) => !key || c.stage == key).length}</em>
            </button>
          ))}
        </div>
        <div className="xline xbar">
          <div className="xrow">
            <Find value={q} change={search} hint="Mã hồ sơ, họ tên, SBD…" />
            <Sel all="Tất cả lý do" items={options(reasons)} value={reason} change={setReason} />
            <Sel all="Tất cả cán bộ" items={db.staff} value={owner} change={setOwner} />
            <Btn
              kind={owner === 'Demo' ? 'soft' : ''}
              onClick={() => setOwner(owner === 'Demo' ? '' : 'Demo')}
            >
              Của tôi
            </Btn>
          </div>
          {(reason || q || owner || stage) && (
            <Btn
              kind="plain"
              onClick={() => {
                search('');
                setOwner('');
                setReason('');
                setStage('');
              }}
            >
              Xóa lọc
            </Btn>
          )}
        </div>
        <Grid
          cache="queue"
          rows={filtered}
          columns={[
            'Mã hồ sơ',
            'Ảnh thực tế',
            'Thí sinh / SBD',
            'Khu vực ghi nhận',
            'Lý do',
            'Phụ trách',
            'Trạng thái',
            'Thao tác',
          ]}
          select={set}
          chosen={ids}
          render={(c) => (
            <>
              <td>
                <button className="xlink" onClick={() => open(c)}>
                  {code(c.id)}
                </button>
                <small>{c.time}</small>
              </td>
              <td>{c.photo ? <Face id={c.photo} live blur={c.reason === 5} /> : '—'}</td>
              <td>
                <Person r={byId(db.rows, c.row)} />
              </td>
              <td>
                {labelArea(db, c)}
                <small>{c.center}</small>
              </td>
              <td>{reasons[c.reason]}</td>
              <td>{c.owner || '—'}</td>
              <td>
                <CaseTag c={c} />
              </td>
              <td>
                <Btn kind="soft" icon={c.stage === 4 ? Eye : FileSearch} onClick={() => open(c)}>
                  {c.stage === 4 ? 'Chi tiết' : 'Xử lý'}
                </Btn>
              </td>
            </>
          )}
        />
      </section>
    </>
  );
}
function Timeline({ log }) {
  return (
    <div className="xhistory">
      {log.length ? (
        log.map((l, i) => (
          <div key={i}>
            <b>{l.who}</b> · {l.time}
            <p>{l.text}</p>
            {l.file && (
              <a className="xlink" href={l.file.url} download={l.file.name}>
                <Paperclip size={14} /> {l.file.name}
              </a>
            )}
          </div>
        ))
      ) : (
        <span className="xmuted">Chưa có thay đổi.</span>
      )}
    </div>
  );
}
function Detail({ item: c }) {
  const { db, show, save, back } = useExam();
  const [id, choose] = useState(c?.row || ''),
    [q, search] = useState(''),
    [decision, decide] = useState(''),
    [note, write] = useState(''),
    [file, attach] = useState(null);
  if (!c)
    return (
      <div className="xempty">
        Không tìm thấy hồ sơ.<Btn onClick={back}>Trở về</Btn>
      </div>
    );
  const r = byId(db.rows, id),
    closed = c.stage === 4;
  const choices = db.rows.filter(
    (x) =>
      x.center === c.center &&
      x.phase === c.phase &&
      x.examId === c.examId &&
      ['wait', 'check'].includes(x.state) &&
      !x.photo &&
      matches(q, x.name, x.sbd),
  );
  const linked =
    r && !c.row && db.cases.find((x) => x.row === r.id && [2, 7].includes(x.reason) && x.stage !== 4);
  const actions = options(decisions).filter(
    ([k]) =>
      ({
        0: r && (!r.manual || c.reason !== 3),
        1: true,
        2: true,
        3: c.row && !c.photo,
        4: !c.row,
        5: true,
        6: c.reason === 3 && (r?.state === 'ok' || r?.manual),
      })[k],
  );
  const receive = () =>
    save((d) => {
      const x = byId(d.cases, c.id);
      x.owner = 'Demo';
      x.stage = 1;
      log(x, 'Tiếp nhận xử lý');
    }, 'Đã tiếp nhận hồ sơ');
  return (
    <>
      <div className="xline">
        <Btn kind="plain" icon={ArrowLeft} onClick={back}>
          Quay lại danh sách
        </Btn>
      </div>
      <div className="xline xtitle">
        <div className="xrow">
          <h1>Hậu kiểm {code(c.id)}</h1>
          <CaseTag c={c} />
        </div>
        <div className="xrow">
          <span className="xmuted">Phụ trách · {c.owner || 'Chưa phân công'}</span>
          {!closed && (
            <>
              <Btn icon={UserRoundPlus} onClick={() => show('assign', [c.id])}>
                Phân công
              </Btn>
              {(c.owner !== 'Demo' || c.stage !== 1) && (
                <Btn kind="soft" icon={Check} onClick={receive}>
                  Tiếp nhận
                </Btn>
              )}
            </>
          )}
        </div>
      </div>
      <div className="xdetail">
        <div className="xstack">
          <section className="xpanel xpad">
            <div className="xline">
              <h3>
                <ScanFace size={18} />
                Đối chiếu khuôn mặt
              </h3>
              <Tag color="amber">{reasons[c.reason]}</Tag>
            </div>
            <p className="xmuted">
              {fmtArea(db, c)} · {c.phase} · {fmt(db.date)}
            </p>
            <div className="xcompare">
              {[
                ['Ảnh ghi nhận', c.photo, (byId(db.areas, c.area)?.camera || '') + ' · ' + c.time],
                ['Ảnh hồ sơ', r?.avatar, r ? r.name + ' · ' + r.sbd : 'Chưa chọn thí sinh'],
              ].map(([title, pic, label], i) => (
                <article key={title}>
                  <h4>{title}</h4>
                  <button
                    disabled={!pic}
                    className="xframe"
                    onClick={() => show('zoom', { id: pic, live: !i, blur: !i && c.reason === 5 })}
                  >
                    {pic ? (
                      <>
                        <Face id={pic} live={!i} large blur={!i && c.reason === 5} />
                        <ZoomIn size={18} />
                      </>
                    ) : (
                      <span className="xempty">
                        <Camera />
                        Chưa có ảnh
                      </span>
                    )}
                  </button>
                  <b>{label}</b>
                </article>
              ))}
            </div>
            {r && (
              <div className="xline xhint">
                <span>Dự kiến · {fmtArea(db, r)}</span>
                <b>{r.score ? 'Độ tương đồng ' + r.score + '%' : r.phase}</b>
              </div>
            )}
            {r && r.area !== c.area && (
              <p className="xwarn">Khu vực ghi nhận khác khu vực dự kiến. Cần đối soát riêng.</p>
            )}
          </section>
          {!c.row && !closed && (
            <section className="xpanel xpad">
              <h3>
                <UserRoundSearch size={18} />
                Tìm lượt thi chưa có ảnh
              </h3>
              <p className="xmuted">Cùng cơ sở, kỳ thi và phần thi</p>
              <Find value={q} change={search} />
              <div className="xchoices">
                {choices.map((x) => (
                  <button
                    key={x.id}
                    className={x.id === id ? 'on' : ''}
                    onClick={() => {
                      choose(id === x.id ? '' : x.id);
                      decide('');
                    }}
                  >
                    <Face id={x.avatar} />
                    <span>
                      {x.name}
                      <small>
                        {x.sbd} · {labelArea(db, x)}
                      </small>
                    </span>
                    {x.id === id && <Check size={16} />}
                  </button>
                ))}
                {!choices.length && <p>Không có lượt phù hợp.</p>}
              </div>
              {linked && (
                <p className="xhint">Xác nhận đúng người sẽ giải quyết cả hồ sơ {code(linked.id)}.</p>
              )}
            </section>
          )}
        </div>
        <div className="xstack">
          <section className="xpanel xpad">
            <h3>
              <FileCheck2 size={18} />
              Kết quả hậu kiểm
            </h3>
            {closed ? (
              <div className="xstack">
                <p className="xhint">{c.result}</p>
                <Btn icon={RotateCcw} onClick={() => show('reopen', c.id)}>
                  Mở lại hồ sơ
                </Btn>
              </div>
            ) : (
              <form
                className="xstack"
                onSubmit={(e) => {
                  e.preventDefault();
                  show('confirm', {
                    item: c.id,
                    decision: +decision,
                    id,
                    note: note.trim(),
                    file,
                    linked: linked?.id,
                  });
                }}
              >
                <label>
                  Kết luận <span className="xwarn">*</span>
                  <Sel required all="Chọn kết luận" items={actions} value={decision} change={decide} />
                </label>
                <label>
                  Ghi chú và căn cứ xác minh <span className="xwarn">*</span>
                  <textarea
                    required
                    rows="4"
                    value={note}
                    onChange={(e) => write(e.target.value)}
                    placeholder="Ghi rõ kết quả đối chiếu hoặc nội dung cần bổ sung…"
                  />
                </label>
                <label className="xupload">
                  <Paperclip size={16} />
                  {file?.name || 'Đính kèm biên bản'}
                  <input
                    type="file"
                    accept=".pdf,.png,.jpg,.jpeg"
                    onChange={(e) => {
                      const f = e.target.files[0];
                      attach(null);
                      if (!f) return;
                      if (
                        f.size > 800000 ||
                        !['application/pdf', 'image/png', 'image/jpeg'].includes(f.type)
                      ) {
                        e.target.value = '';
                        return alert('Chọn PDF, PNG hoặc JPEG tối đa 800 KB.');
                      }
                      const reader = new FileReader();
                      reader.onload = () => attach({ name: f.name, url: reader.result });
                      reader.readAsDataURL(f);
                    }}
                  />
                </label>
                <small>PDF, PNG, JPG tối đa 800 KB.</small>
                <Btn kind="primary" type="submit" disabled={decision === '' || !note.trim()} icon={Check}>
                  Xác nhận kết quả
                </Btn>
              </form>
            )}
          </section>
          <section className="xpanel xpad">
            <h3>
              <History size={18} />
              Lịch sử xử lý
            </h3>
            <Timeline log={c.log} />
          </section>
        </div>
      </div>
    </>
  );
}
function Reports() {
  const { db, rows, cases } = useExam();
  const group = (r) => r.center + '-' + r.area;
  const list = [...new Set(rows.map(group))].map((id) => {
    const people = rows.filter((r) => group(r) === id),
      n = (key) => people.filter((r) => r.state === key).length;
    return {
      id,
      name: fmtArea(db, people[0]),
      data: [
        people.length,
        n('ok') - people.filter((r) => r.state === 'ok' && r.manual).length,
        people.filter((r) => r.state === 'ok' && r.manual).length,
        n('wait'),
        n('check'),
        n('absent'),
        n('unresolved'),
      ],
      rate: Math.round((n('ok') * 100) / people.length),
    };
  });
  const columns = [
    'Khu vực dự kiến',
    'Tổng lượt',
    'Tự động',
    'Thủ công',
    'Chờ ghi nhận',
    'Cần hậu kiểm',
    'Vắng',
    'Chưa xác thực',
    'Tỷ lệ xác thực',
  ];
  return (
    <>
      <Title title="Báo cáo nhận diện">
        <Btn
          icon={Download}
          kind="primary"
          onClick={() =>
            exportCSV('Bao-cao-nhan-dien', [columns, ...list.map((x) => [x.name, ...x.data, x.rate + '%'])])
          }
        >
          Xuất CSV
        </Btn>
      </Title>
      <Filters />
      <Kpis />
      <section className="xpanel">
        <div className="xline xbar">
          <h3>
            <ChartColumn size={18} />
            Kết quả theo khu vực
          </h3>
          <span className="xmuted">Theo danh sách phân thi · {fmt(db.date)}</span>
        </div>
        <Grid
          cache="report"
          rows={list}
          per={12}
          columns={columns}
          render={(r) => (
            <>
              <td>
                <b>{r.name}</b>
              </td>
              {r.data.map((v, i) => (
                <td key={i}>{v}</td>
              ))}
              <td>
                <div className="xscore blue">
                  <b>{r.rate}%</b>
                  <span>
                    <i style={{ width: r.rate + '%' }} />
                  </span>
                </div>
              </td>
            </>
          )}
        />
      </section>
      <section className="xpanel xpad">
        <h3>
          <ClipboardCheck size={18} />
          Tiến độ hậu kiểm · {cases.length} hồ sơ
        </h3>
        <div className="xbars">
          {stages.map((s, i) => {
            const n = cases.filter((c) => c.stage === i).length;
            return (
              <div key={s}>
                <span>
                  {s} <b>{n}</b>
                </span>
                <div>
                  <i style={{ width: (100 * n) / (cases.length || 1) + '%' }} />
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </>
  );
}
function Modal({ type, data, close }) {
  const { db, f, save, open, show, rows } = useExam();
  const [values, update] = useState({
    ...{
      owner: db.staff[0],
      area: '',
      note: '',
      reason: '2',
    },
  });
  const [err, error] = useState('');
  const change = (patch) => {
    error('');
    update({ ...values, ...patch });
  };
  const sel = (label, key, options, placeholder) => (
    <SelectField
      label={label}
      options={options}
      placeholder={placeholder}
      value={values[key]}
      onChange={(e) => change({ [key]: e.target.value })}
    />
  );
  const input = (label, key, props) => (
    <TextField label={label} maxLength={70} value={values[key]} onChange={(e) => change({ [key]: e.target.value })} {...props} />
  );
  const note = <TextAreaField label="Lý do" value={values.note} onChange={(e) => change({ note: e.target.value })} />;
  const r = byId(db.rows, data);
  const selected = type === 'move' ? data.map((id) => byId(db.rows, id)) : [];
  const targets = db.areas
    .filter(
      (a) =>
        a.active &&
        selected.every(
          (x) => x.center === a.center && x.phase === a.phase && (!a.vehicle || a.vehicle === x.vehicle),
        ),
    )
    .map((a) => [a.id, a.name]);
  const waiting = rows.filter((r) => r.state === 'wait');
  const existing = r && db.cases.find((c) => c.row === r.id && c.stage !== 4);
  const flag = type === 'move' && selected.some((x) => x.area);
  const readOnly = type === 'person' || type === 'zoom';
  const submit = () => {
    const { owner } = values,
      reason = values.note.trim(),
      dest = Number(values.area);
    if ((flag || ['reopen', 'review'].includes(type)) && !reason) return error(type === 'review' ? 'Cần nhập ghi chú.' : 'Cần nhập lý do.');
    if (type === 'move' && !dest) return error('Chọn khu vực phù hợp.');
    if (type === 'move' && selected.every((x) => x.area === dest))
      return error('Các lượt thi đã ở khu vực này.');
    const ok = save(
      (d) => {
        if (type === 'move')
          for (const id of data) {
            const row = byId(d.rows, id);
            if (row.area === dest) continue;
            log(row, labelArea(d, row) + ' → ' + areaName(d, dest) + (reason ? ' · ' + reason : ''));
            row.area = dest;
            for (const c of d.cases.filter((c) => c.row === id && c.stage !== 4 && !c.photo)) {
              c.area = dest;
              log(c, 'Cập nhật khu vực dự kiến · ' + areaName(d, dest));
            }
            if (row.actual && row.actual !== dest) openCase(d, row, 3);
          }
        if (type === 'assign')
          for (const id of data) {
            const item = byId(d.cases, id);
            item.owner = owner;
            item.stage = 1;
            log(item, 'Phân công cho ' + owner);
          }
        if (type === 'confirm')
          resolveCase(d, byId(d.cases, data.item), data.decision, data.id, data.note, data.file);
        if (type === 'reopen') {
          const item = byId(d.cases, data),
            row = byId(d.rows, item.row);
          item.stage = 1;
          item.owner = 'Demo';
          item.result = '';
          log(item, 'Mở lại · ' + reason);
          if (row) {
            row.state = 'check';
            log(row, 'Mở lại ' + code(item.id) + ' · ' + reason);
          }
        }
        if (type === 'finalize')
          for (const x of waiting) {
            const row = byId(d.rows, x.id);
            row.state = 'check';
            openCase(d, row, 2);
          }
        if (type === 'review') {
          const row = byId(d.rows, data);
          row.state = 'check';
          const c = openCase(d, row, +values.reason);
          log(c, reason);
          log(row, 'Chuyển hậu kiểm · ' + reason);
        }
      },
      {
        assign: 'Đã phân công hồ sơ',
        move: 'Đã cập nhật khu vực',
        confirm: 'Đã ghi nhận kết quả hậu kiểm',
        finalize: 'Đã chuyển ' + waiting.length + ' lượt sang hậu kiểm',
      }[type] || 'Đã lưu thay đổi',
    );
    if (ok) close();
  };
  // Biểu tượng, tiêu đề, mô tả và nút chính của từng hộp thoại
  const scope = [f.center || 'Tất cả cơ sở', f.phase || 'Tất cả phần thi', f.area ? areaName(db, +f.area) : 'Tất cả khu vực', fmt(f.date || db.date)].join(', ');
  const [icon, title, description, submitLabel] = {
    move: [ArrowLeftRight, 'Chuyển khu vực', selected[0] && `${selected.length} lượt thi, ${selected[0].center}, ${selected[0].phase.toLowerCase()}`, 'Chuyển khu vực'],
    person: [UserRound, 'Hồ sơ thí sinh', r && `${r.exam}, ${fmt(db.date)}`],
    assign: [UserRoundCheck, 'Phân công hậu kiểm', type === 'assign' && `${data.length} hồ sơ đã chọn`, 'Phân công'],
    confirm: [ClipboardCheck, 'Xác nhận kết quả hậu kiểm', type === 'confirm' && code(data.item), 'Xác nhận'],
    reopen: [RotateCcw, 'Mở lại hồ sơ', type === 'reopen' && code(data), 'Mở lại hồ sơ'],
    zoom: [ZoomIn, 'Xem ảnh'],
    finalize: [CheckCheck, 'Rà soát lượt chờ', scope, 'Chuyển hậu kiểm'],
    review: [FileSearch, 'Chuyển hậu kiểm', r && `${r.name}, SBD ${r.sbd}`, 'Chuyển hậu kiểm'],
  }[type];
  const text = 'text-[15px] leading-relaxed text-ink';
  return (
    <Dialog
      {...{ icon, title, description, submitLabel, error: err, onClose: close }}
      onSubmit={readOnly ? undefined : submit}
      submitDisabled={(type === 'finalize' && !waiting.length) || (type === 'move' && !targets.length)}
      tone="brand"
      size={['zoom', 'assign'].includes(type) ? 'md' : 'lg'}
    >
      {type === 'move' && (
        <>
          <ul className="divide-y divide-line rounded-xl border border-line">
            {selected.slice(0, 6).map((x) => (
              <li key={x.id} className="flex justify-between gap-4 px-4 py-3">
                <b className="font-semibold">{x.name}</b>
                <span className="text-ink-soft">{labelArea(db, x)}</span>
              </li>
            ))}
            {selected.length > 6 && <li className="px-4 py-3 text-ink-soft">và {selected.length - 6} lượt thi khác</li>}
          </ul>
          {targets.length ? (
            sel('Khu vực mới', 'area', targets, 'Chọn khu vực')
          ) : (
            <Note tone="warning">Không có khu vực phù hợp. Chọn các lượt cùng cơ sở, phần thi và loại xe.</Note>
          )}
          {selected.some((x) => x.actual) && (
            <Note tone="warning">Lượt đã có ảnh giữ nguyên vị trí ghi nhận. Nếu khác khu vực mới, cần đối soát.</Note>
          )}
          {flag && note}
        </>
      )}
      {type === 'person' && (
        <div className="examApp" style={{ padding: 0 }}>
          <div className="xrow">
            <Face id={r.avatar} />
            <div>
              <h3>{r.name}</h3>
              <small>
                SBD {r.sbd}
              </small>
            </div>
            <State r={r} />
          </div>
          <div className="xhint">
            {r.phase}, {fmtArea(db, r)}
          </div>
          <h3>
            <Scan size={16} />
            Lịch sử nhận diện
          </h3>
          {r.photo ? (
            <div className="xrow">
              <Face id={r.photo} live />
              {r.time} · {areaName(db, r.actual)} {r.score && '· ' + r.score + '%'}
            </div>
          ) : (
            <p className="xmuted">Chưa có ảnh ghi nhận.</p>
          )}
          {db.cases
            .filter((c) => c.row === r.id)
            .map((c) => (
              <Btn
                key={c.id}
                kind="soft"
                onClick={() => {
                  close();
                  open(c);
                }}
              >
                {code(c.id)} · {reasons[c.reason]} · {stages[c.stage]}
              </Btn>
            ))}
          <h3>
            <History size={16} />
            Lịch sử điều chuyển và xử lý
          </h3>
          <Timeline log={r.log} />
          <div className="xrow">
            <Btn icon={ArrowLeftRight} onClick={() => show('move', [r.id])}>
              Chuyển khu vực
            </Btn>
            {!existing && (
              <Btn kind="soft" icon={FileSearch} onClick={() => show('review', r.id)}>
                Chuyển hậu kiểm
              </Btn>
            )}
          </div>
        </div>
      )}
      {type === 'review' && (
        <>
          {sel('Lý do hậu kiểm', 'reason', options(reasons).slice(1))}
          <TextAreaField label="Ghi chú" value={values.note} onChange={(e) => change({ note: e.target.value })} />
        </>
      )}
      {type === 'assign' && sel('Cán bộ xử lý', 'owner', db.staff.map((x) => [x, x]))}
      {type === 'confirm' && (
        <>
          <div className="rounded-xl border border-line px-4 py-3.5">
            <p className="text-[16px] font-semibold text-ink">{decisions[data.decision]}</p>
            {data.id && <p className="mt-1 text-ink-soft">{byId(db.rows, data.id)?.name}</p>}
            <p className="mt-2 text-ink">{data.note}</p>
          </div>
          {data.linked && data.decision === 0 && <Note>Đồng thời đóng hồ sơ {code(data.linked)}.</Note>}
          <p className="text-ink-soft">Kết quả ban đầu vẫn được lưu trong lịch sử.</p>
        </>
      )}
      {type === 'reopen' && note}
      {type === 'zoom' && (
        <div className="examApp" style={{ padding: 0, alignItems: 'center' }}>
          <Face {...data} large />
        </div>
      )}
      {type === 'finalize' && (
        <p className={text}>
          {waiting.length} lượt đang chờ ghi nhận sẽ chuyển sang hậu kiểm. Hệ thống không tự đánh dấu vắng mặt.
        </p>
      )}
    </Dialog>
  );
}
export default function Exam() {
  const location = useLocation(),
    navigate = useNavigate();
  const [section, id] = location.pathname.split('/').slice(2);
  const state = useExamData();
  const db = useMemo(() => toClassic(state), [state]);
  const [f, set] = useStored('scope', blank),
    [notice, notify] = useState(null),
    [modal, setModal] = useState(null);
  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => notify(null), 3500);
    return () => clearTimeout(t);
  }, [notice]);
  useEffect(() => {
    setModal(null);
    document.querySelector('main')?.scrollTo(0, 0);
  }, [location.pathname]);
  const save = (mutate, msg) => {
    try {
      const next = structuredClone(db);
      mutate(next);
      applyClassic(next, msg);
      notify(msg);
      return true;
    } catch (e) {
      alert(e.message);
      return false;
    }
  };
  const show = (type, data) => setModal({ type, data });
  const filter = (patch) => set({ ...f, ...patch });
  const match = (r) =>
    (!f.center || r.center === f.center) &&
    (!f.examId || r.examId === f.examId) &&
    (!f.phase || r.phase === f.phase) &&
    (!f.date || f.date === db.date);
  const within = (r) => !f.area || r.area == f.area;
  const all = db.rows.filter(match),
    rows = all.filter(within),
    cases = db.cases.filter((c) => match(c) && within(c));
  const open = (c) => navigate(base + 'hau-kiem/' + c.id, { state: { from: location.pathname } });
  const back = () => (location.state?.from ? navigate(-1) : navigate(base + 'hau-kiem'));
  return (
    <ctx.Provider value={{ db, save, show, f, filter, all, rows, cases, open, back, revision: db }}>
      <div className="examApp">
        {section === 'hau-kiem' ? (
          id ? (
            <Detail key={id + ':' + byId(db.cases, id)?.log.length} item={byId(db.cases, id)} />
          ) : (
            <Queue />
          )
        ) : (
          <Reports />
        )}
        {modal && <Modal key={modal.type} {...modal} close={() => setModal(null)} />}
        {notice && (
          <div role="status" className="xnotice">
            <Check size={18} />
            {notice}
          </div>
        )}
      </div>
    </ctx.Provider>
  );
}
