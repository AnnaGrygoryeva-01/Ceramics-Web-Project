"use client";

import { useEffect } from "react";

// Opens the question a link points at, e.g. /faq#delivery from the footer, and
// scrolls to it. Also when the link is followed while already on the FAQ.
export default function FaqHashOpener() {
  useEffect(() => {
    function open() {
      const target = location.hash && document.getElementById(decodeURIComponent(location.hash.slice(1)));
      if (target instanceof HTMLDetailsElement) {
        target.open = true;
        target.scrollIntoView({ block: "start" });
      }
    }
    open();
    window.addEventListener("hashchange", open);
    return () => window.removeEventListener("hashchange", open);
  }, []);

  return null;
}
