import { useNavigate } from "react-router"

// shortcut: only what the registry blocks use (useRouter().push); add more if a block needs it.
export function useRouter() {
  const navigate = useNavigate()
  return { push: (href: string) => navigate(href) }
}
