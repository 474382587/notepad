import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { LoginForm } from "@/components/AuthForms";
import Link from "next/link";

export default async function LoginPage() {
  const session = await getSession();
  if (session) redirect("/dashboard");

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-brand">
          <span className="brand-mark">N</span>
          <h1>Notepad</h1>
          <p>Self-hosted Excalidraw workspace</p>
        </div>
        <LoginForm />
        <p className="auth-switch">
          No account? <Link href="/register">Create one</Link>
        </p>
      </div>
    </div>
  );
}
