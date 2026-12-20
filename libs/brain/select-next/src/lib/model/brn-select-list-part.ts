export type BrnSelectListPart<List> =
	{ readonly kind: 'none' } | { readonly kind: 'present'; readonly ref: List; readonly id: string };

export type BrnSelectListSource<List> = { readonly kind: 'popup' } | { readonly kind: 'list'; readonly ref: List };

export type BrnSelectListboxPart = 'popup' | 'list';

export function brnSelectListSourceOf<List>(list: BrnSelectListPart<List>): BrnSelectListSource<List> {
	switch (list.kind) {
		case 'none': {
			return { kind: 'popup' };
		}
		case 'present': {
			return { kind: 'list', ref: list.ref };
		}
	}
}

export function brnSelectListIsSource<List>(list: BrnSelectListPart<List>, source: BrnSelectListSource<List>): boolean {
	switch (list.kind) {
		case 'none': {
			return source.kind === 'popup';
		}
		case 'present': {
			return source.kind === 'list' && source.ref === list.ref;
		}
	}
}

export function brnSelectListboxPart<List>(list: BrnSelectListPart<List>): BrnSelectListboxPart {
	switch (list.kind) {
		case 'none': {
			return 'popup';
		}
		case 'present': {
			return 'list';
		}
	}
}

export function brnSelectListId<List>(list: BrnSelectListPart<List>): string | null {
	switch (list.kind) {
		case 'none': {
			return null;
		}
		case 'present': {
			return list.id;
		}
	}
}
