import type { BrnFormControlOwner, BrnFormControlOwnerAnswer } from './brn-form-control-model';

type Owner<Value, Change, Touch> = BrnFormControlOwner<Value, Change, Touch>;

const SETTLED: BrnFormControlOwnerAnswer<never> = { kind: 'settled' };

export function brnOwnerWithInput<Value, Change, Touch>(
	owner: Owner<Value, Change, Touch>,
): Owner<Value, Change, Touch> {
	switch (owner.kind) {
		case 'self': {
			return { kind: 'input', answer: SETTLED };
		}
		case 'form': {
			return { ...owner, kind: 'input-and-form' };
		}
		case 'input':
		case 'input-and-form': {
			return brnOwnerAnswered(owner);
		}
	}
}

export function brnOwnerWithoutInput<Value, Change, Touch>(
	owner: Owner<Value, Change, Touch>,
): Owner<Value, Change, Touch> {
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

export function brnOwnerWithForm<Value, Change, Touch>(
	owner: Owner<Value, Change, Touch>,
	listener: Change,
): Owner<Value, Change, Touch> {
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

export function brnOwnerWithTouch<Value, Change, Touch>(
	owner: Owner<Value, Change, Touch>,
	touchListener: Touch,
): Owner<Value, Change, Touch> {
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

export function brnOwnerTakesChange<Value, Change, Touch>(owner: Owner<Value, Change, Touch>): boolean {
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

export function brnOwnerListener<Value, Change, Touch>(owner: Owner<Value, Change, Touch>): Change | null {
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

export function brnOwnerTouchListener<Value, Change, Touch>(owner: Owner<Value, Change, Touch>): Touch | null {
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

export function brnOwnerAnswer<Value, Change, Touch>(
	owner: Owner<Value, Change, Touch>,
): BrnFormControlOwnerAnswer<Value> {
	switch (owner.kind) {
		case 'input': {
			return owner.answer;
		}
		case 'self':
		case 'form':
		case 'input-and-form': {
			return SETTLED;
		}
	}
}

export function brnOwnerAnswered<Value, Change, Touch>(
	owner: Owner<Value, Change, Touch>,
): Owner<Value, Change, Touch> {
	return brnOwnerAnswer(owner).kind === 'settled' ? owner : { kind: 'input', answer: SETTLED };
}
