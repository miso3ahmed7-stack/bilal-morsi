import type { Metadata, Viewport } from "next";
import { Amiri, Amiri_Quran, Aref_Ruqaa, Noto_Naskh_Arabic } from "next/font/google";
import { memorial } from "@/config/memorial";
import { getPhotos } from "@/lib/photos";
import "./globals.css";

const display = Aref_Ruqaa({ variable: "--font-display", subsets: ["arabic"], weight: ["400", "700"] });
const amiri = Amiri({ variable: "--font-amiri", subsets: ["arabic"], weight: ["400", "700"] });
const quran = Amiri_Quran({ variable: "--font-quran", subsets: ["arabic"], weight: "400" });
const naskh = Noto_Naskh_Arabic({ variable: "--font-naskh", subsets: ["arabic"] });

const site = process.env.VERCEL_PROJECT_PRODUCTION_URL;

export async function generateMetadata(): Promise<Metadata> {
  const { hero } = await getPhotos();
  const title = `${memorial.name}، رحمه الله`;
  const description = `${memorial.hero.line} ${memorial.hero.dua}`;
  return {
    metadataBase: new URL(site ? `https://${site}` : "http://localhost:3000"),
    title,
    description,
    openGraph: { title, description, locale: "ar_EG", type: "website", images: hero ? [hero.src] : [] },
  };
}

export const viewport: Viewport = { themeColor: "#04100d" };

// Runs before first paint, so the page never starts moving for someone who asked it not to.
const motionScript = `try{var m=localStorage.getItem("motion")}catch(e){}
document.documentElement.dataset.motion=m||(matchMedia("(prefers-reduced-motion: reduce)").matches?"calm":"full")`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="ar"
      dir="rtl"
      suppressHydrationWarning
      className={`${display.variable} ${amiri.variable} ${quran.variable} ${naskh.variable} antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: motionScript }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
