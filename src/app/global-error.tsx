"use client";

import * as Sentry from "@sentry/nextjs";
import NextError from "next/error";
import { useEffect } from "react";

export default function GlobalError({ error }: Readonly<{ error: Error & { digest?: string } }>) {
  // Verificar que estamos en el cliente antes de usar hooks
  useEffect(() => {
    if (typeof window !== "undefined" && error) {
      Sentry.captureException(error);
    }
  }, [error]);

  // Durante el build, Next.js puede intentar prerenderizar este componente
  // Retornar un HTML básico sin usar componentes que requieren React
  if (typeof window === "undefined") {
    return (
      <html lang="es">
        <body>
          <div>An error occurred</div>
        </body>
      </html>
    );
  }

  return (
    <html lang="es">
      <body>
        {/* `NextError` is the default Next.js error page component. Its type
        definition requires a `statusCode` prop. However, since the App Router
        does not expose status codes for errors, we simply pass 0 to render a
        generic error message. */}
        <NextError statusCode={0} />
      </body>
    </html>
  );
}