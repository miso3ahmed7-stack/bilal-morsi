import { notFound } from "next/navigation";
import { Bake } from "./Bake";

export default function Page() {
  if (process.env.NODE_ENV !== "development") notFound();
  return <Bake />;
}