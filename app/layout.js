import I18nProvider from './I18nProvider'; // Import the bridge!

export const metadata = {
  title: "My CFAC Portal",
  description: "Contemporary Foundation For Art and Craft Digital Portal",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script src="https://cdn.tailwindcss.com"></script>
        {/* PRELOADS: Forces the browser to download the logos instantly, stopping lag */}
        <link rel="preload" href="/logo.png" as="image" />
        <link rel="preload" href="/logo 2.png" as="image" />
      </head>
      {/* Set base background to dark blue */}
      <body className="antialiased text-slate-900 bg-[#0f172a]" suppressHydrationWarning>
        
        {/* Wrap children with the Translation Provider */}
        <I18nProvider>
            {children}
        </I18nProvider>

      </body>
    </html>
  );
}