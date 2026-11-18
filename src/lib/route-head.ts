export function routeHead(title: string, description: string) {
  return {
    meta: [
      { title: `${title} | AutoCare Insight` },
      { name: "description", content: description },
      { property: "og:title", content: `${title} | AutoCare Insight` },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  };
}