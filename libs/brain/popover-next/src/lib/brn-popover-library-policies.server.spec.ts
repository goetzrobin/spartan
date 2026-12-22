import { readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';

const BRAIN = resolve(import.meta.dirname, '../../..');
const HOSTS_POPOVER = /\bdirective: BrnPopover\b|\bhostDirectives: \[[^\]]*\bBrnPopover\b/;
const USE = /\bbehavior\.use\(\{/g;
const NAMED = /\bbehavior\.use\(\{\s*outsidePress: (\w+),/g;

const NAMES: Record<string, string> = {
	'alert-dialog-next': 'brnDragOutsidePress',
	'autocomplete-next': 'brnDragOutsidePress',
	'combobox-next': 'brnDragOutsidePress',
	'dialog-next': 'brnDragOutsidePress',
	'hover-card-next': 'brnDragOutsidePress',
	'menu-next': 'brnDragOutsidePress',
	'navigation-menu-next': 'brnDragOutsidePress',
	'select-next': 'brnDragOutsidePress',
	'tooltip-next': 'brnDragOutsidePress',
};

const FOLLOWS_MENU = ['context-menu-next', 'menubar-next'];

function sourceOf(library: string): string {
	const src = join(BRAIN, library, 'src');
	return readdirSync(src, { recursive: true, encoding: 'utf8' })
		.filter((file) => file.endsWith('.ts') && !/\.(spec|test)\.ts$/.test(file))
		.map((file) => readFileSync(join(src, file), 'utf8'))
		.join('\n');
}

const libraries = readdirSync(BRAIN, { withFileTypes: true })
	.filter((entry) => entry.isDirectory() && entry.name.endsWith('-next') && entry.name !== 'popover-next')
	.map(({ name }) => ({ name, source: sourceOf(name) }));

describe('the outside press policy of every library on the popover engine', () => {
	it('is named once in each library that calls behavior.use, and is the one listed here', () => {
		const named = libraries.flatMap(({ name, source }) => {
			const calls = source.match(USE)?.length ?? 0;
			return calls === 0 ? [] : [[name, calls, [...source.matchAll(NAMED)].map(([, policy]) => policy)]];
		});
		expect(named).toEqual(Object.entries(NAMES).map(([name, policy]) => [name, 1, [policy]]));
	});

	it('comes from the menu store in each library that hosts BrnPopover and names none', () => {
		const silent = libraries.filter(({ name, source }) => HOSTS_POPOVER.test(source) && !(name in NAMES));
		expect(silent.map(({ name }) => name)).toEqual(FOLLOWS_MENU);
		for (const { source } of silent) expect(source).toContain('provideBrnMenuStore(');
	});
});
