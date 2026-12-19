"use client";

import { useState } from "react";
import Avatar from "@/components/ui/Avatar";

// Invented examples. The page says so below the card.
const communities = [
  {
    name: "Film",
    hue: "lake",
    author: "Maya Okafor",
    text: "First roll through my grandfather's camera. Half of it is light leaks, and I think those are the best frames.",
    replies: [
      { author: "Jonas Lind", text: "Check the foam around the back door. It crumbles after forty years." },
      { author: "Maya Okafor", text: "That was it! Part of me wants to leave it broken." },
    ],
  },
  {
    name: "Bread",
    hue: "marigold",
    author: "Tomás Rivera",
    text: "Day nine with the new starter. It finally doubled overnight, right after I stopped checking it every hour.",
    replies: [
      { author: "Aiko Mori", text: "They know when you're watching." },
      { author: "Priya Nair", text: "What flour do you feed it? Mine only woke up with rye." },
    ],
  },
  {
    name: "Indie games",
    hue: "plum",
    author: "Sam Whitlock",
    text: "I cut the whole crafting system today. Eight months of work, and the game is better without it.",
    replies: [
      { author: "Lena Vogt", text: "Keep it in a folder called “sequel”." },
      { author: "Dev Patel", text: "What did playtesters say that convinced you?" },
    ],
  },
  {
    name: "Balconies",
    hue: "moss",
    author: "Inês Costa",
    text: "Two square metres, facing north, fourth floor. This week: eleven strawberries.",
    replies: [
      { author: "Noor Haddad", text: "North-facing strawberries? Please write down everything you did." },
      { author: "Inês Costa", text: "A white wall behind them and a lot of patience." },
    ],
  },
];

// Example posts under the tabs of their communities.
// The keys work as people expect from tabs: arrows, Home and End.
export default function CommunityDrawer() {
  const [openIndex, setOpenIndex] = useState(0);
  const open = communities[openIndex];

  function handleKeyDown(event) {
    const last = communities.length - 1;
    const targets = {
      ArrowRight: openIndex === last ? 0 : openIndex + 1,
      ArrowLeft: openIndex === 0 ? last : openIndex - 1,
      Home: 0,
      End: last,
    };
    const target = targets[event.key];
    if (target === undefined) {
      return;
    }
    event.preventDefault();
    setOpenIndex(target);
    event.currentTarget.children[target].focus();
  }

  return (
    <div className="min-w-0">
      <div role="tablist" aria-label="Example communities" onKeyDown={handleKeyDown} className="flex items-end gap-1 pl-3">
        {communities.map(({ name, hue }, index) => {
          const isOpen = index === openIndex;
          return (
            <button
              key={name}
              type="button"
              role="tab"
              id={`community-tab-${index}`}
              aria-selected={isOpen}
              aria-controls="community-panel"
              tabIndex={isOpen ? 0 : -1}
              data-hue={hue}
              onClick={() => setOpenIndex(index)}
              className={`whitespace-nowrap rounded-t-[10px] bg-hue px-2.5 pt-2.5 font-display text-sm font-semibold text-on-hue transition-[padding] duration-200 sm:px-4 sm:text-base ${
                isOpen ? "pb-5" : "pb-2 hover:pb-3"
              }`}
            >
              {name}
            </button>
          );
        })}
      </div>

      <div
        role="tabpanel"
        id="community-panel"
        aria-labelledby={`community-tab-${openIndex}`}
        tabIndex={0}
        data-hue={open.hue}
        className="rounded-panel border-2 border-t-8 border-hue bg-surface p-5 sm:min-h-96 sm:p-7"
      >
        <div className="flex items-center gap-3">
          <Avatar name={open.author} />
          <p className="font-semibold">{open.author}</p>
        </div>
        <p className="mt-4 font-display text-[1.375rem] leading-snug sm:text-2xl">{open.text}</p>
        <ul className="mt-6 space-y-4 border-t border-line pt-5">
          {open.replies.map((reply) => (
            <li key={reply.text} className="flex gap-3">
              <Avatar name={reply.author} size="small" />
              <div>
                <p className="text-sm font-semibold">{reply.author}</p>
                <p>{reply.text}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
      <p className="mt-3 text-sm text-muted">Example posts. These people and communities are invented.</p>
    </div>
  );
}
