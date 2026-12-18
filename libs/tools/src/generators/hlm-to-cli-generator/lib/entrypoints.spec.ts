import { type Tree } from '@nx/devkit';
import { createTreeWithEmptyWorkspace } from '@nx/devkit/testing';
import { findEntrypoints } from './entrypoints';

describe('findEntrypoints', () => {
	let tree: Tree;

	beforeEach(() => {
		tree = createTreeWithEmptyWorkspace();
		tree.write('libs/helm/button/ng-package.json', '{}');
		tree.write('libs/helm/button-next/ng-package.json', '{}');
		tree.write('libs/helm/menu-next/ng-package.json', '{}');
		tree.write('libs/helm/docs/readme.md', '');
		tree.write('libs/helm/package.json', '{}');
	});

	it('lists a library that has an ng-package.json', () => {
		expect(findEntrypoints(tree, 'libs/helm')).toContain('button');
	});

	it('leaves out a -next library, with or without a released counterpart', () => {
		expect(findEntrypoints(tree, 'libs/helm')).toEqual(['button']);
	});
});
