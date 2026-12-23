"use client";

import Link from "next/link";
import "./globals.css";

export default function GlobalError({ retry }) {
  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col items-center justify-center gap-5 px-6 text-center">
        <h1 className="text-3xl font-bold">Something went wrong</h1>
        <p>Please try again, or return to the home page.</p>
        <div className="flex flex-wrap justify-center gap-3">
          <button className="inline-flex min-h-12 w-full items-center justify-center rounded-full bg-brand px-6 text-sm font-medium text-white transition-colors duration-300 hover:bg-brand-light focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-light active:scale-[0.97] motion-reduce:transition-none sm:w-auto" onClick={() => retry()} type="button">
            Try again
          </button>
          <Link className="inline-flex min-h-12 w-full items-center justify-center rounded-full bg-brand px-6 text-sm font-medium text-white transition-colors duration-300 hover:bg-brand-light focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-light active:scale-[0.97] motion-reduce:transition-none sm:w-auto" href="/">
            Home
          </Link>
        </div>
      </body>
    </html>
  );
}
