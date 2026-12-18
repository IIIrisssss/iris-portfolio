import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Studio } from "@/components/creative-case-study/agent/Studio";

export const metadata: Metadata = { title: "智能换肤平台 · Agent 体验版", robots: {index:false, follow:false} };

export default async function Page({searchParams}: {searchParams:Promise<Record<string,string | string[] | undefined>>}) {
  if (process.env.NODE_ENV !== "development") notFound();
  const query = await searchParams;
  const get = (key:string)=>typeof query[key]==="string" ? query[key] : "";
  return <Studio tab={get("lab")} initialMode={get("mode")} country={get("country")} gameplay={get("gameplay")}
    step={get("step")} subject={get("theme").slice(0,100)} tool={get("tool")}/>;
}
