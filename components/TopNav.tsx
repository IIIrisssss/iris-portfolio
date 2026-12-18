"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLanguage } from "./LanguageProvider";
import { LogoMark } from "./LogoMark";
import { NavLangSwitch } from "./NavLangSwitch";
import { NavMetaRow } from "./NavMetaRow";

import "./floema-nav.css";

export function TopNav() {
  const pathname = usePathname();
  const { locale } = useLanguage();
  const isCreativeCaseStudy = /^\/creative\/[^/]+$/.test(pathname ?? "")
    || pathname === "/creative/manekineko-meme/workbench"
    || pathname === "/creative/manekineko-meme/workbench/config"
    || pathname === "/creative/manekineko-meme/agent-workbench";

  // Temporarily hide nav on creative case-study pages.
  if (isCreativeCaseStudy) {
    return null;
  }

  const handleLogoClick = (event: React.MouseEvent<HTMLAnchorElement>) => {
    if (pathname !== "/" || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (location.hash) history.pushState(null, "", "/");
    window.scrollTo({top: 0});
  };

  return (
    <header className="floema-nav-header">
      <div className="floema-nav-shell">
        <div className="floema-nav-bar">
          <div className="floema-nav-bar__left">
            <Link
              href="/"
              aria-label={locale === "zh" ? "返回首页" : "Home"}
              prefetch={false}
              className="floema-nav-logo"
              onClick={handleLogoClick}
            >
              <LogoMark className="floema-nav-logo__mark" />
            </Link>
          </div>

          <div className="floema-nav-bar__center">
            <NavMetaRow />
          </div>

          <div className="floema-nav-bar__right">
            <NavLangSwitch />
          </div>
        </div>
      </div>
    </header>
  );
}
