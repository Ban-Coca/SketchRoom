import { BrowserRouter, Route, Routes, Navigate } from 'react-router'
import { AuthPage, RequireAuth, AuthProvider } from './auth'
import { BoardListPage, BoardPage, JoinPage } from './pages'

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<AuthPage key="login" mode="login" />} />
          <Route path="/signup" element={<AuthPage key="signup" mode="signup" />} />
          <Route element={<RequireAuth />}>
            <Route path="/" element={<BoardListPage />} />
            <Route path="/boards/:boardId" element={<BoardPage />} />
            <Route path="/join/:token" element={<JoinPage />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  )
}

export default App
