declare const brnUnit: unique symbol;

export type BrnMs = number & { readonly [brnUnit]: 'BrnMs' };

export type BrnPx = number & { readonly [brnUnit]: 'BrnPx' };

export function brnMs(n: number): BrnMs {
	if (!Number.isFinite(n) || n < 0) {
		throw new RangeError(`brnMs: a duration must be a finite number of milliseconds >= 0, got ${n}`);
	}
	return n as BrnMs;
}

export function brnPx(n: number): BrnPx {
	if (!Number.isFinite(n)) {
		throw new RangeError(`brnPx: a pixel offset must be a finite number, got ${n}`);
	}
	return n as BrnPx;
}
