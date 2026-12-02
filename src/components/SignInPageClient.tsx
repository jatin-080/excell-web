"use client";

import { useSearchParams } from "next/navigation";
import AuthSignInCard from "@/components/AuthSignInCard";

export default function SignInPageClient() {
  const searchParams = useSearchParams();
  const nextParam = searchParams.get("next") ?? "/practice";
  const errorParam = searchParams.get("error");

  return (
    <AuthSignInCard
      variant="page"
      redirectPath={nextParam}
      initialError={errorParam}
    />
  );
}
