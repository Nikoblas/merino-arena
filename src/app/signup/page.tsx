import { redirect } from "next/navigation";

/** Alta pública desactivada: solo el admin crea usuarios. */
export default function SignupPage() {
  redirect("/login");
}
