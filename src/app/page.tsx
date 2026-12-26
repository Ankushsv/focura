import { redirect } from "next/navigation";

export default function RootPage({
  searchParams,
}: {
  searchParams?: { code?: string };
}) {
  if (searchParams?.code) {
    redirect(`/auth/callback?code=${searchParams.code}`);
  }

  // Redirect directly to the app workspace — bypass website marketing landing page
  redirect("/app");
}
