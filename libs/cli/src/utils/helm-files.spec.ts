import { readJson, type Tree, writeJson } from '@nx/devkit';
import { createTreeWithEmptyWorkspace } from '@nx/devkit/testing';
import { hasConfigSettings } from './applied-migrations';
import { HELM_DIGEST_FORMAT, helmDigest, isCurrentDigest, recordedHelmFiles, recordHelmFiles } from './helm-files';

const SOURCE = `import { Directive } from '@angular/core';
import { BrnTabs } from '@spartan-ng/brain/tabs';
import { classes } from '@spartan-ng/helm/utils';

@Directive({
	selector: '[hlmTabs],hlm-tabs',
	hostDirectives: [{ directive: BrnTabs, inputs: ['orientation', 'activationMode'] }],
	template: \`<div class="flex gap-2">\${'x'}</div>\`,
})
export class HlmTabs {
	constructor() {
		classes(() => 'group/tabs flex gap-2');
	}
}
`;

describe('helmDigest', () => {
	const digest = (text: string, alias = '@spartan-ng/helm') => helmDigest(text, alias);

	it('is the same after a formatter: line breaks, indentation, quotes, semicolons and trailing commas', () => {
		const formatted = `import { Directive } from "@angular/core"
import { BrnTabs } from "@spartan-ng/brain/tabs"
import { classes } from "@spartan-ng/helm/utils"

@Directive({
  selector: "[hlmTabs],hlm-tabs",
  hostDirectives: [
    {
      directive: BrnTabs,
      inputs: [
        "orientation",
        "activationMode",
      ],
    },
  ],
  template: \`<div class="flex gap-2">\${"x"}</div>\`,
})
export class HlmTabs {
  constructor() {
    classes(() => "group/tabs flex gap-2")
  }
}
`;
		expect(digest(formatted)).toBe(digest(SOURCE));
	});

	it('is the same for another import alias', () => {
		expect(digest(SOURCE.replaceAll('@spartan-ng/helm/', '@acme/ui/'), '@acme/ui')).toBe(digest(SOURCE));
	});

	it('keeps the content of strings and templates exactly', () => {
		expect(digest("const a = '';")).not.toBe(digest("const a = ' ';"));
		expect(digest("const a = 'flex gap-2';")).not.toBe(digest("const a = 'flex  gap-2';"));
		expect(digest('const t = `<b>x</b>`;')).not.toBe(digest('const t = `<b>\n  x\n</b>`;'));
	});

	it('is the same when a formatter re-indents a component template or drops the parentheses around an arrow body', () => {
		const component = (template: string) => `@Component({ selector: 'hlm-x', template: \`${template}\` }) class X {}`;
		expect(digest(component('\n\t\t@if (a()) {\n\t\t\t<ng-content />\n\t\t}\n\t'))).toBe(
			digest(component('\n    @if (a()) {\n      <ng-content />\n    }\n  ')),
		);
		expect(digest(component('\n\t\t{{ message() }}\n\t'))).toBe(digest(component(' {{ message() }} ')));
		expect(digest(component('<button\n\t\thlmBtn\n\t>x</button>'))).toBe(
			digest(component('<button hlmBtn>x</button>')),
		);
		expect(digest('computed(() =>\n\t(this.a() ? b : c),\n)')).toBe(digest('computed(() => this.a() ? b : c)'));
		expect(digest('const f = () => ({ a: 1 })')).not.toBe(digest('const f = () => { a: 1 }'));
	});

	it('keeps a change of the text, a class or a binding in a component template', () => {
		const component = (template: string) => `@Component({ selector: 'hlm-x', template: \`${template}\` }) class X {}`;
		expect(digest(component('<b>x</b>'))).not.toBe(digest(component('<b>y</b>')));
		expect(digest(component('<b class="flex">x</b>'))).not.toBe(digest(component('<b class="flex gap-2">x</b>')));
		expect(digest(component('<b [a]="b">x</b>'))).not.toBe(digest(component('<b [a]="c">x</b>')));
	});

	it('keeps the line breaks and semicolons that decide how the code parses', () => {
		const call = 'const a = b\n(c)';
		const separate = 'const a = b;\n(c)';
		expect(digest(call)).not.toBe(digest(separate));
		expect(digest(separate)).toBe(digest('const a = b\n;(c)'));
		expect(digest('const a = b\n[c]')).not.toBe(digest('const a = b;\n[c]'));
		expect(digest('const a = b\n`c`')).not.toBe(digest('const a = b;\n`c`'));
		expect(digest('function f() { return\nx }')).not.toBe(digest('function f() { return x }'));
		expect(digest('classes(\n  () => x,\n)')).toBe(digest('classes(() => x)'));
	});

	it('is of the current format', () => {
		expect(digest(SOURCE)).toMatch(new RegExp(`^v${HELM_DIGEST_FORMAT}-[0-9a-f]{16}$`));
		expect(isCurrentDigest(digest(SOURCE))).toBe(true);
		expect(isCurrentDigest('0123456789abcdef')).toBe(false);
	});

	it('changes with the code, a class or a comment', () => {
		expect(digest(SOURCE.replace(", 'activationMode'", ''))).not.toBe(digest(SOURCE));
		expect(digest(SOURCE.replace('flex gap-2', 'flex gap-3'))).not.toBe(digest(SOURCE));
		expect(digest(SOURCE.replace('export class', '// mine\nexport class'))).not.toBe(digest(SOURCE));
	});
});

describe('the record of generated helm files', () => {
	let tree: Tree;
	beforeEach(() => (tree = createTreeWithEmptyWorkspace()));

	it('adds, replaces and removes entries, sorted, and is not a setting', () => {
		recordHelmFiles(tree, { 'libs/ui/b.ts': '2', 'libs/ui/a.ts': '1' });
		recordHelmFiles(tree, { 'libs/ui/b.ts': null, 'libs/ui/c.ts': '3' });

		expect(readJson(tree, 'components.json')).toEqual({ helmFiles: { 'libs/ui/a.ts': '1', 'libs/ui/c.ts': '3' } });
		expect(hasConfigSettings(tree)).toBe(false);
	});

	it('keeps the settings, and reads nothing from a malformed entry', () => {
		writeJson(tree, 'components.json', { componentsPath: 'libs/ui', helmFiles: ['x'] });
		expect(recordedHelmFiles(tree)).toEqual({});
		recordHelmFiles(tree, { 'libs/ui/a.ts': '1' });
		expect(readJson(tree, 'components.json')).toEqual({
			componentsPath: 'libs/ui',
			helmFiles: { 'libs/ui/a.ts': '1' },
		});
	});
});
