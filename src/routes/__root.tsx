import { HeadContent, Outlet, Scripts, createRootRouteWithContext } from "@tanstack/react-router"
import { useEffect } from "react"

import { Devtools } from "~/components/devtools"
import { ModeToggle } from "~/components/mode-toggle"
import { NotFound, RootError } from "~/components/route-states"
import { ThemeProvider } from "~/components/theme-provider"
import { Toaster } from "~/components/ui/sonner"
import type { RouterContext } from "~/router-context"

import styles from "../styles.css?url"

export const Route = createRootRouteWithContext<RouterContext>()({
  head: () => ({
    links: [{ href: styles, rel: "stylesheet" }],
    meta: [
      { charSet: "utf-8" },
      {
        content: "width=device-width, initial-scale=1, viewport-fit=cover",
        name: "viewport",
      },
      {
        content: "A three-phase Pokémon query demo for TanStack Start, Query, and Effect.",
        name: "description",
      },
      { title: "Pokémon Query Phases" },
    ],
  }),
  component: RootDocument,
  errorComponent: RootError,
  notFoundComponent: NotFound,
})

function RootDocument() {
  useEffect(() => {
    if (import.meta.env.DEV) {
      void import("react-grab")
    }
  }, [])

  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <HeadContent />
      </head>
      <body>
        <ThemeProvider defaultTheme="system" storageKey="theme">
          <ModeToggle />
          <Outlet />
          <Toaster position="bottom-right" />
          <Devtools />
        </ThemeProvider>
        <Scripts />
      </body>
    </html>
  )
}
