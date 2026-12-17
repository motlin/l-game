import {$} from "./dom.ts";

// The two screens: play, where the page opens, with only the board and what a player needs mid-game, and the menu, at
// the #menu address, with every setting, rule and guide but no board. The CSS hides everything marked .setup while body
// has data-screen="play", and everything marked .playonly on the menu.
const MENU = "#menu";

const apply = (): void =>
{
	document.body.dataset["screen"] = location.hash === MENU ? "menu" : "play";
};

// Goes to the menu as a new history entry, so the browser's back button returns to the board.
export function openMenu(): void
{
	if (location.hash !== MENU)
		history.pushState(
			{
				menu: true,
			},
			"",
			MENU,
		);
	apply();
	window.scrollTo(0, 0);
}

// Back to the board: the history entry before the menu when this page pushed it, otherwise the same address without
// #menu, as when the page was opened straight at #menu.
export function closeMenu(): void
{
	if (location.hash !== MENU) return;
	// oxlint-disable-next-line typescript/no-unsafe-member-access -- history.state is whatever openMenu pushed, or null
	if (history.state?.menu === true) history.back();
	else
	{
		history.replaceState(null, "", location.pathname + location.search);
		show();
	}
}

// After a change of screen, which starts at the top. The boards are drawn while hidden, so there is nothing to redraw.
function show(): void
{
	apply();
	window.scrollTo(0, 0);
}

// The Play and Menu buttons, and every button that starts a game, which goes on to the board.
export function initScreens(): void
{
	// Choosing a piece reloads the page on the menu. The entry before it then belongs to the old page, and going back to
	// that would load the page again, so it no longer counts as pushed.
	if (history.state !== null) history.replaceState(null, "");
	apply();
	window.addEventListener("popstate", show);
	window.addEventListener("hashchange", apply);
	$("#menu").addEventListener("click", openMenu);
	for (const id of ["#play", "#newGame", "#qnew", "#mtnew", "#tutGo", "#codePlay"])
		$(id).addEventListener("click", closeMenu);
}
