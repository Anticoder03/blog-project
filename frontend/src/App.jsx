import { Route, Routes } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import { EmptyState } from './components/States.jsx';
import AuthPage from './pages/AuthPage.jsx';
import BlogDetailPage from './pages/BlogDetailPage.jsx';
import HomePage from './pages/HomePage.jsx';
import ProfilePage from './pages/ProfilePage.jsx';
import WritePage from './pages/WritePage.jsx';

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<HomePage />} />
        <Route path="blogs/:id" element={<BlogDetailPage />} />
        <Route path="write" element={<ProtectedRoute><WritePage /></ProtectedRoute>} />
        <Route path="edit/:id" element={<ProtectedRoute><WritePage /></ProtectedRoute>} />
        <Route path="login" element={<AuthPage mode="login" />} />
        <Route path="register" element={<AuthPage mode="register" />} />
        <Route path="me" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
        <Route path="users/:id" element={<ProfilePage />} />
        <Route
          path="*"
          element={
            <div className="shell page-pad">
              <EmptyState
                title="This page wandered off"
                description="The link may be old, or the story may have moved."
                actionLabel="Back to the journal"
                actionTo="/"
              />
            </div>
          }
        />
      </Route>
    </Routes>
  );
}
