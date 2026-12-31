export const site = {
  name: "Christian van de Weerd",
  role: "Senior frontend developer",
  description:
    "Christian van de Weerd is senior frontend developer en werkt met React, Next.js, TypeScript en Vercel. Deze site laat zijn eigen architectuur zien.",
  github: "https://github.com/jcvandeweerd",
  repo: "https://github.com/jcvandeweerd/nextjs-lab",
} as const;

const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;
export const siteUrl = new URL(host ? `https://${host}` : "http://localhost:3000");
