import type { RouteMeta } from '@analogjs/router';
import { Component } from '@angular/core';
import { NgpPopover, NgpPopoverArrow, NgpPopoverTrigger } from 'ng-primitives/popover';
import { SpartanTestShell } from '../../../../app/shared/test/test-shell';
import { applyTestArgs } from '../../../../app/shared/test/test-args';

export const routeMeta: RouteMeta = { title: 'Compare: ngp', meta: [{ name: 'robots', content: 'noindex' }] };

@Component({
	selector: 'spartan-compare-ngp',
	imports: [SpartanTestShell, NgpPopover, NgpPopoverTrigger, NgpPopoverArrow],
	styles: `
		.place-center { display: flex; justify-content: center; gap: 200px; padding-top: 300px; }
		.place-bottom { position: fixed; bottom: 8px; left: 300px; }
		.place-right { position: fixed; top: 300px; right: 8px; }
		.tall { height: 3000px; }
		.panel { z-index: 50; width: 240px; padding: 12px; background: white; border: 1px solid #999; transition: opacity 150ms; }
		.panel[data-starting-style], .panel[data-ending-style] { opacity: 0; }
		.inner { z-index: 60; width: 160px; padding: 8px; background: #eef; border: 1px solid #99c; }
		.arrow { width: 10px; height: 10px; background: #999; }
		.card { position: fixed; top: 8px; right: 8px; }

		[ngpPopover], [ngpPopoverArrow] { position: absolute; }`,
	template: `
		<spartan-test-shell>
		<div [class.tall]="tall" [attr.dir]="dir">
			<div [class]="'place-' + place">
				<button data-t="trigger" #mainTrigger="ngpPopoverTrigger" [ngpPopoverTrigger]="mainTpl" [ngpPopoverTriggerPlacement]="placement()"
						[ngpPopoverTriggerOffset]="sideOffset" [ngpPopoverTriggerModal]="modal === true" [ngpPopoverTriggerScrollBehavior]="modal === true ? 'block' : 'reposition'"
						[ngpPopoverTriggerKeepMounted]="keepMounted" [ngpPopoverTriggerDisabled]="disabled">Open</button>
					<ng-template #mainTpl><div ngpPopover data-t="popup" class="panel">@if (notitle) {
							<p data-t="desc">Set the dimensions.</p>
						} @else {
							<h2 data-t="title" >Dimensions</h2>
							<p data-t="desc" >Set the dimensions.</p>
						}
						@if (autofocus) {
							<input data-t="auto" autofocus />
						}
						<input data-t="first" />
						<button data-t="inner-trigger" [ngpPopoverTrigger]="innerTpl">Inner</button>
						<ng-template #innerTpl><div ngpPopover data-t="inner-popup" class="inner"><button data-t="inner-btn">Inner action</button></div></ng-template>
						<button data-t="close" data-ngp-close (click)="mainTrigger.hide()">Close</button>
						<button data-t="last">Last</button>
						@if (arrow) { <div ngpPopoverArrow data-t="arrow" class="arrow"></div> }</div></ng-template>
			</div>
			<button data-t="outside" (click)="outside = outside + 1">Outside</button>
			<p data-t="counts">outside={{ outside }} changes={{ changes }}</p>
			<div class="card">
				<div data-t="div-trigger" [ngpPopoverTrigger]="cardTpl">Card trigger</div>
				<ng-template #cardTpl><div ngpPopover data-t="div-popup" class="panel"><p>Card popup</p><button data-t="div-btn">Ok</button></div></ng-template>
			</div>
		</div>
		</spartan-test-shell>
	`,
})
export default class CompareTestPage {
	protected side: any = 'bottom';
	protected align: any = 'center';
	protected sideOffset: any = 4;
	protected modal: any = undefined;
	protected place: any = 'center';
	protected keepMounted: any = false;
	protected controlled: any = false;
	protected tall: any = false;
	protected dir: any = 'ltr';
	protected disabled: any = false;
	protected autofocus: any = false;
	protected notitle: any = false;
	protected hover: any = false;
	protected arrow: any = false;
	protected twoTriggers: any = false;
	protected outside = 0;
	protected changes = 0;

	constructor() {
		applyTestArgs(this, ['side', 'align', 'sideOffset', 'modal', 'place', 'keepMounted', 'controlled', 'tall', 'dir', 'disabled', 'autofocus', 'notitle', 'hover', 'arrow', 'twoTriggers']);
	}

	protected placement(): any {
		return this.align === 'center' ? this.side : `${this.side}-${this.align}`;
	}
}
