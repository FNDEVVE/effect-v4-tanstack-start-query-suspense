import { useQueryErrorResetBoundary } from "@tanstack/react-query"
import { Link, type ErrorComponentProps } from "@tanstack/react-router"

import { Button } from "~/components/ui/button"
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "~/components/ui/card"

export function RootError({ error, reset }: ErrorComponentProps) {
  const queryErrorResetBoundary = useQueryErrorResetBoundary()

  const retry = () => {
    queryErrorResetBoundary.reset()
    reset()
  }

  return (
    <main className="grid min-h-dvh place-items-center bg-muted/30 p-6">
      <Card className="w-full max-w-xl rounded-3xl">
        <CardHeader>
          <p className="text-xs font-medium tracking-widest text-destructive uppercase">
            Route error
          </p>
          <CardTitle className="text-2xl">The request left the happy path.</CardTitle>
        </CardHeader>
        <CardContent className="text-sm leading-6 text-muted-foreground">
          {error instanceof Error ? error.message : "An unknown route error occurred."}
        </CardContent>
        <CardFooter className="gap-2">
          <Button onClick={retry} size="default">
            Try again
          </Button>
          <Button nativeButton={false} render={<Link to="/" />} size="default" variant="outline">
            Return home
          </Button>
        </CardFooter>
      </Card>
    </main>
  )
}

export function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center bg-muted/30 p-6">
      <Card className="w-full max-w-xl rounded-3xl">
        <CardHeader>
          <p className="text-xs font-medium tracking-widest text-primary uppercase">
            404 / Not found
          </p>
          <CardTitle className="text-2xl">This route is outside the trace.</CardTitle>
        </CardHeader>
        <CardContent className="text-sm leading-6 text-muted-foreground">
          The demo has one intentional path: the Pokémon query flow on the home route.
        </CardContent>
        <CardFooter>
          <Button nativeButton={false} render={<Link to="/" />} size="default">
            Follow the requests
          </Button>
        </CardFooter>
      </Card>
    </main>
  )
}
