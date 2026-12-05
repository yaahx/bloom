import { MessageCircle, ShieldCheck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "Privacy Policy for DENIM HUB. Learn how we collect, use, and protect your personal information when you shop with us.",
};

const sections = [
  {
    title: "1. Information We Collect",
    content:
      "When you place an order or contact DENIM HUB, we collect only the details needed to serve you—such as your name, phone number, delivery address, and order notes.",
  },
  {
    title: "2. How We Use Your Information",
    content:
      "We use your information strictly to process and deliver your orders, confirm sizing or stock availability, and provide customer support via phone, email, or WhatsApp.",
  },
  {
    title: "3. Data Sharing",
    content:
      "We do not sell, rent, or trade your personal information. Your details are only shared with trusted delivery partners when necessary to complete your delivery.",
  },
  {
    title: "4. Local Storage & Cookies",
    content:
      "Our website uses essential browser storage to keep your shopping cart and preferences intact while you browse. We do not use intrusive third-party advertising trackers.",
  },
  {
    title: "5. Data Security",
    content:
      "We take reasonable technical and organizational measures to protect your personal details from unauthorized access, loss, or misuse.",
  },
  {
    title: "6. Your Rights & Contact",
    content:
      "You may request to update or remove your order contact details at any time by reaching out to us on WhatsApp at +254 723248077 or via our Contact page.",
  },
];

export default function PrivacyPage() {
  const whatsappUrl = `https://wa.me/254723248077?text=${encodeURIComponent(
    "Hello DENIM HUB! I have a question regarding your Privacy Policy."
  )}`;

  return (
    <div className="bg-background min-h-screen">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-3xl py-10 sm:py-16">
        {/* Header */}
        <header className="pb-8 sm:pb-10 border-b border-border/60">
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary mb-3">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>Privacy</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-extrabold text-foreground tracking-tight">
            Privacy Policy
          </h1>
          <p className="mt-3 text-sm sm:text-base text-muted-foreground max-w-xl leading-relaxed">
            How DENIM HUB handles and protects the personal information you share
            with us when browsing or placing an order.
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
