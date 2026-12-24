import { useSnackbar } from '@/components/ui/Snackbar';

/** Thông báo snackbar góc trên phải, trượt từ phải vào, đếm ngược 3s. */
export function useToast() {
  const [show, node] = useSnackbar(3000);
  return [show, node];
}
