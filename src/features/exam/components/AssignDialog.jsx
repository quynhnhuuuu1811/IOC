import { useState } from 'react';
import { UserRoundCheck } from 'lucide-react';
import { Dialog, SelectField } from './Dialog';
import { useErrors } from './useErrors';
import { assignCases, useExamData } from '../data/examStore';

/** Chọn cán bộ phụ trách cho một hoặc nhiều hồ sơ hậu kiểm. ids: mã hồ sơ */
export function AssignDialog({ ids, onClose, onDone }) {
  const { accounts } = useExamData();
  const [owner, setOwner] = useState('');
  const { errors, incomplete, clear, check } = useErrors([owner]);
  return (
    <Dialog icon={UserRoundCheck} title="Phân công hậu kiểm" description={ids.length > 1 ? `${ids.length} hồ sơ đã chọn` : `Hồ sơ ${ids[0]}`} submitLabel="Phân công" incomplete={incomplete} onClose={onClose}
      onSubmit={() => { if (!check({ owner: !owner && 'Vui lòng chọn cán bộ phụ trách.' })) return; assignCases(ids, owner); onDone(owner); }}>
      <SelectField label="Cán bộ phụ trách" required error={errors.owner} value={owner} placeholder="Chọn cán bộ" options={accounts.map((a) => [a.name, `${a.name}, ${a.role.toLowerCase()}`])} onChange={(value) => { setOwner(value); clear('owner'); }} />
    </Dialog>
  );
}
