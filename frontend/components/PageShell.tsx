import { ReactNode } from "react";
import Navbar from "@/components/Navbar";
import { cn } from "@/lib/utils";

interface PageShellProps {
  children: ReactNode;
  width?: "default" | "medium" | "narrow";
  className?: string;
}

const WIDTHS: Record<NonNullable<PageShellProps["width"]>, string> = {
  default: "max-w-[1200px]",
  medium: "max-w-4xl",
  narrow: "max-w-3xl",
};

export default function PageShell({ children, width = "default", className }: PageShellProps) {
  return (
    <div className="min-h-[100dvh] bg-bg pb-16">
      <Navbar />
      <div className={cn("mx-auto w-full px-4 pt-4 md:pt-6", WIDTHS[width], className)}>
        {children}
      </div>
    </div>
  );
}
