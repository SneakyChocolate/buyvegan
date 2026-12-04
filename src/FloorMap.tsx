import { areas } from "./data";

const minX = Math.min(...areas.map((a) => a.x));
const minY = Math.min(...areas.map((a) => a.y));
const maxX = Math.max(...areas.map((a) => a.x + a.w));
const maxY = Math.max(...areas.map((a) => a.y + a.h));

/** squared distance (map units) a tap may miss a shelf by; shelves are only ~5px wide on a phone */
const REACH = 40 ** 2;

function nearestShelf(x: number, y: number) {
	let best = -1;
	let bestD = REACH;
	areas.forEach((a, i) => {
		const dx = Math.max(a.x - x, 0, x - (a.x + a.w));
		const dy = Math.max(a.y - y, 0, y - (a.y + a.h));
		const d = dx * dx + dy * dy;
		if (d < bestD) {
			bestD = d;
			best = i;
		}
	});
	return best;
}

/** stops: shelves still to visit in walking order; the first one is next. */
export function FloorMap(props: {
	stops: number[];
	onPick: (shelf: number) => void;
}) {
	const stopSet = () => new Set(props.stops);

	function pick(e: MouseEvent & { currentTarget: SVGSVGElement }) {
		const m = e.currentTarget.getScreenCTM();
		if (!m) return;
		const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
		const shelf = nearestShelf(p.x, p.y);
		if (shelf >= 0) props.onPick(shelf);
	}

	return (
		// biome-ignore lint/a11y/useKeyWithClickEvents: tapping the map is a shortcut; every product is also reachable via search
		<svg
			viewBox={`${minX} ${minY} ${maxX - minX} ${maxY - minY}`}
			class="w-full cursor-pointer"
			role="img"
			aria-label="Marktplan, Regal antippen zeigt seine Produkte"
			onClick={pick}
		>
			{areas.map((a, i) => (
				<rect
					x={a.x}
					y={a.y}
					width={a.w}
					height={a.h}
					rx="3"
					class={
						i === props.stops[0]
							? "fill-accent"
							: stopSet().has(i)
								? "fill-muted"
								: "fill-line"
					}
				/>
			))}
		</svg>
	);
}
