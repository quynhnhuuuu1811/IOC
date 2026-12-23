import { PageHeader } from '@/components/ui/PageHeader';
import { EmptyState } from '@/components/ui/EmptyState';

const PLANNED = {
  'thiet-bi-camera': 'Danh sách camera theo khu vực; thêm, sửa, xóa, nhập và xuất Excel.',
  'nhat-ky-he-thong': 'Lịch sử đăng nhập và thao tác: thời gian, tài khoản, IP, hành động, đối tượng.',
};

/** Trang khung cho màn hình chưa làm chi tiết */
export default function Placeholder({ page }) {
  return (
    <>
      <PageHeader title={page.label} />
      <div className="card"><EmptyState icon={page.icon} title="Màn hình đang được xây dựng" description={PLANNED[page.key]} /></div>
    </>
  );
}
