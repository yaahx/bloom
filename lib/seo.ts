export function getSiteUrl(): string {
  const raw =
    process.env.NEXT_PUBLIC_SITE_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : "") ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "") ||
    "https://denimhub.co.ke";

  return raw.replace(/\/+$/, "");
}

export const SITE_NAME = "DENIM HUB";
export const SITE_DESCRIPTION =
  "Shop premium streetwear, sneakers, heavyweight t-shirts, fleece hoodies, and everyday accessories at DENIM HUB in Thika, Kenya. Fast countrywide delivery and instant WhatsApp support.";
export const STORE_PHONE = "+254723248077";
export const STORE_EMAIL = "edwinndungu12@gmail.com";
