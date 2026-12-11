import { MessageCircle } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Returns & Refunds Policy",
  description: "Returns, refunds and cancellations at DENIM HUB.",
};

const sections = [
  {
    title: "1. Your Rights",
    content:
      "This policy does not limit your rights under Kenyan consumer protection law, including the right to goods that are as described and of acceptable quality.",
  },
  {
    title: "2. Damaged, Defective or Wrong Items",
    content:
      "If you receive an item that is damaged, faulty or not what you ordered, tell us as soon as possible. We will arrange a replacement, repair or refund as appropriate.",
  },
  {
    title: "3. How to Request a Return or Refund",
    content:
      "Message us on WhatsApp at +254 723248077 or use our Contact page. Please share your order number and a photo of the item if possible.",
  },
  {
    title: "4. Refunds",
    content:
      "Once your return is approved, we will tell you how and when your refund will be made.",
  },
  {
    title: "5. Cancelling an Order",
    content:
      "To cancel an order, contact us as soon as possible. If it has not been dispatched yet, we will do our best to cancel it.",
  },
];

export default function ReturnsPage() {
  const whatsappUrl = `https://wa.me/254723248077?text=${encodeURIComponent(
    "Hello DENIM HUB! I have a question regarding your Returns & Refunds Policy."
  )}`;

  return (
    <div className="bg-background min-h-screen">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-3xl py-10 sm:py-16">
        {/* Header */}
        <header className="pb-8 sm:pb-10 border-b border-border/60">
          <h1 className="text-3xl sm:text-5xl font-extrabold text-foreground tracking-tight">
            Returns & Refunds Policy
          </h1>
          <p className="mt-3 text-sm sm:text-base text-muted-foreground max-w-xl leading-relaxed">
            How returns, refunds and cancellations work at DENIM HUB.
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