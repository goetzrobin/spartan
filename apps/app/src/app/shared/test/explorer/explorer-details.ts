import { EXPLORER_NO_DETAILS, type ExplorerStoryDetails } from './explorer-manifest';

/**
 * The notes, doc comment and arg defaults of one story, from the generated details file. The file
 * is a separate chunk, so `/test` loads it only once a story is chosen.
 */
export function loadExplorerDetails(path: string): Promise<ExplorerStoryDetails> {
	return import('../../../../test-pages/test-explorer-details').then(
		(module) => module.TEST_EXPLORER_DETAILS[path] ?? EXPLORER_NO_DETAILS,
	);
}
