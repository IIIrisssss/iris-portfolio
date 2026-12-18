import Link from "next/link";
import { notFound } from "next/navigation";
import { CoverMotionPreview } from "./CoverMotionPreview";
import { coverEffects, isCoverEffect, isRippleBackground, rippleBackgrounds } from "./coverEffects";
import styles from "./preview.module.css";

export default async function CoverPreviewPage({ params }: { params: Promise<{ effect: string }> }) {
  const { effect: slug } = await params;
  const background = isRippleBackground(slug) ? slug : undefined;
  const effect = background ? "ripple" : slug;
  if (!isCoverEffect(effect)) notFound();
  const { name, instruction } = background ? rippleBackgrounds[background] : coverEffects[effect];

  return (
    <main className={styles.page} lang="zh-CN">
      <header className={styles.header}>
        <div>
          <h1>{name}</h1>
          <p>{instruction}</p>
        </div>
        {!background && (
          <nav className={styles.tabs} aria-label="封面动效方案">
            {Object.entries(coverEffects).map(([id, option]) => (
              <Link key={id} href={`/cover-preview/${id}`} aria-current={effect === id ? "page" : undefined}>
                {option.name}
              </Link>
            ))}
          </nav>
        )}
      </header>
      {effect === "ripple" && (
        <nav className={`${styles.tabs} ${styles.backgroundTabs}`} aria-label="涟漪背景方案">
          <Link href="/cover-preview/ripple" aria-current={background ? undefined : "page"}>原版涟漪</Link>
          {Object.entries(rippleBackgrounds).map(([id, option]) => (
            <Link key={id} href={`/cover-preview/${id}`} aria-current={background === id ? "page" : undefined}>
              {option.name}
            </Link>
          ))}
        </nav>
      )}
      <CoverMotionPreview key={slug} effect={effect} background={background} />
    </main>
  );
}
