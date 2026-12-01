import type { ReactNode } from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ToolsNav from "@/components/ToolsNav";

export default function ToolsLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <Navbar />
      <main id="main-content" className="flex-1">
        <ToolsNav />
        {children}
      </main>
      <Footer />
    </>
  );
}
