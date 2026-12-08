import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { AUTHOR, ease } from "./ui";
import { GitHubLogo, LinkedInLogo, XLogo } from "./BrandIcons";

/**
 * A quiet "built by" strip under the latest answer. It is the maker's own note, so it says "Built by", not "Ad".
 * Edit the line below; the links come from AUTHOR in ui.jsx (a link with no URL is simply left out).
 *
 * Each social button is a soft pastel tile with the brand's logo; on hover it fills with the brand colour.
 */
const SOCIALS = [
  { key: "linkedin", label: "LinkedIn", Logo: LinkedInLogo, url: () => AUTHOR.url, soft: "bg-sky/[.14] text-[#0a66c2]", hover: "hover:bg-[#0a66c2] hover:text-white" },
  { key: "github", label: "GitHub", Logo: GitHubLogo, url: () => AUTHOR.github, soft: "bg-lilac/[.18] text-ink", hover: "hover:bg-ink hover:text-white" },
  { key: "x", label: "X", Logo: XLogo, url: () => AUTHOR.x, soft: "bg-sun/[.28] text-ink", hover: "hover:bg-ink hover:text-white" },
];

export default function MakerCard({ onShown }) {
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    onShown?.();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const first = AUTHOR.name.split(" ")[0];

  return (
    <AnimatePresence>
      {!hidden && (
        <motion.aside
          aria-label={`About the maker, ${AUTHOR.name}`}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, height: 0, marginTop: 0, transition: { duration: 0.3, ease } }}
          transition={{ duration: 0.6, ease, delay: 0.1 }}
          className="mt-4 flex items-center justify-between gap-3 rounded-[20px] bg-white/70 py-2.5 pl-4 pr-2 shadow-[0_0_0_1px_rgb(var(--ink)/.06)] backdrop-blur-sm sm:flex-wrap sm:gap-x-4 sm:gap-y-2.5 sm:py-2"
        >
          <p className="flex min-w-0 items-center gap-2.5 text-[13.5px] leading-snug text-dim">
            <span className="relative flex h-2 w-2 shrink-0 max-[359px]:hidden" aria-hidden="true">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-mint opacity-60" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-mint" />
            </span>
            <span className="min-w-0 whitespace-nowrap max-[359px]:text-[12.5px] sm:whitespace-normal">
              <span className="block font-semibold text-ink sm:inline">Built by {first}</span>
              <span className="mx-1.5 hidden text-faint sm:inline">·</span>
              <span className="block text-[12.5px] sm:inline sm:text-[13.5px]">
                <span className="sm:hidden">Open to work</span>
                <span className="hidden sm:inline">open to full-time roles &amp; freelance work</span>
              </span>
            </span>
          </p>

          <span className="flex shrink-0 items-center gap-1.5 max-[359px]:gap-1">
            {SOCIALS.filter((s) => s.url()).map(({ key, label, Logo, url, soft, hover }) => (
              <motion.a
                key={key}
                href={url()}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${first} on ${label}`}
                title={label}
                whileHover={{ y: -3, rotate: -4 }}
                whileTap={{ scale: 0.92 }}
                transition={{ type: "spring", stiffness: 420, damping: 16 }}
                className={`grid h-10 w-10 place-items-center rounded-[14px] transition-colors duration-300 max-[359px]:h-9 max-[359px]:w-9 ${soft} ${hover}`}
              >
                <Logo />
              </motion.a>
            ))}
            <button
              onClick={() => setHidden(true)}
              aria-label="Dismiss"
              className="grid h-8 w-8 max-[359px]:h-7 max-[359px]:w-7 sm:ml-0.5 place-items-center rounded-full text-faint transition-colors hover:bg-ink/[.07] hover:text-ink"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </span>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
