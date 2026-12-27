import {expect, type Page, test} from "@playwright/test";

// Opens the game the way a returning player sees it, past the first-visit lesson, and collects page errors.
async function open(page: Page): Promise<string[]>
{
	const errors: string[] = [];
	page.on("pageerror", (error) => errors.push(error.message));
	await page.goto("/");
	await page.locator("#tutSkip").click();
	return errors;
}

// Drags across board squares, given as indexes on an n by n board, the way a player swipes a piece into place.
async function swipe(page: Page, board: string, cells: number[], n: number): Promise<void>
{
	const box = (await page.locator(board).boundingBox())!;
	const at = (c: number): [number, number] => [
		box.x + ((c % n) + 0.5) * (box.width / n),
		box.y + (Math.floor(c / n) + 0.5) * (box.height / n),
	];
	await page.mouse.move(...at(cells[0]!));
	await page.mouse.down();
	for (const c of cells.slice(1))
		await page.mouse.move(
			...at(c),
			{
				steps: 4,
			},
		);
	await page.mouse.up();
}

// Where an element's left and right edges sit, to the pixel.
async function sides(page: Page, selector: string): Promise<number[]>
{
	const box = (await page.locator(selector).boundingBox())!;
	return [Math.round(box.x), Math.round(box.x + box.width)];
}

test("a 2-player game against the computer takes a move and answers it on the board the site opens with", async ({
	page,
}) =>
{
	const errors = await open(page);
	await expect(page.locator("#codeNow")).toHaveText("C5 N1 AP");
	for (const hidden of [
		"header h1",
		".seg.players",
		"#play",
		".settings",
		"main .pcode",
		".an.setup",
		"#lose",
		"#codes",
		".rules",
	])
		await expect(page.locator(hidden)).toBeHidden();
	for (const shown of ["#board", "#status", "#skip", "#undo", "#hint", ".seg.views", "#rotL", "#menu"])
		await expect(page.locator(shown)).toBeVisible();
	// The buttons above the board span exactly the board.
	expect(await sides(page, "header .tools")).toStrictEqual(await sides(page, "main .tray"));
	await expect(page.locator("#verdict")).toHaveText("Draw with perfect play");
	// The red L on B C G K moves to C G K L, which keeps the game a draw, so the computer cannot win at once.
	await swipe(page, "#board", [2, 6, 10, 11], 4);
	await expect(page.locator("#status")).toHaveText("Your move: a disc (optional)");
	await page.locator("#skip").click();
	await expect(page.locator("#status")).toHaveText("Computer (P2) is moving");
	await expect(page.locator("#status")).toHaveText(
		"Your move: place the L",
		{
			timeout: 10_000,
		},
	);
	await expect(page.locator("#codeNow")).not.toHaveText("C5 N1 AP");
	const played = await page.locator("#codeNow").textContent();
	await expect(page.locator("#redo")).toBeDisabled();
	await page.locator("#undo").click();
	await expect(page.locator("#codeNow")).toHaveText("C5 N1 AP");
	await page.locator("#redo").click();
	await expect(page.locator("#codeNow")).toHaveText(played!);
	await expect(page.locator("#redo")).toBeDisabled();
	// The menu has every setting and rule but no board, so there is one place to play; the game waits there.
	await page.locator("#menu").click();
	await expect(page).toHaveURL(/#menu$/);
	// On a wide screen every section of the menu is open.
	for (const shown of ["header h1", ".settings", "#play", ".rules ol", "#codeIn", "#loseBody"])
		await expect(page.locator(shown)).toBeVisible();
	// The pickers above the settings card share its edges.
	for (const picker of [".seg.players", ".seg.variants", ".seg.pieces", "#play"])
		expect(await sides(page, `header ${picker}`)).toStrictEqual(await sides(page, "main .panel"));
	for (const hidden of ["#menu", "#board", "#status", "#undo", ".seg.views"])
		await expect(page.locator(hidden)).toBeHidden();
	await page.locator("#play").click();
	await expect(page).not.toHaveURL(/#menu$/);
	await expect(page.locator("#board")).toBeVisible();
	await expect(page.locator("#codeNow")).toHaveText(played!);
	await page.locator("#menu").click();
	await page.locator("#newGame").click();
	await expect(page.locator("#board")).toBeVisible();
	await expect(page.locator("#codeNow")).toHaveText("C5 N1 AP");
	// A finished game: the result card spans the board, and everything in it lines up with the card's two inner edges.
	await page.locator("#menu").click();
	await page.locator("#codeIn").fill("P7 K7 CH");
	await page.locator("#codePlay").click();
	await expect(page.locator("#result > b")).toHaveText("Computer wins");
	const [left, right] = await sides(page, "main .tray");
	expect(
		{
			card: await sides(page, "#result"),
			headline: (await sides(page, "#result > b"))[0],
			row: await sides(page, "#result .row"),
			firstButton: (await sides(page, "#seeWays"))[0],
			lastButton: (await sides(page, "#reviewTree"))[1],
		},
	).toStrictEqual(
		{
			card: [left, right],
			headline: left! + 20,
			row: [left! + 20, right! - 20],
			firstButton: left! + 20,
			lastButton: right! - 20,
		},
	);
	const panel = await sides(page, "main .panel");
	expect((await sides(page, "#redo"))[1]).toBe(panel[1]! - 20);
	expect(errors).toStrictEqual([]);
});

test("switching to 4 players shows the battle board with four L's and four blockers", async ({page}) =>
{
	const errors = await open(page);
	await page.locator("#menu").click();
	await page
		.getByText(
			"4 players",
			{
				exact: true,
			},
		)
		.click();
	await expect(page.locator("#quad")).toBeVisible();
	await expect(page.locator("main.game")).toBeHidden();
	await expect(page.locator("#qstatus")).toHaveText("P1: move your L");
	await expect(page.locator("#qcodeNow")).toHaveText("1 B41 C23 E35 D57 A1 A6 F1 F6");
	await expect.poll(async () => page.locator("svg#qboard rect").count()).toBeGreaterThanOrEqual(36);
	await page.locator("#play").click();
	await expect(page.locator("#quad")).toBeVisible();
	expect(await sides(page, "header .tools")).toStrictEqual(await sides(page, "#quad .tray"));
	// The panel starts as far below the buttons as it does in a 2-player game.
	const tools = (await page.locator("header .tools").boundingBox())!,
		panel = (await page.locator("#quad .panel").boundingBox())!;
	expect(Math.round(panel.y - tools.y - tools.height)).toBe(14);
	for (const hidden of ["#qload", "#quad .colors", "#quad .qrules", ".qguide", "#qnew"])
		await expect(page.locator(hidden)).toBeHidden();
	for (const shown of ["#qboard", "#qskip", "#qundo", "#qredo", "#qscore"])
		await expect(page.locator(shown)).toBeVisible();
	// P1's L on B2 B3 B4 C4 moves to A2 A3 A4 B4, then the move is undone and redone.
	await swipe(page, "#qboard", [6, 12, 18, 19], 6);
	const moved = await page.locator("#qstatus").textContent();
	expect(moved).not.toBe("P1: move your L");
	await page.locator("#qundo").click();
	await expect(page.locator("#qstatus")).toHaveText("P1: move your L");
	await page.locator("#qredo").click();
	await expect(page.locator("#qstatus")).toHaveText(moved!);
	await expect(page.locator("#qredo")).toBeDisabled();
	// Each L keeps its gloss in both views.
	await expect(page.locator("#qboard .gloss")).toHaveCount(4);
	await page
		.getByText(
			"Corner view (3D)",
			{
				exact: true,
			},
		)
		.click();
	await expect(page.locator("#qboard .gloss")).toHaveCount(4);
	expect(errors).toStrictEqual([]);
});

test("switching to the T game reloads as the T game with its own opening", async ({page}) =>
{
	const errors = await open(page);
	await page.locator("#menu").click();
	await page
		.getByText(
			"T game",
			{
				exact: true,
			},
		)
		.click();
	// The reload stays on the menu, and Play leads to the T game's board.
	await expect(page.locator("header h1")).toHaveText("The T Game");
	await page.locator("#play").click();
	await expect(page.locator("#board")).toBeVisible();
	await expect(page).toHaveTitle("The T Game");
	await expect(page.locator("#codeNow")).toHaveText("B3 K3 P1");
	await expect(page.locator("#status")).toHaveText("Your move: place the T");
	expect(errors).toStrictEqual([]);
});

test("the lesson shows one step at a time, and a swipe only picks squares that can make an L", async ({page}) =>
{
	const errors: string[] = [];
	page.on("pageerror", (error) => errors.push(error.message));
	await page.goto("/");
	await page.locator("#tutGo").click();
	const picked = page.locator('#board rect[stroke-dasharray="10 6"]'),
		pieceHint = page.locator("#board g.pulse > path"),
		discHint = page.locator("#board g.pulse > line");
	await expect(page.locator("#coach h3")).toHaveText("Move your L.");
	await expect(pieceHint).toHaveCount(1);
	await expect(discHint).toHaveCount(0);
	// Down the right-hand column, whose fourth square would make a straight line, then back up and around the corner.
	// The whole board is in view beside the lesson, so nothing scrolls.
	const box = (await page.locator("#board").boundingBox())!;
	expect(box.y + box.height).toBeLessThanOrEqual(page.viewportSize()!.height);
	const over = async (c: number): Promise<void> =>
		page.mouse.move(
			box.x + ((c % 4) + 0.5) * (box.width / 4),
			box.y + (Math.floor(c / 4) + 0.5) * (box.height / 4),
			{
				steps: 4,
			},
		);
	await over(3);
	await page.mouse.down();
	for (const c of [7, 11, 15]) await over(c);
	await expect(picked).toHaveCount(3);
	for (const c of [11, 7, 3, 2]) await over(c);
	await expect(picked).toHaveCount(4);
	await page.mouse.up();
	await expect(page.locator("#coach h3")).toHaveText("Move a disc, or end your turn.");
	await expect(pieceHint).toHaveCount(0);
	await expect(discHint).toHaveCount(1);
	expect(errors).toStrictEqual([]);
});

// Where an element's top edge sits in the whole page, however far the page has scrolled.
async function pageTop(page: Page, selector: string): Promise<number>
{
	return page.locator(selector).evaluate((el) => Math.round(el.getBoundingClientRect().top + scrollY));
}

test("on a phone the menu's long sections start folded, with position codes above the ways to lose", async ({page}) =>
{
	await page.setViewportSize(
		{
			width: 390,
			height: 844,
		},
	);
	const errors = await open(page);
	const folds = [".rules", "#codes", "#lose"];
	for (const title of ["The L Game", "L vs T"])
	{
		await page.locator("#menu").click();
		if (title !== "The L Game")
			await page
				.getByText(
					"L vs T",
					{
						exact: true,
					},
				)
				.click();
		await expect(page.locator("header h1")).toHaveText(title);
		await expect(page.locator("details.fold[open]")).toHaveCount(0);
		for (const shown of folds) await expect(page.locator(`${shown} summary`)).toBeVisible();
		for (const hidden of [".rules ol", "#codeIn", "#loseBody"]) await expect(page.locator(hidden)).toBeHidden();
		// Shortest first, and every heading is within two screens of the top of the menu.
		const tops = await Promise.all(folds.map(async (fold) => pageTop(page, fold)));
		expect(tops).toStrictEqual([...tops].toSorted((a, b) => a - b));
		expect(tops[2]).toBeLessThan(2 * 844);
		expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
		await page.locator("#codes summary").click();
		await expect(page.locator("#codeIn")).toBeVisible();
		await expect(page.locator("#loseBody")).toBeHidden();
		if (title !== "The L Game") continue;
		// A finished game's button for the ways to lose opens that section, which was folded.
		await page.locator("#codeIn").fill("P7 K7 CH");
		await page.locator("#codePlay").click();
		await expect(page.locator("#result > b")).toHaveText("Computer wins");
		await page.locator("#seeWays").click();
		await expect(page.locator("#loseBody")).toBeVisible();
		await page.locator("#play").click();
	}
	expect(errors).toStrictEqual([]);
});

test("on a phone the 4-player battle's rules and guides start folded, with position codes first", async ({page}) =>
{
	await page.setViewportSize(
		{
			width: 390,
			height: 844,
		},
	);
	const errors = await open(page);
	await page.locator("#menu").click();
	await page
		.getByText(
			"4 players",
			{
				exact: true,
			},
		)
		.click();
	await expect(page.locator("#quad summary h2")).toHaveText([
		"4-player battle rules",
		"Position codes for 4 players",
		"Strategy guide: 4-player battle",
		"Manual: good and bad positions",
		"Ways you can lose",
	]);
	await expect(page.locator("#quad details.fold[open]")).toHaveCount(0);
	for (const hidden of ["#quad .qrules ol", "#qgridFig", "#qtraps", "#qweak"])
		await expect(page.locator(hidden)).toBeHidden();
	await page
		.getByText(
			"Position codes for 4 players",
			{
				exact: true,
			},
		)
		.click();
	await expect(page.locator("#qgridFig")).toBeVisible();
	await expect(page.locator("#qtraps")).toBeHidden();
	expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
	expect(errors).toStrictEqual([]);
});
