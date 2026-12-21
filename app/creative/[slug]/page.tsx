import { notFound } from "next/navigation";

import { CreativeCaseStudy } from "@/components/creative-case-study/CreativeCaseStudy";
import { AiReskinCaseStudy } from "@/components/creative-case-study/AiReskinCaseStudy";
import { BoardCaseStudy } from "@/components/creative-case-study/BoardCaseStudy";
import { MaterialWorkflowCaseStudy } from "@/components/creative-case-study/MaterialWorkflowCaseStudy";
import { UpcomingProject } from "@/components/creative-case-study/UpcomingProject";
import { foldersData } from "@/lib/data";
import { getCaseStudyConfig } from "@/lib/creativeCaseStudies";

export function generateStaticParams() {
  return foldersData.map(({ slug }) => ({ slug }));
}

type CreativePageProps = {
  params: Promise<{ slug: string }>;
};

export default async function CreativeProjectPage({ params }: CreativePageProps) {
  const { slug } = await params;
  const folder = foldersData.find((item) => item.slug === slug);
  if (!folder) notFound();

  if (folder.boardSet) {
    return <BoardCaseStudy slug={slug} series={folder.boardSet} title={`${folder.title1} ${folder.title2}`} />;
  }

  if (slug === "manekineko-meme") {
    return <AiReskinCaseStudy />;
  }

  if (folder.id === "project-06") {
    return <MaterialWorkflowCaseStudy />;
  }

  const config = getCaseStudyConfig(slug);

  if (!config) {
    if (folder.previewArt) {
      return <UpcomingProject slug={slug} number={folder.title2} art={folder.previewArt} />;
    }
    notFound();
  }

  return (
    <main
      className="min-h-[100svh]"
      style={{ background: config.theme.marginColor ?? "#ffffff" }}
    >
      <CreativeCaseStudy config={config} />
    </main>
  );
}
