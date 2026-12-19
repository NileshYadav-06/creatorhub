import AuthTabs from "@/components/auth/AuthTabs";
import LoginForm from "@/components/auth/LoginForm";
import { getSafeNextPath } from "@/lib/session";

export const metadata = { title: "Log in" };

export default async function LoginPage({ searchParams }) {
  const { next, expired } = await searchParams;

  return (
    <AuthTabs active="login" next={next}>
      <h1 className="text-[1.75rem] font-bold">Welcome back</h1>
      {expired && (
        <p role="status" className="mt-4 rounded-control bg-primary-soft px-4 py-3">
          Your login has ended. Log in again to continue.
        </p>
      )}
      <LoginForm nextPath={getSafeNextPath(next)} />
    </AuthTabs>
  );
}
