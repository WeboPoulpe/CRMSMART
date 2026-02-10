"use client";

import ThemeToggle from "@/components/ui/ThemeToggle";

interface HeaderProps {
  title: string;
}

export default function Header({ title }: HeaderProps) {
  return (
    <header
      className="flex items-center justify-between px-8 py-4 border-b"
      style={{
        borderColor: "var(--border-color)",
        backgroundColor: "var(--background-card)",
      }}
    >
      <h2
        className="text-xl font-semibold"
        style={{ color: "var(--text-primary)" }}
      >
        {title}
      </h2>
      <ThemeToggle />
    </header>
  );
}
