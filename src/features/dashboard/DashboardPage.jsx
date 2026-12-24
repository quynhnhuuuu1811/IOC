import { useCallback, useEffect } from 'react';
import { Navigate, useSearchParams } from 'react-router-dom';
import CommuneDashboard from './CommuneDashboard';
import OverviewView from './OverviewView';
import SectorView from './SectorView';
import ExamDashboard from './exam/ExamDashboard';
import { IS_DEMO, SECTOR_PICKER } from '@/lib/session';
import { findSector } from './sectors';
import { readSector, saveSector, sectorUrl, validSector } from './sectorChoice';

/**
 * Trang demo: dashboard riêng của từng lĩnh vực (?linhvuc=…&tab=…), hoặc tổng quan (?linhvuc=tat-ca).
 * Không có lĩnh vực thì về lĩnh vực đang xem dở; chưa chọn bao giờ thì về trang chọn.
 * Khi nối backend thật (VITE_ENABLE_MOCKS=false) vẫn dùng dashboard địa bàn cũ.
 */
function DemoDashboard() {
  const [sp, setSp] = useSearchParams();
  const id = validSector(sp.get('linhvuc'));
  const sector = findSector(id);
  useEffect(() => { if (id) saveSector(id); }, [id]);
  const setTab = useCallback((tab) => setSp((prev) => {
    const n = new URLSearchParams(prev);
    if (tab === 'dieuhanh') n.delete('tab'); else n.set('tab', tab);
    return n;
  }, { replace: true }), [setSp]);
  if (!id) { const last = readSector(); return <Navigate to={last ? sectorUrl(last) : SECTOR_PICKER} replace />; }
  if (sector?.layout === 'exam') return <ExamDashboard sector={sector} />;
  return sector ? <SectorView key={sector.id} sector={sector} tab={sp.get('tab') ?? 'dieuhanh'} onTab={setTab} /> : <OverviewView />;
}

export default IS_DEMO ? DemoDashboard : CommuneDashboard;
