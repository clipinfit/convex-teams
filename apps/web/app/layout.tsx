import { RootProvider } from "fumadocs-ui/provider/next";
import type { Metadata } from "next";
import { Gabarito, Spline_Sans, Spline_Sans_Mono } from "next/font/google";
import "./global.css";

const display = Gabarito({ subsets: ["latin"], variable: "--font-display" });
const body = Spline_Sans({ subsets: ["latin"], variable: "--font-body" });
const code = Spline_Sans_Mono({ subsets: ["latin"], variable: "--font-code" });

const title = "convex-teams: teams for your Convex app";
const description =
  "A Convex component for teams, roles, invitations and seat limits. Open source under Apache-2.0.";

export const metadata: Metadata = {
  metadataBase: new URL("https://convex-teams.vercel.app"),
  title: { default: title, template: "%s · convex-teams" },
  description,
  openGraph: { siteName: "convex-teams", type: "website" },
  twitter: { card: "summary_large_image" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${display.variable} ${body.variable} ${code.variable}`}
      suppressHydrationWarning
    >
      <body>
        <RootProvider>{children}</RootProvider>
      </body>
    </html>
  );
}
