import Link from "next/link";
import { NuSignalWord } from "@/components/brand/nusignal-logo";

// TODO: real social URLs.
const FOOTER = {
  designer: "Designed by baucts. Questions? Message baucts on Discord.",
  socials: [
    { label: "Discord", href: "#" },
    { label: "Instagram", href: "#" },
    { label: "X", href: "#" },
    { label: "GitHub", href: "#" },
  ],
};

const link = "-m-3 inline-block p-3 hover:text-[#cfe0ff] focus-visible:outline-2 focus-visible:outline-signal-bright";

export default function Footer() {
  return (
    <footer id="footer" className="flex min-h-svh snap-start snap-always flex-col justify-between gap-16 overflow-hidden bg-void px-4 pt-16 font-display text-signal-bright sm:px-6 lg:px-24">
      <div className="wrap mx-auto flex w-full max-w-[1440px] flex-wrap items-baseline justify-between gap-x-6 gap-y-4 text-lg">
        <p className="text-[#cfe0ff]">{FOOTER.designer}</p>
        <ul className="flex gap-6">
          {FOOTER.socials.map(({ label, href }) => (
            <li key={label}>
              <a href={href} target="_blank" rel="noopener noreferrer" className={link}>{label}</a>
            </li>
          ))}
        </ul>
      </div>
      <NuSignalWord className="wrap mx-auto w-full max-w-[1440px] text-signal" />
      <div className="wrap mx-auto flex w-full max-w-[1440px] justify-between py-6 text-sm">
        <span>© nuSignal</span>
        <Link href="/privacy/" className={`${link} underline underline-offset-4`}>Privacy</Link>
      </div>
    </footer>
  );
}
