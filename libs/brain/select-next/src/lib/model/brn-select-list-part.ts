export interface BrnSelectListRef {
	readonly element: unknown;
}

export type BrnSelectListPart =
	{ readonly kind: 'none' } | { readonly kind: 'present'; readonly ref: BrnSelectListRef; readonly id: string };

export type BrnSelectListboxPart = 'popup' | 'list';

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

export function brnSelectListRefOf(list: BrnSelectListPart): BrnSelectListRef | null {
	switch (list.kind) {
		case 'none': {
			return null;
		}
		case 'present': {
			return list.ref;
		}
	}
}
