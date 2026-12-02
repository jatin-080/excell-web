import type { Metadata } from "next";
import { Suspense } from "react";
import AuthSignInCard from "@/components/AuthSignInCard";
import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar";
import SignInPageClient from "@/components/SignInPageClient";

export const metadata: Metadata = {
  title: "Sign In | EXCELL",
  description:
    "Sign in with Google to sync your practice attempts, bookmarks, and mistake notebook across devices.",
};

export default function SignInPage() {
  return (
    <>
      <Navbar />
      <main
        id="main-content"
        className="flex flex-1 items-center justify-center px-4 py-12 sm:px-6"
      >
        <Suspense fallback={<AuthSignInCard variant="page" />}>
          <SignInPageClient />
        </Suspense>
      </main>
      <Footer />
    </>
  );
}
