"use client";

import { fetchCategories, PRODUCTS_UPDATED_EVENT } from "@/lib/products";
import {
  Facebook,
  Instagram,
  MessageCircle,
  Twitter,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

export default function Footer() {
  const pathname = usePathname();
  const [categories, setCategories] = useState<string[]>([]);

  useEffect(() => {
    let active = true;
    const loadCategories = async () => {
      const dbCats = await fetchCategories();
      if (!active) return;
      setCategories(dbCats);
    };
    loadCategories();
    window.addEventListener(PRODUCTS_UPDATED_EVENT, loadCategories);
    window.addEventListener("storage", loadCategories);
    return () => {
      active = false;
      window.removeEventListener(PRODUCTS_UPDATED_EVENT, loadCategories);
      window.removeEventListener("storage", loadCategories);
    };
  }, []);

  if (
    pathname === "/admin" ||
    pathname?.startsWith("/admin/") ||
    pathname === "/orders" ||
    pathname?.startsWith("/orders/") ||
    pathname === "/products" ||
    pathname?.startsWith("/products/")
  ) {
    return null;
  }

  const footerSections = [
    {
      title: "Shop Categories",
      links: [
        { href: "/shop", label: "All Collections" },
        ...categories.map((cat) => ({
          href: `/shop?category=${encodeURIComponent(cat)}`,
          label: cat,
        })),
      ],
    },
    {
      title: "Customer Service",
      links: [
        { href: "/contact", label: "Contact Us" },
        { href: "/shipping", label: "Shipping & Delivery" },
        { href: "/returns", label: "Returns & Refunds" },
      ],
    },
    {
      title: "Legal",
      links: [
        { href: "/terms", label: "Terms & Conditions" },
        { href: "/privacy", label: "Privacy Policy" },
        { href: "/cookies", label: "Cookie Policy" },
      ],
    },
  ];

  const socialLinks = [
    { href: "https://instagram.com", icon: Instagram, label: "Instagram" },
    { href: "https://facebook.com", icon: Facebook, label: "Facebook" },
    { href: "https://twitter.com", icon: Twitter, label: "Twitter" },
  ];

  return (
    <footer className="bg-background border-t border-border">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">

        {/* Links Grid */}
        <div className="py-10 sm:py-12 grid grid-cols-2 md:grid-cols-4 gap-8">
          {/* Brand info */}
          <div className="col-span-2 md:col-span-1 space-y-3">
            <Link
              href="/"
              className="text-xl font-black tracking-tight text-foreground"
            >
              DENIM <span className="text-primary">HUB</span>
            </Link>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Curated everyday streetwear, footwear, and lifestyle goods designed with premium comfort in mind.
            </p>
            <div className="flex items-center gap-2 pt-1">
              <a
                href="https://wa.me/254723248077"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-700/10 text-emerald-800 hover:bg-emerald-700/15 dark:text-emerald-300 transition-colors text-xs font-semibold"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                <span>WhatsApp: +254 723248077</span>
              </a>
            </div>
          </div>

          {/* Section columns */}
          {footerSections.map((section) => (
            <div key={section.title} className="space-y-3">
              <h2 className="text-xs font-bold uppercase tracking-wider text-foreground">
                {section.title}
              </h2>
              <ul className="space-y-2">
                {section.links.map((link) => (
                  <li key={link.label}>
                    <Link
                      href={link.href}
                      className="text-xs text-muted-foreground hover:text-primary transition-colors"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Bottom Bar */}
        <div className="py-6 border-t border-border/60 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-muted-foreground">
          <p>© {new Date().getFullYear()} DENIM HUB. All rights reserved.</p>

          <div className="flex items-center space-x-3">
            {socialLinks.map(({ href, icon: Icon, label }) => (
              <a
                key={label}
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                className="p-2.5 rounded-full hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
                aria-label={label}
              >
                <Icon className="h-4 w-4" />
              </a>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
