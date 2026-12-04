import { expect, test } from "bun:test";
import { areasOf, parseImport, products, search } from "./catalog";

const all = { vegan: false, glutenfree: false };

test("catalog lists each product once", () => {
	expect(products).toHaveLength(areasOf.size);
	expect(search("Bitburger", all)).toHaveLength(1);
	expect(search("Wasser", all).filter((p) => p.name === "Wasser")).toHaveLength(
		1,
	);
	expect(areasOf.get("Wasser")?.length).toBe(2);
});

test("search normalizes umlauts and spaces, empty query finds nothing", () => {
	expect(search("lammsbraeu", all).map((p) => p.name)).toEqual([
		"Neumarkter Lammsbräu Bio Bier glutenfrei",
	]);
	expect(search("  ", all)).toEqual([]);
});

test("filters exclude non-matching products", () => {
	expect(search("Donuts", all)).toHaveLength(1);
	expect(search("Donuts", { vegan: true, glutenfree: false })).toHaveLength(0);
});

test("import accepts old and new format, skips unknown/invalid", () => {
	const name = "Bitburger Helles Lager Bier glutenfrei";
	const text = JSON.stringify([
		{ product: { name, vegan: true }, areaIndex: 3, amount: 2, element: {} },
		{ name: "Donuts", amount: 1 },
		{ name: "Gibt es nicht", amount: 1 },
		{ name: "Donuts", amount: -1 },
	]);
	expect(parseImport(text)).toEqual({
		entries: [
			{ name, amount: 2 },
			{ name: "Donuts", amount: 1 },
		],
		skipped: 2,
	});
	expect(() => parseImport("{}")).toThrow();
});
