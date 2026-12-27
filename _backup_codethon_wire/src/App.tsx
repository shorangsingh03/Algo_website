import { useCallback, useEffect, useState } from "react"
import Demo from "./demo"

export default function App() {
  const [pathname, setPathname] = useState<string>(() =>
    typeof window !== "undefined" ? window.location.pathname : "/",
  )

  useEffect(() => {
    const onPopState = () => setPathname(window.location.pathname)
    window.addEventListener("popstate", onPopState)
    return () => window.removeEventListener("popstate", onPopState)
  }, [])

  const navigate = useCallback((to: string) => {
    if (window.location.pathname !== to) {
      window.history.pushState({}, "", to)
    }
    setPathname(to)
    window.scrollTo(0, 0)
  }, [])

  return <Demo onNavigate={navigate} />
}
