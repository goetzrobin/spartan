export function brnCommandContains(value: string, search: string, keywords: readonly string[]): boolean {
	const query = search.toLowerCase();
	return [value, ...keywords].some((text) => text.toLowerCase().includes(query));
}
