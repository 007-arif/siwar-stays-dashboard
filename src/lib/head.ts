/** Per-route document head: title, description and share tags. */
export const pageHead = (title: string, description: string) => ({
  meta: [
    { title: `${title} · Siwar Stays` },
    { name: "description", content: description },
    { property: "og:title", content: `${title} · Siwar Stays` },
    { property: "og:description", content: description },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ],
});
