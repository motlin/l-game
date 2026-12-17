import {COMPS, LPATH} from "./geometry.ts";

// The look of the flat boards, matched to the link preview in scripts/icons/og.svg: lacquered pieces with a coloured
// edge, a rim line and a gloss bar, shiny discs, and ivory squares set into a dark well. Every board passes its own
// prefix for its gradient ids, since a gradient in a hidden board cannot paint a visible one.

const CELL = 100;
// How far a piece and its edge sit inside their squares, how thick its edge is, and how far below the top its shadow falls.
const INSET = 9,
	EDGE = 6,
	SHADOW = 11;
export const DISC_RADIUS = 29;

// Mixes a color toward white for a positive amount, or toward black for a negative one.
export const tint = (color: number[], amount: number): number[] =>
	color.map((v) => Math.round(Math.max(0, Math.min(255, amount > 0 ? v + (255 - v) * amount : v * (1 + amount)))));
const rgb = (color: number[]): string => `rgb(${color.join(",")})`;

const fade = (id: string, top: string, bottom: string): string =>
	`<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/></linearGradient>`;

// A board's gradients: its squares, its discs and one for each piece color, named by the color's key.
export const lacquerDefs = (prefix: string, colors: Record<string, number[]>): string =>
	fade(`${prefix}-tile`, "#fbf3e4", "#eadcc2") +
	`<radialGradient id="${prefix}-disc" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#5a5a5a"/><stop offset="1" stop-color="#0d0d0d"/></radialGradient>` +
	Object.entries(colors)
		.map(([key, color]) => fade(`${prefix}-${key}`, rgb(tint(color, 0.2)), rgb(tint(color, -0.15))))
		.join("");

export const well = (x: number, y: number, width: number, height: number): string =>
	`<rect x="${x - 4}" y="${y - 4}" width="${width + 8}" height="${height + 8}" rx="18" fill="#2b1a0d"/>`;

export const square = (prefix: string, x: number, y: number): string =>
	`<rect x="${x + 5}" y="${y + 5}" width="90" height="90" rx="12" fill="url(#${prefix}-tile)"/>`;

// A layer drawn off center. While the flat board spins, view.ts turns the offset back so light keeps coming from the
// top of the screen.
const shifted = (dx: number, dy: number, html: string): string =>
	`<g transform="translate(${dx},${dy})" data-sx="${dx}" data-sy="${dy}">${html}</g>`;

interface GlossBar
{
	x: number;
	y: number;
	width: number;
}

// Where light catches a piece: a bar along the top row of each of its parts.
export const glossBars = (cells: number[], N: number): GlossBar[] =>
	COMPS(cells, N).map((part) =>
	{
		const top = Math.min(...part.map((c) => Math.floor(c / N))),
			columns = part.filter((c) => Math.floor(c / N) === top).map((c) => c % N),
			left = Math.min(...columns);
		return {
			x: left * CELL + 25,
			y: top * CELL + 25,
			width: (Math.max(...columns) - left + 1) * CELL - 50,
		};
	});

// The inset and the outer and inner corner radius of a piece's top and of the rim line on it.
const OUTLINES =
{
	body: [INSET, 22, 20],
	rim: [INSET * 2, 14, 13],
} as const;

// A piece's outline with its edge hanging toward the bottom of the screen, on a board partway through a spin by angle.
function outline(cells: number[], N: number, name: keyof typeof OUTLINES, angle = 0): string
{
	const [inset, outer, inner] = OUTLINES[name];
	return LPATH(cells, N, CELL, inset, outer, inner, [EDGE * Math.sin(angle), EDGE * Math.cos(angle)]);
}

// Redraws the outlines on a spinning board, so each piece's edge keeps hanging toward the bottom of the screen.
export function spinOutlines(board: Element, angle: number): void
{
	for (const path of board.querySelectorAll<SVGPathElement>("path[data-cells]"))
	{
		const {cells, size, outline: name} = path.dataset;
		path.setAttribute(
			"d",
			outline(cells!.split(",").map(Number), Number(size), name === "rim" ? "rim" : "body", angle),
		);
	}
}

// A dashed outline centered in the square whose top left corner is x, y. Every side gets the same whole number of
// dashes, with one at its middle, so the pattern is the same on all four sides.
export function dashedSquare(x: number, y: number, inset: number, dash: number, gap: number, look: string): string
{
	const size = CELL - 2 * inset,
		radius = 14,
		straight = size - 2 * radius,
		side = straight + (Math.PI * radius) / 2,
		length = Math.round(side / (dash + gap)) * (dash + gap),
		middle = (straight / 2) * (length / side);
	return `<rect x="${x + inset}" y="${y + inset}" width="${size}" height="${size}" rx="${radius}" pathLength="${length * 4}" stroke-dasharray="${dash} ${gap}" stroke-dashoffset="${(dash / 2 - middle).toFixed(2)}" ${look}/>`;
}

// The dashed ring that marks the square a disc left.
export const dashedRing = (x: number, y: number): string =>
	`<circle cx="${x + CELL / 2}" cy="${y + CELL / 2}" r="22" fill="none" stroke="#8a7357" stroke-width="3" pathLength="144" stroke-dasharray="6 6" stroke-dashoffset="3"/>`;

// The cross on each square of a piece that has nowhere to go, centered on the piece's top.
export const cross = (x: number, y: number): string =>
	shifted(
		0,
		-EDGE / 2,
		`<g class="pulse" stroke="#fff" stroke-width="7" stroke-linecap="round"><line x1="${x + 30}" y1="${y + 30}" x2="${x + 70}" y2="${y + 70}"/><line x1="${x + 70}" y1="${y + 30}" x2="${x + 30}" y2="${y + 70}"/></g>`,
	);

// A piece on the squares it covers as drawn, after any turn of the board.
export function lacquerPiece(prefix: string, key: string, color: number[], cells: number[], N: number): string
{
	const path = (name: keyof typeof OUTLINES, look: string): string =>
		`<path data-cells="${cells.join(",")}" data-size="${N}" data-outline="${name}" d="${outline(cells, N, name)}" ${look}/>`;
	return (
		shifted(0, SHADOW, path("body", 'fill="#1d0f05" opacity=".3"')) +
		shifted(0, EDGE, path("body", `fill="${rgb(tint(color, -0.4))}"`)) +
		path("body", `fill="url(#${prefix}-${key})"`) +
		path("rim", 'fill="none" stroke="#fff" stroke-opacity=".3" stroke-width="4"') +
		glossBars(cells, N)
			.map(
				({x, y, width}) =>
					`<rect class="gloss" x="${x}" y="${y}" width="${width}" height="13" rx="6.5" fill="#fff" opacity=".38"/>`,
			)
			.join("")
	);
}

// A disc, with its edge, centered on the square whose top left corner is x, y.
export function lacquerDisc(prefix: string, x: number, y: number): string
{
	const cx = x + CELL / 2,
		cy = y + CELL / 2,
		circle = (fill: string): string => `<circle cx="${cx}" cy="${cy}" r="${DISC_RADIUS}" ${fill}/>`;
	return (
		shifted(0, 6.5, circle('fill="#1d0f05" opacity=".3"')) +
		shifted(0, 2.5, circle('fill="#000"')) +
		shifted(0, -2.5, circle(`fill="url(#${prefix}-disc)"`)) +
		shifted(
			-10,
			-14.5,
			`<ellipse cx="${cx}" cy="${cy}" rx="9" ry="6" fill="#fff" opacity=".4" transform="rotate(-30 ${cx} ${cy})"/>`,
		)
	);
}
