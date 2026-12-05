import { ClerkProvider } from "@clerk/nextjs";
import "./globals.css";

export const metadata = {
    title: "Skill Aggregator",
    description: "Markdown modular skills builder",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
    return (
        <ClerkProvider>
            <html lang="en">
                <body className="bg-zinc-950 text-zinc-100 antialiased">{children}</body>
            </html>
        </ClerkProvider>
    );
}