import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "PrintMate 3D — Professional 3D File Inspector, Mesh Checker & Pre-Slicing Workbench",
  description:
    "Engineering-grade web 3D STL inspection, edge-manifold verification, deterministic print cost estimation, and slicer hand-off workbench.",
  icons: {
    icon: [
      { url: "/favicon-32x32.png", sizes: "32x32", type: "image/png" },
      { url: "/icon.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [
      { url: "/apple-icon.png", sizes: "180x180", type: "image/png" },
    ],
    shortcut: "/favicon.ico",
  },
  keywords: [
    "3D Printing",
    "STL Viewer",
    "Mesh Checker",
    "Watertight STL",
    "3D Print Cost Calculator",
    "OrcaSlicer",
    "Bambu Studio",
    "Cura",
    "CAD",
    "Pre-Slicing",
  ],
  authors: [{ name: "PrintMate AI Engineering" }],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${inter.variable} h-full`}
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              try {
                var savedTheme = localStorage.getItem('printmate_theme') || localStorage.getItem('theme');
                var prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
                if (savedTheme === 'dark' || (!savedTheme && prefersDark)) {
                  document.documentElement.classList.add('dark');
                  document.documentElement.classList.remove('light');
                } else {
                  document.documentElement.classList.add('light');
                  document.documentElement.classList.remove('dark');
                }
              } catch (e) {}
            `,
          }}
        />
      </head>
      <body
        suppressHydrationWarning
        className="min-h-full flex flex-col font-sans selection:bg-orange-500/20 selection:text-orange-950 dark:selection:text-orange-200 antialiased"
      >
        {children}
      </body>
    </html>
  );
}
