import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './auth/AuthProvider'
import { GuestRoute } from './auth/GuestRoute'
import { ProtectedRoute } from './auth/ProtectedRoute'
import { LoginPage } from './pages/LoginPage'
import { MyUseCasesPage } from './pages/MyUseCasesPage'
import { SignupPage } from './pages/SignupPage'

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Only for visitors who are not logged in */}
          <Route element={<GuestRoute />}>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/signup" element={<SignupPage />} />
          </Route>

          {/* Only for logged-in users */}
          <Route element={<ProtectedRoute />}>
            <Route path="/my-use-cases" element={<MyUseCasesPage />} />
          </Route>

          {/* Everything else goes to the main page (which redirects to /login if needed) */}
          <Route path="*" element={<Navigate to="/my-use-cases" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}

export default App
