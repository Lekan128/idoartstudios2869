import { useEffect } from "react";
import { Link } from "react-router-dom";

const LINKS = [
  { to: "/", label: "Home" },
  { to: "/spot-on-caricature/", label: "Caricature for events" },
  { to: "/styles/", label: "Prices & styles" },
  { to: "/contact/", label: "Contact & book" },
];

/**
 * Rendered for any URL the app doesn't know. Netlify serves this with a real 404
 * status (see the catch-all in netlify.toml), so old or mistyped URLs drop out of
 * Google instead of being indexed as empty "soft 404" pages.
 */
export default function NotFound() {
  useEffect(() => {
    document.title = "Page not found | I Do Art Studios";
  }, []);

  return (
    <div className="mx-auto min-h-[50vh] max-w-3xl px-4 py-16 text-center sm:px-6 sm:py-24">
      <h1 className="text-3xl font-extrabold text-neutral-900 sm:text-4xl">Page not found</h1>
      <p className="mt-4 text-neutral-600">
        This page has moved or no longer exists. Try one of these instead:
      </p>
      <ul className="mt-8 flex flex-wrap justify-center gap-3">
        {LINKS.map((link) => (
          <li key={link.to}>
            <Link
              to={link.to}
              className="inline-block rounded-full bg-pink-50 px-5 py-2 font-semibold text-pink-600 ring-1 ring-pink-100 hover:bg-pink-100"
            >
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
