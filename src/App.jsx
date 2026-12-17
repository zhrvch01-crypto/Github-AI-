import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './auth/AuthProvider'
import { GuestRoute } from './auth/GuestRoute'
import { ManagerRoute } from './auth/ManagerRoute'
import { ProtectedRoute } from './auth/ProtectedRoute'
import { AppLayout } from './components/AppLayout'
import { Footer } from './components/Footer'
import { DashboardPage } from './pages/DashboardPage'
import { LoginPage } from './pages/LoginPage'
import { MyUseCasesPage } from './pages/MyUseCasesPage'
import { ReviewPage } from './pages/ReviewPage'
import { SignupPage } from './pages/SignupPage'

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <div className="flex min-h-screen flex-col bg-slate-50">
          <div className="flex flex-1 flex-col">
            <Routes>
              {/* Only for visitors who are not logged in */}
              <Route element={<GuestRoute />}>
                <Route path="/login" element={<LoginPage />} />
                <Route path="/signup" element={<SignupPage />} />
              </Route>

              {/* Only for logged-in users, with the top nav */}
              <Route element={<ProtectedRoute />}>
                <Route element={<AppLayout />}>
                  <Route path="/my-use-cases" element={<MyUseCasesPage />} />

                  {/* Only for managers; others go to /my-use-cases */}
                  <Route element={<ManagerRoute />}>
                    <Route path="/review" element={<ReviewPage />} />
                    <Route path="/dashboard" element={<DashboardPage />} />
                  </Route>
                </Route>
              </Route>

              {/* Everything else goes to the main page (which redirects to /login if needed) */}
              <Route path="*" element={<Navigate to="/my-use-cases" replace />} />
            </Routes>
          </div>
          <Footer />
        </div>
      </BrowserRouter>
    </AuthProvider>
  )
}

export default App
