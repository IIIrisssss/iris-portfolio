import { canUseLocalWorkbench } from "@/lib/local-workbench";
import type { Metadata } from "next";
import { caseNotes } from "@/lib/caseNotes";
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

export async function generateMetadata({ params }: CreativePageProps): Promise<Metadata> {
  const { slug } = await params;
  const note = caseNotes[slug];
  if (!note) return {};
  const origin = process.env.NEXT_PUBLIC_SITE_URL || "https://byliyan.com";
  const url = new URL(`/creative/${slug}`, origin);
  const title = `${note.title} · Iris’s Portfolio`;
  const description = note.en;
  const image = new URL(`/share/${slug}.jpg`, origin);
  return {
    title, description, alternates: { canonical: url },
    openGraph: {
      title, description, type: "article", url,
      images: [{ url: image, width: 1200, height: 630, alt: note.title }],
    },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}

// The interactive prototype is a separate, local development app.
async function localAgentUrl() {
  const url = "http://127.0.0.1:3000/creative/manekineko-meme/agent-workbench";
  try {
    const response = await fetch(url, {
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(1200),
    });
    if (response.ok && (await response.text()).includes("智能换肤平台 · Agent 体验版")) return url;
  } catch {
    // The portfolio examples also work without the prototype server.
    return undefined;
  }
}

export default async function CreativeProjectPage({ params }: CreativePageProps) {
  const { slug } = await params;
  const folder = foldersData.find((item) => item.slug === slug);
  if (!folder) notFound();

  if (folder.boardSet) {
    return <BoardCaseStudy slug={folder.id} series={folder.boardSet} title={`${folder.title1} ${folder.title2}`} />;
  }

  if (folder.id === "manekineko-meme") {
    // The hosted case never embeds a loopback prototype. Avoid reading
    // request headers on Vercel so the public page can be prerendered.
    const showWorkbench = process.env.VERCEL !== "1" && await canUseLocalWorkbench();
    const agentUrl = showWorkbench ? localAgentUrl() : undefined;
    return <AiReskinCaseStudy showWorkbench={showWorkbench} agentUrl={agentUrl} />;
  }

  if (folder.id === "project-06") {
    return <MaterialWorkflowCaseStudy />;
  }

  const config = getCaseStudyConfig(folder.id);

  if (!config) {
    if (folder.previewArt) {
      return <UpcomingProject slug={folder.id} number={folder.title2} art={folder.previewArt} />;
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
