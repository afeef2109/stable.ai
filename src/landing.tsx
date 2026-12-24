import { StrictMode } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { LandingPage } from "@/site/LandingPage";
import "./fonts.css";
import "./index.css";

const root = document.getElementById("root")!;
const page = (
  <StrictMode>
    <LandingPage />
  </StrictMode>
);

// Sections fade in while scrolling, unless the visitor is already further down.
if (window.scrollY < window.innerHeight / 2) document.documentElement.classList.add("reveals");

// The built page already contains the finished HTML (scripts/prerender.mjs), so it
// shows before this file arrives. While developing, the root is empty.
if (root.firstElementChild) hydrateRoot(root, page);
else createRoot(root).render(page);

// landing.css leaves out the sections below the screen while the page opens. Work them out
// afterwards, one at a time, so a menu link lands exactly on its section. A link that is
// used earlier brings them all in at once.
const waiting = () => document.querySelectorAll<HTMLElement>("section:not([data-ready])");
const show = (section: HTMLElement) => { section.dataset.ready = ""; };
const showAll = () => waiting().forEach(show);
const idle = (run: () => void) => (window.requestIdleCallback ? window.requestIdleCallback(run, { timeout: 1000 }) : setTimeout(run, 60));
const showNext = () => {
  const [next, ...more] = waiting();
  if (next) show(next);
  if (more.length) idle(showNext);
};

document.addEventListener("click", (e) => {
  if ((e.target as Element).closest?.('a[href^="#"]')) showAll();
}, true);
if (window.location.hash) {
  // The address already names a section, such as /#demo.
  requestAnimationFrame(() => {
    showAll();
    document.getElementById(window.location.hash.slice(1))?.scrollIntoView({ behavior: "instant" });
  });
} else if (document.readyState === "complete") idle(showNext);
else window.addEventListener("load", () => idle(showNext), { once: true });
