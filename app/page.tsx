import { redirect } from "next/navigation";
import { LABS } from "@/lib/labs";

export default function Home() {
  redirect(`/${LABS[0].slug}`);
}
