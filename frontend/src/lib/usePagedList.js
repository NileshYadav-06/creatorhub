"use client";

import { useState } from "react";
import { api } from "./api";

// For lists that load more on request. The first page comes from the server.
// "key" is the field that is different for every item, for example "username".
export function usePagedList(apiPath, firstPage, key) {
  const [items, setItems] = useState(firstPage.items);
  const [nextCursor, setNextCursor] = useState(firstPage.nextCursor);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  async function loadMore() {
    setError(null);
    setIsLoading(true);
    try {
      const separator = apiPath.includes("?") ? "&" : "?";
      const page = await api.get(`${apiPath}${separator}cursor=${nextCursor}`);
      setItems((current) => {
        // In lists sorted by a number, an item can move while people are reading
        const known = new Set(current.map((item) => item[key]));
        return [...current, ...page.items.filter((item) => !known.has(item[key]))];
      });
      setNextCursor(page.nextCursor);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  }

  function removeItem(value) {
    setItems((current) => current.filter((item) => item[key] !== value));
  }

  function changeItem(value, changes) {
    setItems((current) => current.map((item) => (item[key] === value ? { ...item, ...changes } : item)));
  }

  const isEmpty = items.length === 0 && !nextCursor;
  return { items, isEmpty, hasMore: nextCursor !== null, isLoading, error, loadMore, removeItem, changeItem };
}
