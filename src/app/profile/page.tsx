import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function MyProfileRedirect() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  redirect(`/profile/${user.id}`);
}
