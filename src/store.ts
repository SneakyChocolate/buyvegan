import { createEffect, createRoot, createStore } from "solid-js";
import type { Entry } from "./catalog";

export type Item = Entry & { done: boolean };

// ponytail: module-scope stores, fine for a client-only SPA
function persisted<T extends unknown[]>(key: string) {
	let initial: unknown[] = [];
	try {
		const saved = JSON.parse(localStorage.getItem(key) ?? "[]");
		if (Array.isArray(saved)) initial = saved;
	} catch {
		// unreadable storage: start empty
	}
	// `as never`: Solid's internal NoFn<T> can't be resolved for a generic T
	const [state, setState] = createStore<T>(initial as never);
	createRoot(() =>
		createEffect(
			() => JSON.stringify(state),
			(json) => {
				try {
					localStorage.setItem(key, json);
				} catch {
					// private mode / storage full: state just won't survive a reload
				}
			},
		),
	);
	return [state, setState] as const;
}

export const [list, setList] = persisted<Item[]>("buyvegan.list");
/** product names, most recently added first */
export const [recent, setRecent] = persisted<string[]>("buyvegan.recent");

export function add(entries: Entry[]) {
	setList((l) => {
		for (const e of entries) {
			const item = l.find((i) => i.name === e.name);
			if (item) {
				item.amount += e.amount;
				item.done = false;
			} else {
				l.push({ ...e, done: false });
			}
		}
	});
	const names = entries.map((e) => e.name).reverse();
	setRecent((r) => [...new Set([...names, ...r])].slice(0, 20));
}

export function step(name: string, delta: number) {
	setList((l) => {
		const item = l.find((i) => i.name === name);
		if (!item) return;
		if (item.amount + delta > 0) item.amount += delta;
		else return l.filter((i) => i.name !== name);
	});
}

export function toggle(name: string) {
	setList((l) => {
		const item = l.find((i) => i.name === name);
		if (item) item.done = !item.done;
	});
}

export const clearDone = () => setList((l) => l.filter((i) => !i.done));

export const exportList = () =>
	navigator.clipboard.writeText(
		JSON.stringify(list.map(({ name, amount }) => ({ name, amount }))),
	);
