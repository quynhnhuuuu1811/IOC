import { useEffect, useState } from 'react';
import { Download, FileSpreadsheet, FileUp } from 'lucide-react';
import clsx from 'clsx';
import { Dialog } from './Dialog';
import { ImportResult, ValidRows } from './ImportResult';
import { FOCUS, TABLE_HEAD } from './parts';

/**
 * Hộp thoại nhập Excel dùng chung: chọn file, xem kết quả kiểm tra và bảng dòng lỗi, rồi mới thêm.
 * read(file) trả về { rows: [{ line, issues, ... }], issues }: issues của file là lỗi chung như thiếu cột, mỗi lỗi là { line, id, column, text }.
 * columns: [{ title, text(row), strong? }]. readKey đổi thì file được kiểm tra lại. stats(dòng hợp lệ) trả về [[nhãn, số]].
 */
export function SheetImport({ title, description, noun, idTitle, required, read, readKey, columns, okText, stats = (good) => [['Thêm mới', good.length]], onTemplate, onSubmit, onClose, children }) {
  const [file, setFile] = useState(null); // { source, rows, issues }
  const [over, setOver] = useState(false);
  const load = async (source) => { if (source) setFile({ source, ...(await read(source)) }); };
  // Chỉ kiểm tra lại khi readKey đổi
  useEffect(() => { load(file?.source); }, [readKey]);

  const good = file?.rows.filter((r) => !r.issues.length) ?? [];
  const bad = file ? file.rows.length - good.length : 0;
  const issues = file ? [...file.issues, ...file.rows.flatMap((r) => r.issues)] : [];
  const broken = file?.issues.length > 0; // lỗi chung của file nên chưa đọc được dòng nào
  const template = <button type="button" onClick={onTemplate} className={clsx(FOCUS, 'inline-flex items-center gap-2 rounded text-[14px] font-medium text-brand-primary hover:underline dark:text-ioc-accent')}><Download size={17} aria-hidden />Tải file mẫu</button>;

  return (
    <Dialog icon={FileUp} size={file ? 'xl' : 'lg'} title={title} description={description} onClose={onClose} onSubmit={() => onSubmit(good)}
      onCancel={file ? () => setFile(null) : undefined} cancelLabel={file ? 'Nhập file khác' : undefined}
      submitLabel={good.length ? `Thêm ${good.length} ${noun}` : `Thêm ${noun}`} submitDisabled={!good.length}>
      {children}
      {!file && (
        <>
          <label onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={(e) => { e.preventDefault(); setOver(false); load(e.dataTransfer.files[0]); }}
            className={clsx('relative flex cursor-pointer flex-col items-center justify-center gap-4 rounded-xl border-2 border-dashed px-6 py-10 text-center transition-colors focus-within:ring-2 focus-within:ring-brand/50', over ? 'border-brand bg-brand/10' : 'border-line-strong hover:border-brand hover:bg-brand/5')}>
            <input type="file" accept=".xlsx" aria-label="Chọn file Excel" onChange={(e) => { load(e.target.files[0]); e.target.value = ''; }} className="absolute inset-0 h-full w-full cursor-pointer opacity-0" />
            <span className="grid h-14 w-14 shrink-0 place-items-center rounded-xl bg-sky-50 text-sky-600 dark:bg-sky-900/40 dark:text-sky-300"><FileSpreadsheet size={28} aria-hidden /></span>
            <span>
              <span className="block text-[15px] font-semibold text-ink">Kéo file Excel vào đây hoặc bấm để chọn</span>
              <span className="mt-0.5 block text-[14px] text-ink-soft">File .xlsx, tối đa 1.000 {noun}</span>
            </span>
          </label>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-[14px] text-ink-soft">Cột bắt buộc: {required}.</p>
            {template}
          </div>
        </>
      )}
      {file && (
        <ImportResult tone={!good.length ? 'danger' : bad ? 'warning' : 'success'}
          title={broken ? 'File chưa đúng mẫu, chưa đọc được dữ liệu' : `Đã kiểm tra ${file.rows.length} dòng: ${good.length} hợp lệ, ${bad} bị lỗi`}
          text={<>{file.source.name}. {broken ? 'Sửa file theo bảng bên dưới rồi nhập lại.' : bad ? 'Dòng lỗi sẽ không được thêm, bạn có thể sửa trong file rồi nhập lại.' : `Bấm Thêm ${good.length} ${noun} để hoàn tất.`}</>}
          stats={broken ? null : [['Tổng số dòng', file.rows.length], ...stats(good), ['Lỗi', bad]]}
          columns={['Dòng', idTitle, 'Cột lỗi', 'Chi tiết nguyên nhân']} issueTitle={broken ? 'Lỗi của file' : `Chi tiết các dòng bị lỗi (${bad})`}
          issues={issues.map((x) => [x.line ?? 'Cả file', x.id, x.column, x.text])}>
          {broken && <div>{template}</div>}
          {good.length > 0 && (
            <ValidRows key={bad > 0} title={`Các dòng hợp lệ (${good.length})`} open={!bad}>
              <table className="w-full text-left text-[13px]">
                <thead className={clsx('sticky top-0', TABLE_HEAD)}><tr>{['Dòng', ...columns.map((c) => c.title), 'Kết quả'].map((h) => <th key={h} scope="col" className="whitespace-nowrap">{h}</th>)}</tr></thead>
                <tbody className="divide-y divide-slate-200/80 dark:divide-ioc-border">
                  {good.map((row) => (
                    <tr key={row.line} className="[&>*]:px-3 [&>*]:py-2.5 [&>*:first-child]:pl-4 [&>*:last-child]:pr-4">
                      <td className="tabular-nums text-slate-500 dark:text-ioc-muted">{row.line}</td>
                      {columns.map((c) => (c.strong
                        ? <td key={c.title} className="min-w-[130px] font-semibold text-slate-900 dark:text-ioc-text">{c.text(row)}</td>
                        : <td key={c.title} className="tabular-nums text-slate-600 dark:text-ioc-muted">{c.text(row)}</td>))}
                      <td className="min-w-[160px] text-slate-900 dark:text-ioc-text">{okText(row)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </ValidRows>
          )}
        </ImportResult>
      )}
    </Dialog>
  );
}
