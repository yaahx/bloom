import { MessageCircle } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Cookie Policy",
  description: "How DENIM HUB uses cookies and browser storage.",
};

const sections = [
  {
    title: "1. Browser Storage",
    content:
      "We use your browser's local storage to remember your shopping cart, your orders on this device and product reviews. This is needed for the shop to work.",
  },
  {
    title: "2. Cookies",
    content:
      "We only set a cookie when a store admin signs in. Customers do not receive any cookies from us.",
  },
  {
    title: "3. No Tracking",
    content:
      "We do not use analytics, advertising or tracking cookies.",
  },
  {
    title: "4. Your Choices",
    content:
      "You can clear cookies and site data in your browser settings at any time. Clearing local storage will empty your cart.",
  },
];

export default function CookiesPage() {
  const whatsappUrl = `https://wa.me/254723248077?text=${encodeURIComponent(
    "Hello DENIM HUB! I have a question regarding your Cookie Policy."
  )}`;

  return (
    <div className="bg-background min-h-screen">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-3xl py-10 sm:py-16">
        {/* Header */}
        <header className="pb-8 sm:pb-10 border-b border-border/60">
          <h1 className="text-3xl sm:text-5xl font-extrabold text-foreground tracking-tight">
            Cookie Policy
          </h1>
          <p className="mt-3 text-sm sm:text-base text-muted-foreground max-w-xl leading-relaxed">
            What cookies and browser storage this website uses.
          </p>
        </header>

        {/* Sections */}
        <section className="divide-y divide-border/60">
          {sections.map((section) => (
            <div key={section.title} className="py-6 space-y-2">
              <h2 className="text-base sm:text-lg font-bold text-foreground tracking-tight">
                {section.title}
              </h2>
              <p className="text-sm text-muted-foreground leading-relaxed">
                {section.content}
              </p>
            </div>
          ))}
        </section>

        {/* Bottom Help & Cross-link */}
        <section className="pt-8 mt-2 border-t border-border/60 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="text-xs text-muted-foreground">
            Also review our{" "}
            <Link
              href="/terms"
              className="text-foreground font-semibold underline underline-offset-4 hover:text-primary transition-colors"
            >
              Terms &amp; Conditions
            </Link>{" "}
            or{" "}
            <Link
              href="/contact"
              className="text-foreground font-semibold underline underline-offset-4 hover:text-primary transition-colors"
            >
              Contact Us
            </Link>
            .
          </div>

          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-emerald-700/10 text-emerald-800 hover:bg-emerald-700/15 dark:text-emerald-300 transition-colors text-xs font-semibold self-start sm:self-auto"
          >
            <MessageCircle className="h-3.5 w-3.5" />
            <span>Questions? Chat on WhatsApp</span>
          </a>
        </section>
      </div>
    </div>
  );
}