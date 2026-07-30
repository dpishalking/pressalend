import { Suspense } from "react";
import { AdminLoginForm } from "@/components/admin/AdminLoginForm";

export default function AdminLoginPage() {
  return (
    <Suspense
      fallback={
        <main className="paper-texture grid min-h-screen place-items-center">
          <p>Загрузка…</p>
        </main>
      }
    >
      <AdminLoginForm needsSetup={!process.env.ADMIN_PASSWORD_HASH} />
    </Suspense>
  );
}
