import { Dialog, DIALOG_DATA } from '@angular/cdk/dialog';
import {
	type ComponentType,
	FlexibleConnectedPositionStrategy,
	OverlayOutsideClickDispatcher,
	OverlayPositionBuilder,
	type OverlayRef,
	ScrollStrategyOptions,
} from '@angular/cdk/overlay';
import type { TemplateRef, ViewContainerRef } from '@angular/core';
import { ElementRef, inject, Injectable, type InjectOptions, Injector, type StaticProvider } from '@angular/core';
import { filter, takeUntil } from 'rxjs/operators';
import { nextBrnDialogId } from './brn-dialog-id';
import type { BrnDialogOptions } from './brn-dialog-options';
import { BrnDialogRef } from './brn-dialog-ref';
import { injectBrnDialogDefaultOptions } from './brn-dialog-token';

let dialogSequence = 0;

export type BrnDialogContext<T> = T & { close: (result?: unknown) => void };

export const injectBrnDialogContext = <DialogContext = unknown>(options: InjectOptions = {}) =>
	inject(DIALOG_DATA, options) as DialogContext;

@Injectable({ providedIn: 'root' })
export class BrnDialogService {
	private readonly _overlayCloseDispatcher = inject(OverlayOutsideClickDispatcher);
	private readonly _cdkDialog = inject(Dialog);
	private readonly _positionBuilder = inject(OverlayPositionBuilder);
	private readonly _scrollStrategies = inject(ScrollStrategyOptions);
	private readonly _injector = inject(Injector);
	private readonly _defaultOptions = injectBrnDialogDefaultOptions();

	public open<DialogContext, DialogResult = unknown>(
		content: ComponentType<unknown> | TemplateRef<unknown>,
		vcr?: ViewContainerRef,
		context?: DialogContext,
		options?: Partial<BrnDialogOptions>,
	): BrnDialogRef<DialogResult> {
		const dialogId = ++dialogSequence;
		const mergedOptions: BrnDialogOptions = {
			...this._defaultOptions,
			...options,
			id: options?.id ?? nextBrnDialogId(),
		};

		if (this._cdkDialog.getDialogById(mergedOptions.id)) {
			throw new Error(`Dialog with ID: ${mergedOptions.id} already exists`);
		}

		const positionStrategy =
			mergedOptions.positionStrategy ??
			(mergedOptions.attachTo && mergedOptions.attachPositions.length
				? this._positionBuilder.flexibleConnectedTo(mergedOptions.attachTo).withPositions(mergedOptions.attachPositions)
				: this._positionBuilder.global().centerHorizontally().centerVertically());

		const scrollStrategy = this._scrollStrategyFor(mergedOptions.scrollStrategy);

		let brnDialogRef!: BrnDialogRef<DialogResult>;
		const contextOrData: BrnDialogContext<DialogContext> = {
			...(context as DialogContext),
			close: (result: unknown = undefined) => {
				brnDialogRef.close(result as DialogResult);
			},
		};

		const cdkDialogRef = this._cdkDialog.open<DialogResult, BrnDialogContext<DialogContext>>(content, {
			id: mergedOptions.id,
			role: mergedOptions.role,
			viewContainerRef: vcr,
			templateContext: () => ({ $implicit: contextOrData }),
			data: contextOrData,
			direction: mergedOptions.direction,
			hasBackdrop: mergedOptions.hasBackdrop,
			panelClass: mergedOptions.panelClass,
			backdropClass: mergedOptions.backdropClass,
			positionStrategy,
			scrollStrategy,
			restoreFocus: mergedOptions.restoreFocus,
			disableClose: true,
			autoFocus: mergedOptions.autoFocus,
			ariaDescribedBy: mergedOptions.ariaDescribedBy,
			ariaLabelledBy:
				mergedOptions.ariaLabelledBy === undefined ? `brn-dialog-title-${dialogId}` : mergedOptions.ariaLabelledBy,
			ariaLabel: mergedOptions.ariaLabel,
			ariaModal: mergedOptions.ariaModal,
			providers: (dialogRef) => {
				brnDialogRef = new BrnDialogRef(dialogRef, this._injector, dialogId, mergedOptions);
				return this._createProviders(brnDialogRef, mergedOptions);
			},
		});

		this._connectDismissalEvents(brnDialogRef, cdkDialogRef.overlayRef);
		return brnDialogRef;
	}

	private _createProviders<Result>(dialogRef: BrnDialogRef<Result>, options: BrnDialogOptions): StaticProvider[] {
		const providers: StaticProvider[] = [{ provide: BrnDialogRef, useValue: dialogRef }];
		if (options.providers) {
			providers.push(...(typeof options.providers === 'function' ? options.providers() : options.providers));
		}
		return providers;
	}

	private _connectDismissalEvents<Result>(dialogRef: BrnDialogRef<Result>, overlayRef: OverlayRef): void {
		const closed$ = dialogRef.closed$;

		overlayRef
			.outsidePointerEvents()
			.pipe(takeUntil(closed$))
			.subscribe(() => {
				if (this._isTopmostOutsideTarget(overlayRef)) dialogRef.dismiss('outside');
			});

		overlayRef
			.backdropClick()
			.pipe(takeUntil(closed$))
			.subscribe(() => dialogRef.dismiss('backdrop'));

		overlayRef
			.keydownEvents()
			.pipe(
				filter((event) => event.key === 'Escape' && !event.defaultPrevented),
				takeUntil(closed$),
			)
			.subscribe((event) => {
				if (this._overlayCloseDispatcher._attachedOverlays.at(-1) !== overlayRef) return;
				if (dialogRef.dismiss('escape')) event.preventDefault();
			});
	}

	private _isTopmostOutsideTarget(overlayRef: OverlayRef): boolean {
		const overlays = this._overlayCloseDispatcher._attachedOverlays;
		const index = overlays.indexOf(overlayRef);
		if (index === overlays.length - 1) return true;
		// A modal overlay above (one with a backdrop) blocks outside-dismissal of everything below it.
		if (overlays.slice(index + 1).some((overlay) => overlay.backdropElement)) return false;
		const topmost = overlays.at(-1);
		return overlays.length > 1 && topmost !== undefined && !this._isNested(overlayRef, topmost);
	}

	private _isNested(parent: OverlayRef, child: OverlayRef): boolean {
		const childOrigin = (child.getConfig().positionStrategy as FlexibleConnectedPositionStrategy)._origin;
		if (!childOrigin) return false;

		if ('x' in childOrigin && 'y' in childOrigin) {
			const rect = parent.hostElement.getBoundingClientRect();
			return (
				childOrigin.x >= rect.left &&
				childOrigin.x <= rect.right &&
				childOrigin.y >= rect.top &&
				childOrigin.y <= rect.bottom
			);
		}

		const element = childOrigin instanceof ElementRef ? childOrigin.nativeElement : childOrigin;
		return typeof Node !== 'undefined' && element instanceof Node ? parent.hostElement.contains(element) : false;
	}

	private _scrollStrategyFor(strategy: BrnDialogOptions['scrollStrategy']) {
		if (strategy === 'close') return this._scrollStrategies.close();
		if (strategy === 'reposition') return this._scrollStrategies.reposition();
		return strategy ?? this._scrollStrategies.block();
	}
}
