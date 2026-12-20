"use client";

import Image from "next/image";
import { useLanguage } from "@/components/LanguageProvider";
import { CreativeCaseStudyBack } from "./CreativeCaseStudyBack";
import { CreativeCaseStudyNav } from "./CreativeCaseStudyNav";
import "./CreativeCaseStudy.css";
import styles from "./UpcomingProject.module.css";

type UpcomingProjectProps = { slug: string; number: string; art: string };

export function UpcomingProject({ slug, number, art }: UpcomingProjectProps) {
  const { locale } = useLanguage();

  return (
    <main className="creative-case-study">
      <CreativeCaseStudyBack />
      <CreativeCaseStudyNav slug={slug} />
      <header className={styles.cover}>
        <Image src={art} unoptimized width={240} height={240} alt="" loading="eager" />
        <h1>PROJECT {number}</h1>
        <p>{locale === "zh" ? "敬请期待" : "Coming soon"}</p>
      </header>
    </main>
  );
}
