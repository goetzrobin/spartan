import { type Tree, writeJson } from '@nx/devkit';
import { createTreeWithEmptyWorkspace } from '@nx/devkit/testing';
import { runHealthcheck } from '../utils/runner';
import { brnSelectHealthcheck } from './brn-select';
import { fixable } from './fixable.test';
import { helmCopiesHealthcheck } from './helm-copies';

const TRIGGER_OF_1X = "@Component({ selector: 'hlm-select-trigger' })\nexport class HlmSelectTrigger {}\n";
const OLD = vi.hoisted(() => ({
	'index.ts':
		"import { HlmSelectTrigger } from './lib/hlm-select-trigger';\nexport * from './lib/hlm-select-trigger';\n",
}));
const NEW = vi.hoisted(() => ({
	'index.ts':
		"import { HlmSelectTrigger, HlmSelectTriggerIcon } from './lib/hlm-select-trigger';\n" +
		"import { HlmSelectItem } from './lib/hlm-select-item';\n" +
		"export * from './lib/hlm-select-trigger';\nexport * from './lib/hlm-select-item';\n" +
		'export const HlmSelectImports = [HlmSelectTrigger, HlmSelectTriggerIcon, HlmSelectItem] as const;\n',
	'lib/hlm-select-item.ts':
		"import { type HlmSelectSize } from './hlm-select-trigger';\nexport class HlmSelectItem { size?: HlmSelectSize; }\n",
	'lib/hlm-select-trigger.ts':
		"@Directive({ selector: '[hlmSelectTrigger]' })\nexport class HlmSelectTrigger {}\n" +
		"@Component({ selector: 'hlm-select-trigger-icon' })\nexport class HlmSelectTriggerIcon {}\n" +
		"export type HlmSelectSize = 'sm';\n",
}));
/** The kbd helm: the new file exports more, and no other file of the library needs it. */
const NEW_KBD = vi.hoisted(() => ({
	'index.ts': "export * from './lib/hlm-kbd';\n",
	'lib/hlm-kbd.ts': 'export class HlmKbd {}\nexport class HlmKbdGroup {}\n',
}));

vi.mock('../../base/lib/render-helm', () => ({
	unstyledHelmLibrary: vi.fn(async () => ({})),
	helmLibraryNames: vi.fn(async () => ['select', 'kbd']),
	loadStyleMap: vi.fn(async () => ({})),
	renderHelmLibrary: vi.fn(async (name: string) => ({ ...(name === 'select' ? NEW : NEW_KBD) })),
}));
vi.mock('../helm/released-helm-files.json', async () => {
	const { helmDigest, HELM_DIGEST_FORMAT } =
		await vi.importActual<typeof import('../../../utils/helm-files')>('../../../utils/helm-files');
	const files = { 'select/index.ts': { [helmDigest(OLD['index.ts'], '@spartan-ng/helm')]: ['vega'] } };
	return { default: { format: HELM_DIGEST_FORMAT, files } };
});

const ALIAS = '@spartan-ng/helm';
const SRC = 'libs/ui/select/src';
const TRIGGER = `${SRC}/lib/hlm-select-trigger.ts`;
const INCOMPLETE = 'Until then';

describe('A kept helm file that makes its library incomplete', () => {
	let tree: Tree;
	const findingOf = async (path: string) =>
		(await runHealthcheck(tree, helmCopiesHealthcheck, ALIAS)).issues?.find(({ details }) =>
			details?.startsWith(`${path}: `),
		)?.details;
	const fix = () => fixable(helmCopiesHealthcheck).fix(tree, { importAlias: ALIAS });

	beforeEach(() => {
		tree = createTreeWithEmptyWorkspace();
		writeJson(tree, 'package.json', { dependencies: { '@spartan-ng/brain': '^2.0.0' } });
		writeJson(tree, 'components.json', { componentsPath: 'libs/ui', importAlias: ALIAS, style: 'vega' });
		writeJson(tree, 'tsconfig.base.json', {
			compilerOptions: {
				paths: { [`${ALIAS}/select`]: [`./${SRC}/index.ts`], [`${ALIAS}/kbd`]: ['./libs/ui/kbd/src/index.ts'] },
			},
		});
		tree.write(`${SRC}/index.ts`, OLD['index.ts']);
		tree.write(TRIGGER, TRIGGER_OF_1X);
	});

	it('names what the other files need from it, before and after they are replaced', async () => {
		const expected =
			'Until then the select helm does not compile, and nothing that imports it: this file does not export HlmSelectSize, HlmSelectTriggerIcon, used in index.ts, lib/hlm-select-item.ts.';

		expect(await findingOf(TRIGGER)).toContain(expected);
		await fix();

		expect(tree.read(TRIGGER, 'utf-8')).toBe(TRIGGER_OF_1X);
		expect(await findingOf(TRIGGER)).toContain(expected);
	});

	it('says that the select in the app is checked only after that, which is so', async () => {
		tree.write(
			'app/page.ts',
			"@Component({ template: '<hlm-select-trigger></hlm-select-trigger>' })\nexport class Page {}\n",
		);
		await fix();

		expect(await findingOf(TRIGGER)).toContain(
			'The select in this app is checked only after that: run the healthcheck again.',
		);
		expect((await runHealthcheck(tree, brnSelectHealthcheck, ALIAS)).issues).toBeUndefined();
		tree.write(
			TRIGGER,
			NEW['lib/hlm-select-trigger.ts'].replace('HlmSelectTrigger {}', 'HlmSelectTrigger { own = 1; }'),
		);

		expect(await findingOf(TRIGGER)).not.toContain(INCOMPLETE);
		expect((await runHealthcheck(tree, brnSelectHealthcheck, ALIAS)).issues).toHaveLength(1);
	});

	it.each([
		['exports all of another file, which this file does not say', `${TRIGGER_OF_1X}export * from './own';\n`],
		['has all the names', `${NEW['lib/hlm-select-trigger.ts']}export const OWN = 1;\n`],
	])('says nothing about a file that %s', async (_, content) => {
		tree.write(TRIGGER, content);

		const finding = await findingOf(TRIGGER);

		expect(finding).toContain('it is kept');
		expect(finding).not.toContain(INCOMPLETE);
	});

	it('says nothing where only the CLI has a new name that no file of the library needs', async () => {
		tree.write('libs/ui/kbd/src/index.ts', NEW_KBD['index.ts']);
		tree.write('libs/ui/kbd/src/lib/hlm-kbd.ts', 'export class HlmKbd { own = 1; }\n');

		const finding = await findingOf('libs/ui/kbd/src/lib/hlm-kbd.ts');

		expect(finding).toContain('it is kept');
		expect(finding).not.toContain(INCOMPLETE);
	});

	it('says nothing while the index is kept too and needs no new name', async () => {
		tree.write(`${SRC}/index.ts`, `${OLD['index.ts']}export const OWN = 1;\n`);

		expect(await findingOf(TRIGGER)).not.toContain(INCOMPLETE);
	});
});
