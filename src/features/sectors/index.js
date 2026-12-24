// Danh mục toàn bộ 7 lĩnh vực độc lập — mỗi lĩnh vực có thư mục, Dashboard và bộ trang con riêng biệt.
import { SECTOR_ID as GIAO_DUC_ID, sectorRoutes as giaoDucRoutes } from './giao-duc/routes';
import { SECTOR_ID as Y_TE_ID, sectorRoutes as yTeRoutes } from './y-te/routes';
import { SECTOR_ID as GIAO_THONG_ID, sectorRoutes as giaoThongRoutes } from './giao-thong/routes';
import { SECTOR_ID as NHA_MAY_ID, sectorRoutes as nhaMayRoutes } from './nha-may/routes';
import { SECTOR_ID as CHINH_QUYEN_ID, sectorRoutes as chinhQuyenRoutes } from './chinh-quyen/routes';
import { SECTOR_ID as BAN_LE_ID, sectorRoutes as banLeRoutes } from './ban-le/routes';
import { SECTOR_ID as SAT_HACH_ID, sectorRoutes as satHachRoutes } from './sat-hach/routes';

export const SECTOR_ROUTE_GROUPS = [
  { id: GIAO_DUC_ID, routes: giaoDucRoutes },
  { id: Y_TE_ID, routes: yTeRoutes },
  { id: GIAO_THONG_ID, routes: giaoThongRoutes },
  { id: NHA_MAY_ID, routes: nhaMayRoutes },
  { id: CHINH_QUYEN_ID, routes: chinhQuyenRoutes },
  { id: BAN_LE_ID, routes: banLeRoutes },
  { id: SAT_HACH_ID, routes: satHachRoutes },
];
