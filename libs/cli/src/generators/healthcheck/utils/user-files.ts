import type { Tree } from '@nx/devkit';
import { ownedHelmCopies } from '../../../utils/helm-files';
import { visitFiles } from '../../../utils/visit-files';

/**
 * Visits the files that are the user's to migrate: every file that is not ignored, without the helm copies
 * components.json records as generated and unchanged. The `Helm copies` check brings those up to date, and a
 * 1.x rename would break them where 2.0 has a library of the same name.
 */
export function visitUserFiles(tree: Tree, visitor: (path: string) => void): void {
	const owned = ownedHelmCopies(tree);
	visitFiles(tree, '/', (path) => {
		if (!owned(path)) visitor(path);
	});
}
