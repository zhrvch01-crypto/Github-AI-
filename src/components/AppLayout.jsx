import { Outlet } from 'react-router-dom'
import { TopNav } from './TopNav'

// Layout for logged-in pages: top nav, then the page.
export function AppLayout() {
  return (
    <>
      <TopNav />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
        <Outlet />
      </main>
    </>
  )
}
