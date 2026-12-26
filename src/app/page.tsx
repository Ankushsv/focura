import { redirect } from "next/navigation";
import FocuraLanding from "@/components/landing/FocuraLanding";

export default function RootPage({
  searchParams,
}: {
  searchParams?: { code?: string };
}) {
  if (searchParams?.code) {
    redirect(`/auth/callback?code=${searchParams.code}`);
  }

  return <FocuraLanding />;
}
