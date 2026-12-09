import { getCollection } from "astro:content";
import { path } from "../site";

export async function projectList() {
  const entries = await getCollection("projects");
  return entries.sort((a, b) => a.data.order - b.data.order).map(({ id, data }) => ({
    ...data, id, url: path(data.destination || "/projects/" + id + "/"),
  }));
}
