import "./globals.css";
export const metadata = { title: "Plot Twist | The Vanished Laureate", description: "An interactive detective mystery" };
export default function RootLayout({ children }) { return <html lang="en"><body>{children}{process.env.NEXT_PUBLIC_DEMO_MODE !== "false" && <span className="demo-badge">LOCAL DEMO MODE</span>}</body></html>; }
