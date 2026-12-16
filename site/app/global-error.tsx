'use client'

import NextError from 'next/error'
import { useEffect } from 'react'

export default function GlobalError({
  error,
}: {
  error: Error & { digest?: string }
}) {
  useEffect(() => {
    if (!error.digest && process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN && navigator.doNotTrack !== '1') {
      void import('posthog-js').then(({ default: sdk }) => {
        if (sdk.__loaded) sdk.captureException(error)
      }).catch(() => {})
    }
  }, [error])

  return (
    <html lang="en">
      <body>
        <NextError statusCode={0} />
      </body>
    </html>
  )
}
