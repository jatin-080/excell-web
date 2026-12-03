"use client";

import Link from "next/link";
import { useEffect } from "react";

export default function GlobalError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: "100dvh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "24px",
          backgroundColor: "#f8f7f5",
          color: "#1e1e1e",
          fontFamily:
            'ui-sans-serif, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
        }}
      >
        <main
          id="main-content"
          style={{
            width: "100%",
            maxWidth: "480px",
            borderRadius: "14px",
            border: "1px solid #e4e4e7",
            backgroundColor: "#ffffff",
            padding: "28px",
            boxSizing: "border-box",
          }}
        >
          <p
            style={{
              margin: "0 0 6px",
              fontSize: "11px",
              fontWeight: 700,
              letterSpacing: "0.08em",
              textTransform: "uppercase",
              color: "#3b5f94",
            }}
          >
            EXCELL
          </p>
          <h1
            style={{
              margin: "0 0 10px",
              fontSize: "20px",
              fontWeight: 700,
              color: "#1e1e1e",
            }}
          >
            Unable to render application shell
          </h1>
          <p
            style={{
              margin: "0 0 20px",
              fontSize: "14px",
              lineHeight: 1.6,
              color: "#52525b",
            }}
          >
            An unexpected application error occurred. Retry loading the route or
            return to the homepage.
          </p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "10px" }}>
            <button
              type="button"
              onClick={() => retry()}
              style={{
                cursor: "pointer",
                borderRadius: "8px",
                border: "none",
                backgroundColor: "#3b5f94",
                color: "#ffffff",
                padding: "9px 16px",
                fontSize: "14px",
                fontWeight: 600,
              }}
            >
              Retry
            </button>
            <Link
              href="/"
              style={{
                display: "inline-block",
                borderRadius: "8px",
                border: "1px solid #e4e4e7",
                backgroundColor: "#f8f7f5",
                color: "#52525b",
                padding: "9px 16px",
                fontSize: "14px",
                fontWeight: 500,
                textDecoration: "none",
              }}
            >
              Go to Home
            </Link>
          </div>
        </main>
      </body>
    </html>
  );
}
