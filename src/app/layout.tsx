import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "DEDSEC AI WORKSPACE | Local-First Intelligence",
  description: "One interface. Every model. Local-first intelligence for software engineering, security research, and autonomous tools.",
  manifest: '/manifest.json',
  icons: {
    icon: [
      { url: '/dedsec-logo.gif', type: 'image/gif' },
      { url: '/web-icon.gif', type: 'image/gif' },
      { url: '/favicon.ico' }
    ],
    shortcut: '/dedsec-logo.gif',
    apple: '/dedsec-logo.gif',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="h-full antialiased" suppressHydrationWarning>
      <head>
        <link rel="manifest" href="/manifest.json" />
        <link rel="icon" type="image/gif" href="/dedsec-logo.gif" />
        <link rel="shortcut icon" type="image/gif" href="/dedsec-logo.gif" />
        <link rel="apple-touch-icon" href="/dedsec-logo.gif" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Black+Ops+One&family=Orbitron:wght@600;700;800;900&family=Permanent+Marker&family=Russo+One&display=swap"
          rel="stylesheet"
        />
        <script
          dangerouslySetInnerHTML={{
            __html: `
              try {
                function applyTheme() {
                  const theme = localStorage.getItem('dedsec_appearance') || 'light';
                  const isDark = theme === 'dark' || (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
                  if (isDark) {
                    document.documentElement.classList.add('dark');
                  } else {
                    document.documentElement.classList.remove('dark');
                  }
                  const contrast = localStorage.getItem('dedsec_contrast');
                  if (contrast === 'high') {
                    document.documentElement.classList.add('high-contrast');
                  } else {
                    document.documentElement.classList.remove('high-contrast');
                  }
                  const accent = localStorage.getItem('dedsec_accent') || 'default';
                  document.documentElement.setAttribute('data-accent', accent);
                }
                applyTheme();
                window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
                  const theme = localStorage.getItem('dedsec_appearance') || 'light';
                  if (theme === 'system') applyTheme();
                });
              } catch (e) {}
            `,
          }}
        />
      </head>
      <body suppressHydrationWarning className="min-h-full flex flex-col bg-white dark:bg-[#121212] text-[#0d0d0d] dark:text-[#ececec]">
        {children}
      </body>
    </html>
  );
}
