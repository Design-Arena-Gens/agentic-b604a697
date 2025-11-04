export const metadata = {
  title: "Hypnotic Kaleidoscope Visualizer",
  description: "Audio-reactive kaleidoscope on Canvas with controls"
};

import "./globals.css";

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
