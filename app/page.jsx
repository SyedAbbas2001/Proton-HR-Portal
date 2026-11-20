import { redirect } from "next/navigation";

// Send the home page straight to the dashboard
export default function Home() {
  redirect("/dashboard");
}
