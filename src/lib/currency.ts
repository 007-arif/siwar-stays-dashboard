export type CurrencyCode = "EGP" | "USD" | "EUR";

/** All amounts are stored in EGP. Rates are indicative placeholders until an FX feed is wired. */
export const currencies: Record<CurrencyCode, { label: string; perEGP: number }> = {
  EGP: { label: "Egyptian Pound (EGP)", perEGP: 1 },
  USD: { label: "US Dollar (USD)", perEGP: 1 / 50 },
  EUR: { label: "Euro (EUR)", perEGP: 1 / 54 },
};

export const isCurrency = (v: unknown): v is CurrencyCode =>
  v === "EGP" || v === "USD" || v === "EUR";

export function formatMoney(amountEGP: number, currency: CurrencyCode, lang: "en" | "ar"): string {
  const value = amountEGP * currencies[currency].perEGP;
  return new Intl.NumberFormat(lang === "ar" ? "ar-EG-u-nu-latn" : "en-EG", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(value);
}
