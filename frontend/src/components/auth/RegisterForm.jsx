"use client";

import PasswordField from "@/components/ui/PasswordField";
import TextField from "@/components/ui/TextField";
import AuthForm from "./AuthForm";

export default function RegisterForm({ nextPath }) {
  return (
    <AuthForm apiPath="/auth/register" nextPath={nextPath} submitLabel="Create account">
      {(errors) => (
        <>
          <TextField
            name="displayName"
            label="Name"
            hint="Shown next to your posts. It doesn't have to be your real name."
            autoComplete="name"
            error={errors.displayName}
          />
          <TextField
            name="username"
            label="Username"
            hint="3 to 20 letters, numbers or _. This becomes the address of your profile."
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            error={errors.username}
          />
          <TextField
            name="email"
            type="email"
            label="Email"
            hint="Only for logging in. Other people can't see it."
            autoComplete="email"
            error={errors.email}
          />
          <PasswordField
            name="password"
            label="Password"
            hint="At least 10 characters. There is no reset by email yet, so keep it safe."
            autoComplete="new-password"
            error={errors.password}
          />
        </>
      )}
    </AuthForm>
  );
}
