import * as Checkbox from "@kobalte/core/checkbox";
import * as Dialog from "@kobalte/core/dialog";
import { createMemo, createSignal, For, Show } from "solid-js";
import { firstArea, parseImport } from "./catalog";
import { areas } from "./data";
import { heading, ProductRow } from "./Finder";
import { FloorMap } from "./FloorMap";
import {
	add,
	clearDone,
	exportList,
	type Item,
	list,
	step,
	toggle,
} from "./store";

const stepper =
	"size-12 shrink-0 text-xl text-muted active:bg-surface active:text-fg";

const count = (n: number, one: string, many: string) =>
	`${n} ${n === 1 ? one : many}`;

const shelfName = (shelf: number) => areas[shelf]?.description ?? "Sonstiges";

function Row(props: { item: Item }) {
	return (
		<li class="flex items-center border-b pl-4">
			<Checkbox.Root
				class="flex flex-1 items-center gap-3"
				checked={props.item.done}
				onChange={() => toggle(props.item.name)}
			>
				<Checkbox.Input />
				<Checkbox.Control class="flex size-6 shrink-0 items-center justify-center rounded-md border-2 border-muted text-white data-checked:border-accent data-checked:bg-accent">
					<Checkbox.Indicator>✓</Checkbox.Indicator>
				</Checkbox.Control>
				<Checkbox.Label class="flex min-h-12 flex-1 items-center py-2 data-checked:text-muted data-checked:line-through">
					{props.item.name}
				</Checkbox.Label>
			</Checkbox.Root>
			<Show when={!props.item.done}>
				<button
					type="button"
					class={stepper}
					aria-label="weniger"
					onClick={() => step(props.item.name, -1)}
				>
					−
				</button>
				<span class="w-6 text-center tabular-nums">{props.item.amount}</span>
				<button
					type="button"
					class={stepper}
					aria-label="mehr"
					onClick={() => step(props.item.name, 1)}
				>
					+
				</button>
			</Show>
		</li>
	);
}

/** Bottom sheet listing everything a shelf carries. */
function ShelfSheet(props: { shelf?: number; onClose: () => void }) {
	return (
		<Dialog.Root
			open={props.shelf !== undefined}
			onOpenChange={(open) => open || props.onClose()}
		>
			<Dialog.Portal>
				<Dialog.Overlay class="fixed inset-0 bg-black/40" />
				<Dialog.Content class="fixed inset-x-0 bottom-0 flex max-h-[70dvh] flex-col rounded-t-2xl bg-bg pb-[env(safe-area-inset-bottom)]">
					<Show when={props.shelf !== undefined && areas[props.shelf]}>
						{(area) => (
							<>
								<div class="flex shrink-0 items-center border-b pl-4">
									<Dialog.Title class="flex-1 font-semibold">
										{area().description}
									</Dialog.Title>
									<Dialog.CloseButton
										class="size-12 text-muted"
										aria-label="Schließen"
									>
										✕
									</Dialog.CloseButton>
								</div>
								<ul class="overflow-y-auto">
									<For
										each={area().products}
										fallback={
											<p class="p-8 text-center text-muted">
												Für dieses Regal sind keine Produkte erfasst.
											</p>
										}
									>
										{(p) => <ProductRow product={p} />}
									</For>
								</ul>
							</>
						)}
					</Show>
				</Dialog.Content>
			</Dialog.Portal>
		</Dialog.Root>
	);
}

export function ShoppingList() {
	const [message, setMessage] = createSignal("");
	const [shelf, setShelf] = createSignal<number>();
	// open items grouped by the first shelf carrying them, in walking order
	const stops = createMemo(() => {
		const byShelf = new Map<number, Item[]>();
		for (const item of list) {
			if (item.done) continue;
			const s = firstArea(item.name);
			byShelf.set(s, [...(byShelf.get(s) ?? []), item]);
		}
		return [...byShelf]
			.sort((a, b) => a[0] - b[0])
			.map(([shelf, items]) => ({ shelf, items }));
	});
	const done = createMemo(() => list.filter((i) => i.done));
	const progress = () =>
		stops().length
			? `Noch ${count(stops().length, "Regal", "Regale")} · ${count(list.length - done().length, "Artikel", "Artikel")}`
			: list.length
				? "Alles erledigt 🎉"
				: "";

	async function onExport() {
		try {
			await exportList();
			setMessage("Liste kopiert.");
		} catch {
			setMessage("Kopieren nicht möglich.");
		}
	}

	async function onImport() {
		try {
			const { entries, skipped } = parseImport(
				await navigator.clipboard.readText(),
			);
			add(entries);
			setMessage(
				`${entries.length} übernommen${skipped ? `, ${skipped} unbekannt` : ""}.`,
			);
		} catch {
			setMessage("Zwischenablage enthält keine gültige Liste.");
		}
	}

	return (
		<>
			<div class="shrink-0 border-b p-3">
				<Show when={progress()}>
					<p class="pb-2 text-sm font-semibold">{progress()}</p>
				</Show>
				<FloorMap stops={stops().map((s) => s.shelf)} onPick={setShelf} />
			</div>
			<div class="flex-1 overflow-y-auto">
				<Show when={!list.length}>
					<p class="p-8 text-center text-muted">
						Liste ist leer. Unter „Suchen“ Produkte antippen oder ein Regal im
						Plan antippen.
					</p>
				</Show>
				<For each={stops()} keyed={(g) => g.shelf}>
					{(g) => (
						<section>
							<h2 class={heading}>
								{shelfName(g().shelf)} · {g().items.length}
							</h2>
							<ul>
								<For each={g().items}>{(item) => <Row item={item} />}</For>
							</ul>
						</section>
					)}
				</For>
				<Show when={done().length}>
					<section>
						<h2 class={heading}>Erledigt</h2>
						<ul>
							<For each={done()}>{(item) => <Row item={item} />}</For>
						</ul>
					</section>
				</Show>
				<div class="flex flex-col items-center gap-4 p-6">
					<Show when={done().length}>
						<button
							type="button"
							class="h-12 rounded-full border px-6"
							onClick={clearDone}
						>
							Erledigte entfernen
						</button>
					</Show>
					<div class="flex gap-2 text-sm text-muted">
						<button type="button" class="h-10 px-2" onClick={onExport}>
							Liste kopieren
						</button>
						<button type="button" class="h-10 px-2" onClick={onImport}>
							Liste einfügen
						</button>
					</div>
					<Show when={message()}>
						<p role="status" class="text-sm">
							{message()}
						</p>
					</Show>
				</div>
			</div>
			<ShelfSheet shelf={shelf()} onClose={() => setShelf(undefined)} />
		</>
	);
}
