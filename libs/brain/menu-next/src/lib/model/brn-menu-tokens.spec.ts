import { brnMenuMergeTokens } from './brn-menu-tokens';

describe('brnMenuMergeTokens', () => {
	it('leaves the value of the item exactly as written when nothing is added', () => {
		expect(brnMenuMergeTokens('trash-hint  trash-note', [])).toBe('trash-hint  trash-note');
		expect(brnMenuMergeTokens(null, [])).toBeNull();
	});

	it('puts the tokens of the item before the added ones', () => {
		expect(brnMenuMergeTokens('archive-hint', ['archive-keys'])).toBe('archive-hint archive-keys');
		expect(brnMenuMergeTokens(null, ['duplicate-keys'])).toBe('duplicate-keys');
	});

	it('lists a token once, whoever added it', () => {
		expect(brnMenuMergeTokens('Meta+S', ['Meta+S', 'Control+S'])).toBe('Meta+S Control+S');
		expect(brnMenuMergeTokens(null, ['Meta+C', 'Meta+C'])).toBe('Meta+C');
	});

	it('splits an added value that holds several tokens', () => {
		expect(brnMenuMergeTokens(null, ['Control+D Meta+D'])).toBe('Control+D Meta+D');
	});

	it('removes the attribute when the added values hold no token', () => {
		expect(brnMenuMergeTokens(null, [''])).toBeNull();
	});
});
