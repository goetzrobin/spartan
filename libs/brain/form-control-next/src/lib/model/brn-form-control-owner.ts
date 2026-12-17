import type { BrnFormControlOwner } from './brn-form-control-model';

type Owner<Change, Touch> = BrnFormControlOwner<Change, Touch>;

export function brnOwnerWithInput<Change, Touch>(owner: Owner<Change, Touch>): Owner<Change, Touch> {
	switch (owner.kind) {
		case 'self': {
			return { kind: 'input' };
		}
		case 'form': {
			return { ...owner, kind: 'input-and-form' };
		}
		case 'input':
		case 'input-and-form': {
			return owner;
		}
	}
}

export function brnOwnerWithoutInput<Change, Touch>(owner: Owner<Change, Touch>): Owner<Change, Touch> {
	switch (owner.kind) {
		case 'input': {
			return { kind: 'self' };
		}
		case 'input-and-form': {
			return { ...owner, kind: 'form' };
		}
		case 'self':
		case 'form': {
			return owner;
		}
	}
}

export function brnOwnerWithForm<Change, Touch>(owner: Owner<Change, Touch>, listener: Change): Owner<Change, Touch> {
	switch (owner.kind) {
		case 'self': {
			return { kind: 'form', listener, touchListener: null };
		}
		case 'input': {
			return { kind: 'input-and-form', listener, touchListener: null };
		}
		case 'form':
		case 'input-and-form': {
			return { ...owner, listener };
		}
	}
}

export function brnOwnerWithTouch<Change, Touch>(
	owner: Owner<Change, Touch>,
	touchListener: Touch,
): Owner<Change, Touch> {
	switch (owner.kind) {
		case 'self':
		case 'input': {
			return owner;
		}
		case 'form':
		case 'input-and-form': {
			return { ...owner, touchListener };
		}
	}
}

export function brnOwnerTakesChange<Change, Touch>(owner: Owner<Change, Touch>): boolean {
	switch (owner.kind) {
		case 'self':
		case 'form':
		case 'input-and-form': {
			return true;
		}
		case 'input': {
			return false;
		}
	}
}

export function brnOwnerListener<Change, Touch>(owner: Owner<Change, Touch>): Change | null {
	switch (owner.kind) {
		case 'self':
		case 'input': {
			return null;
		}
		case 'form':
		case 'input-and-form': {
			return owner.listener;
		}
	}
}

export function brnOwnerTouchListener<Change, Touch>(owner: Owner<Change, Touch>): Touch | null {
	switch (owner.kind) {
		case 'self':
		case 'input': {
			return null;
		}
		case 'form':
		case 'input-and-form': {
			return owner.touchListener;
		}
	}
}
