import { Nunito } from "next/font/google";
import "./globals.css";
import Sidebar from "@/components/Sidebar";

const nunito = Nunito({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700", "800"],
  variable: "--font-nunito",
});

export const metadata = {
  title: "Baymax — Your Personal Assistant",
  description: "Hello! I am Baymax, your personal loyal best friend and proactive daily assistant.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  var localTheme = localStorage.getItem('theme');
                  var isDarkMedia = window.matchMedia('(prefers-color-scheme: dark)').matches;
                  if (localTheme === 'dark' || (!localTheme && isDarkMedia)) {
                    document.documentElement.classList.add('dark');
                  } else {
                    document.documentElement.classList.remove('dark');
                  }
                } catch (e) {}
              })();
            `,
          }}
        />
      </head>
      <body className={nunito.variable} suppressHydrationWarning>
        <div style={{ display: "flex" }}>
          <Sidebar />
          <main className="main-content" style={{ flex: 1 }}>
            {children}
          </main>
        </div>
      </body>
    </html>
  );
}
