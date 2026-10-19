import { Toaster } from '@/components/Toast';
import { router } from '@/router/router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { RouterProvider } from 'react-router/dom';

const queryClient = new QueryClient();

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
      {/* 라우트가 바뀌어도(강퇴 후 홈 이동 등) 알림이 남도록 라우터 밖에 둔다. */}
      <Toaster />
    </QueryClientProvider>
  );
}

export default App;
