import { redirect } from "next/navigation";
import Landing from "@/components/landing/Landing";

export default function LandingPage({
  searchParams,
}: {
  searchParams?: { code?: string };
}) {
  if (searchParams?.code) {
    redirect(`/auth/callback?code=${searchParams.code}`);
  }

  return <Landing />;
}
