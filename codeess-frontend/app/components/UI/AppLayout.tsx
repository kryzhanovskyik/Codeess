import { ReactNode } from "react";
import Sidebar from "./Sidebar";

interface AppLayoutProps {
  children: ReactNode;
}

export default function AppLayout({ children }: AppLayoutProps) {
  return (
    <div className="flex min-h-screen" style={{ background: "var(--bg)" }} suppressHydrationWarning>
      <Sidebar />
      <div className="flex-1" style={{ marginLeft: "var(--sidebar-width)" }} suppressHydrationWarning>
        {children}
      </div>
    </div>
  );
}
