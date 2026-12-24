import { useEffect } from 'react';
import { Navigate, useSearchParams } from 'react-router-dom';
import CommuneDashboard from './CommuneDashboard';
import OverviewView from './OverviewView';
import { IS_DEMO, SECTOR_PICKER } from '@/lib/session';
import { findSector } from './sectors';
import { ALL_SECTORS, readSector, saveSector, sectorUrl, validSector } from './sectorChoice';

/**
 * Bộ điều phối /dashboard trong chế độ Demo:
 * - ?linhvuc=<sectorId> → chuyển sang route riêng /<sectorId>/dashboard (giữ nguyên query như ?tab=…)
 * - ?linhvuc=tat-ca → trang Tổng quan tất cả lĩnh vực (OverviewView)
 * - Không có ?linhvuc → quay về lĩnh vực đang xem dở hoặc trang chọn lĩnh vực
 * Khi nối backend thật (VITE_ENABLE_MOCKS=false) vẫn dùng dashboard địa bàn cũ.
 */
function DemoDashboard() {
  const [sp] = useSearchParams();
  const id = validSector(sp.get('linhvuc'));
  useEffect(() => { if (id) saveSector(id); }, [id]);

  if (!id) {
    const last = readSector();
    if (last === ALL_SECTORS) return <OverviewView />;
    return <Navigate to={last ? sectorUrl(last) : SECTOR_PICKER} replace />;
  }

  if (id === ALL_SECTORS) return <OverviewView />;

  if (findSector(id)) {
    const rest = new URLSearchParams(sp);
    rest.delete('linhvuc');
    const qs = rest.toString();
    return <Navigate to={`${sectorUrl(id)}${qs ? `?${qs}` : ''}`} replace />;
  }

  return <Navigate to={SECTOR_PICKER} replace />;
}

export default IS_DEMO ? DemoDashboard : CommuneDashboard;
