function tokensOf(value: string): string[] {
	return value.split(' ').filter((token) => token !== '');
}

export function brnMenuMergeTokens(own: string | null, added: readonly string[]): string | null {
	if (added.length === 0) return own;
	const merged = [...new Set([...tokensOf(own ?? ''), ...added.flatMap(tokensOf)])].join(' ');
	return merged === '' ? null : merged;
}
