"use client";

import { useState } from "react";

// For buttons like "Like": changes at once, before the server has answered, and goes
// back if it failed. "request" gets the new state and returns a promise.
export function useOptimisticToggle(initialIsOn, request) {
  const [isOn, setIsOn] = useState(initialIsOn);
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState(null);

  async function toggle() {
    if (isSending) {
      return; // a second click has to wait, or the two could arrive in the wrong order
    }
    setError(null);
    setIsOn(!isOn);
    setIsSending(true);
    try {
      await request(!isOn);
    } catch (err) {
      setIsOn(isOn);
      setError(err.message);
    } finally {
      setIsSending(false);
    }
  }

  return { isOn, toggle, error };
}
