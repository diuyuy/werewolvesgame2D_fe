import HomePage from '@/app/HomePage';
import GameScreen from '@/app/games/GameScreen';
import { createBrowserRouter } from 'react-router';

export const router = createBrowserRouter([
  {
    path: '/',
    element: <HomePage />,
  },
  {
    path: '/games',
    element: <GameScreen />,
  },
]);
