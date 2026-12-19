import { type Tree } from '@nx/devkit';
import * as path from 'node:path';

// A `-next` library is the 2.x rewrite of a released primitive. It takes the plain name when 1.x is
// removed, so until then the released CLI must not offer it under its `-next` name.
export function isReleasedEntrypoint(entrypoint: string): boolean {
	return !entrypoint.endsWith('-next');
}

export function findEntrypoints(tree: Tree, sourceRoot: string): string[] {
	return tree
		.children(sourceRoot)
		.filter((name) => !tree.isFile(path.join(sourceRoot, name)))
		.filter((name) => tree.exists(path.join(sourceRoot, name, 'ng-package.json')))
		.filter(isReleasedEntrypoint);
}
