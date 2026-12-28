import { brnRunCollapsibleCommand } from '@spartan-ng/brain/collapsible-next';
import {
	BRN_ACCORDION_OPEN_ALL_SINGLE,
	BRN_ACCORDION_PANEL_KEPT_MOUNTED,
	BRN_ACCORDION_ROOT_KEPT_MOUNTED,
	BRN_ACCORDION_SECOND_PANEL,
	brnReportAccordion,
	brnWarnAccordion,
} from './brn-accordion-dom';
import type {
	BrnAccordionChangeDetails,
	BrnAccordionEffect,
	BrnAccordionItemRef,
	BrnAccordionMessage,
	BrnAccordionParts,
} from './brn-accordion-token';
import type { BrnAccordionInnerCommand, BrnAccordionValue } from './model/brn-accordion-model';

export interface BrnAccordionRunTarget {
	send(event: BrnAccordionMessage): void;
	announce(details: BrnAccordionChangeDetails): void;
	emit(value: BrnAccordionValue): void;
}

function runPanelCommand(item: BrnAccordionItemRef, command: BrnAccordionInnerCommand<BrnAccordionParts>): void {
	switch (command.type) {
		case 'warn-kept-mounted': {
			brnWarnAccordion(BRN_ACCORDION_PANEL_KEPT_MOUNTED);
			return;
		}
		case 'report-second-panel': {
			brnReportAccordion(BRN_ACCORDION_SECOND_PANEL, command.attached.element, command.rejected.element);
			return;
		}
		case 'announce-change':
		case 'emit-change':
		case 'queue-mount':
		case 'queue-unmount':
		case 'mount-panel':
		case 'unmount-panel':
		case 'measure-panel':
		case 'measure-natural':
		case 'restore-styles':
		case 'reveal-panel':
		case 'suppress-animation':
		case 'rehide-panel':
		case 'await-frame':
		case 'await-delay':
		case 'await-animations': {
			brnRunCollapsibleCommand(command, item.panelTarget);
			return;
		}
	}
}

export function brnRunAccordionCommand(command: BrnAccordionEffect, target: BrnAccordionRunTarget): void {
	switch (command.type) {
		case 'panel-command': {
			runPanelCommand(command.item, command.command);
			return;
		}
		case 'queue-lazy': {
			target.send({ type: 'lazy-due', item: command.item, lazy: command.lazy });
			return;
		}
		case 'render-lazy': {
			command.lazy.render();
			return;
		}
		case 'announce-value-change': {
			target.announce({
				value: command.value,
				reason: command.reason,
				event: command.source,
				cancel: () => {
					target.send({ type: 'value-change-cancelled', proposal: command.proposal });
				},
			});
			target.send({ type: 'value-change-announced', proposal: command.proposal });
			return;
		}
		case 'emit-value-change': {
			target.emit(command.value);
			return;
		}
		case 'prevent-key-default': {
			command.source.preventDefault();
			return;
		}
		case 'focus-trigger': {
			command.trigger.element.focus();
			return;
		}
		case 'warn-root-kept-mounted': {
			brnWarnAccordion(BRN_ACCORDION_ROOT_KEPT_MOUNTED);
			return;
		}
		case 'warn-open-all-single': {
			brnWarnAccordion(BRN_ACCORDION_OPEN_ALL_SINGLE);
			return;
		}
	}
}
