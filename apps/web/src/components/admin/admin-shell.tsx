"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Boxes,
  FolderTree,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Settings,
  ShoppingBag,
  Tags,
  Truck,
  Users,
  X,
} from "lucide-react";
import { BrandLogo } from "@/components/brand/brand-logo";
import { getApiBaseUrl } from "@/lib/api";
import { cn } from "@/lib/utils";

const ADMIN_NAV = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/orders", label: "Orders", icon: ShoppingBag },
  { href: "/admin/products", label: "Products", icon: Package },
  { href: "/admin/categories", label: "Categories", icon: FolderTree },
  { href: "/admin/inventory", label: "Inventory", icon: Boxes },
  { href: "/admin/shipping", label: "Shipping", icon: Truck },
  { href: "/admin/customers", label: "Customers", icon: Users },
  { href: "/admin/discounts", label: "Discounts", icon: Tags },
  { href: "/admin/settings", label: "Settings", icon: Settings },
] as const;

type AuthUser = {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: string;
};

function NavLinks({
  pathname,
  onNavigate,
  compact,
}: {
  pathname: string;
  onNavigate?: () => void;
  compact?: boolean;
}) {
  return (
    <nav className={cn("flex flex-col gap-1", compact ? "p-3" : "p-3")}>
      {ADMIN_NAV.map((item) => {
        const Icon = item.icon;
        const active =
          item.href === "/admin"
            ? pathname === "/admin"
            : pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={cn(
              "flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition",
              active
                ? "bg-green-emerald text-white"
                : "text-white/85 hover:bg-green-emerald hover:text-white"
            )}
          >
            <span className="h-4 w-0.5 rounded-full bg-gold/80" />
            <Icon className="h-4 w-4 shrink-0" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const isLogin = pathname === "/admin/login";
  const [user, setUser] = useState<AuthUser | null>(null);
  const [checking, setChecking] = useState(!isLogin);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  useEffect(() => {
    setMobileNavOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileNavOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [mobileNavOpen]);

  useEffect(() => {
    if (isLogin) {
      setChecking(false);
      return;
    }

    let cancelled = false;
    setChecking(true);

    void (async () => {
      try {
        const response = await fetch(`${getApiBaseUrl()}/api/v1/auth/me`, {
          credentials: "include",
        });
        const json = await response.json();
        if (!response.ok || !json.success || json.data?.user?.role !== "admin") {
          if (!cancelled) {
            setUser(null);
            router.replace(
              `/admin/login?next=${encodeURIComponent(pathname || "/admin")}`
            );
          }
          return;
        }
        if (!cancelled) {
          setUser(json.data.user as AuthUser);
        }
      } catch {
        if (!cancelled) {
          setUser(null);
          router.replace("/admin/login");
        }
      } finally {
        if (!cancelled) setChecking(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [isLogin, pathname, router]);

  async function logout() {
    await fetch(`${getApiBaseUrl()}/api/v1/auth/logout`, {
      method: "POST",
      credentials: "include",
    });
    setMobileNavOpen(false);
    router.replace("/admin/login");
  }

  if (isLogin) {
    return <>{children}</>;
  }

  if (checking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-ivory text-sm text-muted">
        Checking admin session…
      </div>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <div className="h-dvh overflow-hidden bg-ivory text-ink">
      <div className="mx-auto flex h-dvh max-w-[1600px] overflow-hidden">
        <aside className="hidden h-dvh w-64 shrink-0 flex-col overflow-hidden bg-green text-white lg:sticky lg:top-0 lg:flex">
          <div className="border-b border-white/10 px-4 py-5">
            <div className="mx-auto flex h-[4.5rem] w-[4.5rem] items-center justify-center overflow-hidden rounded-md bg-white p-1">
              <BrandLogo href="/admin" size="md" variant="solid" priority />
            </div>
            <p className="mt-3 text-center text-[10px] font-semibold uppercase tracking-[0.22em] text-gold">
              Admin Console
            </p>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto">
            <NavLinks pathname={pathname} />
          </div>
          <div className="mt-auto shrink-0 space-y-2 border-t border-white/10 p-4 text-xs text-white/70">
            <p className="truncate text-white/90">{user.email}</p>
            <Link href="/" className="block hover:text-gold">
              ← View storefront
            </Link>
            <button
              type="button"
              onClick={() => void logout()}
              className="inline-flex items-center gap-2 hover:text-gold"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign out
            </button>
          </div>
        </aside>

        <div className="flex h-dvh min-w-0 flex-1 flex-col overflow-hidden">
          <header className="z-30 flex min-h-16 shrink-0 items-center justify-between gap-3 border-b border-border bg-white px-3 py-3 sm:px-6">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center border border-border text-green lg:hidden"
                aria-label={mobileNavOpen ? "Close menu" : "Open menu"}
                aria-expanded={mobileNavOpen}
                onClick={() => setMobileNavOpen((open) => !open)}
              >
                {mobileNavOpen ? (
                  <X className="h-5 w-5" />
                ) : (
                  <Menu className="h-5 w-5" />
                )}
              </button>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-green">
                  Store Admin
                </p>
                <p className="truncate text-xs text-muted">
                  Signed in as {user.firstName} {user.lastName}
                </p>
              </div>
            </div>
            <Link
              href="/"
              className="shrink-0 text-xs font-semibold uppercase tracking-[0.14em] text-green"
            >
              Store
            </Link>
          </header>

          {mobileNavOpen ? (
            <div className="fixed inset-0 z-40 lg:hidden">
              <button
                type="button"
                aria-label="Close menu"
                className="absolute inset-0 bg-black/40"
                onClick={() => setMobileNavOpen(false)}
              />
              <aside className="absolute inset-y-0 left-0 flex h-dvh w-[min(20rem,88vw)] flex-col overflow-hidden bg-green text-white shadow-xl">
                <div className="flex items-center justify-between border-b border-white/10 px-4 py-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-md bg-white p-1">
                      <BrandLogo href="/admin" size="sm" variant="solid" />
                    </div>
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-gold">
                        Admin Console
                      </p>
                      <p className="mt-1 max-w-[11rem] truncate text-xs text-white/80">
                        {user.email}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    aria-label="Close menu"
                    className="inline-flex h-10 w-10 items-center justify-center text-white"
                    onClick={() => setMobileNavOpen(false)}
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
                <div className="min-h-0 flex-1 overflow-y-auto">
                  <NavLinks
                    pathname={pathname}
                    onNavigate={() => setMobileNavOpen(false)}
                  />
                </div>
                <div className="mt-auto shrink-0 space-y-2 border-t border-white/10 p-4 text-xs text-white/70">
                  <Link
                    href="/"
                    onClick={() => setMobileNavOpen(false)}
                    className="block hover:text-gold"
                  >
                    ← View storefront
                  </Link>
                  <button
                    type="button"
                    onClick={() => void logout()}
                    className="inline-flex items-center gap-2 hover:text-gold"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Sign out
                  </button>
                </div>
              </aside>
            </div>
          ) : null}

          <main className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto p-3 sm:p-6">
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}
