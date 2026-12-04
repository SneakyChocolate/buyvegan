import * as Tabs from "@kobalte/core/tabs";
import { createEffect, createMemo, createSignal, Show } from "solid-js";
import { Finder } from "./Finder";
import { ShoppingList } from "./ShoppingList";
import { list } from "./store";

const panel = "hidden min-h-0 flex-1 flex-col data-selected:flex";
const tab =
	"flex h-14 flex-1 items-center justify-center gap-2 font-semibold text-muted data-selected:text-accent";

/** Keeps the screen on while `when` holds; does nothing where unsupported. */
function keepAwake(when: () => boolean) {
	const on = createMemo(when);
	createEffect(on, (active) => {
		if (!active || !("wakeLock" in navigator)) return;
		let lock: WakeLockSentinel | undefined;
		let disposed = false;
		const request = () =>
			navigator.wakeLock.request("screen").then(
				(l) => {
					if (disposed) l.release();
					else lock = l;
				},
				() => {}, // denied (e.g. low battery): screen just dims as usual
			);
		// the browser drops the lock whenever the page is hidden
		const onVisible = () => {
			if (document.visibilityState === "visible") request();
		};
		request();
		document.addEventListener("visibilitychange", onVisible);
		return () => {
			disposed = true;
			document.removeEventListener("visibilitychange", onVisible);
			lock?.release();
		};
	});
}

export function App() {
	const [current, setCurrent] = createSignal("find");
	const open = () => list.filter((i) => !i.done).length;
	keepAwake(() => current() === "list" && open() > 0);

	return (
		<Tabs.Root
			value={current()}
			onChange={setCurrent}
			class="flex h-dvh flex-col pt-[env(safe-area-inset-top)]"
		>
			{/* forceMount keeps search text and filters when switching tabs */}
			<Tabs.Content value="find" forceMount class={panel}>
				<Finder />
			</Tabs.Content>
			<Tabs.Content value="list" forceMount class={panel}>
				<ShoppingList />
			</Tabs.Content>
			<Tabs.List class="flex shrink-0 border-t pb-[env(safe-area-inset-bottom)]">
				<Tabs.Trigger value="find" class={tab}>
					Suchen
				</Tabs.Trigger>
				<Tabs.Trigger value="list" class={tab}>
					Liste
					<Show when={open()}>
						{(n) => (
							<span class="min-w-6 rounded-full bg-accent px-1.5 text-sm text-white">
								{n()}
							</span>
						)}
					</Show>
				</Tabs.Trigger>
			</Tabs.List>
		</Tabs.Root>
	);
}
