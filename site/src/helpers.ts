import slugify from "slugify";
import type { OeuvreWithId, WithId, WithSlug } from "@/types";
import { locales } from "@/i18n";

// see https://youmightnotneed.com/lodash#intersection
export const intersection = (arr: any[], ...args: any[]) =>
	arr.filter((item) => args.every((arr) => arr.includes(item)));

export const convertTitle = (title: string = "") =>
	slugify(title.replaceAll("°", "_").replaceAll("/", ""), {
		lower: true,
		remove: /[*+~.()'"!:@]/g,
	});

export function truncateWords(text: string, maxWords: number) {
	// Trim leading/trailing whitespace and split the text into an array of words
	const words = text.trim().split(/\s+/);

	// If the number of words is already less than or equal to maxWords, return the original text
	if (words.length <= maxWords) {
		return text;
	}

	// Take the first 'maxWords' and join them back with a space
	const truncatedText = words.slice(0, maxWords).join(" ");

	// Add the ellipsis if truncation occurred
	return `${truncatedText}…`;
}

export const pluralize = (s: string, n: number) => (n > 1 ? `${s}s` : s);

// see https://youmightnotneed.com/lodash#uniq
export const uniq = <T>(a: T[]) => [...new Set(a)];

// see https://youmightnotneed.com/lodash#uniq
export const compact = <T>(a: T[]) =>
	a.filter((item) => item !== undefined && item !== null);

// one path per item per locale
export const getItemsStaticPaths = (items: WithSlug[]) =>
	locales.flatMap((lang) =>
		items.map((item) => ({ params: { lang, id: getItemSlug(item) } })),
	);

export const getItemSlug = (item: WithSlug) =>
	item.slug || generateSlug(item.id);

export const generateSlug = (id: string) => id.replaceAll("_", "-");

export const getItemIdFromSlug = (slug: string) => slug.replaceAll("-", "_");

export const getDomain = (url: string) => {
	const domain = new URL(url);
	let hostname = domain.hostname;
	hostname = domain.hostname.replace("www.", "");
	return hostname;
};

export const byNumberOfInstruments = (catalogue: OeuvreWithId[]) =>
	[...Array(100)]
		.map((_x, count) => ({
			count: count + 1,
			items: catalogue.filter((o) => o.instruments?.length === count + 1),
		}))
		.filter(({ items }) => items.length > 0);

// Strip Markdown and HTML markup, e.g. to build a plain-text excerpt
export const toPlainText = (text: string = "") =>
	text
		.replace(/<[^>]*>/g, "") // HTML tags
		.replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1") // links and images
		.replace(/^\s{0,3}(#{1,6}|>|[-*+]|\d+\.)\s+/gm, "") // headings, quotes, lists
		.replace(/(\*\*|__|\*|_|`)(.+?)\1/g, "$2") // emphasis, code
		.replace(/&nbsp;/g, " ")
		.replace(/&(amp|lt|gt|quot|#39);/g, (_, e) =>
			({ amp: "&", lt: "<", gt: ">", quot: '"', "#39": "'" })[e as string]!,
		)
		.replace(/\s+/g, " ")
		.trim();
