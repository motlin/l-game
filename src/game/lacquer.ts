import {COMPS, LPATH} from "./geometry.ts";

// The look of the flat boards, matched to the link preview in scripts/icons/og.svg: lacquered pieces with a coloured
// edge, a rim line and a gloss bar, shiny discs, and ivory squares set into a dark well. Every board passes its own
// prefix for its gradient ids, since a gradient in a hidden board cannot paint a visible one.

const CELL = 100;
// How far a piece's top sits inside its squares, how thick its edge is, and how far below the top its shadow falls.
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
			y: top * CELL + 21,
			width: (Math.max(...columns) - left + 1) * CELL - 50,
		};
	});

// A piece on the squares it covers as drawn, after any turn of the board.
export function lacquerPiece(prefix: string, key: string, color: number[], cells: number[], N: number): string
{
	const body = LPATH(cells, N, CELL, INSET, 22, 20),
		rim = LPATH(cells, N, CELL, INSET * 2, 14, 13);
	return (
		shifted(0, SHADOW, `<path d="${body}" fill="#1d0f05" opacity=".3"/>`) +
		shifted(0, EDGE, `<path d="${body}" fill="${rgb(tint(color, -0.4))}"/>`) +
		`<path d="${body}" fill="url(#${prefix}-${key})"/><path d="${rim}" fill="none" stroke="#fff" stroke-opacity=".3" stroke-width="4"/>` +
		glossBars(cells, N)
			.map(
				({x, y, width}) =>
					`<rect class="gloss" x="${x}" y="${y}" width="${width}" height="13" rx="6.5" fill="#fff" opacity=".38"/>`,
			)
			.join("")
	);
}

// A disc on the square whose top left corner is x, y.
export function lacquerDisc(prefix: string, x: number, y: number): string
{
	const cx = x + CELL / 2,
		cy = y + CELL / 2,
		circle = (fill: string): string => `<circle cx="${cx}" cy="${cy}" r="${DISC_RADIUS}" ${fill}/>`;
	return (
		shifted(0, 9, circle('fill="#1d0f05" opacity=".3"')) +
		shifted(0, 5, circle('fill="#000"')) +
		circle(`fill="url(#${prefix}-disc)"`) +
		shifted(
			-10,
			-12,
			`<ellipse cx="${cx}" cy="${cy}" rx="9" ry="6" fill="#fff" opacity=".4" transform="rotate(-30 ${cx} ${cy})"/>`,
		)
	);
}
