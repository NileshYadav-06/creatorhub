import AuthTabs from "@/components/auth/AuthTabs";
import RegisterForm from "@/components/auth/RegisterForm";
import { getSafeNextPath } from "@/lib/session";

export const metadata = { title: "Create account" };

export default async function RegisterPage({ searchParams }) {
  const { next } = await searchParams;

  return (
    <AuthTabs active="register" next={next}>
      <h1 className="text-[1.75rem] font-bold">Create your account</h1>
      <RegisterForm nextPath={getSafeNextPath(next)} />
    </AuthTabs>
  );
}
