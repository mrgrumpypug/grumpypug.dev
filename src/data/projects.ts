import { getCollection } from "astro:content";
import { products, projectHref } from "../site";

export async function projectList() {
  const entries = await getCollection("projects");
  return entries.sort((a, b) => a.data.order - b.data.order).map(({ id, data }) => ({
    ...data, id, url: projectHref(id, data.destination),
    featured: products.some(product => product.id === id),
  }));
}
