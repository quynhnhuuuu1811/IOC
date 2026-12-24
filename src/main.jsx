import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import App from '@/app/App';
import { applyStoredTheme } from '@/lib/theme';
import '@/styles/index.css';

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 30_000, refetchOnWindowFocus: false, retry: 1 } },
});

const BASE = import.meta.env.BASE_URL || '/';
const ROUTER_BASENAME = BASE.replace(/\/+$/, '') || undefined;

async function enableMocks() {
  // Mặc định bật API giả (MSW). Build với VITE_ENABLE_MOCKS=false khi nối backend thật.
  if (import.meta.env.VITE_ENABLE_MOCKS === 'false') return;
  try {
    const { worker } = await import('@/mocks/browser');
    await Promise.race([
      worker.start({
        onUnhandledRequest: 'bypass',
        quiet: true,
        serviceWorker: { url: `${BASE}mockServiceWorker.js` },
      }),
      new Promise((r) => setTimeout(r, 2500)),
    ]);
  } catch {
    // Dự phòng: api.js đã tự xử lý mock trực tiếp trong bộ nhớ nên không chặn khởi động ứng dụng.
  }
}

applyStoredTheme();
enableMocks().then(() => {
  createRoot(document.getElementById('root')).render(
    <StrictMode>
      <QueryClientProvider client={queryClient}>
        <BrowserRouter basename={ROUTER_BASENAME}><App /></BrowserRouter>
      </QueryClientProvider>
    </StrictMode>,
  );
});
