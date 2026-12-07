import type { APIRoute } from "astro";
import { createSatteriMarkdownProcessor } from "@astrojs/markdown-satteri";

// same Markdown pipeline (and default options) the site uses to render content,
// so the admin preview matches the published page
const processor = createSatteriMarkdownProcessor();

// render Markdown to HTML for the editor's preview
export const POST: APIRoute = async ({ request }) => {
	const markdown = await request.text();
	const { code } = await (await processor).render(markdown);
	return new Response(code, { headers: { "Content-Type": "text/html; charset=utf-8" } });
};
