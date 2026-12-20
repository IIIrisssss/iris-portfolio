import { foldersData } from "@/lib/data";

export type CreativeProjectNeighbor = {
  slug: string;
  title: string;
};

// Keep the project pager in the same order as the folders, including previews.
const projects = foldersData.map(({ slug, title1, title2 }) => ({
  slug,
  title: `${title1} ${title2}`,
}));

export function getCreativeProjectNeighbors(slug: string): {
  prev: CreativeProjectNeighbor | null;
  next: CreativeProjectNeighbor | null;
} {
  const index = projects.findIndex((project) => project.slug === slug);
  const count = projects.length;

  if (index === -1 || count <= 1) {
    return { prev: null, next: null };
  }

  return {
    prev: projects[(index - 1 + count) % count],
    next: projects[(index + 1) % count],
  };
}
