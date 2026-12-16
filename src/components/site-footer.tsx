import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="border-t border-border bg-background">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-12">
        <Link
          href="/brand"
          className="text-sm text-brand-orange hover:underline"
        >
          Brand kit
        </Link>
        <div className="text-center text-sm text-[var(--color-text-muted)] md:text-right">
          <p>&copy; {new Date().getFullYear()} Jesse Peplinski.</p>
        </div>
      </div>
    </footer>
  );
}
