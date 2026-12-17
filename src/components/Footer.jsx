import { REPO_URL } from '../lib/constants'

// Shown on every page, including login and sign-up.
export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white py-4 text-center text-sm text-slate-500">
      <a href={REPO_URL} target="_blank" rel="noreferrer" className="underline hover:text-slate-800">
        Source code on GitHub
      </a>
    </footer>
  )
}
