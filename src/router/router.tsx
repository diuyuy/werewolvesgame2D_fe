import HomePage from '@/app/HomePage';
import AdminPage from '@/app/admin/AdminPage';
import RoomPage from '@/app/games/RoomPage';
import { createBrowserRouter } from 'react-router';

export const router = createBrowserRouter([
  {
    path: '/',
    element: <HomePage />,
  },
  {
    path: '/games',
    element: <RoomPage />,
  },
  {
    path: '/admin',
    element: <AdminPage />,
  },
]);
