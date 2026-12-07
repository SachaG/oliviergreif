import slugify from "slugify";
// import catalogue_ from "@data/catalogue.yml";
import { generateSlug, getItemSlug, intersection } from "@/helpers";
import sortBy from "lodash/sortBy";

import fr from "@locales/fr.yml";
import en from "@locales/en.yml";
import { defaultLocale, localeCodes, localize, type Locale } from "@/i18n";

import type {
	WithSlug,
	Concert,
	Disque,
	Editeur,
	Oeuvre,
	Actualite,
	OeuvreWithId,
	ConcertWithId,
	DisqueWithId,
	EditeurWithId,
	ActualiteWithId,
	Lien,
	Photo,
	PhotoWithId,
	EditeurWithCount,
	LienExterne,
	OeuvreReference,
} from "@/types";
// import OeuvreComponent from "@components/catalogue/oeuvre/Oeuvre.astro";
// import DisqueComponent from "@components/disques/Disque.astro";
// import EditeurComponent from "@components/editeurs/Editeur.astro";
// import ActualiteComponent from "@components/actualites/Actualite.astro";
// import ConcertComponent from "@components/concerts/Concert.astro";

export const instrumentGroups = {
	violon: ["violon"],
	piano: ["piano"],
	alto: ["alto"],
	violoncelle: ["violoncelle"],
	percussions: ["batterie", "percussions"],
	cuivres: ["saxophone", "cor", "trompette", "cuivres"],
	vents: [
		"bois",
		"vents",
		"flute",
		"hautbois",
		"clarinette",
		"basson",
		"bois",
	],
	voix: [
		"voix",
		"mezzo_soprano_voix",
		"soprano_voix",
		"tenor_voix",
		"alto_voix",
		"baryton_voix",
		"choeur",
		"basse_voix",
		"soli_voix",
	],
	"clavier-et-orgue": [
		"synthetiseur",
		"clavecin",
		"orgue",
		"orgue_electronique",
	],
	"autres-instruments": [
		"machine_a_vent",
		"harpe",
		"luth",
		"accordeon",
		"bandoneon",
		"orgue",
		"guitare",
		"celesta",
		"orchestre",
	],
};

export const decorate = <
	T extends Oeuvre | Concert | Disque | Editeur | Actualite | Photo,
>(
	items: T[],
	parentSlug: string,
) =>
	items.map((item) => {
		const id = item.id || convertTitle(item.titre);
		const slug = id.replaceAll("_", "-");
		return {
			...item,
			id,
			slug,
			parentSlug,
		};
	}) as Array<T & WithSlug>;

export const getter = <T extends WithSlug>(id: string, items: T[]) => {
	const item = items.find((item) => item.id === id);
	if (item) {
		return item;
	} else {
		throw new Error(`Could not find item ${id}`);
	}
};

// flatten collection entries into plain objects
const getEntriesData = <T>(entries: Array<{ id: string; data: object }>) =>
	entries.map(({ id, data }) => ({ ...data, id }) as T);

const concerts = await getCollection("concerts");

const disques = getEntriesData<Disque>(await getCollection("disques"));
const editeurs = getEntriesData<Editeur>(await getCollection("editeurs"));
const liens = getEntriesData<LienExterne>(await getCollection("liens"));
const actualites = await getCollection("actualites");
const photos = getEntriesData<Photo>(await getCollection("photos"));

export type ItemWithId =
	| OeuvreWithId
	| ConcertWithId
	| DisqueWithId
	| EditeurWithId
	| ActualiteWithId
	| PhotoWithId;

export type Section<T> = {
	id: string;
	label: string;
	moreLabel: string;
	items: Array<T>;
	component: any;
};

export enum SectionId {
	CATALOGUE = "catalogue",
	CONCERTS = "concerts",
	DISQUES = "disques",
	EDITEURS = "editeurs",
	BIOGRAPHIE = "biographie",
	LIENS = "liens",
	ACTUALITES = "actualites",
	PHOTOS = "photos",
	A_PROPOS = "a_propos",
}

export const convertTitle = (title: string = "") =>
	slugify(title.replaceAll("°", "-").replaceAll("/", ""), {
		lower: true,
		remove: /[*+~.()'"!:@]/g,
	});

// all paths below are locale-agnostic; render them with <Link> to localize them
export const getPath = (item: ItemWithId) =>
	`/${item.parentSlug}/${getItemSlug(item)}`;

// Catalogue
const catalogue = await getCollection("catalogue");

export const sortByOpus = (catalogue: OeuvreWithId[]) =>
	catalogue.toSorted(
		(a: OeuvreWithId, b: OeuvreWithId) => Number(a.opus) - Number(b.opus),
	);

export const getOeuvre = (id: string) =>
	getter<OeuvreWithId>(id, getCatalogue());
export const getOeuvreBySlug = (slug: string) =>
	getCatalogue().find((o) => o.slug === slug);

export const getOeuvreByTitre = (titre: string) =>
	getCatalogue().find((oeuvre) => oeuvre.titre === titre);

export const getOeuvreById = (id: string) =>
	getCatalogue().find((oeuvre) => oeuvre.id === id);

// references normally hold a catalogue id, but titles that didn't match
// any catalogue item are kept as-is by the collection schema
export const getOeuvreByReference = (reference: OeuvreReference) =>
	getOeuvreById(reference.id) || getOeuvreByTitre(reference.id);

export const referencesOeuvre = (
	references: OeuvreReference[] | undefined,
	oeuvre: OeuvreWithId,
) => !!references?.some((r) => getOeuvreByReference(r)?.id === oeuvre.id);

export const getCatalogue = (options?: {
	instrumentId?: string;
	editeurId?: string;
	instrumentGroupId?: keyof typeof instrumentGroups;
	categoryId?: string;
}) => {
	const collectionData = catalogue.map(
		({ data, id }) => ({ ...data, id }) as OeuvreWithId,
	);
	const decoratedData = decorate<Oeuvre>(collectionData, "catalogue");
	const allItems = sortByOpus(decoratedData);
	const { instrumentId, instrumentGroupId, categoryId, editeurId } =
		options || {};
	if (instrumentGroupId) {
		return allItems.filter(
			(oeuvre) =>
				oeuvre.instruments &&
				intersection(
					oeuvre.instruments,
					instrumentGroups[instrumentGroupId],
				).length > 0,
		);
	} else if (instrumentId) {
		return allItems.filter((oeuvre) =>
			oeuvre.instruments?.map(convertTitle).includes(instrumentId),
		);
	} else if (categoryId) {
		return allItems.filter((oeuvre) => oeuvre.categorie === categoryId);
	} else if (editeurId) {
		return allItems.filter((oeuvre) => oeuvre.editeur === editeurId);
	} else {
		return allItems;
	}
};

// Instruments

export const getFormations = () =>
	uniq(
		getCatalogue()
			.filter((o) => !!o.formation)
			.map((oeuvre: Oeuvre) =>
				capitalizeFirstLetter(oeuvre.formation?.toLowerCase()!),
			),
	).toSorted() as string[];

type Category = {
	id: string;
	count: number;
	slug: string;
};

export const getCategories = () => {
	const categoryIds = compact(
		uniq(getCatalogue().map((oeuvre) => oeuvre.categorie)),
	);
	const categories = categoryIds.map((id) => ({
		id,
		count: getCatalogue({ categoryId: id }).length,
		slug: generateSlug(id),
	}));
	return sortBy<Category>(categories, "count").toReversed();
};

export const getCategoryLink = (category: Category) =>
	`/catalogue/categorie/${getItemSlug(category)}`;

export const getInstruments = () => {
	const allInstruments = getCatalogue()
		.filter((o: OeuvreWithId) => !!o.instruments)
		.map((oeuvre: OeuvreWithId) => oeuvre.instruments)
		.flat() as string[];
	const groupedInstruments = Object.values(instrumentGroups).flat();
	const instruments = uniq(allInstruments)
		.sort()
		.filter((i) => !groupedInstruments.includes(i as string));
	return instruments;
};

type InstrumentGroup = {
	id: keyof typeof instrumentGroups;
	count: number;
};

export const getInstrumentsGroups = () =>
	sortBy<InstrumentGroup>(
		(
			Object.keys(instrumentGroups) as Array<
				keyof typeof instrumentGroups
			>
		).map((id) => ({
			id,
			count: getCatalogue({ instrumentGroupId: id }).length,
		})),
		"count",
	).toReversed();

export const isInstrumentGroup = (instrument: string) =>
	Object.keys(instrumentGroups).includes(instrument);

export const getInstrumentGroupLink = (instrumentGroupId: string) =>
	`/catalogue/instruments/${instrumentGroupId}`;

export const getInstrumentLink = (instrumentId: string) => {
	const instrumentGroup = getInstrumentsGroups().find(({ id }) => {
		const instruments = instrumentGroups[id];
		return instruments?.includes(instrumentId);
	});
	return instrumentGroup && getInstrumentGroupLink(instrumentGroup.id);
};

// Concerts

// "2024-06-04" -> local midnight, the way dates were parsed before
const parseIsoDate = (isoDate: string) => new Date(`${isoDate}T00:00:00`);

// flatten an entry's localized fields to the requested language
const parseConcert = ({ id, data }: (typeof concerts)[number], locale: Locale) => {
	const date = parseIsoDate(data.date);
	return {
		...data,
		id,
		titre: localize(data.titre, locale) ?? "",
		interpretes: localize(data.interpretes, locale),
		commentaire: localize(data.commentaire, locale),
		date,
		annee: date.getFullYear(),
	} as Concert;
};

// newest first; items with an invalid date go last
const byDateDesc = (a: { date: Date }, b: { date: Date }) =>
	(b.date.getTime() || 0) - (a.date.getTime() || 0);

export const getConcerts = (locale: Locale) =>
	decorate<Concert>(
		concerts.map((concert) => parseConcert(concert, locale)),
		"concerts",
	).toSorted(byDateDesc);
export const getConcert = (id: string, locale: Locale) =>
	getter<ConcertWithId>(id, getConcerts(locale));
export const getConcertBySlug = (slug: string, locale: Locale) =>
	getConcerts(locale).find((c) => c.slug === slug);

// Disques

export const getDisques = () =>
	sortBy<DisqueWithId>(
		decorate<Disque>(disques, "disques"),
		"annee",
	).toReversed();
export const getDisque = (id: string) => getter<DisqueWithId>(id, getDisques());
export const getDisqueBySlug = (slug: string) =>
	getDisques().find((d) => d.slug === slug);

// Editeurs

export const getEditeurs = () => {
	const editeursWithIds = decorate<Editeur>(editeurs, "editeurs");
	const editeursWithCounts: EditeurWithCount[] = editeursWithIds.map(
		(editeur) => ({
			...editeur,
			count: getCatalogue({ editeurId: editeur.titre }).length,
		}),
	);
	return sortBy<EditeurWithCount>(editeursWithCounts, "count").toReversed();
};

export const getEditeur = (id: string) =>
	getter<EditeurWithId>(id, getEditeurs());

export const getEditeurBySlug = (slug: string) =>
	getEditeurs().find((e) => e.slug === slug);

export const getEditeurByTitle = (title: string) =>
	getEditeurs().find((e) => e.titre === title);

export const getEditeurCatalogLink = (editeur: EditeurWithId) =>
	`/catalogue/editeur/${editeur.slug}`;

// Actualites

const parseActualite = (
	{ id, data }: (typeof actualites)[number],
	locale: Locale,
) => {
	const date = parseIsoDate(data.date);
	return {
		id,
		titre: localize(data.titre, locale) ?? "",
		texte: localize(data.texte, locale) ?? "",
		texteHtml: localize(data.texteHtml, locale) ?? "",
		date,
		annee: date.getFullYear(),
	} as Actualite;
};

export const getActualites = (locale: Locale) =>
	decorate<Actualite>(
		actualites.map((actu) => parseActualite(actu, locale)),
		"actualites",
	).toSorted(byDateDesc);
export const getActualite = (id: string, locale: Locale) =>
	getter<ActualiteWithId>(id, getActualites(locale));
export const getActualiteBySlug = (slug: string, locale: Locale) =>
	getActualites(locale).find((a) => a.slug === slug);

// Liens

export const getLiens = () => liens as LienExterne[];

// Photos

export const getPhotos = () => decorate<Photo>(photos, "photos");

export const getPhoto = (id: string) => getter<PhotoWithId>(id, getPhotos());
export const getPhotoBySlug = (slug: string) =>
	getPhotos().find((p) => p.slug === slug);

export const getPhotoThumbnailUrl = (photo: Photo) =>
	`/images/photos/thumbnails/${photo.image}`;

// TODO: point to /images/photos/fullsize/ once full-size images are in place
export const getPhotoFullsizeUrl = (photo: Photo) =>
	getPhotoThumbnailUrl(photo);

// Sections

export const getSectionPath = (sectionId: SectionId) =>
	`/${generateSlug(sectionId)}`;

export function capitalizeFirstLetter(s: string) {
	return s.charAt(0).toUpperCase() + s.slice(1);
}

// FooterLinks

import footerLinks from "@data/footer_links.yml";

type FooterLinks = {
	id: string;
};
export const getFooterLinks = () => footerLinks as FooterLinks[];

export const getItemsByYear = <
	X extends OeuvreWithId | ConcertWithId | DisqueWithId | ActualiteWithId,
>(
	items: Array<X>,
) => {
	const years = uniq(items.filter((i) => i.annee).map((i) => i.annee))
		.toSorted()
		.toReversed() as number[];
	const itemsByYear: Array<{ year: number; items: X[] }> = years.map(
		(year) => ({
			year,
			items: items.filter((o) => o.annee === year),
		}),
	);
	const unknownYear = {
		year: "???",
		items: items.filter((o) => !o.annee),
	};
	return unknownYear.items.length > 0
		? [...itemsByYear, unknownYear]
		: itemsByYear;
};

const anim = {
	old: {
		name: "bump",
		duration: "2s",
		easing: "ease-in",
		direction: "reverse",
	},
	new: {
		name: "bump",
		duration: "2s",
		easing: "ease-in-out",
	},
};

export const customTransition = {
	forwards: anim,
	backwards: anim,
};

// export const sections = [
// 	{ id: "concerts", color: "#71a0e2" },
// 	{ id: "catalogue", color: "#8bdacd" },
// 	{ id: "disques", color: "#d6a2bf" },
// 	{ id: "editeurs", color: "#c49c67" },
// 	{ id: "actualites", color: "#aa90c1" },
// 	{ id: "biographie", color: "#e7e082" },
// 	{ id: "association", color: "#88ade5" },
// 	{ id: "liens", color: "#df755d" },
// 	{ id: "media", color: "#72e69e" },
// 	{ id: "contact", color: "#d486b7" },
// ];

// export const sections = [
// 	{ id: "concerts", color: "#1BB4D3" },
// 	{ id: "catalogue", color: "#41AFC5" },
// 	{ id: "disques", color: "#5CAFBF" },
// 	{ id: "editeurs", color: "#79B5C0" },
// 	{ id: "actualites", color: "#93B6BC" },
// 	{ id: "biographie", color: "#72A4AC" },
// 	{ id: "association", color: "#599EAA" },
// 	{ id: "liens", color: "#4792A0" },
// 	{ id: "media", color: "#3A8B9A" },
// 	{ id: "contact", color: "#287B8A" },
// ];

type SectionDefinition = {
	id: SectionId;
	color: string;
	showOnHome?: boolean;
};

export const sections: SectionDefinition[] = [
	{ id: SectionId.CONCERTS, color: "#FB4F4C", showOnHome: true },
	{ id: SectionId.CATALOGUE, color: "#7df665ff", showOnHome: true },
	{ id: SectionId.DISQUES, color: "#FB4F4C", showOnHome: true },
	{ id: SectionId.EDITEURS, color: "#55a5bbff", showOnHome: false },
	{ id: SectionId.ACTUALITES, color: "#5AF0F7", showOnHome: true },
	{ id: SectionId.BIOGRAPHIE, color: "#C27DFF", showOnHome: true },
	{ id: SectionId.PHOTOS, color: "#697BFE", showOnHome: true },
];
export const getSection2 = (sectionId: SectionId) => {
	const section = sections.find((s) => s.id === sectionId);
	if (!section) {
		throw new Error(`Could not find section ${sectionId}`);
	}
	return section;
};

import CatalogueSection from "@components/catalogue/CatalogueSection.astro";
import DisquesSection from "@components/disques/DisquesSection.astro";
import ConcertsSection from "@components/concerts/ConcertsSection.astro";
import ActualitesSection from "@components/actualites/ActualitesSection.astro";
import BiographieSection from "@components/biographie/BiographieSection.astro";
import MediaSection from "@components/media/MediaSection.astro";
import PhotosSection from "@components/photos/PhotosSection.astro";
import { getCollection } from "astro:content";
import { compact, uniq } from "@/helpers";

const sectionComponents: { [key in SectionId]?: any } = {
	[SectionId.CATALOGUE]: CatalogueSection,
	[SectionId.CONCERTS]: ConcertsSection,
	[SectionId.DISQUES]: DisquesSection,
	[SectionId.ACTUALITES]: ActualitesSection,
	[SectionId.BIOGRAPHIE]: BiographieSection,
	[SectionId.PHOTOS]: PhotosSection,
};

export const getSectionComponent = (sectionId: SectionId) =>
	sectionComponents[sectionId];

const strings: { [key in Locale]: TranslationItem[] } = {
	fr: fr.strings,
	en: en.strings,
};

export type TranslationItem = {
	key: string;
	t: string;
	tPlural?: string;
};

export const getIntlLocale = (locale: Locale) => localeCodes[locale];

const pluralRules = Object.fromEntries(
	Object.entries(localeCodes).map(([locale, code]) => [
		locale,
		new Intl.PluralRules(code),
	]),
) as { [key in Locale]: Intl.PluralRules };

// English: 1 => "one", 0/2+ => "other"; French: 0/1 => "one", 2+ => "other"
const isPluralCount = (count: number | undefined, locale: Locale) =>
	count !== undefined && pluralRules[locale].select(count) !== "one";

const warnedMissingKeys = new Set<string>();
const warnMissingKey = (k: string, locale: Locale) => {
	const id = `${locale}:${k}`;
	if (!warnedMissingKeys.has(id)) {
		warnedMissingKeys.add(id);
		console.warn(`[i18n] missing "${locale}" string for key "${k}"`);
	}
};

export const getString = (
	k: string,
	options: {
		locale: Locale;
		kPlural?: string;
		count?: number;
		fallback?: string;
	},
) => {
	const { locale, kPlural, count, fallback = k } = options;
	const isPlural = isPluralCount(count, locale);
	// keys with an explicit fallback (e.g. category ids) are allowed to be missing
	if (
		k &&
		options.fallback === undefined &&
		!strings[locale].some((s) => s.key === k)
	) {
		warnMissingKey(k, locale);
	}
	const findString = (key: string) =>
		strings[locale].find((s) => s.key === key) ||
		// fall back to the default locale's string before falling back to the key
		strings[defaultLocale].find((s) => s.key === key);
	const s = findString(k);
	let t = s?.t || fallback;
	if (isPlural && s?.tPlural) {
		t = s.tPlural;
	} else if (isPlural && kPlural) {
		t = findString(kPlural)?.t || t;
	}
	return { t };
};
