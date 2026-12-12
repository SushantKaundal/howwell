import { lazy, Suspense } from 'react';
import { createBrowserRouter } from 'react-router';
import { Layout } from './components/Layout.jsx';
import { Loading } from './components/States.jsx';
import HomePage from './pages/HomePage.jsx';

// Code-split everything except the landing page for a fast first load on phones.
const CreatePage = lazy(() => import('./pages/CreatePage.jsx'));
const TakeQuizPage = lazy(() => import('./pages/TakeQuizPage.jsx'));
const ResultPage = lazy(() => import('./pages/ResultPage.jsx'));
const LeaderboardPage = lazy(() => import('./pages/LeaderboardPage.jsx'));
const ManagePage = lazy(() => import('./pages/ManagePage.jsx'));
const PrivacyPage = lazy(() => import('./pages/PrivacyPage.jsx'));
const TermsPage = lazy(() => import('./pages/TermsPage.jsx'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage.jsx'));

const page = (el) => <Suspense fallback={<Loading />}>{el}</Suspense>;

export const router = createBrowserRouter([
  {
    element: <Layout />,
    children: [
      { path: '/', element: <HomePage /> },
      { path: '/friendship-quiz', element: <HomePage variant="friendship" /> },
      { path: '/best-friend-quiz', element: <HomePage variant="bestFriend" /> },
      { path: '/couple-quiz', element: <HomePage variant="couple" /> },
      { path: '/create', element: page(<CreatePage />) },
      { path: '/q/:slug', element: page(<TakeQuizPage />) },
      { path: '/q/:slug/result/:attemptId', element: page(<ResultPage />) },
      { path: '/q/:slug/leaderboard', element: page(<LeaderboardPage />) },
      { path: '/manage/:slug', element: page(<ManagePage />) },
      { path: '/privacy', element: page(<PrivacyPage />) },
      { path: '/terms', element: page(<TermsPage />) },
      { path: '*', element: page(<NotFoundPage />) },
    ],
  },
]);
