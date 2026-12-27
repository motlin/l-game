import {$$as} from "./dom.ts";

// The menu's long sections (rules, position codes, guides, ways to lose) are each a <details class="fold"> under its
// heading. A wide screen shows them all open, as one page to read. On a phone they start folded, so every heading is a
// short scroll away and a section opens when its heading is tapped.
const PHONE = "(max-width:820px)";

export function initFolds(): void
{
	const open = !matchMedia(PHONE).matches;
	for (const fold of $$as("details.fold", HTMLDetailsElement)) fold.open = open;
}

// Scrolls to something that may sit inside a folded section, which is opened first so there is something to scroll to.
export function reveal(target: Element, block: ScrollLogicalPosition): void
{
	const fold = target.closest("details.fold");
	if (fold instanceof HTMLDetailsElement) fold.open = true;
	target.scrollIntoView(
		{
			behavior: "smooth",
			block,
		},
	);
}
