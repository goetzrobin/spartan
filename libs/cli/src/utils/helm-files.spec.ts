import { readJson, type Tree, writeJson } from '@nx/devkit';
import { createTreeWithEmptyWorkspace } from '@nx/devkit/testing';
import { hasConfigSettings } from './applied-migrations';
import { helmDigest, recordedHelmFiles, recordHelmFiles } from './helm-files';

const SOURCE = `import { Directive } from '@angular/core';
import { BrnTabs } from '@spartan-ng/brain/tabs';
import { classes } from '@spartan-ng/helm/utils';

@Directive({
	selector: '[hlmTabs],hlm-tabs',
	hostDirectives: [{ directive: BrnTabs, inputs: ['orientation', 'activationMode'] }],
	template: \`<div class="flex   gap-2">\${'x'}</div>\`,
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
  template: \`<div class="flex gap-2">
    \${"x"}
  </div>\`,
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
