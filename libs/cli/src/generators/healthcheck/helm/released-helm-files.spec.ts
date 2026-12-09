import * as path from 'node:path';
import { helmDigest } from '../../../utils/helm-files';
import { STYLES } from '../../../utils/supported-styles';
import { helmLibraryNames, loadStyleMap, renderHelmLibrary } from '../../base/lib/render-helm';
import released from './released-helm-files.json';

const STYLES_DIR = path.join(__dirname, '../../../../../registry/src/styles');
const ALIAS = '@spartan-ng/helm';

describe('the list of released helm files', () => {
	it('knows every helm file this CLI generates, in every style (run pnpm helm-baseline when not)', async () => {
		const files = released.files as Record<string, Record<string, string[]>>;
		const missing: string[] = [];
		for (const name of await helmLibraryNames()) {
			for (const style of STYLES) {
				const rendered = await renderHelmLibrary(name, ALIAS, await loadStyleMap(style, STYLES_DIR));
				for (const [file, content] of Object.entries(rendered)) {
					if (!files[`${name}/${file}`]?.[helmDigest(content, ALIAS)]?.includes(style)) {
						missing.push(`${name}/${file} (${style})`);
					}
				}
			}
		}
		expect(missing).toEqual([]);
	}, 60_000);
});
