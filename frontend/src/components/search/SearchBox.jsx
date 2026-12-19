"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import PersonLink from "@/components/profile/PersonLink";
import Button from "@/components/ui/Button";
import CommunityTab from "@/components/ui/CommunityTab";
import { api } from "@/lib/api";
import { addRecentSearch, clearRecentSearches, getRecentSearches } from "@/lib/recentSearches";

const NO_SUGGESTIONS = { users: [], communities: [] };

export default function SearchBox({ initialText = "" }) {
  const [text, setText] = useState(initialText);
  const [isOpen, setIsOpen] = useState(false);
  const [recentSearches, setRecentSearches] = useState([]);
  const [suggestions, setSuggestions] = useState(NO_SUGGESTIONS);
  const search = text.trim();

  // Wait a moment after the last key before asking the server
  useEffect(() => {
    setSuggestions(NO_SUGGESTIONS);
    if (!isOpen || search.length < 2) {
      return;
    }
    let isCurrent = true;
    const timer = setTimeout(async () => {
      try {
        const result = await api.get(`/search/suggestions?${new URLSearchParams({ q: search })}`);
        if (isCurrent) {
          setSuggestions(result);
        }
      } catch {
        // The search still works without suggestions
      }
    }, 250);

    return () => {
      isCurrent = false;
      clearTimeout(timer);
    };
  }, [search, isOpen]);

  function open() {
    setRecentSearches(getRecentSearches());
    setIsOpen(true);
  }

  // Close when the focus leaves the whole box
  function handleBlur(event) {
    if (!event.currentTarget.contains(event.relatedTarget)) {
      setIsOpen(false);
    }
  }

  function handleKeyDown(event) {
    if (event.key === "Escape" && isOpen) {
      event.preventDefault(); // the browser would also clear the text
      setIsOpen(false);
    }
  }

  function clearRecent() {
    clearRecentSearches();
    setRecentSearches([]);
  }

  const { users, communities } = suggestions;
  const hasSuggestions = users.length > 0 || communities.length > 0;
  const showRecent = search === "" && recentSearches.length > 0;

  return (
    <form
      action="/search"
      role="search"
      onSubmit={() => search.length >= 2 && addRecentSearch(search)}
      onBlur={handleBlur}
      onKeyDown={handleKeyDown}
      className="relative"
    >
      <div className="flex gap-2">
        <input
          name="q"
          type="search"
          aria-label="Search people, communities and posts"
          placeholder="Search people, communities, posts"
          value={text}
          onChange={(event) => {
            setText(event.target.value);
            open();
          }}
          onFocus={open}
          minLength={2}
          maxLength={80}
          required
          autoComplete="off"
          className="min-h-11 w-full min-w-0 rounded-control border border-line-strong bg-surface px-3 placeholder:text-muted"
        />
        <Button type="submit">Search</Button>
      </div>

      {isOpen && (showRecent || hasSuggestions) && (
        // tabIndex keeps the focus inside when somebody clicks on an empty part
        <div
          tabIndex={-1}
          className="absolute inset-x-0 top-full z-20 mt-2 rounded-panel border border-line bg-surface p-4 shadow-float"
        >
          {showRecent && (
            <>
              <div className="flex items-center justify-between">
                <p className="font-semibold">Recent searches</p>
                <Button variant="quiet" onClick={clearRecent}>
                  Clear
                </Button>
              </div>
              <ul>
                {recentSearches.map((item) => (
                  <li key={item}>
                    <Link
                      href={`/search?${new URLSearchParams({ q: item })}`}
                      className="flex min-h-11 items-center rounded-control px-2 wrap-anywhere hover:bg-primary-soft"
                    >
                      {item}
                    </Link>
                  </li>
                ))}
              </ul>
            </>
          )}
          {hasSuggestions && (
            <ul aria-label="Suggestions" className="space-y-3">
              {users.map((user) => (
                <li key={user.username} className="flex">
                  <PersonLink person={user} />
                </li>
              ))}
              {communities.map(({ slug, name, hue }) => (
                <li key={slug} className="flex">
                  <CommunityTab name={name} hue={hue} href={`/communities/${slug}`} />
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </form>
  );
}
