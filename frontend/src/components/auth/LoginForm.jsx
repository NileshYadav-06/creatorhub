"use client";

import PasswordField from "@/components/ui/PasswordField";
import TextField from "@/components/ui/TextField";
import AuthForm from "./AuthForm";

// autoComplete tells password managers what belongs where
export default function LoginForm({ nextPath }) {
  return (
    <AuthForm apiPath="/auth/login" nextPath={nextPath} submitLabel="Log in">
      {(errors) => (
        <>
          <TextField name="email" type="email" label="Email" autoComplete="email" error={errors.email} />
          <PasswordField name="password" label="Password" autoComplete="current-password" error={errors.password} />
        </>
      )}
    </AuthForm>
  );
}
