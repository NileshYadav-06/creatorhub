"use client";

import { useState } from "react";
import TextField from "./TextField";

// A password input that can show what was typed. That prevents
// typing errors better than entering it twice.
export default function PasswordField(props) {
  const [isVisible, setIsVisible] = useState(false);

  return (
    <TextField
      {...props}
      type={isVisible ? "text" : "password"}
      autoCapitalize="none"
      spellCheck={false}
      action={
        <button
          type="button"
          aria-pressed={isVisible}
          aria-label="Show password"
          onClick={() => setIsVisible(!isVisible)}
          className="-my-2 rounded-control px-2 py-2 text-sm text-primary hover:underline"
        >
          {isVisible ? "Hide" : "Show"}
        </button>
      }
    />
  );
}
