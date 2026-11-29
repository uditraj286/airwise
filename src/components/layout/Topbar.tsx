"use client";

import { Menu, Search } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, type FormEvent } from "react";
import { AccountMenu } from "@/components/layout/AccountMenu";
import { AlertsMenu } from "@/components/layout/AlertsMenu";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { ShareButton } from "@/components/ShareButton";
import { useT } from "@/i18n/useT";
import { useCloudStatus } from "@/lib/firebase/sync";
import { useProfile } from "@/lib/profile/store";

/** Top bar in the reference style: search pill with ⌘F, round share and alert buttons, theme, profile. */
export function Topbar({ onMenu }: { onMenu: () => void }) {
  const t = useT();
  const router = useRouter();
  const { profile } = useProfile();
  const cloud = useCloudStatus();
  const searchId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const signedIn = cloud.state === "ready" && !cloud.isAnonymous;
  // The household's main member is the name the user chose; fall back to the account name before setup.
  const name =
    profile.members[0]?.name ??
    (signedIn ? (cloud.name ?? cloud.email?.split("@")[0]) : undefined) ??
    "Guest";
  const sub = signedIn ? (cloud.email ?? "Signed in") : "Guest · saved on this device";

  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "f" && inputRef.current) {
        e.preventDefault();
        inputRef.current.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const onSearch = (e: FormEvent): void => {
    e.preventDefault();
    const q = inputRef.current?.value.trim() ?? "";
    router.push(q ? `/hacks?q=${encodeURIComponent(q)}` : "/hacks");
  };

  return (
    <header className="panel relative z-20 flex items-center gap-2 px-3 py-3 sm:gap-3 sm:px-5">
      <button
        type="button"
        onClick={onMenu}
        className="grid h-11 w-11 place-items-center rounded-full bg-surface text-ink shadow-card lg:hidden"
        aria-label="Open menu"
      >
        <Menu className="h-5 w-5" aria-hidden="true" />
      </button>

      <form role="search" onSubmit={onSearch} className="hidden min-w-0 flex-1 md:block">
        <label htmlFor={searchId} className="sr-only">
          {t("search_placeholder")}
        </label>
        <div className="flex max-w-md items-center gap-3 rounded-full bg-surface px-5 py-3 shadow-card">
          <Search className="h-[18px] w-[18px] shrink-0 text-muted" aria-hidden="true" />
          <input
            id={searchId}
            ref={inputRef}
            type="search"
            placeholder={t("search_placeholder")}
            className="w-full min-w-0 bg-transparent text-[15px] placeholder:text-muted focus:outline-none"
          />
          <kbd
            className="hidden shrink-0 rounded-md bg-subtle px-2 py-0.5 font-sans text-caption text-muted lg:inline"
            aria-hidden="true"
          >
            ⌘ F
          </kbd>
        </div>
      </form>

      <div className="ml-auto flex items-center gap-2 sm:gap-3">
        <ShareButton variant="icon" />
        <AlertsMenu />
        <ThemeToggle />
        <div className="flex items-center gap-3 pl-1">
          <AccountMenu fallbackInitial={name} />
          <Link href={signedIn ? "/settings" : "/login"} className="hidden min-w-0 leading-tight xl:block">
            <span className="block max-w-[180px] truncate text-[15px] font-semibold">{name}</span>
            <span className="block max-w-[180px] truncate text-caption text-muted">{sub}</span>
          </Link>
        </div>
      </div>
    </header>
  );
}
