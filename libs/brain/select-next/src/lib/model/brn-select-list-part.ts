export interface BrnSelectListRef {
	readonly element: unknown;
}

export type BrnSelectListPart =
	{ readonly kind: 'none' } | { readonly kind: 'present'; readonly ref: BrnSelectListRef; readonly id: string };

export type BrnSelectListSource =
	{ readonly kind: 'popup' } | { readonly kind: 'list'; readonly ref: BrnSelectListRef };

export type BrnSelectListboxPart = 'popup' | 'list';

export function brnSelectListSourceOf(list: BrnSelectListPart): BrnSelectListSource {
	switch (list.kind) {
		case 'none': {
			return { kind: 'popup' };
		}
		case 'present': {
			return { kind: 'list', ref: list.ref };
		}
	}
}

export function brnSelectListIsSource(list: BrnSelectListPart, source: BrnSelectListSource): boolean {
	switch (list.kind) {
		case 'none': {
			return source.kind === 'popup';
		}
		case 'present': {
			return source.kind === 'list' && source.ref === list.ref;
		}
	}
}

export function brnSelectListboxPart(list: BrnSelectListPart): BrnSelectListboxPart {
	switch (list.kind) {
		case 'none': {
			return 'popup';
		}
		case 'present': {
			return 'list';
		}
	}
}

export function brnSelectListId(list: BrnSelectListPart): string | null {
	switch (list.kind) {
		case 'none': {
			return null;
		}
		case 'present': {
			return list.id;
		}
	}
}
