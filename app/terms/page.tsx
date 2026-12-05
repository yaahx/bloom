import { FileText, MessageCircle } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Terms & Conditions",
  description:
    "Terms and Conditions for shopping at DENIM HUB. Simple, clear guidelines on orders, pricing, delivery, and store usage.",
};

const sections = [
  {
    title: "1. Acceptance of Terms",
    content:
      "By accessing or placing an order through the DENIM HUB website or via our official WhatsApp channel, you agree to be bound by these Terms & Conditions. If you do not agree with any part of these terms, please refrain from using our services.",
  },
  {
    title: "2. Products & Availability",
    content:
      "All items displayed on DENIM HUB are subject to availability. We make every effort to display accurate product descriptions, sizing details, and images, though slight variations in color or finish may occur depending on your screen.",
  },
  {
    title: "3. Pricing & Payment",
    content:
      "All prices are listed in Kenyan Shillings (KES) and are subject to change without prior notice. Orders are confirmed once payment details are verified with our team via checkout or our official WhatsApp number (+254 723248077).",
  },
  {
    title: "4. Orders & Delivery",
    content:
      "You agree to provide accurate contact and delivery details when placing an order. Delivery timelines vary by location across Kenya, and our team will communicate dispatch and pickup updates directly with you.",
  },
  {
    title: "5. Intellectual Property",
    content:
      "All brand names, logos, product photography, and site content belong to DENIM HUB and may not be copied, reproduced, or used commercially without our prior written permission.",
  },
  {
    title: "6. Changes to Terms",
    content:
      "DENIM HUB reserves the right to update these Terms & Conditions at any time. Continued use of the website after changes are posted constitutes acceptance of the updated terms.",
  },
];

export default function TermsPage() {
  const whatsappUrl = `https://wa.me/254723248077?text=${encodeURIComponent(
    "Hello DENIM HUB! I have a question regarding your Terms & Conditions."
  )}`;

  return (
    <div className="bg-background min-h-screen">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-3xl py-10 sm:py-16">
        {/* Header */}
        <header className="pb-8 sm:pb-10 border-b border-border/60">
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary mb-3">
            <FileText className="h-3.5 w-3.5" />
            <span>Legal</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-extrabold text-foreground tracking-tight">
            Terms &amp; Conditions
          </h1>
          <p className="mt-3 text-sm sm:text-base text-muted-foreground max-w-xl leading-relaxed">
            Clear, straightforward terms governing your use of DENIM HUB and the
            orders you place with us.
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
              href="/privacy"
              className="text-foreground font-semibold underline underline-offset-4 hover:text-primary transition-colors"
            >
              Privacy Policy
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
            className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-[#25D366]/10 text-[#25D366] hover:bg-[#25D366]/20 transition-colors text-xs font-semibold self-start sm:self-auto"
          >
            <MessageCircle className="h-3.5 w-3.5" />
            <span>Questions? Chat on WhatsApp</span>
          </a>
        </section>
      </div>
    </div>
  );
}
