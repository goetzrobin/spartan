import { type BrnPx, brnMs, brnPx } from '@spartan-ng/brain/core';
import type {
	BrnAlign,
	BrnAlignCollision,
	BrnAnchor,
	BrnFallbackAxisSide,
	BrnOffset,
	BrnSideCollision,
	BrnSideSetting,
} from '@spartan-ng/brain/popover-next';
import type { BrnToastPositionerProps } from './model/brn-toast-anchoring';
import type {
	BrnToastActionProps,
	BrnToastCallback,
	BrnToastChanges,
	BrnToastEntry,
	BrnToastPriority,
	BrnToastTimeoutChange,
	BrnToastUpdateChanges,
} from './model/brn-toast-model';

export interface BrnToastPositionerOptions {
	readonly anchor?: BrnAnchor | null;
	readonly side?: BrnSideSetting;
	readonly align?: BrnAlign;
	readonly sideOffset?: BrnOffset;
	readonly alignOffset?: BrnOffset;
	readonly collisionPadding?: number;
	readonly arrowPadding?: number;
	readonly sideCollision?: BrnSideCollision;
	readonly alignCollision?: BrnAlignCollision;
	readonly fallbackAxisSide?: BrnFallbackAxisSide;
	readonly disableAnchorTracking?: boolean;
}

export interface BrnToastUpdateOptions<Data> {
	readonly title?: string | null;
	readonly description?: string | null;
	readonly type?: string | null;
	readonly timeout?: number | null;
	readonly priority?: BrnToastPriority;
	readonly data?: Data | null;
	readonly onClose?: BrnToastCallback | null;
	readonly onRemove?: BrnToastCallback | null;
	readonly actionProps?: Readonly<Partial<BrnToastActionProps>> | null;
	readonly positionerProps?: BrnToastPositionerOptions | null;
}

export interface BrnToastAddOptions<Data> extends BrnToastUpdateOptions<Data> {
	readonly id?: string;
}

export type BrnToastUpdater<Data> = (toast: BrnToastEntry<Data>) => BrnToastUpdateOptions<Data>;

export type BrnToastSettledOptions<Value, Data> =
	string | BrnToastUpdateOptions<Data> | ((value: Value) => string | BrnToastUpdateOptions<Data>);

export interface BrnToastPromiseOptions<Value, Data> {
	readonly loading: string | BrnToastAddOptions<Data>;
	readonly success: BrnToastSettledOptions<Value, Data>;
	readonly error: BrnToastSettledOptions<unknown, Data>;
}

function defined<Value>(value: Value | undefined, fallback: Value | null): Value | null {
	return value === undefined ? fallback : value;
}

export function brnToastUpdateChanges<Data>(options: BrnToastUpdateOptions<Data>): BrnToastUpdateChanges<Data> {
	return {
		...(options.title !== undefined && { title: options.title }),
		...(options.description !== undefined && { description: options.description }),
		...(options.type !== undefined && { type: options.type }),
		...(options.priority !== undefined && { priority: options.priority }),
		...(options.data !== undefined && { data: options.data }),
		...(options.onClose !== undefined && { onClose: options.onClose }),
		...(options.onRemove !== undefined && { onRemove: options.onRemove }),
		...(options.actionProps !== undefined && { actionProps: brnToastActionProps(options.actionProps) }),
		...(options.positionerProps !== undefined && {
			positionerProps: brnToastPositionerProps(options.positionerProps),
		}),
	};
}

function px(value: number | undefined): BrnPx | null {
	return value === undefined ? null : brnPx(value);
}

export function brnToastPositionerProps(options: BrnToastPositionerOptions | null): BrnToastPositionerProps | null {
	if (options === null) return null;
	return {
		anchor: options.anchor === undefined ? { kind: 'unset' } : { kind: 'set', anchor: options.anchor },
		side: options.side ?? null,
		align: options.align ?? null,
		sideOffset: options.sideOffset ?? null,
		alignOffset: options.alignOffset ?? null,
		collisionPadding: px(options.collisionPadding),
		arrowPadding: px(options.arrowPadding),
		sideCollision: options.sideCollision ?? null,
		alignCollision: options.alignCollision ?? null,
		fallbackAxisSide: options.fallbackAxisSide ?? null,
		disableAnchorTracking: options.disableAnchorTracking ?? null,
	};
}

export function brnToastActionProps(props: Readonly<Partial<BrnToastActionProps>> | null): BrnToastActionProps | null {
	if (props === null) return null;
	return {
		children: defined(props.children, null),
		id: defined(props.id, null),
		onClick: defined(props.onClick, null),
		disabled: props.disabled ?? false,
	};
}

export function brnToastTimeoutChange(options: BrnToastUpdateOptions<unknown>): BrnToastTimeoutChange {
	if (!Object.hasOwn(options, 'timeout')) return { kind: 'kept' };
	const timeout = defined(options.timeout, null);
	return { kind: 'set', timeout: timeout === null ? null : brnMs(timeout) };
}

export function brnToastAddChanges<Data>(options: BrnToastAddOptions<Data>): BrnToastChanges<Data> {
	const timeout = defined(options.timeout, null);
	return { ...brnToastUpdateChanges(options), timeout: timeout === null ? null : brnMs(timeout) };
}

export function brnToastResolveOptions<Value, Data>(
	options: BrnToastSettledOptions<Value, Data>,
	value: Value,
): BrnToastUpdateOptions<Data> {
	const resolved = typeof options === 'function' ? options(value) : options;
	return typeof resolved === 'string' ? { description: resolved } : resolved;
}

export function brnToastLoadingOptions<Data>(options: string | BrnToastAddOptions<Data>): BrnToastAddOptions<Data> {
	return typeof options === 'string' ? { description: options } : options;
}
