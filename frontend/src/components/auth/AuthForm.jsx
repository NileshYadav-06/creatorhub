"use client";

import { useEffect, useRef, useState } from "react";
import Button from "@/components/ui/Button";
import Notice from "@/components/ui/Notice";
import { api } from "@/lib/api";

// Sends its fields to the API and opens the next page when it worked.
// "children" is a function that gets the error messages of the fields.
export default function AuthForm({ apiPath, nextPath, submitLabel, children }) {
  const [error, setError] = useState(null);
  const [isSending, setIsSending] = useState(false);
  const formRef = useRef(null);

  // Bring people to the first field they have to change
  useEffect(() => {
    if (error) {
      formRef.current.querySelector("[aria-invalid]")?.focus();
    }
  }, [error]);

  async function handleSubmit(event) {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget));

    setError(null);
    setIsSending(true);
    try {
      await api.post(apiPath, values);
      // Loads the page completely new, so nothing from before the login is left
      // in memory. The button stays busy until then.
      window.location.assign(nextPath);
    } catch (apiError) {
      setError(apiError);
      setIsSending(false);
    }
  }

  return (
    // method="post": if someone submits before JavaScript is ready, the
    // password must not end up in the address bar.
    // noValidate: the server checks the fields, so all messages look the same.
    <form ref={formRef} method="post" noValidate onSubmit={handleSubmit} className="mt-6 space-y-5">
      {error && <Notice isError>{error.message}</Notice>}
      {children(error?.fields ?? {})}
      <Button type="submit" isLoading={isSending} className="w-full">
        {submitLabel}
      </Button>
    </form>
  );
}
