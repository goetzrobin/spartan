export type BrnListAutoHighlight = 'off' | 'when-filtered' | 'always';

export function brnListAutoHighlights(mode: BrnListAutoHighlight, query: string): boolean {
	switch (mode) {
		case 'off': {
			return false;
		}
		case 'when-filtered': {
			return query !== '';
		}
		case 'always': {
			return true;
		}
	}
}
