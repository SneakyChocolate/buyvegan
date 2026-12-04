import * as ToggleButton from "@kobalte/core/toggle-button";
import { createMemo, createSignal, For, Show } from "solid-js";
import { fits, productByName, search } from "./catalog";
import type { Product } from "./data";
import { add, list, recent } from "./store";

const chip =
	"h-10 rounded-full border px-4 text-sm data-pressed:border-accent data-pressed:bg-accent data-pressed:text-white";

export const heading =
	"sticky top-0 bg-bg px-4 pt-4 pb-1 text-sm font-semibold text-muted";

const badges = (p: Product) =>
	(p.vegan ? "🌱" : "") + (p.glutenfree ? "🌾" : "");

/** Tap = +1 on the list. */
export function ProductRow(props: { product: Product }) {
	const amount = () => list.find((i) => i.name === props.product.name)?.amount;
	return (
		<li>
			<button
				type="button"
				class="flex min-h-12 w-full items-center gap-3 border-b px-4 py-2 text-left active:bg-surface"
				onClick={() => add([{ name: props.product.name, amount: 1 }])}
			>
				<span class="w-8 shrink-0 text-sm">{badges(props.product)}</span>
				<span class="flex-1">{props.product.name}</span>
				<Show when={amount()}>
					{(n) => (
						<span class="rounded-full bg-accent px-2 text-sm text-white">
							{n()}×
						</span>
					)}
				</Show>
			</button>
		</li>
	);
}

export function Finder() {
	const [query, setQuery] = createSignal("");
	const [vegan, setVegan] = createSignal(false);
	const [glutenfree, setGlutenfree] = createSignal(false);
	const filter = () => ({ vegan: vegan(), glutenfree: glutenfree() });
	const typing = () => query().trim() !== "";
	const shown = createMemo(() =>
		typing()
			? search(query(), filter())
			: recent
					.map((name) => productByName.get(name))
					.filter((p): p is Product => !!p && fits(p, filter())),
	);

	return (
		<>
			<div class="flex shrink-0 flex-col gap-2 border-b p-3">
				<input
					type="search"
					name="q"
					enterkeyhint="search"
					placeholder="Suchen…"
					aria-label="Produkt suchen"
					class="h-12 w-full rounded-xl bg-surface px-4 text-base outline-accent"
					value={query()}
					onInput={(e) => setQuery(e.currentTarget.value)}
				/>
				<div class="flex gap-2">
					<ToggleButton.Root class={chip} pressed={vegan()} onChange={setVegan}>
						🌱 vegan
					</ToggleButton.Root>
					<ToggleButton.Root
						class={chip}
						pressed={glutenfree()}
						onChange={setGlutenfree}
					>
						🌾 glutenfrei
					</ToggleButton.Root>
				</div>
			</div>
			<div class="flex-1 overflow-y-auto">
				<Show when={!typing() && shown().length}>
					<h2 class={heading}>Zuletzt hinzugefügt</h2>
				</Show>
				<ul>
					<For
						each={shown()}
						fallback={
							<p class="p-8 text-center text-muted">
								{typing()
									? "Nichts gefunden."
									: "Produkt suchen und antippen, um es auf die Liste zu setzen."}
							</p>
						}
					>
						{(p) => <ProductRow product={p} />}
					</For>
				</ul>
			</div>
		</>
	);
}
