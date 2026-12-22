import React, { useState, useEffect, useRef } from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import { pages } from './menu';
import './exam.css';
import {
  ScanFace,
  Users,
  ClipboardCheck,
  MapPin,
  ChartColumn,
  RotateCcw,
  Download,
  Plus,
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
  SquarePen,
  CheckCheck,
  UserRoundSearch,
  Inbox,
  Scan,
  FolderTree,
  FileCheck2,
  ClipboardList,
  Paperclip,
  ZoomIn,
  UserRound,
  Landmark,
} from 'lucide-react';
import {
  KEY,
  centers,
  phases,
  staff,
  status,
  stages,
  reasons,
  decisions,
  pad,
  sbd,
  code,
  fmt,
  matches,
  areaName,
  byId,
  openCase,
  seed,
  load,
  log,
  resolveCase,
} from './model.js';
const base = '/sat-hach/';
const icons = [ScanFace, Users, ClipboardCheck, MapPin, ChartColumn];
const tones = { ok: 'green', check: 'red', wait: 'amber', absent: 'gray', unresolved: 'purple' };
const ctx = React.createContext(null);
const useExam = () => React.useContext(ctx);
const saveSession = (k, v) => sessionStorage.setItem('exam.' + k, JSON.stringify(v));
function useStored(k, init) {
  const [value, set] = useState(() => JSON.parse(sessionStorage.getItem('exam.' + k) || 'null') ?? init);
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
const blank = { center: '', date: '', shift: '', phase: '', area: '' };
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
          alt={live ? 'Ảnh ghi nhận minh họa' : 'Ảnh hồ sơ minh họa'}
          src={`${import.meta.env.BASE_URL}exam/avatars/${1 + ((id - 1) % 48)}.svg`}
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
        <span className="xsample">Dữ liệu mẫu</span>
      </div>
      <div className="xrow">{children}</div>
    </div>
  );
}
function Filters({ tree = false }) {
  const { db, f, filter } = useExam();
  const areas = db.areas.filter(
    (a) => (!f.center || a.center === f.center) && (!f.phase || a.phase === f.phase),
  );
  return (
    <div className="xrow xfilters">
      <Sel
        icon={Building2}
        items={centers}
        all="Tất cả trung tâm"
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
        items={['Kỳ thi 26-12']}
        label="Kỳ thi"
        value="Kỳ thi 26-12"
        change={() => {}}
      />
      <Sel
        icon={Clock3}
        items={['Ca 1', 'Ca 2']}
        all="Tất cả ca"
        value={f.shift}
        change={(shift) => filter({ shift })}
      />
      <Sel
        items={phases}
        all="Tất cả phần thi"
        value={f.phase}
        change={(phase) => filter({ phase, area: '' })}
      />
      {!tree && (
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
      )}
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
          {sbd(r.id)} · Hạng {r.grade}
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
function Tree() {
  const { db, all, f, filter } = useExam();
  const [hidden, hide] = useState([]);
  return (
    <aside className="xpanel xtree">
      <h3>
        <FolderTree size={17} />
        Khu vực quản lý
      </h3>
      <button className={f.area === '' ? 'on' : ''} onClick={() => filter({ area: '' })}>
        <Landmark size={16} />
        Tất cả khu vực<span>{all.length}</span>
      </button>
      {centers
        .filter((c) => !f.center || f.center === c)
        .map((c) => (
          <React.Fragment key={c}>
            <button onClick={() => hide(hidden.includes(c) ? hidden.filter((x) => x !== c) : [...hidden, c])}>
              {hidden.includes(c) ? <ChevronRight size={15} /> : <ChevronDown size={15} />}
              <b>{c}</b>
              <span>{all.filter((r) => r.center === c && r.area).length}</span>
            </button>
            {!hidden.includes(c) &&
              db.areas
                .filter((a) => a.center === c && (!f.phase || a.phase === f.phase))
                .map((a) => (
                  <button
                    key={a.id}
                    className={'leaf ' + (f.area == a.id ? 'on' : '')}
                    onClick={() => filter({ area: String(a.id) })}
                  >
                    {a.name}
                    <span>{all.filter((r) => r.area === a.id).length}</span>
                  </button>
                ))}
          </React.Fragment>
        ))}
      <button className={f.area === '0' ? 'on' : ''} onClick={() => filter({ area: '0' })}>
        <Inbox size={15} />
        Chưa phân khu vực<span>{all.filter((r) => !r.area).length}</span>
      </button>
    </aside>
  );
}
function Roster({ manage = false }) {
  const { db, rows, cases, show, open, revision, f, filter } = useExam();
  const key = manage ? 'people' : 'watch';
  const [q, query] = useStored(key + '.search', ''),
    [state, pick] = useStored(key + '.status', ''),
    [unknown, tab] = useStored(key + '.unknown', false),
    [ids, set] = useState([]);
  const [grade, gradeSet] = useStored(key + '.grade', '');
  const [missing, noPic] = useState(false);
  React.useLayoutEffect(() => set([]), [revision, q, grade, state, missing, f]);
  const events = cases.filter((c) => !c.row && c.stage !== 4);
  const list = rows.filter(
    (r) =>
      (!state || r.state === state) &&
      (!grade || r.grade === grade) &&
      (!missing || !r.avatar) &&
      matches(q, r.name, sbd(r.id)),
  );
  const unidentified = events.filter((c) =>
    matches(q, code(c.id), labelArea(db, c), byId(db.areas, c.area)?.camera),
  );
  function clear() {
    query('');
    pick('');
    gradeSet('');
    noPic(false);
    tab(false);
    filter(blank);
  }

  return (
    <>
      <Title title={manage ? 'Quản lý thí sinh' : 'Theo dõi nhận diện'}>
        <Btn
          icon={Download}
          onClick={() =>
            unknown
              ? exportCSV('Anh-chua-xac-dinh', [
                  ['Hồ sơ', 'Khu vực', 'Thời gian'],
                  ...unidentified.map((c) => [code(c.id), fmtArea(db, c), c.time]),
                ])
              : exportCSV('Danh-sach-thi', [
                  ['SBD', 'Họ tên', 'Hạng', 'Ngày', 'Ca thi', 'Phần thi', 'Khu vực', 'Trạng thái'],
                  ...list.map((r) => [
                    sbd(r.id),
                    r.name,
                    r.grade,
                    fmt(db.date),
                    r.shift,
                    r.phase,
                    fmtArea(db, r),
                    status[r.state],
                  ]),
                ])
          }
        >
          Xuất CSV
        </Btn>
        {manage ? (
          <Btn icon={Plus} kind="primary" onClick={() => show('add')}>
            Thêm thí sinh
          </Btn>
        ) : (
          <Btn icon={CheckCheck} kind="primary" onClick={() => show('finalize')}>
            Rà soát ca thi
          </Btn>
        )}
      </Title>
      <Filters tree={manage} />
      {!manage && (
        <Kpis
          active={unknown ? 'unknown' : state}
          pick={(v) => {
            pick(v);
            tab(false);
            query('');
          }}
        />
      )}
      <div className={manage ? 'xsplit' : ''}>
        {manage && <Tree />}
        <section className="xpanel">
          {!manage && (
            <div className="xtabs">
              <button
                className={!unknown ? 'on' : ''}
                onClick={() => {
                  tab(false);
                  query('');
                }}
              >
                Danh sách thí sinh <em>{rows.length}</em>
              </button>
              <button
                className={unknown ? 'on' : ''}
                onClick={() => {
                  tab(true);
                  query('');
                }}
              >
                Chưa rõ danh tính <em className="red">{events.length}</em>
              </button>
            </div>
          )}
          <div className="xline xbar">
            <div className="xrow">
              <Find value={q} change={query} hint={unknown ? 'Tìm mã hồ sơ, camera…' : undefined} />
              {!unknown && (
                <Sel items={Object.entries(status)} value={state} change={pick} all="Tất cả trạng thái" />
              )}
              {manage && (
                <>
                  <Sel items={['B', 'C1']} value={grade} change={gradeSet} all="Tất cả hạng" />
                  <label className="xrow">
                    <input type="checkbox" checked={missing} onChange={(e) => noPic(e.target.checked)} />
                    Thiếu ảnh
                  </label>
                </>
              )}
              {(q || state || grade || missing) && (
                <Btn kind="plain" onClick={clear}>
                  Xóa lọc
                </Btn>
              )}
            </div>
            {manage ? (
              <Btn icon={ArrowLeftRight} disabled={!ids.length} kind="soft" onClick={() => show('move', ids)}>
                Phân / chuyển khu vực{ids.length ? ' (' + ids.length + ')' : ''}
              </Btn>
            ) : (
              <span className="xmuted">
                {unknown ? 'Sự kiện riêng, không cộng vào tổng lượt thi' : list.length + ' lượt thi'}
              </span>
            )}
          </div>
          {unknown ? (
            <Grid
              cache="unknown"
              columns={[
                'Hồ sơ',
                'Ảnh ghi nhận',
                'Thời gian',
                'Trung tâm',
                'Khu vực',
                'Camera',
                'Trạng thái',
                'Thao tác',
              ]}
              rows={unidentified}
              render={(c) => (
                <>
                  <td>{code(c.id)}</td>
                  <td>
                    <Face live id={c.photo} />
                  </td>
                  <td>{c.time}</td>
                  <td>{c.center}</td>
                  <td>{labelArea(db, c)}</td>
                  <td>{byId(db.areas, c.area)?.camera}</td>
                  <td>
                    <CaseTag c={c} />
                  </td>
                  <td>
                    <Btn kind="soft" icon={FileSearch} onClick={() => open(c)}>
                      Hậu kiểm
                    </Btn>
                  </td>
                </>
              )}
            />
          ) : (
            <Grid
              cache={key}
              columns={
                manage
                  ? ['Thí sinh / SBD', 'Ca thi', 'Phần thi', 'Khu vực dự kiến', 'Trạng thái', 'Thao tác']
                  : [
                      'Thí sinh / SBD',
                      'Ca thi',
                      'Khu vực dự kiến',
                      'Ảnh ghi nhận',
                      'Thời gian',
                      'Độ tương đồng',
                      'Trạng thái',
                      'Thao tác',
                    ]
              }
              rows={list}
              select={manage ? set : null}
              chosen={ids}
              render={(r) => {
                const c = db.cases.find((c) => c.row === r.id && c.stage !== 4);
                return (
                  <>
                    <td>
                      <Person r={r} />
                    </td>
                    <td>
                      {r.shift}
                      {!manage && <small>{r.phase}</small>}
                    </td>
                    {manage && <td>{r.phase}</td>}
                    <td>
                      {labelArea(db, r)}
                      <small>{r.center}</small>
                    </td>
                    {!manage && (
                      <>
                        <td>
                          {r.photo ? (
                            <div className="xrow">
                              <Face live blur={c?.reason === 5} id={r.photo} />
                              <span>
                                {byId(db.areas, r.actual)?.camera}
                                {r.actual !== r.area && (
                                  <small className="xwarn">{areaName(db, r.actual)}</small>
                                )}
                              </span>
                            </div>
                          ) : (
                            '—'
                          )}
                        </td>
                        <td>{r.time || '—'}</td>
                        <td>
                          {r.score ? (
                            <div className={'xscore ' + (r.score > 80 ? 'green' : 'red')}>
                              <b>{r.score}%</b>
                              <span>
                                <i style={{ width: r.score + '%' }} />
                              </span>
                            </div>
                          ) : (
                            '—'
                          )}
                        </td>
                      </>
                    )}
                    <td>
                      <State r={r} />
                      {c && <small>{reasons[c.reason]}</small>}
                    </td>
                    <td>
                      <div className="xrow">
                        {c ? (
                          <Btn kind="soft" onClick={() => open(c)}>
                            Hậu kiểm
                          </Btn>
                        ) : (
                          <Btn kind="plain" onClick={() => show('person', r.id)} icon={Eye}>
                            Chi tiết
                          </Btn>
                        )}
                        {manage && (
                          <Btn
                            kind="plain"
                            title="Phân / chuyển khu vực"
                            icon={ArrowLeftRight}
                            onClick={() => show('move', [r.id])}
                          />
                        )}
                      </div>
                    </td>
                  </>
                );
              }}
            />
          )}
        </section>
      </div>
    </>
  );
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
      matches(q, code(c.id), r?.name, r ? sbd(r.id) : '')
    );
  });
  const filtered = list.filter((c) => !stage || stage == c.stage);
  return (
    <>
      <Title title="Quản lý hậu kiểm">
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
            <Sel all="Tất cả cán bộ" items={staff} value={owner} change={setOwner} />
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
                <small>
                  {c.center} · {c.shift}
                </small>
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
      x.shift === c.shift &&
      ['wait', 'check'].includes(x.state) &&
      !x.photo &&
      matches(q, x.name, sbd(x.id)),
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
        <span className="xsample">Dữ liệu mẫu</span>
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
              {fmtArea(db, c)} · {c.shift} · {c.phase} · {fmt(db.date)}
            </p>
            <div className="xcompare">
              {[
                ['Ảnh ghi nhận', c.photo, (byId(db.areas, c.area)?.camera || '') + ' · ' + c.time],
                ['Ảnh hồ sơ', r?.avatar, r ? r.name + ' · ' + sbd(r.id) : 'Chưa chọn thí sinh'],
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
                <b>{r.score ? 'Độ tương đồng ' + r.score + '%' : r.shift + ' · ' + r.phase}</b>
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
              <p className="xmuted">Cùng trung tâm, ca và phần thi</p>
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
                        {sbd(x.id)} · {labelArea(db, x)}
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
                  {file?.name || 'Đính kèm biên bản mẫu'}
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
                <small>Chỉ dùng tệp mẫu · PDF, PNG, JPG tối đa 800 KB.</small>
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
function Areas() {
  const { db, show, f, filter } = useExam();
  const [q, query] = useState(''),
    [active, set] = useState('');
  const list = db.areas.filter(
    (a) =>
      (!f.center || a.center === f.center) &&
      (!active || a.active === (active === 'yes')) &&
      matches(q, a.name, a.center, a.camera, a.owner, 'KV-' + pad(a.id)),
  );
  return (
    <>
      <Title title="Danh mục khu vực sát hạch">
        <Btn kind="primary" icon={Plus} onClick={() => show('area')}>
          Thêm khu vực
        </Btn>
      </Title>
      <section className="xpanel">
        <div className="xline xbar">
          <div className="xrow">
            <Find hint="Khu vực, camera, cán bộ…" value={q} change={query} />
            <Sel
              all="Tất cả trung tâm"
              value={f.center}
              items={centers}
              change={(center) => filter({ center, area: '' })}
            />
            <Sel
              all="Tất cả trạng thái"
              value={active}
              change={set}
              items={[
                ['yes', 'Hoạt động'],
                ['no', 'Ngừng hoạt động'],
              ]}
            />
          </div>
          <Link className="xlink" to="/org/hierarchy">
            <FolderTree size={16} />
            Cây tổ chức AIOC
          </Link>
        </div>
        <Grid
          cache="areas"
          per={10}
          rows={list}
          columns={[
            'Mã',
            'Tên khu vực',
            'Trung tâm',
            'Phần thi',
            'Camera',
            'Phụ trách',
            'Lượt thi',
            'Hậu kiểm',
            'Trạng thái',
            'Thao tác',
          ]}
          render={(a) => {
            const count = db.rows.filter((r) => r.area === a.id).length,
              pending = db.cases.filter((c) => c.area === a.id && c.stage !== 4).length;
            const jump = () => {
              filter({ ...blank, area: String(a.id), center: a.center });
              for (const key of [
                'people.status',
                'people.grade',
                'people.search',
                'stage',
                'owner',
                'reason',
                'caseSearch',
              ])
                saveSession(key, '');
            };
            return (
              <>
                <td>KV-{pad(a.id)}</td>
                <td>
                  <b>{a.name}</b>
                </td>
                <td>{a.center}</td>
                <td>{a.phase}</td>
                <td>{a.camera || <span className="xwarn">Chưa gán</span>}</td>
                <td>{a.owner}</td>
                <td>
                  <Link className="xlink" onClick={jump} to={base + 'thi-sinh'}>
                    {count} lượt
                  </Link>
                </td>
                <td>
                  <Link className="xlink" onClick={jump} to={base + 'hau-kiem'}>
                    {pending}
                  </Link>
                </td>
                <td>
                  <Tag color={a.active ? 'green' : 'gray'}>{a.active ? 'Hoạt động' : 'Ngừng hoạt động'}</Tag>
                </td>
                <td>
                  <Btn icon={SquarePen} kind="plain" onClick={() => show('area', a.id)}>
                    Sửa
                  </Btn>
                </td>
              </>
            );
          }}
        />
      </section>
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
  const area = type === 'area' && byId(db.areas, data);
  const [values, update] = useState({
    ...{
      center: f.center || centers[0],
      owner: staff[0],
      phase: f.phase || phases[0],
      active: true,
      shift: f.shift || 'Ca 1',
      grade: 'B',
      area: '',
      name: '',
      camera: '',
      note: '',
      reason: '2',
    },
    ...area,
  });
  const [err, error] = useState('');
  const dlg = useRef();
  useEffect(() => {
    const d = dlg.current;
    d.showModal();
    return () => d.close();
  }, []);
  const change = (patch) => {
    error('');
    update({ ...values, ...patch });
  };
  const titles = {
    area: area ? 'Chỉnh sửa khu vực' : 'Thêm khu vực',
    add: 'Thêm thí sinh',
    move: 'Phân / chuyển khu vực',
    person: 'Hồ sơ thí sinh',
    assign: 'Phân công hậu kiểm',
    confirm: 'Xác nhận kết quả hậu kiểm',
    reopen: 'Mở lại hồ sơ',
    zoom: 'Ảnh minh họa',
    finalize: 'Rà soát ca thi',
    review: 'Tạo hồ sơ hậu kiểm',
    reset: 'Khôi phục dữ liệu mẫu',
  };
  const sel = (name, key, items, all, required = true) => (
    <label>
      {name}
      <Sel
        required={required}
        items={items}
        all={all}
        value={values[key]}
        change={(v) => change({ [key]: v, ...(['center', 'phase'].includes(key) ? { area: '' } : {}) })}
        label={name}
      />
    </label>
  );
  const input = (name, key, required = true) => (
    <label>
      {name}
      <input
        type="text"
        maxLength={70}
        required={required}
        value={values[key]}
        onChange={(e) => change({ [key]: e.target.value })}
      />
    </label>
  );
  const note = (
    <label>
      Lý do{' '}
      <textarea required rows={3} value={values.note} onChange={(e) => change({ note: e.target.value })} />
    </label>
  );
  const r = byId(db.rows, data);
  const selected = type === 'move' ? data.map((id) => byId(db.rows, id)) : [];
  const targets = db.areas
    .filter(
      (a) =>
        a.active &&
        (type === 'move'
          ? selected.every((x) => x.center === a.center && x.phase === a.phase)
          : a.center === values.center && a.phase === values.phase),
    )
    .map((a) => [a.id, a.name]);
  const shiftRows = rows.filter((r) => r.shift === values.shift && r.state === 'wait');
  const existing = r && db.cases.find((c) => c.row === r.id && c.stage !== 4);
  const flag = type === 'move' && selected.some((x) => x.area);
  const readOnly = type === 'person' || type === 'zoom';
  const submit = (e) => {
    e.preventDefault();
    const { center, name, phase, shift, grade, owner, active } = values,
      reason = values.note.trim(),
      camera = values.camera.trim(),
      dest = Number(values.area);
    if (['add', 'area'].includes(type) && !name.trim()) return error('Nhập họ tên hoặc tên khu vực.');
    if ((flag || ['reopen', 'review'].includes(type)) && !reason) return error('Cần nhập lý do.');
    if (type === 'area') {
      if (
        db.areas.some(
          (a) =>
            a.id !== area?.id && a.center === center && a.name.toLowerCase() === name.trim().toLowerCase(),
        )
      )
        return error('Tên khu vực đã tồn tại trong trung tâm.');
      if (
        active &&
        camera &&
        db.areas.some((a) => a.id !== area?.id && a.active && a.camera.toLowerCase() === camera.toLowerCase())
      )
        return error('Camera này đang được sử dụng tại khu vực khác.');
      if (
        area &&
        db.rows.some((x) => x.area === area.id) &&
        (!active || area.center !== center || area.phase !== phase)
      )
        return error('Khu vực đang có lượt thi. Hãy điều chuyển trước khi thay đổi.');
    }
    if (type === 'move' && !dest) return error('Chọn khu vực phù hợp.');
    if (type === 'move' && selected.every((x) => x.area === dest))
      return error('Các lượt thi đã ở khu vực này.');
    const ok = save(
      (d) => {
        if (type === 'area') {
          const entry = { center, name: name.trim(), phase, camera, owner, active };
          if (area) Object.assign(byId(d.areas, area.id), entry);
          else d.areas.push({ ...entry, id: d.areas.length + 1 });
        }
        if (type === 'add') {
          const row = {
            id: d.rows.length + 1,
            name: name.trim(),
            center,
            area: dest,
            phase,
            grade,
            shift,
            avatar: null,
            state: 'check',
            log: [],
          };
          d.rows.push(row);
          openCase(d, row, 4);
        }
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
          for (const x of shiftRows) {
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
        if (type === 'reset') Object.assign(d, seed());
      },
      {
        add: 'Đã thêm thí sinh, chờ bổ sung ảnh mẫu',
        assign: 'Đã phân công hồ sơ',
        move: 'Đã cập nhật khu vực',
        confirm: 'Đã ghi nhận kết quả hậu kiểm',
        finalize: 'Đã chuyển ' + shiftRows.length + ' lượt sang hậu kiểm',
      }[type] || 'Đã lưu thay đổi',
    );
    if (ok) {
      close();
      if (type === 'reset') {
        for (const key of Object.keys(sessionStorage))
          if (key.startsWith('exam.')) sessionStorage.removeItem(key);
        location.assign(base + 'theo-doi');
      }
    }
  };
  return (
    <dialog
      className="xdialog"
      ref={dlg}
      aria-label={titles[type]}
      onCancel={close}
      onClick={(e) => {
        if (e.target === dlg.current) close();
      }}
    >
      <form onSubmit={submit}>
        <div className="xline xbar">
          <h2>{titles[type]}</h2>
          <Btn icon={X} title="Đóng" kind="plain" onClick={close} />
        </div>
        <div className="xstack xpad">
          {type === 'area' && (
            <>
              {input('Tên khu vực', 'name')}
              <div className="xfields">
                {sel('Trung tâm', 'center', centers)}
                {sel('Phần thi', 'phase', phases)}
              </div>
              {input('Mã camera nhận diện', 'camera', false)}
              {!values.camera.trim() && <span className="xwarn">Khu vực chưa có camera nhận diện.</span>}
              {sel('Cán bộ phụ trách', 'owner', staff)}
              <label className="xrow">
                <input
                  type="checkbox"
                  checked={values.active}
                  onChange={(e) => change({ active: e.target.checked })}
                />
                Đang hoạt động
              </label>
            </>
          )}
          {type === 'add' && (
            <>
              <p className="xhint">
                Kỳ thi 26-12 · {fmt(db.date)} · SBD {sbd(db.rows.length + 1)}
              </p>
              {input('Họ tên thí sinh mẫu', 'name')}
              <div className="xfields">
                {sel('Hạng thi', 'grade', ['B', 'C1'])}
                {sel('Ca thi', 'shift', ['Ca 1', 'Ca 2'])}
                {sel('Trung tâm', 'center', centers)}
                {sel('Phần thi', 'phase', phases)}
              </div>
              {sel('Khu vực', 'area', targets, 'Chưa phân khu vực', false)}
              <p className="xmuted">
                Hồ sơ thiếu ảnh sẽ vào danh sách hậu kiểm. Chỉ dùng tên giả trong bản demo.
              </p>
            </>
          )}
          {type === 'move' && (
            <>
              <p className="xhint">
                {selected.length} lượt thi · {selected[0].center} · {selected[0].phase}
              </p>
              {selected.slice(0, 6).map((x) => (
                <div className="xline" key={x.id}>
                  <b>{x.name}</b>
                  {labelArea(db, x)}
                </div>
              ))}
              {targets.length ? (
                sel('Khu vực đích', 'area', targets, 'Chọn khu vực')
              ) : (
                <p className="xwarn">Không có khu vực phù hợp. Chọn các lượt cùng trung tâm và phần thi.</p>
              )}
              {selected.some((x) => x.actual) && (
                <p className="xwarn">
                  Lượt đã có ảnh giữ nguyên vị trí ghi nhận. Nếu khác khu vực mới, cần đối soát.
                </p>
              )}
              {flag && note}
            </>
          )}
          {type === 'person' && (
            <>
              <div className="xrow">
                <Face id={r.avatar} />
                <div>
                  <h3>{r.name}</h3>
                  <small>
                    SBD {sbd(r.id)} · Hạng {r.grade}
                  </small>
                </div>
                <State r={r} />
              </div>
              <div className="xhint">
                {fmt(db.date)} · {r.shift} · {r.phase}
                <br />
                {fmtArea(db, r)}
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
                  Phân / chuyển khu vực
                </Btn>
                {!existing && (
                  <Btn kind="soft" icon={FileSearch} onClick={() => show('review', r.id)}>
                    Chuyển hậu kiểm
                  </Btn>
                )}
              </div>
            </>
          )}
          {type === 'review' && (
            <>
              <b>{r.name}</b>
              {sel('Lý do hậu kiểm', 'reason', options(reasons).slice(1))}
              {note}
            </>
          )}
          {type === 'assign' && (
            <>
              <p>Phân công xử lý {data.length} hồ sơ đã chọn.</p>
              {sel('Cán bộ xử lý', 'owner', staff)}
            </>
          )}
          {type === 'confirm' && (
            <>
              <h3>
                {code(data.item)} · {decisions[data.decision]}
              </h3>
              {data.id && <b>{byId(db.rows, data.id)?.name}</b>}
              <p>{data.note}</p>
              {data.linked && data.decision === 0 && (
                <p className="xhint">Đồng thời đóng hồ sơ {code(data.linked)}.</p>
              )}
              <small>Kết quả ban đầu vẫn được lưu trong lịch sử.</small>
            </>
          )}
          {type === 'reopen' && (
            <>
              <p>Mở lại {code(data)} để kiểm tra lại kết luận đã ghi nhận.</p>
              {note}
            </>
          )}
          {type === 'zoom' && <Face {...data} large />}
          {type === 'finalize' && (
            <>
              {sel('Ca thi cần rà soát', 'shift', ['Ca 1', 'Ca 2'])}
              <p className="xhint">
                {f.center || 'Tất cả trung tâm'} · {f.phase || 'Tất cả phần thi'} ·{' '}
                {f.area ? areaName(db, +f.area) : 'Tất cả khu vực'} · {fmt(f.date || db.date)}
              </p>
              <p>
                {shiftRows.length} lượt đang chờ ghi nhận trong phạm vi trên sẽ chuyển sang hậu kiểm. Không tự
                động đánh dấu vắng mặt.
              </p>
            </>
          )}
          {type === 'reset' && (
            <p>
              Xóa các thay đổi và biên bản mẫu của phân hệ sát hạch trên trình duyệt này, sau đó nạp lại dữ
              liệu ban đầu?
            </p>
          )}
          {err && (
            <p role="alert" className="xwarn">
              {err}
            </p>
          )}
        </div>
        {!readOnly && (
          <div className="xfooter">
            <Btn onClick={close}>Hủy</Btn>
            <Btn
              icon={Check}
              kind="primary"
              type="submit"
              disabled={(type === 'finalize' && !shiftRows.length) || (type === 'move' && !targets.length)}
            >
              {type === 'confirm'
                ? 'Xác nhận'
                : type === 'finalize'
                  ? 'Chuyển hậu kiểm'
                  : type === 'reset'
                    ? 'Khôi phục'
                    : 'Lưu thay đổi'}
            </Btn>
          </div>
        )}
      </form>
    </dialog>
  );
}
export default function Exam() {
  const location = useLocation(),
    navigate = useNavigate();
  const [section = 'theo-doi', id] = location.pathname.split('/').slice(2);
  const [db, put] = useState(load),
    [f, set] = useStored('scope', blank),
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
      localStorage.setItem(KEY, JSON.stringify(next));
      put(next);
      notify(msg);
      return true;
    } catch (e) {
      alert(
        e.name === 'QuotaExceededError' ? 'Đã hết bộ nhớ trình duyệt. Hãy giảm kích thước tệp.' : e.message,
      );
      return false;
    }
  };
  const show = (type, data) => setModal({ type, data });
  const filter = (patch) => set({ ...f, ...patch });
  const match = (r) =>
    (!f.center || r.center === f.center) &&
    (!f.shift || r.shift === f.shift) &&
    (!f.phase || r.phase === f.phase) &&
    (!f.date || f.date === db.date);
  const within = (r) => !f.area || r.area == f.area;
  const all = db.rows.filter(match),
    rows = all.filter(within),
    cases = db.cases.filter((c) => match(c) && within(c));
  const open = (c) => navigate(base + 'hau-kiem/' + c.id, { state: { from: location.pathname } });
  const back = () => (location.state?.from ? navigate(-1) : navigate(base + 'hau-kiem'));
  const index = pages.findIndex(([key]) => key === section);
  return (
    <ctx.Provider value={{ db, save, show, f, filter, all, rows, cases, open, back, revision: db }}>
      <div className="examApp">
        <nav className="xnav" aria-label="Quản lý sát hạch">
          {pages.map(([key, name], i) => {
            const I = icons[i];
            return (
              <Link key={key} to={base + key} className={index === i ? 'on' : ''}>
                <I size={17} />
                {name}
                {i === 2 && <em>{db.cases.filter((c) => c.stage !== 4).length}</em>}
              </Link>
            );
          })}
        </nav>
        {index === 1 ? (
          <Roster key="people" manage />
        ) : index === 2 ? (
          id ? (
            <Detail key={id + ':' + byId(db.cases, id)?.log.length} item={byId(db.cases, id)} />
          ) : (
            <Queue />
          )
        ) : index === 3 ? (
          <Areas />
        ) : index === 4 ? (
          <Reports />
        ) : (
          <Roster key="watch" />
        )}
        <div className="xline xfoot">
          <span>Bản mô phỏng · Dữ liệu lưu trên trình duyệt này</span>
          <Btn icon={RotateCcw} kind="plain" onClick={() => show('reset')}>
            Khôi phục dữ liệu mẫu
          </Btn>
        </div>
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
