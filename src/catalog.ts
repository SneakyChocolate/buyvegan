import { areas, type Product } from "./data";

export type Entry = { name: string; amount: number };
export type Filter = { vegan: boolean; glutenfree: boolean };

export const normalize = (s: string) =>
	s
		.toLowerCase()
		.replaceAll("ä", "ae")
		.replaceAll("ö", "oe")
		.replaceAll("ü", "ue")
		.replaceAll("ß", "ss")
		.replaceAll(" ", "");

/** name → indices of every area that carries it, in walking order */
export const areasOf = new Map<string, number[]>();
/** each product name once (first occurrence wins) */
export const products: Product[] = [];

areas.forEach((area, i) => {
	for (const p of area.products) {
		const found = areasOf.get(p.name);
		if (!found) {
			areasOf.set(p.name, [i]);
			products.push(p);
		} else if (found.at(-1) !== i) {
			found.push(i);
		}
	}
});

export const productByName = new Map(products.map((p) => [p.name, p]));

export const firstArea = (name: string) =>
	areasOf.get(name)?.[0] ?? Number.POSITIVE_INFINITY;

export const fits = (p: Product, filter: Filter) =>
	(!filter.vegan || p.vegan) && (!filter.glutenfree || p.glutenfree);

export function search(query: string, filter: Filter): Product[] {
	const q = normalize(query);
	if (!q) return [];
	return products.filter(
		(p) => fits(p, filter) && normalize(p.name).includes(q),
	);
}

/** Accepts the new export [{name, amount}] and the old one [{product: {name}, amount, …}]. */
export function parseImport(text: string): {
	entries: Entry[];
	skipped: number;
} {
	const data: unknown = JSON.parse(text);
	if (!Array.isArray(data)) throw new Error("not a list");
	const entries: Entry[] = [];
	let skipped = 0;
	for (const x of data) {
		const name = x?.product?.name ?? x?.name;
		const amount = x?.amount;
		if (areasOf.has(name) && Number.isInteger(amount) && amount > 0) {
			entries.push({ name, amount });
		} else {
			skipped++;
		}
	}
	return { entries, skipped };
}
