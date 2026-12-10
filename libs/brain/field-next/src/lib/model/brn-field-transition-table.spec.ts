import { describe, expect, it, test } from 'vitest';
import { commands } from 'vitest/browser';
import type { BrnFieldContext, BrnFieldSnapshot } from './brn-field-model';
import { nextBrnFieldState } from './brn-field-steps';
import {
	type ColumnName,
	columns,
	context,
	idle,
	ignoring,
	missing,
	outcomeOf,
	present,
	type Row,
	rowOf,
	SOURCE,
	starts,
	type TestEvent,
	type TestState,
} from './brn-field-table-fixture.test';
import { brnFieldFacts, brnFieldSnapshot, brnFieldValidityOf } from './brn-field-views';

const table: Record<Row, Record<ColumnName, string>> = {
	idle: {
		'name-input-changed': 'idle | accepted | {"name":"user"} | [{"type":"report-name","name":"user"}]',
		'disabled-input-changed':
			'idle | accepted | {"disabledByInput":true} | [{"type":"report-disabled","disabled":true},{"type":"report-display"}]',
		'invalid-input-changed': 'idle | accepted | {"invalidInput":true} | []',
		'touched-input-changed': 'idle | accepted | {"touchedInput":true} | []',
		'dirty-input-changed': 'idle | accepted | {"dirtyInput":true,"required":"enforced"} | []',
		'validation-mode-input-changed': 'idle/onChange | accepted | {"modeInput":"onChange"} | []',
		'validation-mode-input-changed/onBlur': 'idle/onBlur | accepted | {"modeInput":"onBlur"} | []',
		'validation-mode-input-changed/unset': 'idle | ignored | {} | []',
		'show-errors-input-changed': 'idle/rule | accepted | {"showsInput":"rule:onlyFocused"} | []',
		'show-errors-input-changed/unset': 'idle | ignored | {} | []',
		'debounce-input-changed': 'idle | accepted | {"debounceInput":300} | []',
		'debounce-input-changed/unset': 'idle | ignored | {} | []',
		'fieldset-disabled-changed':
			'idle | accepted | {"fieldsetDisabled":true} | [{"type":"report-disabled","disabled":true},{"type":"report-display"}]',
		'fieldset-disabled-changed/off': 'idle | ignored | {} | []',
		'form-errors-changed': 'idle | accepted | {"formErrors":["Taken"]} | [{"type":"report-display"}]',
		'form-errors-changed/none': 'idle | ignored | {} | []',
		'form-trigger-changed': 'idle | accepted | {"formTrigger":{"kind":"mode","mode":"onBlur"}} | []',
		'form-trigger-changed/unset': 'idle | ignored | {} | []',
		'control-registered': 'idle | accepted | {"filled":true,"seen":"b"} | []',
		'control-registered/other':
			'idle/stacked | accepted | {"filled":true,"seen":"b","control":{"kind":"registered","source":"control-2","formsBy":"control-2","name":null,"handle":"input","disabled":true,"invalid":true},"earlier":[{"entry":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false},"seen":"","filled":false}],"commits":2} | [{"type":"report-name","name":null}]',
		'control-registered/governed': 'idle | ignored | {} | []',
		'control-registered/nested':
			'idle | accepted | {"filled":true,"seen":"b","control":{"kind":"registered","source":"control-1","formsBy":"control-2","name":"email","handle":"input","disabled":false,"invalid":false}} | [{"type":"offer-forms-claim","except":"control-1"}]',
		'control-unregistered':
			'idle | accepted | {"control":{"kind":"none"},"commits":2} | [{"type":"offer-forms-claim","except":"control-1"},{"type":"report-name","name":null}]',
		'control-unregistered/other': 'idle | ignored | {} | []',
		'control-unregistered/unknown': 'idle | ignored | {} | []',
		'control-renamed':
			'idle | accepted | {"control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"mail","handle":"input","disabled":false,"invalid":false}} | [{"type":"report-name","name":"mail"}]',
		'control-renamed/other': 'idle | ignored | {} | []',
		'control-renamed/other/same': 'idle | ignored | {} | []',
		'control-disabled-changed':
			'idle | accepted | {"control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":true,"invalid":false}} | []',
		'control-disabled-changed/other': 'idle | ignored | {} | []',
		'control-invalid-changed':
			'idle | accepted | {"control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":true}} | []',
		'control-invalid-changed/other': 'idle/forced | accepted | {"forced":["control-2"]} | []',
		'control-invalid-changed/other-cleared': 'idle | ignored | {} | []',
		'control-focused': 'idle | accepted | {"focus":{"kind":"focused","source":"control-1"}} | []',
		'control-focused/other': 'idle | accepted | {"focus":{"kind":"focused","source":"control-2"}} | []',
		'control-focused/unknown': 'idle/focused-early | accepted | {"focus":{"kind":"focused","source":"control-3"}} | []',
		'control-focused/governed': 'idle | ignored | {} | []',
		'control-focus-released': 'idle | ignored | {} | []',
		'control-focus-released/other': 'idle | ignored | {} | []',
		'control-focus-released/governed': 'idle | ignored | {} | []',
		'control-blurred': 'idle | accepted | {"touched":true} | []',
		'control-blurred/other': 'idle | ignored | {} | []',
		'control-blurred/unknown': 'idle | ignored | {} | []',
		'control-blurred/governed': 'idle | ignored | {} | []',
		'render-passed': 'idle | ignored | {} | []',
		'render-passed/same': 'idle | ignored | {} | []',
		'control-value-observed':
			'idle | accepted | {"dirty":true,"filled":true,"required":"enforced","seen":"b","commits":2} | [{"type":"clear-form-error","name":"email"}]',
		'control-value-observed/same': 'idle | ignored | {} | []',
		'control-value-observed/other': 'idle | ignored | {} | []',
		'control-value-observed/other/same': 'idle | ignored | {} | []',
		'control-value-dismissed': 'idle | accepted | {"seen":"b"} | []',
		'control-value-dismissed/other': 'idle | ignored | {} | []',
		'control-value-dismissed/unknown': 'idle | ignored | {} | []',
		'control-value-changed':
			'idle | accepted | {"dirty":true,"filled":true,"required":"enforced","seen":"b","commits":2} | [{"type":"clear-form-error","name":"email"}]',
		'control-value-changed/emptied': 'idle | ignored | {} | []',
		'control-value-changed/other': 'idle | ignored | {} | []',
		'control-value-changed/other/emptied': 'idle | ignored | {} | []',
		'control-value-changed/unknown': 'idle | ignored | {} | []',
		'control-committed':
			'idle | accepted | {"touched":true,"commits":2} | [{"type":"read-validity","id":2,"value":"b","phase":"commit","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'control-committed/deferred':
			'committing | accepted | {"kind":"committing","touched":true,"commits":2} | [{"type":"await-submit"}]',
		'control-committed/other': 'idle | ignored | {} | []',
		'control-committed/unknown': 'idle | ignored | {} | []',
		'forms-observed':
			'idle/forms/touched | accepted | {"touched":true,"dirty":true,"source":{"kind":"forms","by":"control-1","status":"invalid","touched":true,"dirty":true,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[{"key":"required","message":""}],"control":{"name":"form-control"},"form":null},"commits":2} | [{"type":"bind-forms-events","source":"control-1","bound":{"control":{"name":"form-control"},"form":null}}]',
		'forms-observed/valid':
			'idle/forms/touched | accepted | {"touched":true,"dirty":true,"source":{"kind":"forms","by":"control-1","status":"valid","touched":true,"dirty":true,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[],"control":{"name":"form-control"},"form":null},"commits":2} | [{"type":"bind-forms-events","source":"control-1","bound":{"control":{"name":"form-control"},"form":null}}]',
		'forms-observed/disabled':
			'idle/forms | accepted | {"source":{"kind":"forms","by":"control-1","status":"disabled","touched":false,"dirty":false,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[],"control":{"name":"form-control"},"form":null},"commits":2} | [{"type":"bind-forms-events","source":"control-1","bound":{"control":{"name":"form-control"},"form":null}},{"type":"report-disabled","disabled":true},{"type":"report-display"}]',
		'forms-observed/other': 'idle | ignored | {} | []',
		'forms-observed/pristine':
			'idle/forms | accepted | {"source":{"kind":"forms","by":"control-1","status":"invalid","touched":false,"dirty":false,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[{"key":"required","message":""}],"control":{"name":"form-control"},"form":null},"commits":2} | [{"type":"bind-forms-events","source":"control-1","bound":{"control":{"name":"form-control"},"form":null}}]',
		'forms-observed/swapped':
			'idle/forms | accepted | {"source":{"kind":"forms","by":"control-1","status":"invalid","touched":false,"dirty":false,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[{"key":"required","message":""}],"control":{"name":"swapped-control"},"form":null},"commits":2} | [{"type":"bind-forms-events","source":"control-1","bound":{"control":{"name":"swapped-control"},"form":null}}]',
		'forms-observed/form-swapped':
			'idle/forms | accepted | {"source":{"kind":"forms","by":"control-1","status":"invalid","touched":false,"dirty":false,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[{"key":"required","message":""}],"control":{"name":"form-control"},"form":{"name":"swapped-form"}},"commits":2} | [{"type":"bind-forms-events","source":"control-1","bound":{"control":{"name":"form-control"},"form":{"name":"swapped-form"}}}]',
		'forms-released': 'idle | ignored | {} | []',
		'forms-released/other': 'idle | ignored | {} | []',
		'form-submitted':
			'idle | accepted | {"reveal":{"kind":"revealed","by":"submit"},"required":"enforced","commits":2} | [{"type":"read-validity","id":2,"value":"b","phase":"commit","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'form-submit-observed': 'idle | ignored | {} | []',
		'form-submit-observed/other': 'idle | ignored | {} | []',
		'form-reset': 'idle | accepted | {"value":"","commits":2} | []',
		'forms-reset': 'idle | ignored | {} | []',
		'forms-reset/other': 'idle | ignored | {} | []',
		'validation-requested':
			'idle | accepted | {"required":"enforced","commits":2} | [{"type":"read-validity","id":2,"value":"b","phase":"commit","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'validate-called':
			'idle | accepted | {"required":"enforced","commits":2} | [{"type":"read-validity","id":2,"value":"b","phase":"commit","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'custom-validity-inspected':
			'idle | accepted | {} | [{"type":"set-custom-validity","message":"external","target":"","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}},{"type":"read-validity","id":1,"value":"b","phase":"commit","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'custom-validity-inspected/replaced': 'idle | ignored | {} | []',
		'custom-validity-inspected/stale':
			'idle | accepted | {} | [{"type":"set-custom-validity","message":"external","target":"","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'wait-elapsed': 'idle | ignored | {} | []',
		'submit-wait-ended': 'idle | ignored | {} | []',
		'validity-read':
			'validating | accepted | {"kind":"validating","id":1,"candidate":"b","deferred":false,"shown":"pending"} | [{"type":"run-validator","id":1,"value":"b","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'validity-read/missing': 'idle | accepted | {"validity":{"kind":"valid"},"value":""} | [{"type":"report-display"}]',
		'validity-read/mismatched':
			'idle/invalid | accepted | {"validity":{"kind":"invalid","flags":{"badInput":false,"customError":false,"patternMismatch":false,"rangeOverflow":false,"rangeUnderflow":false,"stepMismatch":false,"tooLong":false,"tooShort":false,"typeMismatch":true,"valueMissing":false},"errors":[{"key":"typeMismatch","message":"Enter an email"}]},"value":"b"} | [{"type":"report-display"}]',
		'validity-read/revalidate':
			'idle | accepted | {} | [{"type":"read-validity","id":1,"value":"b","phase":"resolved","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'validity-read/revalidate/missing':
			'idle | accepted | {} | [{"type":"read-validity","id":1,"value":"","phase":"commit","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'validity-read/revalidate/mismatched': 'idle | ignored | {} | []',
		'validity-read/resolved':
			'idle | accepted | {"validity":{"kind":"valid"},"value":"b"} | [{"type":"report-display"}]',
		'validity-read/stale': 'idle | ignored | {} | []',
		'validator-deferred': 'idle | ignored | {} | []',
		'validator-deferred/stale': 'idle | ignored | {} | []',
		'validator-returned': 'idle | ignored | {} | []',
		'validator-returned/errors': 'idle | ignored | {} | []',
		'validator-returned/stale': 'idle | ignored | {} | []',
		'validator-failed': 'idle | ignored | {} | []',
		'validator-failed/stale': 'idle | ignored | {} | []',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | []',
	},
	'idle/onBlur': {
		'name-input-changed': 'idle/onBlur | accepted | {"name":"user"} | [{"type":"report-name","name":"user"}]',
		'disabled-input-changed':
			'idle/onBlur | accepted | {"disabledByInput":true} | [{"type":"report-disabled","disabled":true},{"type":"report-display"}]',
		'invalid-input-changed': 'idle/onBlur | accepted | {"invalidInput":true} | []',
		'touched-input-changed': 'idle/onBlur | accepted | {"touchedInput":true} | []',
		'dirty-input-changed': 'idle/onBlur | accepted | {"dirtyInput":true,"required":"enforced"} | []',
		'validation-mode-input-changed': 'idle/onChange | accepted | {"modeInput":"onChange"} | []',
		'validation-mode-input-changed/onBlur': 'idle/onBlur | ignored | {} | []',
		'validation-mode-input-changed/unset': 'idle | accepted | {"modeInput":null} | []',
		'show-errors-input-changed': 'idle/rule | accepted | {"showsInput":"rule:onlyFocused"} | []',
		'show-errors-input-changed/unset': 'idle/onBlur | ignored | {} | []',
		'debounce-input-changed': 'idle/onBlur | accepted | {"debounceInput":300} | []',
		'debounce-input-changed/unset': 'idle/onBlur | ignored | {} | []',
		'fieldset-disabled-changed':
			'idle/onBlur | accepted | {"fieldsetDisabled":true} | [{"type":"report-disabled","disabled":true},{"type":"report-display"}]',
		'fieldset-disabled-changed/off': 'idle/onBlur | ignored | {} | []',
		'form-errors-changed': 'idle/onBlur | accepted | {"formErrors":["Taken"]} | [{"type":"report-display"}]',
		'form-errors-changed/none': 'idle/onBlur | ignored | {} | []',
		'form-trigger-changed': 'idle/onBlur | accepted | {"formTrigger":{"kind":"mode","mode":"onBlur"}} | []',
		'form-trigger-changed/unset': 'idle/onBlur | ignored | {} | []',
		'control-registered': 'idle/onBlur | accepted | {"filled":true,"seen":"b"} | []',
		'control-registered/other':
			'idle/stacked | accepted | {"filled":true,"seen":"b","control":{"kind":"registered","source":"control-2","formsBy":"control-2","name":null,"handle":"input","disabled":true,"invalid":true},"earlier":[{"entry":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false},"seen":"","filled":false}],"commits":2} | [{"type":"report-name","name":null}]',
		'control-registered/governed': 'idle/onBlur | ignored | {} | []',
		'control-registered/nested':
			'idle/onBlur | accepted | {"filled":true,"seen":"b","control":{"kind":"registered","source":"control-1","formsBy":"control-2","name":"email","handle":"input","disabled":false,"invalid":false}} | [{"type":"offer-forms-claim","except":"control-1"}]',
		'control-unregistered':
			'idle/onBlur | accepted | {"control":{"kind":"none"},"commits":2} | [{"type":"offer-forms-claim","except":"control-1"},{"type":"report-name","name":null}]',
		'control-unregistered/other': 'idle/onBlur | ignored | {} | []',
		'control-unregistered/unknown': 'idle/onBlur | ignored | {} | []',
		'control-renamed':
			'idle/onBlur | accepted | {"control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"mail","handle":"input","disabled":false,"invalid":false}} | [{"type":"report-name","name":"mail"}]',
		'control-renamed/other': 'idle/onBlur | ignored | {} | []',
		'control-renamed/other/same': 'idle/onBlur | ignored | {} | []',
		'control-disabled-changed':
			'idle/onBlur | accepted | {"control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":true,"invalid":false}} | []',
		'control-disabled-changed/other': 'idle/onBlur | ignored | {} | []',
		'control-invalid-changed':
			'idle/onBlur | accepted | {"control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":true}} | []',
		'control-invalid-changed/other': 'idle/onBlur | accepted | {"forced":["control-2"]} | []',
		'control-invalid-changed/other-cleared': 'idle/onBlur | ignored | {} | []',
		'control-focused': 'idle/onBlur | accepted | {"focus":{"kind":"focused","source":"control-1"}} | []',
		'control-focused/other': 'idle/onBlur | accepted | {"focus":{"kind":"focused","source":"control-2"}} | []',
		'control-focused/unknown': 'idle/focused-early | accepted | {"focus":{"kind":"focused","source":"control-3"}} | []',
		'control-focused/governed': 'idle/onBlur | ignored | {} | []',
		'control-focus-released': 'idle/onBlur | ignored | {} | []',
		'control-focus-released/other': 'idle/onBlur | ignored | {} | []',
		'control-focus-released/governed': 'idle/onBlur | ignored | {} | []',
		'control-blurred':
			'idle/settling | accepted | {"touched":true,"blur":{"kind":"settling","value":"b"},"commits":2} | [{"type":"read-validity","id":2,"value":"b","phase":"commit","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}},{"type":"await-render"}]',
		'control-blurred/other': 'idle/onBlur | ignored | {} | []',
		'control-blurred/unknown': 'idle/onBlur | ignored | {} | []',
		'control-blurred/governed': 'idle/onBlur | ignored | {} | []',
		'render-passed': 'idle/onBlur | ignored | {} | []',
		'render-passed/same': 'idle/onBlur | ignored | {} | []',
		'control-value-observed':
			'idle/onBlur | accepted | {"dirty":true,"filled":true,"required":"enforced","seen":"b","commits":2} | [{"type":"clear-form-error","name":"email"}]',
		'control-value-observed/same': 'idle/onBlur | ignored | {} | []',
		'control-value-observed/other': 'idle/onBlur | ignored | {} | []',
		'control-value-observed/other/same': 'idle/onBlur | ignored | {} | []',
		'control-value-dismissed': 'idle/onBlur | accepted | {"seen":"b"} | []',
		'control-value-dismissed/other': 'idle/onBlur | ignored | {} | []',
		'control-value-dismissed/unknown': 'idle/onBlur | ignored | {} | []',
		'control-value-changed':
			'idle/onBlur | accepted | {"dirty":true,"filled":true,"required":"enforced","seen":"b","commits":2} | [{"type":"clear-form-error","name":"email"}]',
		'control-value-changed/emptied': 'idle/onBlur | ignored | {} | []',
		'control-value-changed/other': 'idle/onBlur | ignored | {} | []',
		'control-value-changed/other/emptied': 'idle/onBlur | ignored | {} | []',
		'control-value-changed/unknown': 'idle/onBlur | ignored | {} | []',
		'control-committed':
			'idle/onBlur | accepted | {"touched":true,"commits":2} | [{"type":"read-validity","id":2,"value":"b","phase":"commit","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'control-committed/deferred':
			'committing | accepted | {"kind":"committing","touched":true,"commits":2} | [{"type":"await-submit"}]',
		'control-committed/other': 'idle/onBlur | ignored | {} | []',
		'control-committed/unknown': 'idle/onBlur | ignored | {} | []',
		'forms-observed':
			'idle/forms/touched | accepted | {"touched":true,"dirty":true,"source":{"kind":"forms","by":"control-1","status":"invalid","touched":true,"dirty":true,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[{"key":"required","message":""}],"control":{"name":"form-control"},"form":null},"commits":2} | [{"type":"bind-forms-events","source":"control-1","bound":{"control":{"name":"form-control"},"form":null}},{"type":"report-display"}]',
		'forms-observed/valid':
			'idle/forms/touched | accepted | {"touched":true,"dirty":true,"source":{"kind":"forms","by":"control-1","status":"valid","touched":true,"dirty":true,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[],"control":{"name":"form-control"},"form":null},"commits":2} | [{"type":"bind-forms-events","source":"control-1","bound":{"control":{"name":"form-control"},"form":null}},{"type":"report-display"}]',
		'forms-observed/disabled':
			'idle/forms | accepted | {"source":{"kind":"forms","by":"control-1","status":"disabled","touched":false,"dirty":false,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[],"control":{"name":"form-control"},"form":null},"commits":2} | [{"type":"bind-forms-events","source":"control-1","bound":{"control":{"name":"form-control"},"form":null}},{"type":"report-disabled","disabled":true},{"type":"report-display"}]',
		'forms-observed/other': 'idle/onBlur | ignored | {} | []',
		'forms-observed/pristine':
			'idle/forms | accepted | {"source":{"kind":"forms","by":"control-1","status":"invalid","touched":false,"dirty":false,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[{"key":"required","message":""}],"control":{"name":"form-control"},"form":null},"commits":2} | [{"type":"bind-forms-events","source":"control-1","bound":{"control":{"name":"form-control"},"form":null}}]',
		'forms-observed/swapped':
			'idle/forms | accepted | {"source":{"kind":"forms","by":"control-1","status":"invalid","touched":false,"dirty":false,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[{"key":"required","message":""}],"control":{"name":"swapped-control"},"form":null},"commits":2} | [{"type":"bind-forms-events","source":"control-1","bound":{"control":{"name":"swapped-control"},"form":null}}]',
		'forms-observed/form-swapped':
			'idle/forms | accepted | {"source":{"kind":"forms","by":"control-1","status":"invalid","touched":false,"dirty":false,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[{"key":"required","message":""}],"control":{"name":"form-control"},"form":{"name":"swapped-form"}},"commits":2} | [{"type":"bind-forms-events","source":"control-1","bound":{"control":{"name":"form-control"},"form":{"name":"swapped-form"}}}]',
		'forms-released': 'idle/onBlur | ignored | {} | []',
		'forms-released/other': 'idle/onBlur | ignored | {} | []',
		'form-submitted':
			'idle/onBlur | accepted | {"reveal":{"kind":"revealed","by":"submit"},"required":"enforced","commits":2} | [{"type":"read-validity","id":2,"value":"b","phase":"commit","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'form-submit-observed': 'idle/onBlur | ignored | {} | []',
		'form-submit-observed/other': 'idle/onBlur | ignored | {} | []',
		'form-reset': 'idle/onBlur | accepted | {"value":"","commits":2} | []',
		'forms-reset': 'idle/onBlur | ignored | {} | []',
		'forms-reset/other': 'idle/onBlur | ignored | {} | []',
		'validation-requested':
			'idle/onBlur | accepted | {"required":"enforced","commits":2} | [{"type":"read-validity","id":2,"value":"b","phase":"commit","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'validate-called':
			'idle/onBlur | accepted | {"required":"enforced","commits":2} | [{"type":"read-validity","id":2,"value":"b","phase":"commit","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'custom-validity-inspected':
			'idle/onBlur | accepted | {} | [{"type":"set-custom-validity","message":"external","target":"","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}},{"type":"read-validity","id":1,"value":"b","phase":"commit","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'custom-validity-inspected/replaced': 'idle/onBlur | ignored | {} | []',
		'custom-validity-inspected/stale':
			'idle/onBlur | accepted | {} | [{"type":"set-custom-validity","message":"external","target":"","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'wait-elapsed': 'idle/onBlur | ignored | {} | []',
		'submit-wait-ended': 'idle/onBlur | ignored | {} | []',
		'validity-read':
			'validating | accepted | {"kind":"validating","id":1,"candidate":"b","deferred":false,"shown":"pending"} | [{"type":"run-validator","id":1,"value":"b","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'validity-read/missing':
			'idle/onBlur | accepted | {"validity":{"kind":"valid"},"value":""} | [{"type":"report-display"}]',
		'validity-read/mismatched':
			'idle/invalid | accepted | {"validity":{"kind":"invalid","flags":{"badInput":false,"customError":false,"patternMismatch":false,"rangeOverflow":false,"rangeUnderflow":false,"stepMismatch":false,"tooLong":false,"tooShort":false,"typeMismatch":true,"valueMissing":false},"errors":[{"key":"typeMismatch","message":"Enter an email"}]},"value":"b"} | [{"type":"report-display"}]',
		'validity-read/revalidate':
			'idle/onBlur | accepted | {} | [{"type":"read-validity","id":1,"value":"b","phase":"resolved","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'validity-read/revalidate/missing':
			'idle/onBlur | accepted | {} | [{"type":"read-validity","id":1,"value":"","phase":"commit","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'validity-read/revalidate/mismatched': 'idle/onBlur | ignored | {} | []',
		'validity-read/resolved':
			'idle/onBlur | accepted | {"validity":{"kind":"valid"},"value":"b"} | [{"type":"report-display"}]',
		'validity-read/stale': 'idle/onBlur | ignored | {} | []',
		'validator-deferred': 'idle/onBlur | ignored | {} | []',
		'validator-deferred/stale': 'idle/onBlur | ignored | {} | []',
		'validator-returned': 'idle/onBlur | ignored | {} | []',
		'validator-returned/errors': 'idle/onBlur | ignored | {} | []',
		'validator-returned/stale': 'idle/onBlur | ignored | {} | []',
		'validator-failed': 'idle/onBlur | ignored | {} | []',
		'validator-failed/stale': 'idle/onBlur | ignored | {} | []',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | []',
	},
	'idle/onChange': {
		'name-input-changed': 'idle/onChange | accepted | {"name":"user"} | [{"type":"report-name","name":"user"}]',
		'disabled-input-changed':
			'idle/onChange | accepted | {"disabledByInput":true} | [{"type":"report-disabled","disabled":true},{"type":"report-display"}]',
		'invalid-input-changed': 'idle/onChange | accepted | {"invalidInput":true} | []',
		'touched-input-changed': 'idle/onChange | accepted | {"touchedInput":true} | []',
		'dirty-input-changed': 'idle/onChange | accepted | {"dirtyInput":true,"required":"enforced"} | []',
		'validation-mode-input-changed': 'idle/onChange | ignored | {} | []',
		'validation-mode-input-changed/onBlur': 'idle/onBlur | accepted | {"modeInput":"onBlur"} | []',
		'validation-mode-input-changed/unset': 'idle | accepted | {"modeInput":null} | []',
		'show-errors-input-changed': 'idle/rule | accepted | {"showsInput":"rule:onlyFocused"} | []',
		'show-errors-input-changed/unset': 'idle/onChange | ignored | {} | []',
		'debounce-input-changed': 'idle/onChange/debounced | accepted | {"debounceInput":300} | []',
		'debounce-input-changed/unset': 'idle/onChange | ignored | {} | []',
		'fieldset-disabled-changed':
			'idle/onChange | accepted | {"fieldsetDisabled":true} | [{"type":"report-disabled","disabled":true},{"type":"report-display"}]',
		'fieldset-disabled-changed/off': 'idle/onChange | ignored | {} | []',
		'form-errors-changed': 'idle/onChange | accepted | {"formErrors":["Taken"]} | [{"type":"report-display"}]',
		'form-errors-changed/none': 'idle/onChange | ignored | {} | []',
		'form-trigger-changed': 'idle/onChange | accepted | {"formTrigger":{"kind":"mode","mode":"onBlur"}} | []',
		'form-trigger-changed/unset': 'idle/onChange | ignored | {} | []',
		'control-registered': 'idle/onChange | accepted | {"filled":true,"seen":"b"} | []',
		'control-registered/other':
			'idle/stacked | accepted | {"filled":true,"seen":"b","control":{"kind":"registered","source":"control-2","formsBy":"control-2","name":null,"handle":"input","disabled":true,"invalid":true},"earlier":[{"entry":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false},"seen":"","filled":false}],"commits":2} | [{"type":"report-name","name":null}]',
		'control-registered/governed': 'idle/onChange | ignored | {} | []',
		'control-registered/nested':
			'idle/onChange | accepted | {"filled":true,"seen":"b","control":{"kind":"registered","source":"control-1","formsBy":"control-2","name":"email","handle":"input","disabled":false,"invalid":false}} | [{"type":"offer-forms-claim","except":"control-1"}]',
		'control-unregistered':
			'idle/onChange | accepted | {"control":{"kind":"none"},"commits":2} | [{"type":"offer-forms-claim","except":"control-1"},{"type":"report-name","name":null}]',
		'control-unregistered/other': 'idle/onChange | ignored | {} | []',
		'control-unregistered/unknown': 'idle/onChange | ignored | {} | []',
		'control-renamed':
			'idle/onChange | accepted | {"control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"mail","handle":"input","disabled":false,"invalid":false}} | [{"type":"report-name","name":"mail"}]',
		'control-renamed/other': 'idle/onChange | ignored | {} | []',
		'control-renamed/other/same': 'idle/onChange | ignored | {} | []',
		'control-disabled-changed':
			'idle/onChange | accepted | {"control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":true,"invalid":false}} | []',
		'control-disabled-changed/other': 'idle/onChange | ignored | {} | []',
		'control-invalid-changed':
			'idle/onChange | accepted | {"control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":true}} | []',
		'control-invalid-changed/other': 'idle/onChange | accepted | {"forced":["control-2"]} | []',
		'control-invalid-changed/other-cleared': 'idle/onChange | ignored | {} | []',
		'control-focused': 'idle/onChange | accepted | {"focus":{"kind":"focused","source":"control-1"}} | []',
		'control-focused/other': 'idle/onChange | accepted | {"focus":{"kind":"focused","source":"control-2"}} | []',
		'control-focused/unknown': 'idle/focused-early | accepted | {"focus":{"kind":"focused","source":"control-3"}} | []',
		'control-focused/governed': 'idle/onChange | ignored | {} | []',
		'control-focus-released': 'idle/onChange | ignored | {} | []',
		'control-focus-released/other': 'idle/onChange | ignored | {} | []',
		'control-focus-released/governed': 'idle/onChange | ignored | {} | []',
		'control-blurred': 'idle/onChange | accepted | {"touched":true} | []',
		'control-blurred/other': 'idle/onChange | ignored | {} | []',
		'control-blurred/unknown': 'idle/onChange | ignored | {} | []',
		'control-blurred/governed': 'idle/onChange | ignored | {} | []',
		'render-passed': 'idle/onChange | ignored | {} | []',
		'render-passed/same': 'idle/onChange | ignored | {} | []',
		'control-value-observed':
			'idle/onChange | accepted | {"dirty":true,"filled":true,"required":"enforced","seen":"b","commits":2} | [{"type":"clear-form-error","name":"email"},{"type":"read-validity","id":2,"value":"b","phase":"commit","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'control-value-observed/same': 'idle/onChange | ignored | {} | []',
		'control-value-observed/other': 'idle/onChange | ignored | {} | []',
		'control-value-observed/other/same': 'idle/onChange | ignored | {} | []',
		'control-value-dismissed': 'idle/onChange | accepted | {"seen":"b"} | []',
		'control-value-dismissed/other': 'idle/onChange | ignored | {} | []',
		'control-value-dismissed/unknown': 'idle/onChange | ignored | {} | []',
		'control-value-changed':
			'idle/onChange | accepted | {"dirty":true,"filled":true,"required":"enforced","seen":"b","commits":2} | [{"type":"clear-form-error","name":"email"},{"type":"read-validity","id":2,"value":"b","phase":"commit","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'control-value-changed/emptied': 'idle/onChange | ignored | {} | []',
		'control-value-changed/other': 'idle/onChange | ignored | {} | []',
		'control-value-changed/other/emptied': 'idle/onChange | ignored | {} | []',
		'control-value-changed/unknown': 'idle/onChange | ignored | {} | []',
		'control-committed':
			'idle/onChange | accepted | {"touched":true,"commits":2} | [{"type":"read-validity","id":2,"value":"b","phase":"commit","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'control-committed/deferred':
			'committing | accepted | {"kind":"committing","touched":true,"commits":2} | [{"type":"await-submit"}]',
		'control-committed/other': 'idle/onChange | ignored | {} | []',
		'control-committed/unknown': 'idle/onChange | ignored | {} | []',
		'forms-observed':
			'idle/forms/touched | accepted | {"touched":true,"dirty":true,"source":{"kind":"forms","by":"control-1","status":"invalid","touched":true,"dirty":true,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[{"key":"required","message":""}],"control":{"name":"form-control"},"form":null},"commits":2} | [{"type":"bind-forms-events","source":"control-1","bound":{"control":{"name":"form-control"},"form":null}},{"type":"report-display"}]',
		'forms-observed/valid':
			'idle/forms/touched | accepted | {"touched":true,"dirty":true,"source":{"kind":"forms","by":"control-1","status":"valid","touched":true,"dirty":true,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[],"control":{"name":"form-control"},"form":null},"commits":2} | [{"type":"bind-forms-events","source":"control-1","bound":{"control":{"name":"form-control"},"form":null}},{"type":"report-display"}]',
		'forms-observed/disabled':
			'idle/forms | accepted | {"source":{"kind":"forms","by":"control-1","status":"disabled","touched":false,"dirty":false,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[],"control":{"name":"form-control"},"form":null},"commits":2} | [{"type":"bind-forms-events","source":"control-1","bound":{"control":{"name":"form-control"},"form":null}},{"type":"report-disabled","disabled":true},{"type":"report-display"}]',
		'forms-observed/other': 'idle/onChange | ignored | {} | []',
		'forms-observed/pristine':
			'idle/forms | accepted | {"source":{"kind":"forms","by":"control-1","status":"invalid","touched":false,"dirty":false,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[{"key":"required","message":""}],"control":{"name":"form-control"},"form":null},"commits":2} | [{"type":"bind-forms-events","source":"control-1","bound":{"control":{"name":"form-control"},"form":null}}]',
		'forms-observed/swapped':
			'idle/forms | accepted | {"source":{"kind":"forms","by":"control-1","status":"invalid","touched":false,"dirty":false,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[{"key":"required","message":""}],"control":{"name":"swapped-control"},"form":null},"commits":2} | [{"type":"bind-forms-events","source":"control-1","bound":{"control":{"name":"swapped-control"},"form":null}}]',
		'forms-observed/form-swapped':
			'idle/forms | accepted | {"source":{"kind":"forms","by":"control-1","status":"invalid","touched":false,"dirty":false,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[{"key":"required","message":""}],"control":{"name":"form-control"},"form":{"name":"swapped-form"}},"commits":2} | [{"type":"bind-forms-events","source":"control-1","bound":{"control":{"name":"form-control"},"form":{"name":"swapped-form"}}}]',
		'forms-released': 'idle/onChange | ignored | {} | []',
		'forms-released/other': 'idle/onChange | ignored | {} | []',
		'form-submitted':
			'idle/onChange | accepted | {"reveal":{"kind":"revealed","by":"submit"},"required":"enforced","commits":2} | [{"type":"read-validity","id":2,"value":"b","phase":"commit","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'form-submit-observed': 'idle/onChange | ignored | {} | []',
		'form-submit-observed/other': 'idle/onChange | ignored | {} | []',
		'form-reset': 'idle/onChange | accepted | {"value":"","commits":2} | []',
		'forms-reset': 'idle/onChange | ignored | {} | []',
		'forms-reset/other': 'idle/onChange | ignored | {} | []',
		'validation-requested':
			'idle/onChange | accepted | {"required":"enforced","commits":2} | [{"type":"read-validity","id":2,"value":"b","phase":"commit","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'validate-called':
			'idle/onChange | accepted | {"required":"enforced","commits":2} | [{"type":"read-validity","id":2,"value":"b","phase":"commit","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'custom-validity-inspected':
			'idle/onChange | accepted | {} | [{"type":"set-custom-validity","message":"external","target":"","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}},{"type":"read-validity","id":1,"value":"b","phase":"commit","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'custom-validity-inspected/replaced': 'idle/onChange | ignored | {} | []',
		'custom-validity-inspected/stale':
			'idle/onChange | accepted | {} | [{"type":"set-custom-validity","message":"external","target":"","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'wait-elapsed': 'idle/onChange | ignored | {} | []',
		'submit-wait-ended': 'idle/onChange | ignored | {} | []',
		'validity-read':
			'validating | accepted | {"kind":"validating","id":1,"candidate":"b","deferred":false,"shown":"pending"} | [{"type":"run-validator","id":1,"value":"b","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'validity-read/missing':
			'validating | accepted | {"kind":"validating","id":1,"candidate":"","deferred":false,"shown":"pending"} | [{"type":"run-validator","id":1,"value":"","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'validity-read/mismatched':
			'validating | accepted | {"kind":"validating","id":1,"candidate":"b","deferred":false,"shown":"pending"} | [{"type":"run-validator","id":1,"value":"b","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'validity-read/revalidate':
			'idle/onChange | accepted | {} | [{"type":"read-validity","id":1,"value":"b","phase":"resolved","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'validity-read/revalidate/missing':
			'idle/onChange | accepted | {} | [{"type":"read-validity","id":1,"value":"","phase":"commit","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'validity-read/revalidate/mismatched': 'idle/onChange | ignored | {} | []',
		'validity-read/resolved':
			'idle/onChange | accepted | {"validity":{"kind":"valid"},"value":"b"} | [{"type":"report-display"}]',
		'validity-read/stale': 'idle/onChange | ignored | {} | []',
		'validator-deferred': 'idle/onChange | ignored | {} | []',
		'validator-deferred/stale': 'idle/onChange | ignored | {} | []',
		'validator-returned': 'idle/onChange | ignored | {} | []',
		'validator-returned/errors': 'idle/onChange | ignored | {} | []',
		'validator-returned/stale': 'idle/onChange | ignored | {} | []',
		'validator-failed': 'idle/onChange | ignored | {} | []',
		'validator-failed/stale': 'idle/onChange | ignored | {} | []',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | []',
	},
	'idle/onChange/debounced': {
		'name-input-changed':
			'idle/onChange/debounced | accepted | {"name":"user"} | [{"type":"report-name","name":"user"}]',
		'disabled-input-changed':
			'idle/onChange/debounced | accepted | {"disabledByInput":true} | [{"type":"report-disabled","disabled":true},{"type":"report-display"}]',
		'invalid-input-changed': 'idle/onChange/debounced | accepted | {"invalidInput":true} | []',
		'touched-input-changed': 'idle/onChange/debounced | accepted | {"touchedInput":true} | []',
		'dirty-input-changed': 'idle/onChange/debounced | accepted | {"dirtyInput":true,"required":"enforced"} | []',
		'validation-mode-input-changed': 'idle/onChange/debounced | ignored | {} | []',
		'validation-mode-input-changed/onBlur': 'idle/onBlur | accepted | {"modeInput":"onBlur"} | []',
		'validation-mode-input-changed/unset': 'idle | accepted | {"modeInput":null} | []',
		'show-errors-input-changed': 'idle/rule | accepted | {"showsInput":"rule:onlyFocused"} | []',
		'show-errors-input-changed/unset': 'idle/onChange/debounced | ignored | {} | []',
		'debounce-input-changed': 'idle/onChange/debounced | ignored | {} | []',
		'debounce-input-changed/unset': 'idle/onChange | accepted | {"debounceInput":null} | []',
		'fieldset-disabled-changed':
			'idle/onChange/debounced | accepted | {"fieldsetDisabled":true} | [{"type":"report-disabled","disabled":true},{"type":"report-display"}]',
		'fieldset-disabled-changed/off': 'idle/onChange/debounced | ignored | {} | []',
		'form-errors-changed':
			'idle/onChange/debounced | accepted | {"formErrors":["Taken"]} | [{"type":"report-display"}]',
		'form-errors-changed/none': 'idle/onChange/debounced | ignored | {} | []',
		'form-trigger-changed': 'idle/onChange/debounced | accepted | {"formTrigger":{"kind":"mode","mode":"onBlur"}} | []',
		'form-trigger-changed/unset': 'idle/onChange/debounced | ignored | {} | []',
		'control-registered': 'idle/onChange/debounced | accepted | {"filled":true,"seen":"b"} | []',
		'control-registered/other':
			'idle/stacked | accepted | {"filled":true,"seen":"b","control":{"kind":"registered","source":"control-2","formsBy":"control-2","name":null,"handle":"input","disabled":true,"invalid":true},"earlier":[{"entry":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false},"seen":"","filled":false}],"commits":2} | [{"type":"report-name","name":null}]',
		'control-registered/governed': 'idle/onChange/debounced | ignored | {} | []',
		'control-registered/nested':
			'idle/onChange/debounced | accepted | {"filled":true,"seen":"b","control":{"kind":"registered","source":"control-1","formsBy":"control-2","name":"email","handle":"input","disabled":false,"invalid":false}} | [{"type":"offer-forms-claim","except":"control-1"}]',
		'control-unregistered':
			'idle/onChange/debounced | accepted | {"control":{"kind":"none"},"commits":2} | [{"type":"offer-forms-claim","except":"control-1"},{"type":"report-name","name":null}]',
		'control-unregistered/other': 'idle/onChange/debounced | ignored | {} | []',
		'control-unregistered/unknown': 'idle/onChange/debounced | ignored | {} | []',
		'control-renamed':
			'idle/onChange/debounced | accepted | {"control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"mail","handle":"input","disabled":false,"invalid":false}} | [{"type":"report-name","name":"mail"}]',
		'control-renamed/other': 'idle/onChange/debounced | ignored | {} | []',
		'control-renamed/other/same': 'idle/onChange/debounced | ignored | {} | []',
		'control-disabled-changed':
			'idle/onChange/debounced | accepted | {"control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":true,"invalid":false}} | []',
		'control-disabled-changed/other': 'idle/onChange/debounced | ignored | {} | []',
		'control-invalid-changed':
			'idle/onChange/debounced | accepted | {"control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":true}} | []',
		'control-invalid-changed/other': 'idle/onChange/debounced | accepted | {"forced":["control-2"]} | []',
		'control-invalid-changed/other-cleared': 'idle/onChange/debounced | ignored | {} | []',
		'control-focused': 'idle/onChange/debounced | accepted | {"focus":{"kind":"focused","source":"control-1"}} | []',
		'control-focused/other':
			'idle/onChange/debounced | accepted | {"focus":{"kind":"focused","source":"control-2"}} | []',
		'control-focused/unknown': 'idle/focused-early | accepted | {"focus":{"kind":"focused","source":"control-3"}} | []',
		'control-focused/governed': 'idle/onChange/debounced | ignored | {} | []',
		'control-focus-released': 'idle/onChange/debounced | ignored | {} | []',
		'control-focus-released/other': 'idle/onChange/debounced | ignored | {} | []',
		'control-focus-released/governed': 'idle/onChange/debounced | ignored | {} | []',
		'control-blurred': 'idle/onChange/debounced | accepted | {"touched":true} | []',
		'control-blurred/other': 'idle/onChange/debounced | ignored | {} | []',
		'control-blurred/unknown': 'idle/onChange/debounced | ignored | {} | []',
		'control-blurred/governed': 'idle/onChange/debounced | ignored | {} | []',
		'render-passed': 'idle/onChange/debounced | ignored | {} | []',
		'render-passed/same': 'idle/onChange/debounced | ignored | {} | []',
		'control-value-observed':
			'debouncing | accepted | {"kind":"debouncing","dirty":true,"filled":true,"required":"enforced","seen":"b","commits":2,"awaited":"b"} | [{"type":"clear-form-error","name":"email"},{"type":"start-timer","duration":300}]',
		'control-value-observed/same': 'idle/onChange/debounced | ignored | {} | []',
		'control-value-observed/other': 'idle/onChange/debounced | ignored | {} | []',
		'control-value-observed/other/same': 'idle/onChange/debounced | ignored | {} | []',
		'control-value-dismissed': 'idle/onChange/debounced | accepted | {"seen":"b"} | []',
		'control-value-dismissed/other': 'idle/onChange/debounced | ignored | {} | []',
		'control-value-dismissed/unknown': 'idle/onChange/debounced | ignored | {} | []',
		'control-value-changed':
			'debouncing | accepted | {"kind":"debouncing","dirty":true,"filled":true,"required":"enforced","seen":"b","commits":2,"awaited":"b"} | [{"type":"clear-form-error","name":"email"},{"type":"start-timer","duration":300}]',
		'control-value-changed/emptied': 'idle/onChange/debounced | ignored | {} | []',
		'control-value-changed/other': 'idle/onChange/debounced | ignored | {} | []',
		'control-value-changed/other/emptied': 'idle/onChange/debounced | ignored | {} | []',
		'control-value-changed/unknown': 'idle/onChange/debounced | ignored | {} | []',
		'control-committed':
			'idle/onChange/debounced | accepted | {"touched":true,"commits":2} | [{"type":"read-validity","id":2,"value":"b","phase":"commit","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'control-committed/deferred':
			'committing | accepted | {"kind":"committing","touched":true,"commits":2} | [{"type":"await-submit"}]',
		'control-committed/other': 'idle/onChange/debounced | ignored | {} | []',
		'control-committed/unknown': 'idle/onChange/debounced | ignored | {} | []',
		'forms-observed':
			'idle/forms/touched | accepted | {"touched":true,"dirty":true,"source":{"kind":"forms","by":"control-1","status":"invalid","touched":true,"dirty":true,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[{"key":"required","message":""}],"control":{"name":"form-control"},"form":null},"commits":2} | [{"type":"bind-forms-events","source":"control-1","bound":{"control":{"name":"form-control"},"form":null}},{"type":"report-display"}]',
		'forms-observed/valid':
			'idle/forms/touched | accepted | {"touched":true,"dirty":true,"source":{"kind":"forms","by":"control-1","status":"valid","touched":true,"dirty":true,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[],"control":{"name":"form-control"},"form":null},"commits":2} | [{"type":"bind-forms-events","source":"control-1","bound":{"control":{"name":"form-control"},"form":null}},{"type":"report-display"}]',
		'forms-observed/disabled':
			'idle/forms | accepted | {"source":{"kind":"forms","by":"control-1","status":"disabled","touched":false,"dirty":false,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[],"control":{"name":"form-control"},"form":null},"commits":2} | [{"type":"bind-forms-events","source":"control-1","bound":{"control":{"name":"form-control"},"form":null}},{"type":"report-disabled","disabled":true},{"type":"report-display"}]',
		'forms-observed/other': 'idle/onChange/debounced | ignored | {} | []',
		'forms-observed/pristine':
			'idle/forms | accepted | {"source":{"kind":"forms","by":"control-1","status":"invalid","touched":false,"dirty":false,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[{"key":"required","message":""}],"control":{"name":"form-control"},"form":null},"commits":2} | [{"type":"bind-forms-events","source":"control-1","bound":{"control":{"name":"form-control"},"form":null}}]',
		'forms-observed/swapped':
			'idle/forms | accepted | {"source":{"kind":"forms","by":"control-1","status":"invalid","touched":false,"dirty":false,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[{"key":"required","message":""}],"control":{"name":"swapped-control"},"form":null},"commits":2} | [{"type":"bind-forms-events","source":"control-1","bound":{"control":{"name":"swapped-control"},"form":null}}]',
		'forms-observed/form-swapped':
			'idle/forms | accepted | {"source":{"kind":"forms","by":"control-1","status":"invalid","touched":false,"dirty":false,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[{"key":"required","message":""}],"control":{"name":"form-control"},"form":{"name":"swapped-form"}},"commits":2} | [{"type":"bind-forms-events","source":"control-1","bound":{"control":{"name":"form-control"},"form":{"name":"swapped-form"}}}]',
		'forms-released': 'idle/onChange/debounced | ignored | {} | []',
		'forms-released/other': 'idle/onChange/debounced | ignored | {} | []',
		'form-submitted':
			'idle/onChange/debounced | accepted | {"reveal":{"kind":"revealed","by":"submit"},"required":"enforced","commits":2} | [{"type":"read-validity","id":2,"value":"b","phase":"commit","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'form-submit-observed': 'idle/onChange/debounced | ignored | {} | []',
		'form-submit-observed/other': 'idle/onChange/debounced | ignored | {} | []',
		'form-reset': 'idle/onChange/debounced | accepted | {"value":"","commits":2} | []',
		'forms-reset': 'idle/onChange/debounced | ignored | {} | []',
		'forms-reset/other': 'idle/onChange/debounced | ignored | {} | []',
		'validation-requested':
			'idle/onChange/debounced | accepted | {"required":"enforced","commits":2} | [{"type":"read-validity","id":2,"value":"b","phase":"commit","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'validate-called':
			'idle/onChange/debounced | accepted | {"required":"enforced","commits":2} | [{"type":"read-validity","id":2,"value":"b","phase":"commit","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'custom-validity-inspected':
			'idle/onChange/debounced | accepted | {} | [{"type":"set-custom-validity","message":"external","target":"","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}},{"type":"read-validity","id":1,"value":"b","phase":"commit","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'custom-validity-inspected/replaced': 'idle/onChange/debounced | ignored | {} | []',
		'custom-validity-inspected/stale':
			'idle/onChange/debounced | accepted | {} | [{"type":"set-custom-validity","message":"external","target":"","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'wait-elapsed': 'idle/onChange/debounced | ignored | {} | []',
		'submit-wait-ended': 'idle/onChange/debounced | ignored | {} | []',
		'validity-read':
			'validating | accepted | {"kind":"validating","id":1,"candidate":"b","deferred":false,"shown":"pending"} | [{"type":"run-validator","id":1,"value":"b","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'validity-read/missing':
			'validating | accepted | {"kind":"validating","id":1,"candidate":"","deferred":false,"shown":"pending"} | [{"type":"run-validator","id":1,"value":"","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'validity-read/mismatched':
			'validating | accepted | {"kind":"validating","id":1,"candidate":"b","deferred":false,"shown":"pending"} | [{"type":"run-validator","id":1,"value":"b","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'validity-read/revalidate':
			'idle/onChange/debounced | accepted | {} | [{"type":"read-validity","id":1,"value":"b","phase":"resolved","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'validity-read/revalidate/missing':
			'idle/onChange/debounced | accepted | {} | [{"type":"read-validity","id":1,"value":"","phase":"commit","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'validity-read/revalidate/mismatched': 'idle/onChange/debounced | ignored | {} | []',
		'validity-read/resolved':
			'idle/onChange/debounced | accepted | {"validity":{"kind":"valid"},"value":"b"} | [{"type":"report-display"}]',
		'validity-read/stale': 'idle/onChange/debounced | ignored | {} | []',
		'validator-deferred': 'idle/onChange/debounced | ignored | {} | []',
		'validator-deferred/stale': 'idle/onChange/debounced | ignored | {} | []',
		'validator-returned': 'idle/onChange/debounced | ignored | {} | []',
		'validator-returned/errors': 'idle/onChange/debounced | ignored | {} | []',
		'validator-returned/stale': 'idle/onChange/debounced | ignored | {} | []',
		'validator-failed': 'idle/onChange/debounced | ignored | {} | []',
		'validator-failed/stale': 'idle/onChange/debounced | ignored | {} | []',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | []',
	},
	'idle/rule': {
		'name-input-changed': 'idle/rule | accepted | {"name":"user"} | [{"type":"report-name","name":"user"}]',
		'disabled-input-changed':
			'idle/rule | accepted | {"disabledByInput":true} | [{"type":"report-disabled","disabled":true},{"type":"report-display"}]',
		'invalid-input-changed': 'idle/rule | accepted | {"invalidInput":true} | []',
		'touched-input-changed': 'idle/rule | accepted | {"touchedInput":true} | []',
		'dirty-input-changed': 'idle/rule | accepted | {"dirtyInput":true,"required":"enforced"} | []',
		'validation-mode-input-changed': 'idle/rule | accepted | {"modeInput":"onChange"} | []',
		'validation-mode-input-changed/onBlur': 'idle/rule | accepted | {"modeInput":"onBlur"} | []',
		'validation-mode-input-changed/unset': 'idle/rule | ignored | {} | []',
		'show-errors-input-changed': 'idle/rule | ignored | {} | []',
		'show-errors-input-changed/unset': 'idle | accepted | {"showsInput":null} | []',
		'debounce-input-changed': 'idle/rule | accepted | {"debounceInput":300} | []',
		'debounce-input-changed/unset': 'idle/rule | ignored | {} | []',
		'fieldset-disabled-changed':
			'idle/rule | accepted | {"fieldsetDisabled":true} | [{"type":"report-disabled","disabled":true},{"type":"report-display"}]',
		'fieldset-disabled-changed/off': 'idle/rule | ignored | {} | []',
		'form-errors-changed': 'idle/rule | accepted | {"formErrors":["Taken"]} | [{"type":"report-display"}]',
		'form-errors-changed/none': 'idle/rule | ignored | {} | []',
		'form-trigger-changed': 'idle/rule | accepted | {"formTrigger":{"kind":"mode","mode":"onBlur"}} | []',
		'form-trigger-changed/unset': 'idle/rule | ignored | {} | []',
		'control-registered': 'idle/rule | accepted | {"filled":true,"seen":"b"} | []',
		'control-registered/other':
			'idle/stacked | accepted | {"filled":true,"seen":"b","control":{"kind":"registered","source":"control-2","formsBy":"control-2","name":null,"handle":"input","disabled":true,"invalid":true},"earlier":[{"entry":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false},"seen":"","filled":false}],"commits":2} | [{"type":"report-name","name":null}]',
		'control-registered/governed': 'idle/rule | ignored | {} | []',
		'control-registered/nested':
			'idle/rule | accepted | {"filled":true,"seen":"b","control":{"kind":"registered","source":"control-1","formsBy":"control-2","name":"email","handle":"input","disabled":false,"invalid":false}} | [{"type":"offer-forms-claim","except":"control-1"}]',
		'control-unregistered':
			'idle/rule | accepted | {"control":{"kind":"none"},"commits":2} | [{"type":"offer-forms-claim","except":"control-1"},{"type":"report-name","name":null}]',
		'control-unregistered/other': 'idle/rule | ignored | {} | []',
		'control-unregistered/unknown': 'idle/rule | ignored | {} | []',
		'control-renamed':
			'idle/rule | accepted | {"control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"mail","handle":"input","disabled":false,"invalid":false}} | [{"type":"report-name","name":"mail"}]',
		'control-renamed/other': 'idle/rule | ignored | {} | []',
		'control-renamed/other/same': 'idle/rule | ignored | {} | []',
		'control-disabled-changed':
			'idle/rule | accepted | {"control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":true,"invalid":false}} | []',
		'control-disabled-changed/other': 'idle/rule | ignored | {} | []',
		'control-invalid-changed':
			'idle/rule | accepted | {"control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":true}} | []',
		'control-invalid-changed/other': 'idle/rule | accepted | {"forced":["control-2"]} | []',
		'control-invalid-changed/other-cleared': 'idle/rule | ignored | {} | []',
		'control-focused': 'idle/rule | accepted | {"focus":{"kind":"focused","source":"control-1"}} | []',
		'control-focused/other': 'idle/rule | accepted | {"focus":{"kind":"focused","source":"control-2"}} | []',
		'control-focused/unknown': 'idle/focused-early | accepted | {"focus":{"kind":"focused","source":"control-3"}} | []',
		'control-focused/governed': 'idle/rule | ignored | {} | []',
		'control-focus-released': 'idle/rule | ignored | {} | []',
		'control-focus-released/other': 'idle/rule | ignored | {} | []',
		'control-focus-released/governed': 'idle/rule | ignored | {} | []',
		'control-blurred': 'idle/rule | accepted | {"touched":true} | []',
		'control-blurred/other': 'idle/rule | ignored | {} | []',
		'control-blurred/unknown': 'idle/rule | ignored | {} | []',
		'control-blurred/governed': 'idle/rule | ignored | {} | []',
		'render-passed': 'idle/rule | ignored | {} | []',
		'render-passed/same': 'idle/rule | ignored | {} | []',
		'control-value-observed':
			'idle/rule | accepted | {"dirty":true,"filled":true,"required":"enforced","seen":"b","commits":2} | [{"type":"clear-form-error","name":"email"},{"type":"read-validity","id":2,"value":"b","phase":"commit","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'control-value-observed/same': 'idle/rule | ignored | {} | []',
		'control-value-observed/other': 'idle/rule | ignored | {} | []',
		'control-value-observed/other/same': 'idle/rule | ignored | {} | []',
		'control-value-dismissed': 'idle/rule | accepted | {"seen":"b"} | []',
		'control-value-dismissed/other': 'idle/rule | ignored | {} | []',
		'control-value-dismissed/unknown': 'idle/rule | ignored | {} | []',
		'control-value-changed':
			'idle/rule | accepted | {"dirty":true,"filled":true,"required":"enforced","seen":"b","commits":2} | [{"type":"clear-form-error","name":"email"},{"type":"read-validity","id":2,"value":"b","phase":"commit","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'control-value-changed/emptied': 'idle/rule | ignored | {} | []',
		'control-value-changed/other': 'idle/rule | ignored | {} | []',
		'control-value-changed/other/emptied': 'idle/rule | ignored | {} | []',
		'control-value-changed/unknown': 'idle/rule | ignored | {} | []',
		'control-committed':
			'idle/rule | accepted | {"touched":true,"commits":2} | [{"type":"read-validity","id":2,"value":"b","phase":"commit","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'control-committed/deferred':
			'committing | accepted | {"kind":"committing","touched":true,"commits":2} | [{"type":"await-submit"}]',
		'control-committed/other': 'idle/rule | ignored | {} | []',
		'control-committed/unknown': 'idle/rule | ignored | {} | []',
		'forms-observed':
			'idle/forms/touched | accepted | {"touched":true,"dirty":true,"source":{"kind":"forms","by":"control-1","status":"invalid","touched":true,"dirty":true,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[{"key":"required","message":""}],"control":{"name":"form-control"},"form":null},"commits":2} | [{"type":"bind-forms-events","source":"control-1","bound":{"control":{"name":"form-control"},"form":null}}]',
		'forms-observed/valid':
			'idle/forms/touched | accepted | {"touched":true,"dirty":true,"source":{"kind":"forms","by":"control-1","status":"valid","touched":true,"dirty":true,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[],"control":{"name":"form-control"},"form":null},"commits":2} | [{"type":"bind-forms-events","source":"control-1","bound":{"control":{"name":"form-control"},"form":null}}]',
		'forms-observed/disabled':
			'idle/forms | accepted | {"source":{"kind":"forms","by":"control-1","status":"disabled","touched":false,"dirty":false,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[],"control":{"name":"form-control"},"form":null},"commits":2} | [{"type":"bind-forms-events","source":"control-1","bound":{"control":{"name":"form-control"},"form":null}},{"type":"report-disabled","disabled":true},{"type":"report-display"}]',
		'forms-observed/other': 'idle/rule | ignored | {} | []',
		'forms-observed/pristine':
			'idle/forms | accepted | {"source":{"kind":"forms","by":"control-1","status":"invalid","touched":false,"dirty":false,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[{"key":"required","message":""}],"control":{"name":"form-control"},"form":null},"commits":2} | [{"type":"bind-forms-events","source":"control-1","bound":{"control":{"name":"form-control"},"form":null}}]',
		'forms-observed/swapped':
			'idle/forms | accepted | {"source":{"kind":"forms","by":"control-1","status":"invalid","touched":false,"dirty":false,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[{"key":"required","message":""}],"control":{"name":"swapped-control"},"form":null},"commits":2} | [{"type":"bind-forms-events","source":"control-1","bound":{"control":{"name":"swapped-control"},"form":null}}]',
		'forms-observed/form-swapped':
			'idle/forms | accepted | {"source":{"kind":"forms","by":"control-1","status":"invalid","touched":false,"dirty":false,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[{"key":"required","message":""}],"control":{"name":"form-control"},"form":{"name":"swapped-form"}},"commits":2} | [{"type":"bind-forms-events","source":"control-1","bound":{"control":{"name":"form-control"},"form":{"name":"swapped-form"}}}]',
		'forms-released': 'idle/rule | ignored | {} | []',
		'forms-released/other': 'idle/rule | ignored | {} | []',
		'form-submitted':
			'idle/rule | accepted | {"reveal":{"kind":"revealed","by":"submit"},"required":"enforced","commits":2} | [{"type":"read-validity","id":2,"value":"b","phase":"commit","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'form-submit-observed': 'idle/rule | ignored | {} | []',
		'form-submit-observed/other': 'idle/rule | ignored | {} | []',
		'form-reset': 'idle/rule | accepted | {"value":"","commits":2} | []',
		'forms-reset': 'idle/rule | ignored | {} | []',
		'forms-reset/other': 'idle/rule | ignored | {} | []',
		'validation-requested':
			'idle/rule | accepted | {"required":"enforced","commits":2} | [{"type":"read-validity","id":2,"value":"b","phase":"commit","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'validate-called':
			'idle/rule | accepted | {"required":"enforced","commits":2} | [{"type":"read-validity","id":2,"value":"b","phase":"commit","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'custom-validity-inspected':
			'idle/rule | accepted | {} | [{"type":"set-custom-validity","message":"external","target":"","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}},{"type":"read-validity","id":1,"value":"b","phase":"commit","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'custom-validity-inspected/replaced': 'idle/rule | ignored | {} | []',
		'custom-validity-inspected/stale':
			'idle/rule | accepted | {} | [{"type":"set-custom-validity","message":"external","target":"","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'wait-elapsed': 'idle/rule | ignored | {} | []',
		'submit-wait-ended': 'idle/rule | ignored | {} | []',
		'validity-read':
			'validating | accepted | {"kind":"validating","id":1,"candidate":"b","deferred":false,"shown":"pending"} | [{"type":"run-validator","id":1,"value":"b","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'validity-read/missing':
			'validating | accepted | {"kind":"validating","id":1,"candidate":"","deferred":false,"shown":"pending"} | [{"type":"run-validator","id":1,"value":"","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'validity-read/mismatched':
			'validating | accepted | {"kind":"validating","id":1,"candidate":"b","deferred":false,"shown":"pending"} | [{"type":"run-validator","id":1,"value":"b","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'validity-read/revalidate':
			'idle/rule | accepted | {} | [{"type":"read-validity","id":1,"value":"b","phase":"resolved","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'validity-read/revalidate/missing':
			'idle/rule | accepted | {} | [{"type":"read-validity","id":1,"value":"","phase":"commit","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'validity-read/revalidate/mismatched': 'idle/rule | ignored | {} | []',
		'validity-read/resolved': 'idle/rule | accepted | {"validity":{"kind":"valid"},"value":"b"} | []',
		'validity-read/stale': 'idle/rule | ignored | {} | []',
		'validator-deferred': 'idle/rule | ignored | {} | []',
		'validator-deferred/stale': 'idle/rule | ignored | {} | []',
		'validator-returned': 'idle/rule | ignored | {} | []',
		'validator-returned/errors': 'idle/rule | ignored | {} | []',
		'validator-returned/stale': 'idle/rule | ignored | {} | []',
		'validator-failed': 'idle/rule | ignored | {} | []',
		'validator-failed/stale': 'idle/rule | ignored | {} | []',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | []',
	},
	'idle/settling': {
		'name-input-changed': 'idle/settling | accepted | {"name":"user"} | [{"type":"report-name","name":"user"}]',
		'disabled-input-changed':
			'idle/settling | accepted | {"disabledByInput":true} | [{"type":"report-disabled","disabled":true},{"type":"report-display"}]',
		'invalid-input-changed': 'idle/settling | accepted | {"invalidInput":true} | []',
		'touched-input-changed': 'idle/settling | accepted | {"touchedInput":true} | []',
		'dirty-input-changed': 'idle/settling | accepted | {"dirtyInput":true,"required":"enforced"} | []',
		'validation-mode-input-changed': 'idle/settling | accepted | {"modeInput":"onChange"} | []',
		'validation-mode-input-changed/onBlur': 'idle/settling | ignored | {} | []',
		'validation-mode-input-changed/unset': 'idle/settling | accepted | {"modeInput":null} | []',
		'show-errors-input-changed': 'idle/settling | accepted | {"showsInput":"rule:onlyFocused"} | []',
		'show-errors-input-changed/unset': 'idle/settling | ignored | {} | []',
		'debounce-input-changed': 'idle/settling | accepted | {"debounceInput":300} | []',
		'debounce-input-changed/unset': 'idle/settling | ignored | {} | []',
		'fieldset-disabled-changed':
			'idle/settling | accepted | {"fieldsetDisabled":true} | [{"type":"report-disabled","disabled":true},{"type":"report-display"}]',
		'fieldset-disabled-changed/off': 'idle/settling | ignored | {} | []',
		'form-errors-changed': 'idle/settling | accepted | {"formErrors":["Taken"]} | [{"type":"report-display"}]',
		'form-errors-changed/none': 'idle/settling | ignored | {} | []',
		'form-trigger-changed': 'idle/settling | accepted | {"formTrigger":{"kind":"mode","mode":"onBlur"}} | []',
		'form-trigger-changed/unset': 'idle/settling | ignored | {} | []',
		'control-registered': 'idle/settling | accepted | {"filled":true,"seen":"b"} | []',
		'control-registered/other':
			'idle/stacked | accepted | {"filled":true,"seen":"b","control":{"kind":"registered","source":"control-2","formsBy":"control-2","name":null,"handle":"input","disabled":true,"invalid":true},"earlier":[{"entry":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false},"seen":"","filled":false}],"commits":2} | [{"type":"report-name","name":null}]',
		'control-registered/governed': 'idle/settling | ignored | {} | []',
		'control-registered/nested':
			'idle/settling | accepted | {"filled":true,"seen":"b","control":{"kind":"registered","source":"control-1","formsBy":"control-2","name":"email","handle":"input","disabled":false,"invalid":false}} | [{"type":"offer-forms-claim","except":"control-1"}]',
		'control-unregistered':
			'idle/settling | accepted | {"control":{"kind":"none"},"commits":2} | [{"type":"offer-forms-claim","except":"control-1"},{"type":"report-name","name":null}]',
		'control-unregistered/other': 'idle/settling | ignored | {} | []',
		'control-unregistered/unknown': 'idle/settling | ignored | {} | []',
		'control-renamed':
			'idle/settling | accepted | {"control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"mail","handle":"input","disabled":false,"invalid":false}} | [{"type":"report-name","name":"mail"}]',
		'control-renamed/other': 'idle/settling | ignored | {} | []',
		'control-renamed/other/same': 'idle/settling | ignored | {} | []',
		'control-disabled-changed':
			'idle/settling | accepted | {"control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":true,"invalid":false}} | []',
		'control-disabled-changed/other': 'idle/settling | ignored | {} | []',
		'control-invalid-changed':
			'idle/settling | accepted | {"control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":true}} | []',
		'control-invalid-changed/other': 'idle/settling | accepted | {"forced":["control-2"]} | []',
		'control-invalid-changed/other-cleared': 'idle/settling | ignored | {} | []',
		'control-focused': 'idle/settling | accepted | {"focus":{"kind":"focused","source":"control-1"}} | []',
		'control-focused/other': 'idle/settling | accepted | {"focus":{"kind":"focused","source":"control-2"}} | []',
		'control-focused/unknown': 'idle/focused-early | accepted | {"focus":{"kind":"focused","source":"control-3"}} | []',
		'control-focused/governed': 'idle/settling | ignored | {} | []',
		'control-focus-released': 'idle/settling | ignored | {} | []',
		'control-focus-released/other': 'idle/settling | ignored | {} | []',
		'control-focus-released/governed': 'idle/settling | ignored | {} | []',
		'control-blurred':
			'idle/settling | accepted | {"blur":{"kind":"settling","value":"b"},"commits":2} | [{"type":"read-validity","id":2,"value":"b","phase":"commit","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}},{"type":"await-render"}]',
		'control-blurred/other': 'idle/settling | ignored | {} | []',
		'control-blurred/unknown': 'idle/settling | ignored | {} | []',
		'control-blurred/governed': 'idle/settling | ignored | {} | []',
		'render-passed':
			'idle/onBlur | accepted | {"blur":{"kind":"none"},"commits":2} | [{"type":"read-validity","id":2,"value":"b","phase":"commit","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'render-passed/same': 'idle/onBlur | accepted | {"blur":{"kind":"none"}} | []',
		'control-value-observed':
			'idle/settling | accepted | {"dirty":true,"filled":true,"required":"enforced","seen":"b","commits":2} | [{"type":"clear-form-error","name":"email"}]',
		'control-value-observed/same': 'idle/settling | ignored | {} | []',
		'control-value-observed/other': 'idle/settling | ignored | {} | []',
		'control-value-observed/other/same': 'idle/settling | ignored | {} | []',
		'control-value-dismissed': 'idle/settling | accepted | {"seen":"b"} | []',
		'control-value-dismissed/other': 'idle/settling | ignored | {} | []',
		'control-value-dismissed/unknown': 'idle/settling | ignored | {} | []',
		'control-value-changed':
			'idle/settling | accepted | {"dirty":true,"filled":true,"required":"enforced","seen":"b","commits":2} | [{"type":"clear-form-error","name":"email"}]',
		'control-value-changed/emptied': 'idle/settling | ignored | {} | []',
		'control-value-changed/other': 'idle/settling | ignored | {} | []',
		'control-value-changed/other/emptied': 'idle/settling | ignored | {} | []',
		'control-value-changed/unknown': 'idle/settling | ignored | {} | []',
		'control-committed':
			'idle/settling | accepted | {"commits":2} | [{"type":"read-validity","id":2,"value":"b","phase":"commit","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'control-committed/deferred':
			'committing | accepted | {"kind":"committing","commits":2} | [{"type":"await-submit"}]',
		'control-committed/other': 'idle/settling | ignored | {} | []',
		'control-committed/unknown': 'idle/settling | ignored | {} | []',
		'forms-observed':
			'idle/forms/touched | accepted | {"dirty":true,"source":{"kind":"forms","by":"control-1","status":"invalid","touched":true,"dirty":true,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[{"key":"required","message":""}],"control":{"name":"form-control"},"form":null},"commits":2} | [{"type":"bind-forms-events","source":"control-1","bound":{"control":{"name":"form-control"},"form":null}},{"type":"report-display"}]',
		'forms-observed/valid':
			'idle/forms/touched | accepted | {"dirty":true,"source":{"kind":"forms","by":"control-1","status":"valid","touched":true,"dirty":true,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[],"control":{"name":"form-control"},"form":null},"commits":2} | [{"type":"bind-forms-events","source":"control-1","bound":{"control":{"name":"form-control"},"form":null}},{"type":"report-display"}]',
		'forms-observed/disabled':
			'idle/forms | accepted | {"touched":false,"source":{"kind":"forms","by":"control-1","status":"disabled","touched":false,"dirty":false,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[],"control":{"name":"form-control"},"form":null},"commits":2} | [{"type":"bind-forms-events","source":"control-1","bound":{"control":{"name":"form-control"},"form":null}},{"type":"report-disabled","disabled":true},{"type":"report-display"}]',
		'forms-observed/other': 'idle/settling | ignored | {} | []',
		'forms-observed/pristine':
			'idle/forms | accepted | {"touched":false,"source":{"kind":"forms","by":"control-1","status":"invalid","touched":false,"dirty":false,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[{"key":"required","message":""}],"control":{"name":"form-control"},"form":null},"commits":2} | [{"type":"bind-forms-events","source":"control-1","bound":{"control":{"name":"form-control"},"form":null}}]',
		'forms-observed/swapped':
			'idle/forms | accepted | {"touched":false,"source":{"kind":"forms","by":"control-1","status":"invalid","touched":false,"dirty":false,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[{"key":"required","message":""}],"control":{"name":"swapped-control"},"form":null},"commits":2} | [{"type":"bind-forms-events","source":"control-1","bound":{"control":{"name":"swapped-control"},"form":null}}]',
		'forms-observed/form-swapped':
			'idle/forms | accepted | {"touched":false,"source":{"kind":"forms","by":"control-1","status":"invalid","touched":false,"dirty":false,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[{"key":"required","message":""}],"control":{"name":"form-control"},"form":{"name":"swapped-form"}},"commits":2} | [{"type":"bind-forms-events","source":"control-1","bound":{"control":{"name":"form-control"},"form":{"name":"swapped-form"}}}]',
		'forms-released': 'idle/settling | ignored | {} | []',
		'forms-released/other': 'idle/settling | ignored | {} | []',
		'form-submitted':
			'idle/settling | accepted | {"reveal":{"kind":"revealed","by":"submit"},"required":"enforced","commits":2} | [{"type":"read-validity","id":2,"value":"b","phase":"commit","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'form-submit-observed': 'idle/settling | ignored | {} | []',
		'form-submit-observed/other': 'idle/settling | ignored | {} | []',
		'form-reset': 'idle/settling | accepted | {"touched":false,"value":"","commits":2} | []',
		'forms-reset': 'idle/settling | ignored | {} | []',
		'forms-reset/other': 'idle/settling | ignored | {} | []',
		'validation-requested':
			'idle/settling | accepted | {"required":"enforced","commits":2} | [{"type":"read-validity","id":2,"value":"b","phase":"commit","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'validate-called':
			'idle/settling | accepted | {"required":"enforced","commits":2} | [{"type":"read-validity","id":2,"value":"b","phase":"commit","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'custom-validity-inspected':
			'idle/settling | accepted | {} | [{"type":"set-custom-validity","message":"external","target":"","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}},{"type":"read-validity","id":1,"value":"b","phase":"commit","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'custom-validity-inspected/replaced': 'idle/settling | ignored | {} | []',
		'custom-validity-inspected/stale':
			'idle/settling | accepted | {} | [{"type":"set-custom-validity","message":"external","target":"","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'wait-elapsed': 'idle/settling | ignored | {} | []',
		'submit-wait-ended': 'idle/settling | ignored | {} | []',
		'validity-read':
			'validating | accepted | {"kind":"validating","id":1,"candidate":"b","deferred":false,"shown":"pending"} | [{"type":"run-validator","id":1,"value":"b","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'validity-read/missing':
			'idle/settling | accepted | {"validity":{"kind":"valid"},"value":""} | [{"type":"report-display"}]',
		'validity-read/mismatched':
			'idle/invalid | accepted | {"validity":{"kind":"invalid","flags":{"badInput":false,"customError":false,"patternMismatch":false,"rangeOverflow":false,"rangeUnderflow":false,"stepMismatch":false,"tooLong":false,"tooShort":false,"typeMismatch":true,"valueMissing":false},"errors":[{"key":"typeMismatch","message":"Enter an email"}]},"value":"b"} | [{"type":"report-display"}]',
		'validity-read/revalidate':
			'idle/settling | accepted | {} | [{"type":"read-validity","id":1,"value":"b","phase":"resolved","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'validity-read/revalidate/missing':
			'idle/settling | accepted | {} | [{"type":"read-validity","id":1,"value":"","phase":"commit","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'validity-read/revalidate/mismatched': 'idle/settling | ignored | {} | []',
		'validity-read/resolved':
			'idle/settling | accepted | {"validity":{"kind":"valid"},"value":"b"} | [{"type":"report-display"}]',
		'validity-read/stale': 'idle/settling | ignored | {} | []',
		'validator-deferred': 'idle/settling | ignored | {} | []',
		'validator-deferred/stale': 'idle/settling | ignored | {} | []',
		'validator-returned': 'idle/settling | ignored | {} | []',
		'validator-returned/errors': 'idle/settling | ignored | {} | []',
		'validator-returned/stale': 'idle/settling | ignored | {} | []',
		'validator-failed': 'idle/settling | ignored | {} | []',
		'validator-failed/stale': 'idle/settling | ignored | {} | []',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | []',
	},
	'idle/invalid': {
		'name-input-changed': 'idle/invalid | accepted | {"name":"user"} | [{"type":"report-name","name":"user"}]',
		'disabled-input-changed':
			'idle/invalid | accepted | {"disabledByInput":true} | [{"type":"report-disabled","disabled":true},{"type":"report-display"}]',
		'invalid-input-changed': 'idle/invalid | accepted | {"invalidInput":true} | []',
		'touched-input-changed': 'idle/invalid | accepted | {"touchedInput":true} | []',
		'dirty-input-changed': 'idle/invalid | accepted | {"dirtyInput":true} | []',
		'validation-mode-input-changed': 'idle/invalid | accepted | {"modeInput":"onChange"} | []',
		'validation-mode-input-changed/onBlur': 'idle/invalid | ignored | {} | []',
		'validation-mode-input-changed/unset': 'idle/invalid | accepted | {"modeInput":null} | []',
		'show-errors-input-changed':
			'idle/invalid | accepted | {"showsInput":"rule:onlyFocused"} | [{"type":"report-display"}]',
		'show-errors-input-changed/unset': 'idle/invalid | ignored | {} | []',
		'debounce-input-changed': 'idle/invalid | accepted | {"debounceInput":300} | []',
		'debounce-input-changed/unset': 'idle/invalid | ignored | {} | []',
		'fieldset-disabled-changed':
			'idle/invalid | accepted | {"fieldsetDisabled":true} | [{"type":"report-disabled","disabled":true},{"type":"report-display"}]',
		'fieldset-disabled-changed/off': 'idle/invalid | ignored | {} | []',
		'form-errors-changed': 'idle/invalid | accepted | {"formErrors":["Taken"]} | [{"type":"report-display"}]',
		'form-errors-changed/none': 'idle/invalid | ignored | {} | []',
		'form-trigger-changed': 'idle/invalid | accepted | {"formTrigger":{"kind":"mode","mode":"onBlur"}} | []',
		'form-trigger-changed/unset': 'idle/invalid | ignored | {} | []',
		'control-registered': 'idle/invalid | accepted | {"filled":true,"seen":"b"} | []',
		'control-registered/other':
			'idle/stacked | accepted | {"filled":true,"seen":"b","control":{"kind":"registered","source":"control-2","formsBy":"control-2","name":null,"handle":"input","disabled":true,"invalid":true},"earlier":[{"entry":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false},"seen":"","filled":false}],"commits":2} | [{"type":"report-name","name":null}]',
		'control-registered/governed': 'idle/invalid | ignored | {} | []',
		'control-registered/nested':
			'idle/invalid | accepted | {"filled":true,"seen":"b","control":{"kind":"registered","source":"control-1","formsBy":"control-2","name":"email","handle":"input","disabled":false,"invalid":false}} | [{"type":"offer-forms-claim","except":"control-1"}]',
		'control-unregistered':
			'idle/invalid | accepted | {"control":{"kind":"none"},"commits":2} | [{"type":"offer-forms-claim","except":"control-1"},{"type":"report-name","name":null}]',
		'control-unregistered/other': 'idle/invalid | ignored | {} | []',
		'control-unregistered/unknown': 'idle/invalid | ignored | {} | []',
		'control-renamed':
			'idle/invalid | accepted | {"control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"mail","handle":"input","disabled":false,"invalid":false}} | [{"type":"report-name","name":"mail"}]',
		'control-renamed/other': 'idle/invalid | ignored | {} | []',
		'control-renamed/other/same': 'idle/invalid | ignored | {} | []',
		'control-disabled-changed':
			'idle/invalid | accepted | {"control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":true,"invalid":false}} | []',
		'control-disabled-changed/other': 'idle/invalid | ignored | {} | []',
		'control-invalid-changed':
			'idle/invalid | accepted | {"control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":true}} | []',
		'control-invalid-changed/other': 'idle/invalid | accepted | {"forced":["control-2"]} | []',
		'control-invalid-changed/other-cleared': 'idle/invalid | ignored | {} | []',
		'control-focused': 'idle/invalid | accepted | {"focus":{"kind":"focused","source":"control-1"}} | []',
		'control-focused/other': 'idle/invalid | accepted | {"focus":{"kind":"focused","source":"control-2"}} | []',
		'control-focused/unknown': 'idle/focused-early | accepted | {"focus":{"kind":"focused","source":"control-3"}} | []',
		'control-focused/governed': 'idle/invalid | ignored | {} | []',
		'control-focus-released': 'idle/invalid | ignored | {} | []',
		'control-focus-released/other': 'idle/invalid | ignored | {} | []',
		'control-focus-released/governed': 'idle/invalid | ignored | {} | []',
		'control-blurred':
			'idle/invalid | accepted | {"blur":{"kind":"settling","value":"b"},"commits":2} | [{"type":"read-validity","id":2,"value":"b","phase":"commit","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}},{"type":"await-render"}]',
		'control-blurred/other': 'idle/invalid | ignored | {} | []',
		'control-blurred/unknown': 'idle/invalid | ignored | {} | []',
		'control-blurred/governed': 'idle/invalid | ignored | {} | []',
		'render-passed': 'idle/invalid | ignored | {} | []',
		'render-passed/same': 'idle/invalid | ignored | {} | []',
		'control-value-observed':
			'idle/invalid | accepted | {"dirty":true,"filled":true,"seen":"b","commits":2} | [{"type":"clear-form-error","name":"email"},{"type":"read-validity","id":2,"value":"b","phase":"revalidate","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'control-value-observed/same': 'idle/invalid | ignored | {} | []',
		'control-value-observed/other': 'idle/invalid | ignored | {} | []',
		'control-value-observed/other/same': 'idle/invalid | ignored | {} | []',
		'control-value-dismissed': 'idle/invalid | accepted | {"seen":"b"} | []',
		'control-value-dismissed/other': 'idle/invalid | ignored | {} | []',
		'control-value-dismissed/unknown': 'idle/invalid | ignored | {} | []',
		'control-value-changed':
			'idle/invalid | accepted | {"dirty":true,"filled":true,"seen":"b","commits":2} | [{"type":"clear-form-error","name":"email"},{"type":"read-validity","id":2,"value":"b","phase":"revalidate","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'control-value-changed/emptied': 'idle/invalid | ignored | {} | []',
		'control-value-changed/other': 'idle/invalid | ignored | {} | []',
		'control-value-changed/other/emptied': 'idle/invalid | ignored | {} | []',
		'control-value-changed/unknown': 'idle/invalid | ignored | {} | []',
		'control-committed':
			'idle/invalid | accepted | {"commits":2} | [{"type":"read-validity","id":2,"value":"b","phase":"commit","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'control-committed/deferred':
			'committing | accepted | {"kind":"committing","commits":2} | [{"type":"await-submit"}]',
		'control-committed/other': 'idle/invalid | ignored | {} | []',
		'control-committed/unknown': 'idle/invalid | ignored | {} | []',
		'forms-observed':
			'idle/forms/touched | accepted | {"dirty":true,"source":{"kind":"forms","by":"control-1","status":"invalid","touched":true,"dirty":true,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[{"key":"required","message":""}],"control":{"name":"form-control"},"form":null},"validity":{"kind":"unchecked"},"commits":2} | [{"type":"bind-forms-events","source":"control-1","bound":{"control":{"name":"form-control"},"form":null}},{"type":"report-display"}]',
		'forms-observed/valid':
			'idle/forms/touched | accepted | {"dirty":true,"source":{"kind":"forms","by":"control-1","status":"valid","touched":true,"dirty":true,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[],"control":{"name":"form-control"},"form":null},"validity":{"kind":"unchecked"},"commits":2} | [{"type":"bind-forms-events","source":"control-1","bound":{"control":{"name":"form-control"},"form":null}},{"type":"report-display"}]',
		'forms-observed/disabled':
			'idle/forms | accepted | {"touched":false,"source":{"kind":"forms","by":"control-1","status":"disabled","touched":false,"dirty":false,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[],"control":{"name":"form-control"},"form":null},"validity":{"kind":"unchecked"},"commits":2} | [{"type":"bind-forms-events","source":"control-1","bound":{"control":{"name":"form-control"},"form":null}},{"type":"report-disabled","disabled":true},{"type":"report-display"}]',
		'forms-observed/other': 'idle/invalid | ignored | {} | []',
		'forms-observed/pristine':
			'idle/forms | accepted | {"touched":false,"source":{"kind":"forms","by":"control-1","status":"invalid","touched":false,"dirty":false,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[{"key":"required","message":""}],"control":{"name":"form-control"},"form":null},"validity":{"kind":"unchecked"},"commits":2} | [{"type":"bind-forms-events","source":"control-1","bound":{"control":{"name":"form-control"},"form":null}},{"type":"report-display"}]',
		'forms-observed/swapped':
			'idle/forms | accepted | {"touched":false,"source":{"kind":"forms","by":"control-1","status":"invalid","touched":false,"dirty":false,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[{"key":"required","message":""}],"control":{"name":"swapped-control"},"form":null},"validity":{"kind":"unchecked"},"commits":2} | [{"type":"bind-forms-events","source":"control-1","bound":{"control":{"name":"swapped-control"},"form":null}},{"type":"report-display"}]',
		'forms-observed/form-swapped':
			'idle/forms | accepted | {"touched":false,"source":{"kind":"forms","by":"control-1","status":"invalid","touched":false,"dirty":false,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[{"key":"required","message":""}],"control":{"name":"form-control"},"form":{"name":"swapped-form"}},"validity":{"kind":"unchecked"},"commits":2} | [{"type":"bind-forms-events","source":"control-1","bound":{"control":{"name":"form-control"},"form":{"name":"swapped-form"}}},{"type":"report-display"}]',
		'forms-released': 'idle/invalid | ignored | {} | []',
		'forms-released/other': 'idle/invalid | ignored | {} | []',
		'form-submitted':
			'idle/invalid | accepted | {"reveal":{"kind":"revealed","by":"submit"},"commits":2} | [{"type":"read-validity","id":2,"value":"b","phase":"commit","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'form-submit-observed': 'idle/invalid | ignored | {} | []',
		'form-submit-observed/other': 'idle/invalid | ignored | {} | []',
		'form-reset':
			'idle/onBlur | accepted | {"touched":false,"required":"suppressed","validity":{"kind":"unchecked"},"value":"","commits":2} | [{"type":"report-display"}]',
		'forms-reset': 'idle/invalid | ignored | {} | []',
		'forms-reset/other': 'idle/invalid | ignored | {} | []',
		'validation-requested':
			'idle/invalid | accepted | {"commits":2} | [{"type":"read-validity","id":2,"value":"b","phase":"commit","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'validate-called':
			'idle/invalid | accepted | {"commits":2} | [{"type":"read-validity","id":2,"value":"b","phase":"commit","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'custom-validity-inspected':
			'idle/invalid | accepted | {} | [{"type":"set-custom-validity","message":"external","target":"","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}},{"type":"read-validity","id":1,"value":"b","phase":"commit","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'custom-validity-inspected/replaced': 'idle/invalid | ignored | {} | []',
		'custom-validity-inspected/stale':
			'idle/invalid | accepted | {} | [{"type":"set-custom-validity","message":"external","target":"","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'wait-elapsed': 'idle/invalid | ignored | {} | []',
		'submit-wait-ended': 'idle/invalid | ignored | {} | []',
		'validity-read':
			'validating | accepted | {"kind":"validating","id":1,"candidate":"b","deferred":false,"shown":"pending"} | [{"type":"run-validator","id":1,"value":"b","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'validity-read/missing': 'idle/invalid | accepted | {"value":""} | []',
		'validity-read/mismatched':
			'idle/invalid | accepted | {"validity":{"kind":"invalid","flags":{"badInput":false,"customError":false,"patternMismatch":false,"rangeOverflow":false,"rangeUnderflow":false,"stepMismatch":false,"tooLong":false,"tooShort":false,"typeMismatch":true,"valueMissing":false},"errors":[{"key":"typeMismatch","message":"Enter an email"}]},"value":"b"} | [{"type":"report-display"}]',
		'validity-read/revalidate':
			'idle/invalid | accepted | {} | [{"type":"read-validity","id":1,"value":"b","phase":"resolved","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'validity-read/revalidate/missing':
			'idle/invalid | accepted | {} | [{"type":"read-validity","id":1,"value":"","phase":"commit","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'validity-read/revalidate/mismatched': 'idle/invalid | ignored | {} | []',
		'validity-read/resolved':
			'idle/onBlur | accepted | {"validity":{"kind":"valid"},"value":"b"} | [{"type":"report-display"}]',
		'validity-read/stale': 'idle/invalid | ignored | {} | []',
		'validator-deferred': 'idle/invalid | ignored | {} | []',
		'validator-deferred/stale': 'idle/invalid | ignored | {} | []',
		'validator-returned': 'idle/invalid | ignored | {} | []',
		'validator-returned/errors': 'idle/invalid | ignored | {} | []',
		'validator-returned/stale': 'idle/invalid | ignored | {} | []',
		'validator-failed': 'idle/invalid | ignored | {} | []',
		'validator-failed/stale': 'idle/invalid | ignored | {} | []',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | []',
	},
	'idle/custom': {
		'name-input-changed': 'idle/custom | accepted | {"name":"user"} | [{"type":"report-name","name":"user"}]',
		'disabled-input-changed':
			'idle/custom | accepted | {"disabledByInput":true} | [{"type":"report-disabled","disabled":true},{"type":"report-display"}]',
		'invalid-input-changed': 'idle/custom | accepted | {"invalidInput":true} | []',
		'touched-input-changed': 'idle/custom | accepted | {"touchedInput":true} | []',
		'dirty-input-changed': 'idle/custom | accepted | {"dirtyInput":true} | []',
		'validation-mode-input-changed': 'idle/custom | accepted | {"modeInput":"onChange"} | []',
		'validation-mode-input-changed/onBlur': 'idle/custom | accepted | {"modeInput":"onBlur"} | []',
		'validation-mode-input-changed/unset': 'idle/custom | ignored | {} | []',
		'show-errors-input-changed':
			'idle/custom | accepted | {"showsInput":"rule:onlyFocused"} | [{"type":"report-display"}]',
		'show-errors-input-changed/unset': 'idle/custom | ignored | {} | []',
		'debounce-input-changed': 'idle/custom | accepted | {"debounceInput":300} | []',
		'debounce-input-changed/unset': 'idle/custom | ignored | {} | []',
		'fieldset-disabled-changed':
			'idle/custom | accepted | {"fieldsetDisabled":true} | [{"type":"report-disabled","disabled":true},{"type":"report-display"}]',
		'fieldset-disabled-changed/off': 'idle/custom | ignored | {} | []',
		'form-errors-changed': 'idle/custom | accepted | {"formErrors":["Taken"]} | [{"type":"report-display"}]',
		'form-errors-changed/none': 'idle/custom | ignored | {} | []',
		'form-trigger-changed': 'idle/custom | accepted | {"formTrigger":{"kind":"mode","mode":"onBlur"}} | []',
		'form-trigger-changed/unset': 'idle/custom | ignored | {} | []',
		'control-registered': 'idle/custom | accepted | {"filled":true,"seen":"b"} | []',
		'control-registered/other':
			'idle/stacked | accepted | {"filled":true,"seen":"b","control":{"kind":"registered","source":"control-2","formsBy":"control-2","name":null,"handle":"input","disabled":true,"invalid":true},"earlier":[{"entry":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false},"seen":"","filled":false}],"commits":2} | [{"type":"report-name","name":null}]',
		'control-registered/governed': 'idle/custom | ignored | {} | []',
		'control-registered/nested':
			'idle/custom | accepted | {"filled":true,"seen":"b","control":{"kind":"registered","source":"control-1","formsBy":"control-2","name":"email","handle":"input","disabled":false,"invalid":false}} | [{"type":"offer-forms-claim","except":"control-1"}]',
		'control-unregistered':
			'idle/custom | accepted | {"control":{"kind":"none"},"commits":2} | [{"type":"offer-forms-claim","except":"control-1"},{"type":"report-name","name":null}]',
		'control-unregistered/other': 'idle/custom | ignored | {} | []',
		'control-unregistered/unknown': 'idle/custom | ignored | {} | []',
		'control-renamed':
			'idle/custom | accepted | {"control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"mail","handle":"input","disabled":false,"invalid":false}} | [{"type":"report-name","name":"mail"}]',
		'control-renamed/other': 'idle/custom | ignored | {} | []',
		'control-renamed/other/same': 'idle/custom | ignored | {} | []',
		'control-disabled-changed':
			'idle/custom | accepted | {"control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":true,"invalid":false}} | []',
		'control-disabled-changed/other': 'idle/custom | ignored | {} | []',
		'control-invalid-changed':
			'idle/custom | accepted | {"control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":true}} | []',
		'control-invalid-changed/other': 'idle/custom | accepted | {"forced":["control-2"]} | []',
		'control-invalid-changed/other-cleared': 'idle/custom | ignored | {} | []',
		'control-focused': 'idle/custom | accepted | {"focus":{"kind":"focused","source":"control-1"}} | []',
		'control-focused/other': 'idle/custom | accepted | {"focus":{"kind":"focused","source":"control-2"}} | []',
		'control-focused/unknown': 'idle/focused-early | accepted | {"focus":{"kind":"focused","source":"control-3"}} | []',
		'control-focused/governed': 'idle/custom | ignored | {} | []',
		'control-focus-released': 'idle/custom | ignored | {} | []',
		'control-focus-released/other': 'idle/custom | ignored | {} | []',
		'control-focus-released/governed': 'idle/custom | ignored | {} | []',
		'control-blurred': 'idle/custom | accepted | {} | []',
		'control-blurred/other': 'idle/custom | ignored | {} | []',
		'control-blurred/unknown': 'idle/custom | ignored | {} | []',
		'control-blurred/governed': 'idle/custom | ignored | {} | []',
		'render-passed': 'idle/custom | ignored | {} | []',
		'render-passed/same': 'idle/custom | ignored | {} | []',
		'control-value-observed':
			'idle/invalid | accepted | {"dirty":true,"filled":true,"seen":"b","custom":{"kind":"none"},"commits":2} | [{"type":"clear-form-error","name":"email"},{"type":"inspect-custom-validity","custom":{"kind":"installed","message":"Taken","displaced":"","target":""},"then":{"kind":"read","id":2,"value":"b","phase":"commit"},"control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'control-value-observed/same': 'idle/custom | ignored | {} | []',
		'control-value-observed/other': 'idle/custom | ignored | {} | []',
		'control-value-observed/other/same': 'idle/custom | ignored | {} | []',
		'control-value-dismissed': 'idle/custom | accepted | {"seen":"b"} | []',
		'control-value-dismissed/other': 'idle/custom | ignored | {} | []',
		'control-value-dismissed/unknown': 'idle/custom | ignored | {} | []',
		'control-value-changed':
			'idle/invalid | accepted | {"dirty":true,"filled":true,"seen":"b","custom":{"kind":"none"},"commits":2} | [{"type":"clear-form-error","name":"email"},{"type":"inspect-custom-validity","custom":{"kind":"installed","message":"Taken","displaced":"","target":""},"then":{"kind":"read","id":2,"value":"b","phase":"commit"},"control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'control-value-changed/emptied': 'idle/custom | ignored | {} | []',
		'control-value-changed/other': 'idle/custom | ignored | {} | []',
		'control-value-changed/other/emptied': 'idle/custom | ignored | {} | []',
		'control-value-changed/unknown': 'idle/custom | ignored | {} | []',
		'control-committed':
			'idle/invalid | accepted | {"custom":{"kind":"none"},"commits":2} | [{"type":"inspect-custom-validity","custom":{"kind":"installed","message":"Taken","displaced":"","target":""},"then":{"kind":"read","id":2,"value":"b","phase":"commit"},"control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'control-committed/deferred':
			'committing | accepted | {"kind":"committing","commits":2} | [{"type":"await-submit"}]',
		'control-committed/other': 'idle/custom | ignored | {} | []',
		'control-committed/unknown': 'idle/custom | ignored | {} | []',
		'forms-observed':
			'idle/forms/revealed | accepted | {"dirty":true,"source":{"kind":"forms","by":"control-1","status":"invalid","touched":true,"dirty":true,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[{"key":"required","message":""}],"control":{"name":"form-control"},"form":null},"validity":{"kind":"unchecked"},"commits":2} | [{"type":"bind-forms-events","source":"control-1","bound":{"control":{"name":"form-control"},"form":null}},{"type":"report-display"}]',
		'forms-observed/valid':
			'idle/forms/revealed | accepted | {"dirty":true,"source":{"kind":"forms","by":"control-1","status":"valid","touched":true,"dirty":true,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[],"control":{"name":"form-control"},"form":null},"validity":{"kind":"unchecked"},"commits":2} | [{"type":"bind-forms-events","source":"control-1","bound":{"control":{"name":"form-control"},"form":null}},{"type":"report-display"}]',
		'forms-observed/disabled':
			'idle/forms/revealed | accepted | {"touched":false,"source":{"kind":"forms","by":"control-1","status":"disabled","touched":false,"dirty":false,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[],"control":{"name":"form-control"},"form":null},"validity":{"kind":"unchecked"},"commits":2} | [{"type":"bind-forms-events","source":"control-1","bound":{"control":{"name":"form-control"},"form":null}},{"type":"report-disabled","disabled":true},{"type":"report-display"}]',
		'forms-observed/other': 'idle/custom | ignored | {} | []',
		'forms-observed/pristine':
			'idle/forms/revealed | accepted | {"touched":false,"source":{"kind":"forms","by":"control-1","status":"invalid","touched":false,"dirty":false,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[{"key":"required","message":""}],"control":{"name":"form-control"},"form":null},"validity":{"kind":"unchecked"},"commits":2} | [{"type":"bind-forms-events","source":"control-1","bound":{"control":{"name":"form-control"},"form":null}},{"type":"report-display"}]',
		'forms-observed/swapped':
			'idle/forms/revealed | accepted | {"touched":false,"source":{"kind":"forms","by":"control-1","status":"invalid","touched":false,"dirty":false,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[{"key":"required","message":""}],"control":{"name":"swapped-control"},"form":null},"validity":{"kind":"unchecked"},"commits":2} | [{"type":"bind-forms-events","source":"control-1","bound":{"control":{"name":"swapped-control"},"form":null}},{"type":"report-display"}]',
		'forms-observed/form-swapped':
			'idle/forms/revealed | accepted | {"touched":false,"source":{"kind":"forms","by":"control-1","status":"invalid","touched":false,"dirty":false,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[{"key":"required","message":""}],"control":{"name":"form-control"},"form":{"name":"swapped-form"}},"validity":{"kind":"unchecked"},"commits":2} | [{"type":"bind-forms-events","source":"control-1","bound":{"control":{"name":"form-control"},"form":{"name":"swapped-form"}}},{"type":"report-display"}]',
		'forms-released': 'idle/custom | ignored | {} | []',
		'forms-released/other': 'idle/custom | ignored | {} | []',
		'form-submitted':
			'idle/invalid | accepted | {"custom":{"kind":"none"},"commits":2} | [{"type":"inspect-custom-validity","custom":{"kind":"installed","message":"Taken","displaced":"","target":""},"then":{"kind":"read","id":2,"value":"b","phase":"commit"},"control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'form-submit-observed': 'idle/custom | ignored | {} | []',
		'form-submit-observed/other': 'idle/custom | ignored | {} | []',
		'form-reset':
			'idle | accepted | {"touched":false,"reveal":{"kind":"hidden"},"required":"suppressed","validity":{"kind":"unchecked"},"value":"","custom":{"kind":"none"},"commits":2} | [{"type":"inspect-custom-validity","custom":{"kind":"installed","message":"Taken","displaced":"","target":""},"then":{"kind":"none"},"control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}},{"type":"report-display"}]',
		'forms-reset': 'idle/custom | ignored | {} | []',
		'forms-reset/other': 'idle/custom | ignored | {} | []',
		'validation-requested':
			'idle/invalid | accepted | {"custom":{"kind":"none"},"commits":2} | [{"type":"inspect-custom-validity","custom":{"kind":"installed","message":"Taken","displaced":"","target":""},"then":{"kind":"read","id":2,"value":"b","phase":"commit"},"control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'validate-called':
			'idle/invalid | accepted | {"custom":{"kind":"none"},"commits":2} | [{"type":"inspect-custom-validity","custom":{"kind":"installed","message":"Taken","displaced":"","target":""},"then":{"kind":"read","id":2,"value":"b","phase":"commit"},"control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'custom-validity-inspected':
			'idle/custom | accepted | {} | [{"type":"set-custom-validity","message":"external","target":"","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}},{"type":"read-validity","id":1,"value":"b","phase":"commit","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'custom-validity-inspected/replaced': 'idle/custom | ignored | {} | []',
		'custom-validity-inspected/stale':
			'idle/custom | accepted | {} | [{"type":"set-custom-validity","message":"external","target":"","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'wait-elapsed': 'idle/custom | ignored | {} | []',
		'submit-wait-ended': 'idle/custom | ignored | {} | []',
		'validity-read':
			'validating | accepted | {"kind":"validating","id":1,"candidate":"b","deferred":false,"shown":"pending"} | [{"type":"run-validator","id":1,"value":"b","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'validity-read/missing':
			'validating | accepted | {"kind":"validating","id":1,"candidate":"","deferred":false,"shown":"pending"} | [{"type":"run-validator","id":1,"value":"","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'validity-read/mismatched':
			'validating | accepted | {"kind":"validating","id":1,"candidate":"b","deferred":false,"shown":"pending"} | [{"type":"run-validator","id":1,"value":"b","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'validity-read/revalidate':
			'idle/invalid | accepted | {"custom":{"kind":"none"}} | [{"type":"inspect-custom-validity","custom":{"kind":"installed","message":"Taken","displaced":"","target":""},"then":{"kind":"read","id":1,"value":"b","phase":"resolved"},"control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'validity-read/revalidate/missing':
			'idle/invalid | accepted | {"custom":{"kind":"none"}} | [{"type":"inspect-custom-validity","custom":{"kind":"installed","message":"Taken","displaced":"","target":""},"then":{"kind":"read","id":1,"value":"","phase":"commit"},"control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'validity-read/revalidate/mismatched': 'idle/custom | ignored | {} | []',
		'validity-read/resolved':
			'idle/custom | accepted | {"validity":{"kind":"valid"},"value":"b"} | [{"type":"report-display"}]',
		'validity-read/stale': 'idle/custom | ignored | {} | []',
		'validator-deferred': 'idle/custom | ignored | {} | []',
		'validator-deferred/stale': 'idle/custom | ignored | {} | []',
		'validator-returned': 'idle/custom | ignored | {} | []',
		'validator-returned/errors': 'idle/custom | ignored | {} | []',
		'validator-returned/stale': 'idle/custom | ignored | {} | []',
		'validator-failed': 'idle/custom | ignored | {} | []',
		'validator-failed/stale': 'idle/custom | ignored | {} | []',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | []',
	},
	'idle/forced': {
		'name-input-changed': 'idle/forced | accepted | {"name":"user"} | [{"type":"report-name","name":"user"}]',
		'disabled-input-changed':
			'idle/forced | accepted | {"disabledByInput":true} | [{"type":"report-disabled","disabled":true},{"type":"report-display"}]',
		'invalid-input-changed': 'idle/forced | accepted | {"invalidInput":true} | []',
		'touched-input-changed': 'idle/forced | accepted | {"touchedInput":true} | []',
		'dirty-input-changed': 'idle/forced | accepted | {"dirtyInput":true,"required":"enforced"} | []',
		'validation-mode-input-changed': 'idle/onChange | accepted | {"modeInput":"onChange"} | []',
		'validation-mode-input-changed/onBlur': 'idle/onBlur | accepted | {"modeInput":"onBlur"} | []',
		'validation-mode-input-changed/unset': 'idle/forced | ignored | {} | []',
		'show-errors-input-changed': 'idle/rule | accepted | {"showsInput":"rule:onlyFocused"} | []',
		'show-errors-input-changed/unset': 'idle/forced | ignored | {} | []',
		'debounce-input-changed': 'idle/forced | accepted | {"debounceInput":300} | []',
		'debounce-input-changed/unset': 'idle/forced | ignored | {} | []',
		'fieldset-disabled-changed':
			'idle/forced | accepted | {"fieldsetDisabled":true} | [{"type":"report-disabled","disabled":true},{"type":"report-display"}]',
		'fieldset-disabled-changed/off': 'idle/forced | ignored | {} | []',
		'form-errors-changed': 'idle/forced | accepted | {"formErrors":["Taken"]} | [{"type":"report-display"}]',
		'form-errors-changed/none': 'idle/forced | ignored | {} | []',
		'form-trigger-changed': 'idle/forced | accepted | {"formTrigger":{"kind":"mode","mode":"onBlur"}} | []',
		'form-trigger-changed/unset': 'idle/forced | ignored | {} | []',
		'control-registered': 'idle/forced | accepted | {"filled":true,"seen":"b"} | []',
		'control-registered/other':
			'idle/stacked | accepted | {"filled":true,"seen":"b","control":{"kind":"registered","source":"control-2","formsBy":"control-2","name":null,"handle":"input","disabled":true,"invalid":true},"forced":[],"earlier":[{"entry":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false},"seen":"","filled":false}],"commits":2} | [{"type":"report-name","name":null}]',
		'control-registered/governed': 'idle/forced | ignored | {} | []',
		'control-registered/nested':
			'idle/forced | accepted | {"filled":true,"seen":"b","control":{"kind":"registered","source":"control-1","formsBy":"control-2","name":"email","handle":"input","disabled":false,"invalid":false}} | [{"type":"offer-forms-claim","except":"control-1"}]',
		'control-unregistered':
			'idle/forced | accepted | {"control":{"kind":"none"},"commits":2} | [{"type":"offer-forms-claim","except":"control-1"},{"type":"report-name","name":null}]',
		'control-unregistered/other': 'idle | accepted | {"forced":[]} | []',
		'control-unregistered/unknown': 'idle/forced | ignored | {} | []',
		'control-renamed':
			'idle/forced | accepted | {"control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"mail","handle":"input","disabled":false,"invalid":false}} | [{"type":"report-name","name":"mail"}]',
		'control-renamed/other': 'idle/forced | ignored | {} | []',
		'control-renamed/other/same': 'idle/forced | ignored | {} | []',
		'control-disabled-changed':
			'idle/forced | accepted | {"control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":true,"invalid":false}} | []',
		'control-disabled-changed/other': 'idle/forced | ignored | {} | []',
		'control-invalid-changed':
			'idle/forced | accepted | {"control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":true}} | []',
		'control-invalid-changed/other': 'idle/forced | ignored | {} | []',
		'control-invalid-changed/other-cleared': 'idle | accepted | {"forced":[]} | []',
		'control-focused': 'idle/forced | accepted | {"focus":{"kind":"focused","source":"control-1"}} | []',
		'control-focused/other': 'idle/forced | accepted | {"focus":{"kind":"focused","source":"control-2"}} | []',
		'control-focused/unknown': 'idle/focused-early | accepted | {"focus":{"kind":"focused","source":"control-3"}} | []',
		'control-focused/governed': 'idle/forced | ignored | {} | []',
		'control-focus-released': 'idle/forced | ignored | {} | []',
		'control-focus-released/other': 'idle/forced | ignored | {} | []',
		'control-focus-released/governed': 'idle/forced | ignored | {} | []',
		'control-blurred': 'idle/forced | accepted | {"touched":true} | []',
		'control-blurred/other': 'idle/forced | ignored | {} | []',
		'control-blurred/unknown': 'idle/forced | ignored | {} | []',
		'control-blurred/governed': 'idle/forced | ignored | {} | []',
		'render-passed': 'idle/forced | ignored | {} | []',
		'render-passed/same': 'idle/forced | ignored | {} | []',
		'control-value-observed':
			'idle/forced | accepted | {"dirty":true,"filled":true,"required":"enforced","seen":"b","commits":2} | [{"type":"clear-form-error","name":"email"}]',
		'control-value-observed/same': 'idle/forced | ignored | {} | []',
		'control-value-observed/other': 'idle/forced | ignored | {} | []',
		'control-value-observed/other/same': 'idle/forced | ignored | {} | []',
		'control-value-dismissed': 'idle/forced | accepted | {"seen":"b"} | []',
		'control-value-dismissed/other': 'idle/forced | ignored | {} | []',
		'control-value-dismissed/unknown': 'idle/forced | ignored | {} | []',
		'control-value-changed':
			'idle/forced | accepted | {"dirty":true,"filled":true,"required":"enforced","seen":"b","commits":2} | [{"type":"clear-form-error","name":"email"}]',
		'control-value-changed/emptied': 'idle/forced | ignored | {} | []',
		'control-value-changed/other': 'idle/forced | ignored | {} | []',
		'control-value-changed/other/emptied': 'idle/forced | ignored | {} | []',
		'control-value-changed/unknown': 'idle/forced | ignored | {} | []',
		'control-committed':
			'idle/forced | accepted | {"touched":true,"commits":2} | [{"type":"read-validity","id":2,"value":"b","phase":"commit","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'control-committed/deferred':
			'committing | accepted | {"kind":"committing","touched":true,"commits":2} | [{"type":"await-submit"}]',
		'control-committed/other': 'idle/forced | ignored | {} | []',
		'control-committed/unknown': 'idle/forced | ignored | {} | []',
		'forms-observed':
			'idle/forms/touched | accepted | {"touched":true,"dirty":true,"source":{"kind":"forms","by":"control-1","status":"invalid","touched":true,"dirty":true,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[{"key":"required","message":""}],"control":{"name":"form-control"},"form":null},"commits":2} | [{"type":"bind-forms-events","source":"control-1","bound":{"control":{"name":"form-control"},"form":null}}]',
		'forms-observed/valid':
			'idle/forms/touched | accepted | {"touched":true,"dirty":true,"source":{"kind":"forms","by":"control-1","status":"valid","touched":true,"dirty":true,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[],"control":{"name":"form-control"},"form":null},"commits":2} | [{"type":"bind-forms-events","source":"control-1","bound":{"control":{"name":"form-control"},"form":null}}]',
		'forms-observed/disabled':
			'idle/forms | accepted | {"source":{"kind":"forms","by":"control-1","status":"disabled","touched":false,"dirty":false,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[],"control":{"name":"form-control"},"form":null},"commits":2} | [{"type":"bind-forms-events","source":"control-1","bound":{"control":{"name":"form-control"},"form":null}},{"type":"report-disabled","disabled":true},{"type":"report-display"}]',
		'forms-observed/other': 'idle/forced | ignored | {} | []',
		'forms-observed/pristine':
			'idle/forms | accepted | {"source":{"kind":"forms","by":"control-1","status":"invalid","touched":false,"dirty":false,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[{"key":"required","message":""}],"control":{"name":"form-control"},"form":null},"commits":2} | [{"type":"bind-forms-events","source":"control-1","bound":{"control":{"name":"form-control"},"form":null}}]',
		'forms-observed/swapped':
			'idle/forms | accepted | {"source":{"kind":"forms","by":"control-1","status":"invalid","touched":false,"dirty":false,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[{"key":"required","message":""}],"control":{"name":"swapped-control"},"form":null},"commits":2} | [{"type":"bind-forms-events","source":"control-1","bound":{"control":{"name":"swapped-control"},"form":null}}]',
		'forms-observed/form-swapped':
			'idle/forms | accepted | {"source":{"kind":"forms","by":"control-1","status":"invalid","touched":false,"dirty":false,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[{"key":"required","message":""}],"control":{"name":"form-control"},"form":{"name":"swapped-form"}},"commits":2} | [{"type":"bind-forms-events","source":"control-1","bound":{"control":{"name":"form-control"},"form":{"name":"swapped-form"}}}]',
		'forms-released': 'idle/forced | ignored | {} | []',
		'forms-released/other': 'idle/forced | ignored | {} | []',
		'form-submitted':
			'idle/forced | accepted | {"reveal":{"kind":"revealed","by":"submit"},"required":"enforced","commits":2} | [{"type":"read-validity","id":2,"value":"b","phase":"commit","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'form-submit-observed': 'idle/forced | ignored | {} | []',
		'form-submit-observed/other': 'idle/forced | ignored | {} | []',
		'form-reset': 'idle/forced | accepted | {"value":"","commits":2} | []',
		'forms-reset': 'idle/forced | ignored | {} | []',
		'forms-reset/other': 'idle/forced | ignored | {} | []',
		'validation-requested':
			'idle/forced | accepted | {"required":"enforced","commits":2} | [{"type":"read-validity","id":2,"value":"b","phase":"commit","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'validate-called':
			'idle/forced | accepted | {"required":"enforced","commits":2} | [{"type":"read-validity","id":2,"value":"b","phase":"commit","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'custom-validity-inspected':
			'idle/forced | accepted | {} | [{"type":"set-custom-validity","message":"external","target":"","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}},{"type":"read-validity","id":1,"value":"b","phase":"commit","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'custom-validity-inspected/replaced': 'idle/forced | ignored | {} | []',
		'custom-validity-inspected/stale':
			'idle/forced | accepted | {} | [{"type":"set-custom-validity","message":"external","target":"","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'wait-elapsed': 'idle/forced | ignored | {} | []',
		'submit-wait-ended': 'idle/forced | ignored | {} | []',
		'validity-read':
			'validating | accepted | {"kind":"validating","id":1,"candidate":"b","deferred":false,"shown":"pending"} | [{"type":"run-validator","id":1,"value":"b","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'validity-read/missing':
			'idle/forced | accepted | {"validity":{"kind":"valid"},"value":""} | [{"type":"report-display"}]',
		'validity-read/mismatched':
			'idle/invalid | accepted | {"validity":{"kind":"invalid","flags":{"badInput":false,"customError":false,"patternMismatch":false,"rangeOverflow":false,"rangeUnderflow":false,"stepMismatch":false,"tooLong":false,"tooShort":false,"typeMismatch":true,"valueMissing":false},"errors":[{"key":"typeMismatch","message":"Enter an email"}]},"value":"b"} | [{"type":"report-display"}]',
		'validity-read/revalidate':
			'idle/forced | accepted | {} | [{"type":"read-validity","id":1,"value":"b","phase":"resolved","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'validity-read/revalidate/missing':
			'idle/forced | accepted | {} | [{"type":"read-validity","id":1,"value":"","phase":"commit","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'validity-read/revalidate/mismatched': 'idle/forced | ignored | {} | []',
		'validity-read/resolved':
			'idle/forced | accepted | {"validity":{"kind":"valid"},"value":"b"} | [{"type":"report-display"}]',
		'validity-read/stale': 'idle/forced | ignored | {} | []',
		'validator-deferred': 'idle/forced | ignored | {} | []',
		'validator-deferred/stale': 'idle/forced | ignored | {} | []',
		'validator-returned': 'idle/forced | ignored | {} | []',
		'validator-returned/errors': 'idle/forced | ignored | {} | []',
		'validator-returned/stale': 'idle/forced | ignored | {} | []',
		'validator-failed': 'idle/forced | ignored | {} | []',
		'validator-failed/stale': 'idle/forced | ignored | {} | []',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | []',
	},
	'idle/stacked': {
		'name-input-changed': 'idle/stacked | accepted | {"name":"user"} | [{"type":"report-name","name":"user"}]',
		'disabled-input-changed':
			'idle/stacked | accepted | {"disabledByInput":true} | [{"type":"report-disabled","disabled":true},{"type":"report-display"}]',
		'invalid-input-changed': 'idle/stacked | accepted | {"invalidInput":true} | []',
		'touched-input-changed': 'idle/stacked | accepted | {"touchedInput":true} | []',
		'dirty-input-changed': 'idle/stacked | accepted | {"dirtyInput":true,"required":"enforced"} | []',
		'validation-mode-input-changed': 'idle/stacked | accepted | {"modeInput":"onChange"} | []',
		'validation-mode-input-changed/onBlur': 'idle/stacked | accepted | {"modeInput":"onBlur"} | []',
		'validation-mode-input-changed/unset': 'idle/stacked | ignored | {} | []',
		'show-errors-input-changed': 'idle/stacked | accepted | {"showsInput":"rule:onlyFocused"} | []',
		'show-errors-input-changed/unset': 'idle/stacked | ignored | {} | []',
		'debounce-input-changed': 'idle/stacked | accepted | {"debounceInput":300} | []',
		'debounce-input-changed/unset': 'idle/stacked | ignored | {} | []',
		'fieldset-disabled-changed':
			'idle/stacked | accepted | {"fieldsetDisabled":true} | [{"type":"report-disabled","disabled":true},{"type":"report-display"}]',
		'fieldset-disabled-changed/off': 'idle/stacked | ignored | {} | []',
		'form-errors-changed': 'idle/stacked | accepted | {"formErrors":["Taken"]} | [{"type":"report-display"}]',
		'form-errors-changed/none': 'idle/stacked | ignored | {} | []',
		'form-trigger-changed': 'idle/stacked | accepted | {"formTrigger":{"kind":"mode","mode":"onBlur"}} | []',
		'form-trigger-changed/unset': 'idle/stacked | ignored | {} | []',
		'control-registered': 'idle/stacked | accepted | {"filled":true,"seen":"b"} | []',
		'control-registered/other':
			'idle/stacked | accepted | {"filled":true,"seen":"b","control":{"kind":"registered","source":"control-2","formsBy":"control-2","name":null,"handle":"input","disabled":true,"invalid":true},"earlier":[{"entry":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false},"seen":"","filled":false}],"commits":2} | [{"type":"report-name","name":null}]',
		'control-registered/governed': 'idle/stacked | ignored | {} | []',
		'control-registered/nested':
			'idle/stacked | accepted | {"filled":true,"seen":"b","control":{"kind":"registered","source":"control-1","formsBy":"control-2","name":"email","handle":"input","disabled":false,"invalid":false}} | [{"type":"offer-forms-claim","except":"control-1"}]',
		'control-unregistered':
			'idle | accepted | {"filled":true,"seen":"kept","control":{"kind":"registered","source":"control-2","formsBy":"control-2","name":"backup","handle":"other-input","disabled":false,"invalid":true},"earlier":[],"commits":2} | [{"type":"offer-forms-claim","except":"control-1"},{"type":"report-name","name":"backup"}]',
		'control-unregistered/other': 'idle | accepted | {"earlier":[]} | []',
		'control-unregistered/unknown': 'idle/stacked | ignored | {} | []',
		'control-renamed':
			'idle/stacked | accepted | {"control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"mail","handle":"input","disabled":false,"invalid":false}} | [{"type":"report-name","name":"mail"}]',
		'control-renamed/other':
			'idle/stacked | accepted | {"earlier":[{"entry":{"kind":"registered","source":"control-2","formsBy":"control-2","name":"mail","handle":"other-input","disabled":false,"invalid":true},"seen":"kept","filled":true}]} | []',
		'control-renamed/other/same': 'idle/stacked | ignored | {} | []',
		'control-disabled-changed':
			'idle/stacked | accepted | {"control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":true,"invalid":false}} | []',
		'control-disabled-changed/other':
			'idle/stacked/disabled | accepted | {"earlier":[{"entry":{"kind":"registered","source":"control-2","formsBy":"control-2","name":"backup","handle":"other-input","disabled":true,"invalid":true},"seen":"kept","filled":true}]} | []',
		'control-invalid-changed':
			'idle/stacked | accepted | {"control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":true}} | []',
		'control-invalid-changed/other': 'idle/stacked | ignored | {} | []',
		'control-invalid-changed/other-cleared':
			'idle/stacked | accepted | {"earlier":[{"entry":{"kind":"registered","source":"control-2","formsBy":"control-2","name":"backup","handle":"other-input","disabled":false,"invalid":false},"seen":"kept","filled":true}]} | []',
		'control-focused': 'idle/stacked | accepted | {"focus":{"kind":"focused","source":"control-1"}} | []',
		'control-focused/other':
			'idle/stacked/earlier-focused | accepted | {"focus":{"kind":"focused","source":"control-2"}} | []',
		'control-focused/unknown':
			'idle/stacked/earlier-focused | accepted | {"focus":{"kind":"focused","source":"control-3"}} | []',
		'control-focused/governed': 'idle/stacked | ignored | {} | []',
		'control-focus-released': 'idle/stacked | ignored | {} | []',
		'control-focus-released/other': 'idle/stacked | ignored | {} | []',
		'control-focus-released/governed': 'idle/stacked | ignored | {} | []',
		'control-blurred': 'idle/stacked | accepted | {"touched":true} | []',
		'control-blurred/other': 'idle/stacked | accepted | {"touched":true} | []',
		'control-blurred/unknown': 'idle/stacked | ignored | {} | []',
		'control-blurred/governed': 'idle/stacked | ignored | {} | []',
		'render-passed': 'idle/stacked | ignored | {} | []',
		'render-passed/same': 'idle/stacked | ignored | {} | []',
		'control-value-observed':
			'idle/stacked | accepted | {"dirty":true,"filled":true,"required":"enforced","seen":"b","commits":2} | [{"type":"clear-form-error","name":"email"}]',
		'control-value-observed/same': 'idle/stacked | ignored | {} | []',
		'control-value-observed/other':
			'idle/stacked | accepted | {"earlier":[{"entry":{"kind":"registered","source":"control-2","formsBy":"control-2","name":"backup","handle":"other-input","disabled":false,"invalid":true},"seen":"b","filled":true}]} | []',
		'control-value-observed/other/same': 'idle/stacked | ignored | {} | []',
		'control-value-dismissed': 'idle/stacked | accepted | {"seen":"b"} | []',
		'control-value-dismissed/other':
			'idle/stacked | accepted | {"earlier":[{"entry":{"kind":"registered","source":"control-2","formsBy":"control-2","name":"backup","handle":"other-input","disabled":false,"invalid":true},"seen":"b","filled":true}]} | []',
		'control-value-dismissed/unknown': 'idle/stacked | ignored | {} | []',
		'control-value-changed':
			'idle/stacked | accepted | {"dirty":true,"filled":true,"required":"enforced","seen":"b","commits":2} | [{"type":"clear-form-error","name":"email"}]',
		'control-value-changed/emptied': 'idle/stacked | ignored | {} | []',
		'control-value-changed/other':
			'idle/stacked | accepted | {"earlier":[{"entry":{"kind":"registered","source":"control-2","formsBy":"control-2","name":"backup","handle":"other-input","disabled":false,"invalid":true},"seen":"b","filled":true}]} | []',
		'control-value-changed/other/emptied':
			'idle/stacked | accepted | {"earlier":[{"entry":{"kind":"registered","source":"control-2","formsBy":"control-2","name":"backup","handle":"other-input","disabled":false,"invalid":true},"seen":"","filled":false}]} | []',
		'control-value-changed/unknown': 'idle/stacked | ignored | {} | []',
		'control-committed':
			'idle/stacked | accepted | {"touched":true,"commits":2} | [{"type":"read-validity","id":2,"value":"b","phase":"commit","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'control-committed/deferred':
			'committing | accepted | {"kind":"committing","touched":true,"commits":2} | [{"type":"await-submit"}]',
		'control-committed/other': 'idle/stacked | ignored | {} | []',
		'control-committed/unknown': 'idle/stacked | ignored | {} | []',
		'forms-observed':
			'idle/forms/stacked | accepted | {"touched":true,"dirty":true,"source":{"kind":"forms","by":"control-1","status":"invalid","touched":true,"dirty":true,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[{"key":"required","message":""}],"control":{"name":"form-control"},"form":null},"commits":2} | [{"type":"bind-forms-events","source":"control-1","bound":{"control":{"name":"form-control"},"form":null}}]',
		'forms-observed/valid':
			'idle/forms/stacked | accepted | {"touched":true,"dirty":true,"source":{"kind":"forms","by":"control-1","status":"valid","touched":true,"dirty":true,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[],"control":{"name":"form-control"},"form":null},"commits":2} | [{"type":"bind-forms-events","source":"control-1","bound":{"control":{"name":"form-control"},"form":null}}]',
		'forms-observed/disabled':
			'idle/forms/stacked | accepted | {"source":{"kind":"forms","by":"control-1","status":"disabled","touched":false,"dirty":false,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[],"control":{"name":"form-control"},"form":null},"commits":2} | [{"type":"bind-forms-events","source":"control-1","bound":{"control":{"name":"form-control"},"form":null}},{"type":"report-disabled","disabled":true},{"type":"report-display"}]',
		'forms-observed/other': 'idle/stacked | ignored | {} | []',
		'forms-observed/pristine':
			'idle/forms/stacked | accepted | {"source":{"kind":"forms","by":"control-1","status":"invalid","touched":false,"dirty":false,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[{"key":"required","message":""}],"control":{"name":"form-control"},"form":null},"commits":2} | [{"type":"bind-forms-events","source":"control-1","bound":{"control":{"name":"form-control"},"form":null}}]',
		'forms-observed/swapped':
			'idle/forms/stacked | accepted | {"source":{"kind":"forms","by":"control-1","status":"invalid","touched":false,"dirty":false,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[{"key":"required","message":""}],"control":{"name":"swapped-control"},"form":null},"commits":2} | [{"type":"bind-forms-events","source":"control-1","bound":{"control":{"name":"swapped-control"},"form":null}}]',
		'forms-observed/form-swapped':
			'idle/forms/stacked | accepted | {"source":{"kind":"forms","by":"control-1","status":"invalid","touched":false,"dirty":false,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[{"key":"required","message":""}],"control":{"name":"form-control"},"form":{"name":"swapped-form"}},"commits":2} | [{"type":"bind-forms-events","source":"control-1","bound":{"control":{"name":"form-control"},"form":{"name":"swapped-form"}}}]',
		'forms-released': 'idle/stacked | ignored | {} | []',
		'forms-released/other': 'idle/stacked | ignored | {} | []',
		'form-submitted':
			'idle/stacked | accepted | {"reveal":{"kind":"revealed","by":"submit"},"required":"enforced","commits":2} | [{"type":"read-validity","id":2,"value":"b","phase":"commit","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'form-submit-observed': 'idle/stacked | ignored | {} | []',
		'form-submit-observed/other': 'idle/stacked | ignored | {} | []',
		'form-reset': 'idle/stacked | accepted | {"value":"","commits":2} | []',
		'forms-reset': 'idle/stacked | ignored | {} | []',
		'forms-reset/other': 'idle/stacked | ignored | {} | []',
		'validation-requested':
			'idle/stacked | accepted | {"required":"enforced","commits":2} | [{"type":"read-validity","id":2,"value":"b","phase":"commit","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'validate-called':
			'idle/stacked | accepted | {"required":"enforced","commits":2} | [{"type":"read-validity","id":2,"value":"b","phase":"commit","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'custom-validity-inspected':
			'idle/stacked | accepted | {} | [{"type":"set-custom-validity","message":"external","target":"","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}},{"type":"read-validity","id":1,"value":"b","phase":"commit","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'custom-validity-inspected/replaced': 'idle/stacked | ignored | {} | []',
		'custom-validity-inspected/stale':
			'idle/stacked | accepted | {} | [{"type":"set-custom-validity","message":"external","target":"","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'wait-elapsed': 'idle/stacked | ignored | {} | []',
		'submit-wait-ended': 'idle/stacked | ignored | {} | []',
		'validity-read':
			'validating | accepted | {"kind":"validating","id":1,"candidate":"b","deferred":false,"shown":"pending"} | [{"type":"run-validator","id":1,"value":"b","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'validity-read/missing':
			'idle/stacked | accepted | {"validity":{"kind":"valid"},"value":""} | [{"type":"report-display"}]',
		'validity-read/mismatched':
			'idle/stacked | accepted | {"validity":{"kind":"invalid","flags":{"badInput":false,"customError":false,"patternMismatch":false,"rangeOverflow":false,"rangeUnderflow":false,"stepMismatch":false,"tooLong":false,"tooShort":false,"typeMismatch":true,"valueMissing":false},"errors":[{"key":"typeMismatch","message":"Enter an email"}]},"value":"b"} | [{"type":"report-display"}]',
		'validity-read/revalidate':
			'idle/stacked | accepted | {} | [{"type":"read-validity","id":1,"value":"b","phase":"resolved","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'validity-read/revalidate/missing':
			'idle/stacked | accepted | {} | [{"type":"read-validity","id":1,"value":"","phase":"commit","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'validity-read/revalidate/mismatched': 'idle/stacked | ignored | {} | []',
		'validity-read/resolved':
			'idle/stacked | accepted | {"validity":{"kind":"valid"},"value":"b"} | [{"type":"report-display"}]',
		'validity-read/stale': 'idle/stacked | ignored | {} | []',
		'validator-deferred': 'idle/stacked | ignored | {} | []',
		'validator-deferred/stale': 'idle/stacked | ignored | {} | []',
		'validator-returned': 'idle/stacked | ignored | {} | []',
		'validator-returned/errors': 'idle/stacked | ignored | {} | []',
		'validator-returned/stale': 'idle/stacked | ignored | {} | []',
		'validator-failed': 'idle/stacked | ignored | {} | []',
		'validator-failed/stale': 'idle/stacked | ignored | {} | []',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | []',
	},
	'idle/forms/stacked': {
		'name-input-changed': 'idle/forms/stacked | accepted | {"name":"user"} | [{"type":"report-name","name":"user"}]',
		'disabled-input-changed':
			'idle/forms/stacked | accepted | {"disabledByInput":true} | [{"type":"report-disabled","disabled":true},{"type":"report-display"}]',
		'invalid-input-changed': 'idle/forms/stacked | accepted | {"invalidInput":true} | []',
		'touched-input-changed': 'idle/forms/stacked | accepted | {"touchedInput":true} | [{"type":"report-display"}]',
		'dirty-input-changed': 'idle/forms/stacked | accepted | {"dirtyInput":true,"required":"enforced"} | []',
		'validation-mode-input-changed': 'idle/forms/stacked | accepted | {"modeInput":"onChange"} | []',
		'validation-mode-input-changed/onBlur': 'idle/forms/stacked | ignored | {} | []',
		'validation-mode-input-changed/unset': 'idle/forms/stacked | accepted | {"modeInput":null} | []',
		'show-errors-input-changed': 'idle/forms/stacked | accepted | {"showsInput":"rule:onlyFocused"} | []',
		'show-errors-input-changed/unset': 'idle/forms/stacked | ignored | {} | []',
		'debounce-input-changed': 'idle/forms/stacked | accepted | {"debounceInput":300} | []',
		'debounce-input-changed/unset': 'idle/forms/stacked | ignored | {} | []',
		'fieldset-disabled-changed':
			'idle/forms/stacked | accepted | {"fieldsetDisabled":true} | [{"type":"report-disabled","disabled":true},{"type":"report-display"}]',
		'fieldset-disabled-changed/off': 'idle/forms/stacked | ignored | {} | []',
		'form-errors-changed': 'idle/forms/stacked | accepted | {"formErrors":["Taken"]} | [{"type":"report-display"}]',
		'form-errors-changed/none': 'idle/forms/stacked | ignored | {} | []',
		'form-trigger-changed': 'idle/forms/stacked | accepted | {"formTrigger":{"kind":"mode","mode":"onBlur"}} | []',
		'form-trigger-changed/unset': 'idle/forms/stacked | ignored | {} | []',
		'control-registered': 'idle/forms/stacked | accepted | {"filled":true,"seen":"b"} | []',
		'control-registered/other':
			'idle/stacked | accepted | {"filled":true,"source":{"kind":"native"},"seen":"b","control":{"kind":"registered","source":"control-2","formsBy":"control-2","name":null,"handle":"input","disabled":true,"invalid":true},"earlier":[{"entry":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false},"seen":"","filled":false}],"commits":2} | [{"type":"bind-forms-events","source":"control-1","bound":null},{"type":"offer-forms-claim","except":"control-1"},{"type":"report-name","name":null}]',
		'control-registered/governed': 'idle/forms/stacked | ignored | {} | []',
		'control-registered/nested':
			'idle/stacked | accepted | {"filled":true,"source":{"kind":"native"},"seen":"b","control":{"kind":"registered","source":"control-1","formsBy":"control-2","name":"email","handle":"input","disabled":false,"invalid":false}} | [{"type":"bind-forms-events","source":"control-1","bound":null},{"type":"offer-forms-claim","except":"control-1"}]',
		'control-unregistered':
			'idle/onBlur | accepted | {"filled":true,"source":{"kind":"native"},"seen":"kept","control":{"kind":"registered","source":"control-2","formsBy":"control-2","name":"backup","handle":"other-input","disabled":false,"invalid":true},"earlier":[],"commits":2} | [{"type":"bind-forms-events","source":"control-1","bound":null},{"type":"offer-forms-claim","except":"control-1"},{"type":"report-name","name":"backup"}]',
		'control-unregistered/other': 'idle/forms | accepted | {"earlier":[]} | []',
		'control-unregistered/unknown': 'idle/forms/stacked | ignored | {} | []',
		'control-renamed':
			'idle/forms/stacked | accepted | {"control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"mail","handle":"input","disabled":false,"invalid":false}} | [{"type":"report-name","name":"mail"}]',
		'control-renamed/other':
			'idle/forms/stacked | accepted | {"earlier":[{"entry":{"kind":"registered","source":"control-2","formsBy":"control-2","name":"mail","handle":"other-input","disabled":false,"invalid":true},"seen":"kept","filled":true}]} | []',
		'control-renamed/other/same': 'idle/forms/stacked | ignored | {} | []',
		'control-disabled-changed':
			'idle/forms/stacked | accepted | {"control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":true,"invalid":false}} | []',
		'control-disabled-changed/other':
			'idle/forms/stacked | accepted | {"earlier":[{"entry":{"kind":"registered","source":"control-2","formsBy":"control-2","name":"backup","handle":"other-input","disabled":true,"invalid":true},"seen":"kept","filled":true}]} | []',
		'control-invalid-changed':
			'idle/forms/stacked | accepted | {"control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":true}} | []',
		'control-invalid-changed/other': 'idle/forms/stacked | ignored | {} | []',
		'control-invalid-changed/other-cleared':
			'idle/forms/stacked | accepted | {"earlier":[{"entry":{"kind":"registered","source":"control-2","formsBy":"control-2","name":"backup","handle":"other-input","disabled":false,"invalid":false},"seen":"kept","filled":true}]} | []',
		'control-focused': 'idle/forms/stacked | accepted | {"focus":{"kind":"focused","source":"control-1"}} | []',
		'control-focused/other':
			'idle/forms/stacked/earlier-focused | accepted | {"focus":{"kind":"focused","source":"control-2"}} | []',
		'control-focused/unknown':
			'idle/forms/stacked/earlier-focused | accepted | {"focus":{"kind":"focused","source":"control-3"}} | []',
		'control-focused/governed': 'idle/forms/stacked | ignored | {} | []',
		'control-focus-released': 'idle/forms/stacked | ignored | {} | []',
		'control-focus-released/other': 'idle/forms/stacked | ignored | {} | []',
		'control-focus-released/governed': 'idle/forms/stacked | ignored | {} | []',
		'control-blurred': 'idle/forms/stacked | ignored | {} | []',
		'control-blurred/other': 'idle/forms/stacked | ignored | {} | []',
		'control-blurred/unknown': 'idle/forms/stacked | ignored | {} | []',
		'control-blurred/governed': 'idle/forms/stacked | ignored | {} | []',
		'render-passed': 'idle/forms/stacked | ignored | {} | []',
		'render-passed/same': 'idle/forms/stacked | ignored | {} | []',
		'control-value-observed': 'idle/forms/stacked | accepted | {"filled":true,"seen":"b"} | []',
		'control-value-observed/same': 'idle/forms/stacked | ignored | {} | []',
		'control-value-observed/other':
			'idle/forms/stacked | accepted | {"earlier":[{"entry":{"kind":"registered","source":"control-2","formsBy":"control-2","name":"backup","handle":"other-input","disabled":false,"invalid":true},"seen":"b","filled":true}]} | []',
		'control-value-observed/other/same': 'idle/forms/stacked | ignored | {} | []',
		'control-value-dismissed': 'idle/forms/stacked | accepted | {"seen":"b"} | []',
		'control-value-dismissed/other':
			'idle/forms/stacked | accepted | {"earlier":[{"entry":{"kind":"registered","source":"control-2","formsBy":"control-2","name":"backup","handle":"other-input","disabled":false,"invalid":true},"seen":"b","filled":true}]} | []',
		'control-value-dismissed/unknown': 'idle/forms/stacked | ignored | {} | []',
		'control-value-changed': 'idle/forms/stacked | accepted | {"filled":true,"seen":"b"} | []',
		'control-value-changed/emptied': 'idle/forms/stacked | ignored | {} | []',
		'control-value-changed/other':
			'idle/forms/stacked | accepted | {"earlier":[{"entry":{"kind":"registered","source":"control-2","formsBy":"control-2","name":"backup","handle":"other-input","disabled":false,"invalid":true},"seen":"b","filled":true}]} | []',
		'control-value-changed/other/emptied':
			'idle/forms/stacked | accepted | {"earlier":[{"entry":{"kind":"registered","source":"control-2","formsBy":"control-2","name":"backup","handle":"other-input","disabled":false,"invalid":true},"seen":"","filled":false}]} | []',
		'control-value-changed/unknown': 'idle/forms/stacked | ignored | {} | []',
		'control-committed': 'idle/forms/stacked | ignored | {} | []',
		'control-committed/deferred': 'idle/forms/stacked | ignored | {} | []',
		'control-committed/other': 'idle/forms/stacked | ignored | {} | []',
		'control-committed/unknown': 'idle/forms/stacked | ignored | {} | []',
		'forms-observed':
			'idle/forms/stacked | accepted | {"touched":true,"dirty":true,"source":{"kind":"forms","by":"control-1","status":"invalid","touched":true,"dirty":true,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[{"key":"required","message":""}],"control":{"name":"form-control"},"form":null}} | [{"type":"report-display"}]',
		'forms-observed/valid':
			'idle/forms/stacked | accepted | {"touched":true,"dirty":true,"source":{"kind":"forms","by":"control-1","status":"valid","touched":true,"dirty":true,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[],"control":{"name":"form-control"},"form":null}} | [{"type":"report-display"}]',
		'forms-observed/disabled':
			'idle/forms/stacked | accepted | {"source":{"kind":"forms","by":"control-1","status":"disabled","touched":false,"dirty":false,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[],"control":{"name":"form-control"},"form":null}} | [{"type":"report-disabled","disabled":true},{"type":"report-display"}]',
		'forms-observed/other': 'idle/forms/stacked | ignored | {} | []',
		'forms-observed/pristine': 'idle/forms/stacked | ignored | {} | []',
		'forms-observed/swapped':
			'idle/forms/stacked | accepted | {"source":{"kind":"forms","by":"control-1","status":"invalid","touched":false,"dirty":false,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[{"key":"required","message":""}],"control":{"name":"swapped-control"},"form":null}} | [{"type":"bind-forms-events","source":"control-1","bound":{"control":{"name":"swapped-control"},"form":null}}]',
		'forms-observed/form-swapped':
			'idle/forms/stacked | accepted | {"source":{"kind":"forms","by":"control-1","status":"invalid","touched":false,"dirty":false,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[{"key":"required","message":""}],"control":{"name":"form-control"},"form":{"name":"swapped-form"}}} | [{"type":"bind-forms-events","source":"control-1","bound":{"control":{"name":"form-control"},"form":{"name":"swapped-form"}}}]',
		'forms-released':
			'idle/stacked | accepted | {"source":{"kind":"native"}} | [{"type":"bind-forms-events","source":"control-1","bound":null},{"type":"offer-forms-claim","except":"control-1"}]',
		'forms-released/other': 'idle/forms/stacked | ignored | {} | []',
		'form-submitted':
			'idle/forms/stacked | accepted | {"reveal":{"kind":"revealed","by":"submit"}} | [{"type":"report-display"}]',
		'form-submit-observed': 'idle/forms/stacked | ignored | {} | []',
		'form-submit-observed/other': 'idle/forms/stacked | ignored | {} | []',
		'form-reset': 'idle/forms/stacked | accepted | {"value":"","commits":2} | []',
		'forms-reset': 'idle/forms/stacked | ignored | {} | []',
		'forms-reset/other': 'idle/forms/stacked | ignored | {} | []',
		'validation-requested':
			'idle/forms/stacked | accepted | {"reveal":{"kind":"revealed","by":"request"}} | [{"type":"report-display"}]',
		'validate-called':
			'idle/forms/stacked | accepted | {"reveal":{"kind":"revealed","by":"request"}} | [{"type":"report-display"}]',
		'custom-validity-inspected':
			'idle/forms/stacked | accepted | {} | [{"type":"set-custom-validity","message":"external","target":"","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}},{"type":"read-validity","id":1,"value":"b","phase":"commit","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'custom-validity-inspected/replaced': 'idle/forms/stacked | ignored | {} | []',
		'custom-validity-inspected/stale':
			'idle/forms/stacked | accepted | {} | [{"type":"set-custom-validity","message":"external","target":"","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'wait-elapsed': 'idle/forms/stacked | ignored | {} | []',
		'submit-wait-ended': 'idle/forms/stacked | ignored | {} | []',
		'validity-read':
			'validating | accepted | {"kind":"validating","id":1,"candidate":"b","deferred":false,"shown":"pending"} | [{"type":"run-validator","id":1,"value":"b","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'validity-read/missing': 'idle/forms/stacked | accepted | {"validity":{"kind":"valid"},"value":""} | []',
		'validity-read/mismatched':
			'idle/forms/stacked | accepted | {"validity":{"kind":"invalid","flags":{"badInput":false,"customError":false,"patternMismatch":false,"rangeOverflow":false,"rangeUnderflow":false,"stepMismatch":false,"tooLong":false,"tooShort":false,"typeMismatch":true,"valueMissing":false},"errors":[{"key":"typeMismatch","message":"Enter an email"}]},"value":"b"} | []',
		'validity-read/revalidate':
			'idle/forms/stacked | accepted | {} | [{"type":"read-validity","id":1,"value":"b","phase":"resolved","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'validity-read/revalidate/missing':
			'idle/forms/stacked | accepted | {} | [{"type":"read-validity","id":1,"value":"","phase":"commit","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'validity-read/revalidate/mismatched': 'idle/forms/stacked | ignored | {} | []',
		'validity-read/resolved': 'idle/forms/stacked | accepted | {"validity":{"kind":"valid"},"value":"b"} | []',
		'validity-read/stale': 'idle/forms/stacked | ignored | {} | []',
		'validator-deferred': 'idle/forms/stacked | ignored | {} | []',
		'validator-deferred/stale': 'idle/forms/stacked | ignored | {} | []',
		'validator-returned': 'idle/forms/stacked | ignored | {} | []',
		'validator-returned/errors': 'idle/forms/stacked | ignored | {} | []',
		'validator-returned/stale': 'idle/forms/stacked | ignored | {} | []',
		'validator-failed': 'idle/forms/stacked | ignored | {} | []',
		'validator-failed/stale': 'idle/forms/stacked | ignored | {} | []',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | []',
	},
	'idle/forms/stacked/nested': {
		'name-input-changed':
			'idle/forms/stacked/nested | accepted | {"name":"user"} | [{"type":"report-name","name":"user"}]',
		'disabled-input-changed':
			'idle/forms/stacked/nested | accepted | {"disabledByInput":true} | [{"type":"report-disabled","disabled":true},{"type":"report-display"}]',
		'invalid-input-changed': 'idle/forms/stacked/nested | accepted | {"invalidInput":true} | []',
		'touched-input-changed':
			'idle/forms/stacked/nested | accepted | {"touchedInput":true} | [{"type":"report-display"}]',
		'dirty-input-changed': 'idle/forms/stacked/nested | accepted | {"dirtyInput":true,"required":"enforced"} | []',
		'validation-mode-input-changed': 'idle/forms/stacked/nested | accepted | {"modeInput":"onChange"} | []',
		'validation-mode-input-changed/onBlur': 'idle/forms/stacked/nested | ignored | {} | []',
		'validation-mode-input-changed/unset': 'idle/forms/stacked/nested | accepted | {"modeInput":null} | []',
		'show-errors-input-changed': 'idle/forms/stacked/nested | accepted | {"showsInput":"rule:onlyFocused"} | []',
		'show-errors-input-changed/unset': 'idle/forms/stacked/nested | ignored | {} | []',
		'debounce-input-changed': 'idle/forms/stacked/nested | accepted | {"debounceInput":300} | []',
		'debounce-input-changed/unset': 'idle/forms/stacked/nested | ignored | {} | []',
		'fieldset-disabled-changed':
			'idle/forms/stacked/nested | accepted | {"fieldsetDisabled":true} | [{"type":"report-disabled","disabled":true},{"type":"report-display"}]',
		'fieldset-disabled-changed/off': 'idle/forms/stacked/nested | ignored | {} | []',
		'form-errors-changed':
			'idle/forms/stacked/nested | accepted | {"formErrors":["Taken"]} | [{"type":"report-display"}]',
		'form-errors-changed/none': 'idle/forms/stacked/nested | ignored | {} | []',
		'form-trigger-changed':
			'idle/forms/stacked/nested | accepted | {"formTrigger":{"kind":"mode","mode":"onBlur"}} | []',
		'form-trigger-changed/unset': 'idle/forms/stacked/nested | ignored | {} | []',
		'control-registered':
			'idle/stacked | accepted | {"filled":true,"source":{"kind":"native"},"seen":"b","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}} | [{"type":"bind-forms-events","source":"control-2","bound":null},{"type":"offer-forms-claim","except":"control-2"}]',
		'control-registered/other':
			'idle/forms/stacked/nested | accepted | {"filled":true,"seen":"b","control":{"kind":"registered","source":"control-2","formsBy":"control-2","name":null,"handle":"input","disabled":true,"invalid":true},"earlier":[{"entry":{"kind":"registered","source":"control-1","formsBy":"control-2","name":"email","handle":"input","disabled":false,"invalid":false},"seen":"","filled":false}],"commits":2} | [{"type":"report-name","name":null}]',
		'control-registered/governed': 'idle/forms/stacked/nested | ignored | {} | []',
		'control-registered/nested': 'idle/forms/stacked/nested | accepted | {"filled":true,"seen":"b"} | []',
		'control-unregistered':
			'idle/forms/nested | accepted | {"filled":true,"seen":"kept","control":{"kind":"registered","source":"control-2","formsBy":"control-2","name":"backup","handle":"other-input","disabled":false,"invalid":true},"earlier":[],"commits":2} | [{"type":"report-name","name":"backup"}]',
		'control-unregistered/other': 'idle/forms/nested | accepted | {"earlier":[]} | []',
		'control-unregistered/unknown': 'idle/forms/stacked/nested | ignored | {} | []',
		'control-renamed':
			'idle/forms/stacked/nested | accepted | {"control":{"kind":"registered","source":"control-1","formsBy":"control-2","name":"mail","handle":"input","disabled":false,"invalid":false}} | [{"type":"report-name","name":"mail"}]',
		'control-renamed/other':
			'idle/forms/stacked/nested | accepted | {"earlier":[{"entry":{"kind":"registered","source":"control-2","formsBy":"control-2","name":"mail","handle":"other-input","disabled":false,"invalid":true},"seen":"kept","filled":true}]} | []',
		'control-renamed/other/same': 'idle/forms/stacked/nested | ignored | {} | []',
		'control-disabled-changed':
			'idle/forms/stacked/nested | accepted | {"control":{"kind":"registered","source":"control-1","formsBy":"control-2","name":"email","handle":"input","disabled":true,"invalid":false}} | []',
		'control-disabled-changed/other':
			'idle/forms/stacked/nested | accepted | {"earlier":[{"entry":{"kind":"registered","source":"control-2","formsBy":"control-2","name":"backup","handle":"other-input","disabled":true,"invalid":true},"seen":"kept","filled":true}]} | []',
		'control-invalid-changed':
			'idle/forms/stacked/nested | accepted | {"control":{"kind":"registered","source":"control-1","formsBy":"control-2","name":"email","handle":"input","disabled":false,"invalid":true}} | []',
		'control-invalid-changed/other': 'idle/forms/stacked/nested | ignored | {} | []',
		'control-invalid-changed/other-cleared':
			'idle/forms/stacked/nested | accepted | {"earlier":[{"entry":{"kind":"registered","source":"control-2","formsBy":"control-2","name":"backup","handle":"other-input","disabled":false,"invalid":false},"seen":"kept","filled":true}]} | []',
		'control-focused': 'idle/forms/stacked/nested | accepted | {"focus":{"kind":"focused","source":"control-1"}} | []',
		'control-focused/other':
			'idle/forms/stacked/nested | accepted | {"focus":{"kind":"focused","source":"control-2"}} | []',
		'control-focused/unknown':
			'idle/forms/stacked/nested | accepted | {"focus":{"kind":"focused","source":"control-3"}} | []',
		'control-focused/governed': 'idle/forms/stacked/nested | ignored | {} | []',
		'control-focus-released': 'idle/forms/stacked/nested | ignored | {} | []',
		'control-focus-released/other': 'idle/forms/stacked/nested | ignored | {} | []',
		'control-focus-released/governed': 'idle/forms/stacked/nested | ignored | {} | []',
		'control-blurred': 'idle/forms/stacked/nested | ignored | {} | []',
		'control-blurred/other': 'idle/forms/stacked/nested | ignored | {} | []',
		'control-blurred/unknown': 'idle/forms/stacked/nested | ignored | {} | []',
		'control-blurred/governed': 'idle/forms/stacked/nested | ignored | {} | []',
		'render-passed': 'idle/forms/stacked/nested | ignored | {} | []',
		'render-passed/same': 'idle/forms/stacked/nested | ignored | {} | []',
		'control-value-observed': 'idle/forms/stacked/nested | accepted | {"filled":true,"seen":"b"} | []',
		'control-value-observed/same': 'idle/forms/stacked/nested | ignored | {} | []',
		'control-value-observed/other':
			'idle/forms/stacked/nested | accepted | {"earlier":[{"entry":{"kind":"registered","source":"control-2","formsBy":"control-2","name":"backup","handle":"other-input","disabled":false,"invalid":true},"seen":"b","filled":true}]} | []',
		'control-value-observed/other/same': 'idle/forms/stacked/nested | ignored | {} | []',
		'control-value-dismissed': 'idle/forms/stacked/nested | accepted | {"seen":"b"} | []',
		'control-value-dismissed/other':
			'idle/forms/stacked/nested | accepted | {"earlier":[{"entry":{"kind":"registered","source":"control-2","formsBy":"control-2","name":"backup","handle":"other-input","disabled":false,"invalid":true},"seen":"b","filled":true}]} | []',
		'control-value-dismissed/unknown': 'idle/forms/stacked/nested | ignored | {} | []',
		'control-value-changed': 'idle/forms/stacked/nested | accepted | {"filled":true,"seen":"b"} | []',
		'control-value-changed/emptied': 'idle/forms/stacked/nested | ignored | {} | []',
		'control-value-changed/other':
			'idle/forms/stacked/nested | accepted | {"earlier":[{"entry":{"kind":"registered","source":"control-2","formsBy":"control-2","name":"backup","handle":"other-input","disabled":false,"invalid":true},"seen":"b","filled":true}]} | []',
		'control-value-changed/other/emptied':
			'idle/forms/stacked/nested | accepted | {"earlier":[{"entry":{"kind":"registered","source":"control-2","formsBy":"control-2","name":"backup","handle":"other-input","disabled":false,"invalid":true},"seen":"","filled":false}]} | []',
		'control-value-changed/unknown': 'idle/forms/stacked/nested | ignored | {} | []',
		'control-committed': 'idle/forms/stacked/nested | ignored | {} | []',
		'control-committed/deferred': 'idle/forms/stacked/nested | ignored | {} | []',
		'control-committed/other': 'idle/forms/stacked/nested | ignored | {} | []',
		'control-committed/unknown': 'idle/forms/stacked/nested | ignored | {} | []',
		'forms-observed': 'idle/forms/stacked/nested | ignored | {} | []',
		'forms-observed/valid': 'idle/forms/stacked/nested | ignored | {} | []',
		'forms-observed/disabled': 'idle/forms/stacked/nested | ignored | {} | []',
		'forms-observed/other':
			'idle/forms/stacked/nested | accepted | {"touched":true,"dirty":true,"source":{"kind":"forms","by":"control-2","status":"valid","touched":true,"dirty":true,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[],"control":{"name":"form-control"},"form":null}} | [{"type":"report-display"}]',
		'forms-observed/pristine': 'idle/forms/stacked/nested | ignored | {} | []',
		'forms-observed/swapped': 'idle/forms/stacked/nested | ignored | {} | []',
		'forms-observed/form-swapped': 'idle/forms/stacked/nested | ignored | {} | []',
		'forms-released': 'idle/forms/stacked/nested | ignored | {} | []',
		'forms-released/other':
			'idle/stacked | accepted | {"source":{"kind":"native"}} | [{"type":"bind-forms-events","source":"control-2","bound":null},{"type":"offer-forms-claim","except":"control-2"}]',
		'form-submitted':
			'idle/forms/stacked/nested | accepted | {"reveal":{"kind":"revealed","by":"submit"}} | [{"type":"report-display"}]',
		'form-submit-observed': 'idle/forms/stacked/nested | ignored | {} | []',
		'form-submit-observed/other': 'idle/forms/stacked/nested | ignored | {} | []',
		'form-reset': 'idle/forms/stacked/nested | accepted | {"value":"","commits":2} | []',
		'forms-reset': 'idle/forms/stacked/nested | ignored | {} | []',
		'forms-reset/other': 'idle/forms/stacked/nested | ignored | {} | []',
		'validation-requested':
			'idle/forms/stacked/nested | accepted | {"reveal":{"kind":"revealed","by":"request"}} | [{"type":"report-display"}]',
		'validate-called':
			'idle/forms/stacked/nested | accepted | {"reveal":{"kind":"revealed","by":"request"}} | [{"type":"report-display"}]',
		'custom-validity-inspected':
			'idle/forms/stacked/nested | accepted | {} | [{"type":"set-custom-validity","message":"external","target":"","control":{"kind":"registered","source":"control-1","formsBy":"control-2","name":"email","handle":"input","disabled":false,"invalid":false}},{"type":"read-validity","id":1,"value":"b","phase":"commit","control":{"kind":"registered","source":"control-1","formsBy":"control-2","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'custom-validity-inspected/replaced': 'idle/forms/stacked/nested | ignored | {} | []',
		'custom-validity-inspected/stale':
			'idle/forms/stacked/nested | accepted | {} | [{"type":"set-custom-validity","message":"external","target":"","control":{"kind":"registered","source":"control-1","formsBy":"control-2","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'wait-elapsed': 'idle/forms/stacked/nested | ignored | {} | []',
		'submit-wait-ended': 'idle/forms/stacked/nested | ignored | {} | []',
		'validity-read':
			'validating | accepted | {"kind":"validating","id":1,"candidate":"b","deferred":false,"shown":"pending"} | [{"type":"run-validator","id":1,"value":"b","control":{"kind":"registered","source":"control-1","formsBy":"control-2","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'validity-read/missing': 'idle/forms/stacked/nested | accepted | {"validity":{"kind":"valid"},"value":""} | []',
		'validity-read/mismatched':
			'idle/forms/stacked/nested | accepted | {"validity":{"kind":"invalid","flags":{"badInput":false,"customError":false,"patternMismatch":false,"rangeOverflow":false,"rangeUnderflow":false,"stepMismatch":false,"tooLong":false,"tooShort":false,"typeMismatch":true,"valueMissing":false},"errors":[{"key":"typeMismatch","message":"Enter an email"}]},"value":"b"} | []',
		'validity-read/revalidate':
			'idle/forms/stacked/nested | accepted | {} | [{"type":"read-validity","id":1,"value":"b","phase":"resolved","control":{"kind":"registered","source":"control-1","formsBy":"control-2","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'validity-read/revalidate/missing':
			'idle/forms/stacked/nested | accepted | {} | [{"type":"read-validity","id":1,"value":"","phase":"commit","control":{"kind":"registered","source":"control-1","formsBy":"control-2","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'validity-read/revalidate/mismatched': 'idle/forms/stacked/nested | ignored | {} | []',
		'validity-read/resolved': 'idle/forms/stacked/nested | accepted | {"validity":{"kind":"valid"},"value":"b"} | []',
		'validity-read/stale': 'idle/forms/stacked/nested | ignored | {} | []',
		'validator-deferred': 'idle/forms/stacked/nested | ignored | {} | []',
		'validator-deferred/stale': 'idle/forms/stacked/nested | ignored | {} | []',
		'validator-returned': 'idle/forms/stacked/nested | ignored | {} | []',
		'validator-returned/errors': 'idle/forms/stacked/nested | ignored | {} | []',
		'validator-returned/stale': 'idle/forms/stacked/nested | ignored | {} | []',
		'validator-failed': 'idle/forms/stacked/nested | ignored | {} | []',
		'validator-failed/stale': 'idle/forms/stacked/nested | ignored | {} | []',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | []',
	},
	'idle/focused-early': {
		'name-input-changed': 'idle/focused-early | accepted | {"name":"user"} | [{"type":"report-name","name":"user"}]',
		'disabled-input-changed':
			'idle | accepted | {"disabledByInput":true,"focus":{"kind":"none"}} | [{"type":"report-disabled","disabled":true},{"type":"report-display"}]',
		'invalid-input-changed': 'idle/focused-early | accepted | {"invalidInput":true} | []',
		'touched-input-changed': 'idle/focused-early | accepted | {"touchedInput":true} | []',
		'dirty-input-changed': 'idle/focused-early | accepted | {"dirtyInput":true,"required":"enforced"} | []',
		'validation-mode-input-changed': 'idle/focused-early | accepted | {"modeInput":"onChange"} | []',
		'validation-mode-input-changed/onBlur': 'idle/focused-early | accepted | {"modeInput":"onBlur"} | []',
		'validation-mode-input-changed/unset': 'idle/focused-early | ignored | {} | []',
		'show-errors-input-changed': 'idle/focused-early | accepted | {"showsInput":"rule:onlyFocused"} | []',
		'show-errors-input-changed/unset': 'idle/focused-early | ignored | {} | []',
		'debounce-input-changed': 'idle/focused-early | accepted | {"debounceInput":300} | []',
		'debounce-input-changed/unset': 'idle/focused-early | ignored | {} | []',
		'fieldset-disabled-changed':
			'idle | accepted | {"fieldsetDisabled":true,"focus":{"kind":"none"}} | [{"type":"report-disabled","disabled":true},{"type":"report-display"}]',
		'fieldset-disabled-changed/off': 'idle/focused-early | ignored | {} | []',
		'form-errors-changed': 'idle/focused-early | accepted | {"formErrors":["Taken"]} | [{"type":"report-display"}]',
		'form-errors-changed/none': 'idle/focused-early | ignored | {} | []',
		'form-trigger-changed': 'idle/focused-early | accepted | {"formTrigger":{"kind":"mode","mode":"onBlur"}} | []',
		'form-trigger-changed/unset': 'idle/focused-early | ignored | {} | []',
		'control-registered': 'idle/focused-early | accepted | {"filled":true,"seen":"b"} | []',
		'control-registered/other':
			'idle/stacked/earlier-focused | accepted | {"filled":true,"seen":"b","control":{"kind":"registered","source":"control-2","formsBy":"control-2","name":null,"handle":"input","disabled":true,"invalid":true},"earlier":[{"entry":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false},"seen":"","filled":false}],"commits":2} | [{"type":"report-name","name":null}]',
		'control-registered/governed': 'idle/focused-early | ignored | {} | []',
		'control-registered/nested':
			'idle/focused-early | accepted | {"filled":true,"seen":"b","control":{"kind":"registered","source":"control-1","formsBy":"control-2","name":"email","handle":"input","disabled":false,"invalid":false}} | [{"type":"offer-forms-claim","except":"control-1"}]',
		'control-unregistered':
			'idle/focused-early | accepted | {"control":{"kind":"none"},"commits":2} | [{"type":"offer-forms-claim","except":"control-1"},{"type":"report-name","name":null}]',
		'control-unregistered/other': 'idle/focused-early | ignored | {} | []',
		'control-unregistered/unknown': 'idle | accepted | {"focus":{"kind":"none"}} | []',
		'control-renamed':
			'idle/focused-early | accepted | {"control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"mail","handle":"input","disabled":false,"invalid":false}} | [{"type":"report-name","name":"mail"}]',
		'control-renamed/other': 'idle/focused-early | ignored | {} | []',
		'control-renamed/other/same': 'idle/focused-early | ignored | {} | []',
		'control-disabled-changed':
			'idle/focused-early | accepted | {"control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":true,"invalid":false}} | []',
		'control-disabled-changed/other': 'idle/focused-early | ignored | {} | []',
		'control-invalid-changed':
			'idle/focused-early | accepted | {"control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":true}} | []',
		'control-invalid-changed/other': 'idle/focused-early | accepted | {"forced":["control-2"]} | []',
		'control-invalid-changed/other-cleared': 'idle/focused-early | ignored | {} | []',
		'control-focused': 'idle | accepted | {"focus":{"kind":"focused","source":"control-1"}} | []',
		'control-focused/other': 'idle | accepted | {"focus":{"kind":"focused","source":"control-2"}} | []',
		'control-focused/unknown': 'idle/focused-early | ignored | {} | []',
		'control-focused/governed': 'idle/focused-early | ignored | {} | []',
		'control-focus-released': 'idle/focused-early | ignored | {} | []',
		'control-focus-released/other': 'idle/focused-early | ignored | {} | []',
		'control-focus-released/governed': 'idle/focused-early | ignored | {} | []',
		'control-blurred': 'idle/focused-early | accepted | {"touched":true} | []',
		'control-blurred/other': 'idle/focused-early | ignored | {} | []',
		'control-blurred/unknown': 'idle | accepted | {"focus":{"kind":"none"}} | []',
		'control-blurred/governed': 'idle/focused-early | ignored | {} | []',
		'render-passed': 'idle/focused-early | ignored | {} | []',
		'render-passed/same': 'idle/focused-early | ignored | {} | []',
		'control-value-observed':
			'idle/focused-early | accepted | {"dirty":true,"filled":true,"required":"enforced","seen":"b","commits":2} | [{"type":"clear-form-error","name":"email"}]',
		'control-value-observed/same': 'idle/focused-early | ignored | {} | []',
		'control-value-observed/other': 'idle/focused-early | ignored | {} | []',
		'control-value-observed/other/same': 'idle/focused-early | ignored | {} | []',
		'control-value-dismissed': 'idle/focused-early | accepted | {"seen":"b"} | []',
		'control-value-dismissed/other': 'idle/focused-early | ignored | {} | []',
		'control-value-dismissed/unknown': 'idle/focused-early | ignored | {} | []',
		'control-value-changed':
			'idle/focused-early | accepted | {"dirty":true,"filled":true,"required":"enforced","seen":"b","commits":2} | [{"type":"clear-form-error","name":"email"}]',
		'control-value-changed/emptied': 'idle/focused-early | ignored | {} | []',
		'control-value-changed/other': 'idle/focused-early | ignored | {} | []',
		'control-value-changed/other/emptied': 'idle/focused-early | ignored | {} | []',
		'control-value-changed/unknown': 'idle/focused-early | ignored | {} | []',
		'control-committed':
			'idle/focused-early | accepted | {"touched":true,"commits":2} | [{"type":"read-validity","id":2,"value":"b","phase":"commit","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'control-committed/deferred':
			'committing | accepted | {"kind":"committing","touched":true,"commits":2} | [{"type":"await-submit"}]',
		'control-committed/other': 'idle/focused-early | ignored | {} | []',
		'control-committed/unknown': 'idle/focused-early | ignored | {} | []',
		'forms-observed':
			'idle/forms/touched | accepted | {"touched":true,"dirty":true,"source":{"kind":"forms","by":"control-1","status":"invalid","touched":true,"dirty":true,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[{"key":"required","message":""}],"control":{"name":"form-control"},"form":null},"commits":2} | [{"type":"bind-forms-events","source":"control-1","bound":{"control":{"name":"form-control"},"form":null}}]',
		'forms-observed/valid':
			'idle/forms/touched | accepted | {"touched":true,"dirty":true,"source":{"kind":"forms","by":"control-1","status":"valid","touched":true,"dirty":true,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[],"control":{"name":"form-control"},"form":null},"commits":2} | [{"type":"bind-forms-events","source":"control-1","bound":{"control":{"name":"form-control"},"form":null}}]',
		'forms-observed/disabled':
			'idle/forms | accepted | {"focus":{"kind":"none"},"source":{"kind":"forms","by":"control-1","status":"disabled","touched":false,"dirty":false,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[],"control":{"name":"form-control"},"form":null},"commits":2} | [{"type":"bind-forms-events","source":"control-1","bound":{"control":{"name":"form-control"},"form":null}},{"type":"report-disabled","disabled":true},{"type":"report-display"}]',
		'forms-observed/other': 'idle/focused-early | ignored | {} | []',
		'forms-observed/pristine':
			'idle/forms | accepted | {"source":{"kind":"forms","by":"control-1","status":"invalid","touched":false,"dirty":false,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[{"key":"required","message":""}],"control":{"name":"form-control"},"form":null},"commits":2} | [{"type":"bind-forms-events","source":"control-1","bound":{"control":{"name":"form-control"},"form":null}}]',
		'forms-observed/swapped':
			'idle/forms | accepted | {"source":{"kind":"forms","by":"control-1","status":"invalid","touched":false,"dirty":false,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[{"key":"required","message":""}],"control":{"name":"swapped-control"},"form":null},"commits":2} | [{"type":"bind-forms-events","source":"control-1","bound":{"control":{"name":"swapped-control"},"form":null}}]',
		'forms-observed/form-swapped':
			'idle/forms | accepted | {"source":{"kind":"forms","by":"control-1","status":"invalid","touched":false,"dirty":false,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[{"key":"required","message":""}],"control":{"name":"form-control"},"form":{"name":"swapped-form"}},"commits":2} | [{"type":"bind-forms-events","source":"control-1","bound":{"control":{"name":"form-control"},"form":{"name":"swapped-form"}}}]',
		'forms-released': 'idle/focused-early | ignored | {} | []',
		'forms-released/other': 'idle/focused-early | ignored | {} | []',
		'form-submitted':
			'idle/focused-early | accepted | {"reveal":{"kind":"revealed","by":"submit"},"required":"enforced","commits":2} | [{"type":"read-validity","id":2,"value":"b","phase":"commit","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'form-submit-observed': 'idle/focused-early | ignored | {} | []',
		'form-submit-observed/other': 'idle/focused-early | ignored | {} | []',
		'form-reset': 'idle/focused-early | accepted | {"value":"","commits":2} | []',
		'forms-reset': 'idle/focused-early | ignored | {} | []',
		'forms-reset/other': 'idle/focused-early | ignored | {} | []',
		'validation-requested':
			'idle/focused-early | accepted | {"required":"enforced","commits":2} | [{"type":"read-validity","id":2,"value":"b","phase":"commit","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'validate-called':
			'idle/focused-early | accepted | {"required":"enforced","commits":2} | [{"type":"read-validity","id":2,"value":"b","phase":"commit","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'custom-validity-inspected':
			'idle/focused-early | accepted | {} | [{"type":"set-custom-validity","message":"external","target":"","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}},{"type":"read-validity","id":1,"value":"b","phase":"commit","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'custom-validity-inspected/replaced': 'idle/focused-early | ignored | {} | []',
		'custom-validity-inspected/stale':
			'idle/focused-early | accepted | {} | [{"type":"set-custom-validity","message":"external","target":"","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'wait-elapsed': 'idle/focused-early | ignored | {} | []',
		'submit-wait-ended': 'idle/focused-early | ignored | {} | []',
		'validity-read':
			'validating | accepted | {"kind":"validating","id":1,"candidate":"b","deferred":false,"shown":"pending"} | [{"type":"run-validator","id":1,"value":"b","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'validity-read/missing':
			'idle/focused-early | accepted | {"validity":{"kind":"valid"},"value":""} | [{"type":"report-display"}]',
		'validity-read/mismatched':
			'idle/focused-early | accepted | {"validity":{"kind":"invalid","flags":{"badInput":false,"customError":false,"patternMismatch":false,"rangeOverflow":false,"rangeUnderflow":false,"stepMismatch":false,"tooLong":false,"tooShort":false,"typeMismatch":true,"valueMissing":false},"errors":[{"key":"typeMismatch","message":"Enter an email"}]},"value":"b"} | [{"type":"report-display"}]',
		'validity-read/revalidate':
			'idle/focused-early | accepted | {} | [{"type":"read-validity","id":1,"value":"b","phase":"resolved","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'validity-read/revalidate/missing':
			'idle/focused-early | accepted | {} | [{"type":"read-validity","id":1,"value":"","phase":"commit","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'validity-read/revalidate/mismatched': 'idle/focused-early | ignored | {} | []',
		'validity-read/resolved':
			'idle/focused-early | accepted | {"validity":{"kind":"valid"},"value":"b"} | [{"type":"report-display"}]',
		'validity-read/stale': 'idle/focused-early | ignored | {} | []',
		'validator-deferred': 'idle/focused-early | ignored | {} | []',
		'validator-deferred/stale': 'idle/focused-early | ignored | {} | []',
		'validator-returned': 'idle/focused-early | ignored | {} | []',
		'validator-returned/errors': 'idle/focused-early | ignored | {} | []',
		'validator-returned/stale': 'idle/focused-early | ignored | {} | []',
		'validator-failed': 'idle/focused-early | ignored | {} | []',
		'validator-failed/stale': 'idle/focused-early | ignored | {} | []',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | []',
	},
	'idle/stacked/earlier-focused': {
		'name-input-changed':
			'idle/stacked/earlier-focused | accepted | {"name":"user"} | [{"type":"report-name","name":"user"}]',
		'disabled-input-changed':
			'idle/stacked | accepted | {"disabledByInput":true,"focus":{"kind":"none"}} | [{"type":"report-disabled","disabled":true},{"type":"report-display"}]',
		'invalid-input-changed': 'idle/stacked/earlier-focused | accepted | {"invalidInput":true} | []',
		'touched-input-changed': 'idle/stacked/earlier-focused | accepted | {"touchedInput":true} | []',
		'dirty-input-changed': 'idle/stacked/earlier-focused | accepted | {"dirtyInput":true,"required":"enforced"} | []',
		'validation-mode-input-changed': 'idle/stacked/earlier-focused | accepted | {"modeInput":"onChange"} | []',
		'validation-mode-input-changed/onBlur': 'idle/stacked/earlier-focused | accepted | {"modeInput":"onBlur"} | []',
		'validation-mode-input-changed/unset': 'idle/stacked/earlier-focused | ignored | {} | []',
		'show-errors-input-changed': 'idle/stacked/earlier-focused | accepted | {"showsInput":"rule:onlyFocused"} | []',
		'show-errors-input-changed/unset': 'idle/stacked/earlier-focused | ignored | {} | []',
		'debounce-input-changed': 'idle/stacked/earlier-focused | accepted | {"debounceInput":300} | []',
		'debounce-input-changed/unset': 'idle/stacked/earlier-focused | ignored | {} | []',
		'fieldset-disabled-changed':
			'idle/stacked | accepted | {"fieldsetDisabled":true,"focus":{"kind":"none"}} | [{"type":"report-disabled","disabled":true},{"type":"report-display"}]',
		'fieldset-disabled-changed/off': 'idle/stacked/earlier-focused | ignored | {} | []',
		'form-errors-changed':
			'idle/stacked/earlier-focused | accepted | {"formErrors":["Taken"]} | [{"type":"report-display"}]',
		'form-errors-changed/none': 'idle/stacked/earlier-focused | ignored | {} | []',
		'form-trigger-changed':
			'idle/stacked/earlier-focused | accepted | {"formTrigger":{"kind":"mode","mode":"onBlur"}} | []',
		'form-trigger-changed/unset': 'idle/stacked/earlier-focused | ignored | {} | []',
		'control-registered': 'idle/stacked/earlier-focused | accepted | {"filled":true,"seen":"b"} | []',
		'control-registered/other':
			'idle/stacked | accepted | {"filled":true,"focus":{"kind":"none"},"seen":"b","control":{"kind":"registered","source":"control-2","formsBy":"control-2","name":null,"handle":"input","disabled":true,"invalid":true},"earlier":[{"entry":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false},"seen":"","filled":false}],"commits":2} | [{"type":"report-name","name":null}]',
		'control-registered/governed': 'idle/stacked/earlier-focused | ignored | {} | []',
		'control-registered/nested':
			'idle/stacked/earlier-focused | accepted | {"filled":true,"seen":"b","control":{"kind":"registered","source":"control-1","formsBy":"control-2","name":"email","handle":"input","disabled":false,"invalid":false}} | [{"type":"offer-forms-claim","except":"control-1"}]',
		'control-unregistered':
			'idle | accepted | {"filled":true,"seen":"kept","control":{"kind":"registered","source":"control-2","formsBy":"control-2","name":"backup","handle":"other-input","disabled":false,"invalid":true},"earlier":[],"commits":2} | [{"type":"offer-forms-claim","except":"control-1"},{"type":"report-name","name":"backup"}]',
		'control-unregistered/other': 'idle | accepted | {"focus":{"kind":"none"},"earlier":[]} | []',
		'control-unregistered/unknown': 'idle/stacked/earlier-focused | ignored | {} | []',
		'control-renamed':
			'idle/stacked/earlier-focused | accepted | {"control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"mail","handle":"input","disabled":false,"invalid":false}} | [{"type":"report-name","name":"mail"}]',
		'control-renamed/other':
			'idle/stacked/earlier-focused | accepted | {"earlier":[{"entry":{"kind":"registered","source":"control-2","formsBy":"control-2","name":"mail","handle":"other-input","disabled":false,"invalid":true},"seen":"kept","filled":true}]} | []',
		'control-renamed/other/same': 'idle/stacked/earlier-focused | ignored | {} | []',
		'control-disabled-changed':
			'idle/stacked/earlier-focused | accepted | {"control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":true,"invalid":false}} | []',
		'control-disabled-changed/other':
			'idle/stacked/disabled | accepted | {"focus":{"kind":"none"},"earlier":[{"entry":{"kind":"registered","source":"control-2","formsBy":"control-2","name":"backup","handle":"other-input","disabled":true,"invalid":true},"seen":"kept","filled":true}]} | []',
		'control-invalid-changed':
			'idle/stacked/earlier-focused | accepted | {"control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":true}} | []',
		'control-invalid-changed/other': 'idle/stacked/earlier-focused | ignored | {} | []',
		'control-invalid-changed/other-cleared':
			'idle/stacked/earlier-focused | accepted | {"earlier":[{"entry":{"kind":"registered","source":"control-2","formsBy":"control-2","name":"backup","handle":"other-input","disabled":false,"invalid":false},"seen":"kept","filled":true}]} | []',
		'control-focused': 'idle/stacked | accepted | {"focus":{"kind":"focused","source":"control-1"}} | []',
		'control-focused/other': 'idle/stacked/earlier-focused | ignored | {} | []',
		'control-focused/unknown':
			'idle/stacked/earlier-focused | accepted | {"focus":{"kind":"focused","source":"control-3"}} | []',
		'control-focused/governed': 'idle/stacked/earlier-focused | ignored | {} | []',
		'control-focus-released': 'idle/stacked/earlier-focused | ignored | {} | []',
		'control-focus-released/other': 'idle/stacked | accepted | {"focus":{"kind":"none"}} | []',
		'control-focus-released/governed': 'idle/stacked/earlier-focused | ignored | {} | []',
		'control-blurred': 'idle/stacked/earlier-focused | accepted | {"touched":true} | []',
		'control-blurred/other': 'idle/stacked | accepted | {"touched":true,"focus":{"kind":"none"}} | []',
		'control-blurred/unknown': 'idle/stacked/earlier-focused | ignored | {} | []',
		'control-blurred/governed': 'idle/stacked/earlier-focused | ignored | {} | []',
		'render-passed': 'idle/stacked/earlier-focused | ignored | {} | []',
		'render-passed/same': 'idle/stacked/earlier-focused | ignored | {} | []',
		'control-value-observed':
			'idle/stacked/earlier-focused | accepted | {"dirty":true,"filled":true,"required":"enforced","seen":"b","commits":2} | [{"type":"clear-form-error","name":"email"}]',
		'control-value-observed/same': 'idle/stacked/earlier-focused | ignored | {} | []',
		'control-value-observed/other':
			'idle/stacked/earlier-focused | accepted | {"earlier":[{"entry":{"kind":"registered","source":"control-2","formsBy":"control-2","name":"backup","handle":"other-input","disabled":false,"invalid":true},"seen":"b","filled":true}]} | []',
		'control-value-observed/other/same': 'idle/stacked/earlier-focused | ignored | {} | []',
		'control-value-dismissed': 'idle/stacked/earlier-focused | accepted | {"seen":"b"} | []',
		'control-value-dismissed/other':
			'idle/stacked/earlier-focused | accepted | {"earlier":[{"entry":{"kind":"registered","source":"control-2","formsBy":"control-2","name":"backup","handle":"other-input","disabled":false,"invalid":true},"seen":"b","filled":true}]} | []',
		'control-value-dismissed/unknown': 'idle/stacked/earlier-focused | ignored | {} | []',
		'control-value-changed':
			'idle/stacked/earlier-focused | accepted | {"dirty":true,"filled":true,"required":"enforced","seen":"b","commits":2} | [{"type":"clear-form-error","name":"email"}]',
		'control-value-changed/emptied': 'idle/stacked/earlier-focused | ignored | {} | []',
		'control-value-changed/other':
			'idle/stacked/earlier-focused | accepted | {"earlier":[{"entry":{"kind":"registered","source":"control-2","formsBy":"control-2","name":"backup","handle":"other-input","disabled":false,"invalid":true},"seen":"b","filled":true}]} | []',
		'control-value-changed/other/emptied':
			'idle/stacked/earlier-focused | accepted | {"earlier":[{"entry":{"kind":"registered","source":"control-2","formsBy":"control-2","name":"backup","handle":"other-input","disabled":false,"invalid":true},"seen":"","filled":false}]} | []',
		'control-value-changed/unknown': 'idle/stacked/earlier-focused | ignored | {} | []',
		'control-committed':
			'idle/stacked/earlier-focused | accepted | {"touched":true,"commits":2} | [{"type":"read-validity","id":2,"value":"b","phase":"commit","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'control-committed/deferred':
			'committing | accepted | {"kind":"committing","touched":true,"commits":2} | [{"type":"await-submit"}]',
		'control-committed/other': 'idle/stacked/earlier-focused | ignored | {} | []',
		'control-committed/unknown': 'idle/stacked/earlier-focused | ignored | {} | []',
		'forms-observed':
			'idle/forms/stacked/earlier-focused | accepted | {"touched":true,"dirty":true,"source":{"kind":"forms","by":"control-1","status":"invalid","touched":true,"dirty":true,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[{"key":"required","message":""}],"control":{"name":"form-control"},"form":null},"commits":2} | [{"type":"bind-forms-events","source":"control-1","bound":{"control":{"name":"form-control"},"form":null}}]',
		'forms-observed/valid':
			'idle/forms/stacked/earlier-focused | accepted | {"touched":true,"dirty":true,"source":{"kind":"forms","by":"control-1","status":"valid","touched":true,"dirty":true,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[],"control":{"name":"form-control"},"form":null},"commits":2} | [{"type":"bind-forms-events","source":"control-1","bound":{"control":{"name":"form-control"},"form":null}}]',
		'forms-observed/disabled':
			'idle/forms/stacked | accepted | {"focus":{"kind":"none"},"source":{"kind":"forms","by":"control-1","status":"disabled","touched":false,"dirty":false,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[],"control":{"name":"form-control"},"form":null},"commits":2} | [{"type":"bind-forms-events","source":"control-1","bound":{"control":{"name":"form-control"},"form":null}},{"type":"report-disabled","disabled":true},{"type":"report-display"}]',
		'forms-observed/other': 'idle/stacked/earlier-focused | ignored | {} | []',
		'forms-observed/pristine':
			'idle/forms/stacked/earlier-focused | accepted | {"source":{"kind":"forms","by":"control-1","status":"invalid","touched":false,"dirty":false,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[{"key":"required","message":""}],"control":{"name":"form-control"},"form":null},"commits":2} | [{"type":"bind-forms-events","source":"control-1","bound":{"control":{"name":"form-control"},"form":null}}]',
		'forms-observed/swapped':
			'idle/forms/stacked/earlier-focused | accepted | {"source":{"kind":"forms","by":"control-1","status":"invalid","touched":false,"dirty":false,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[{"key":"required","message":""}],"control":{"name":"swapped-control"},"form":null},"commits":2} | [{"type":"bind-forms-events","source":"control-1","bound":{"control":{"name":"swapped-control"},"form":null}}]',
		'forms-observed/form-swapped':
			'idle/forms/stacked/earlier-focused | accepted | {"source":{"kind":"forms","by":"control-1","status":"invalid","touched":false,"dirty":false,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[{"key":"required","message":""}],"control":{"name":"form-control"},"form":{"name":"swapped-form"}},"commits":2} | [{"type":"bind-forms-events","source":"control-1","bound":{"control":{"name":"form-control"},"form":{"name":"swapped-form"}}}]',
		'forms-released': 'idle/stacked/earlier-focused | ignored | {} | []',
		'forms-released/other': 'idle/stacked/earlier-focused | ignored | {} | []',
		'form-submitted':
			'idle/stacked/earlier-focused | accepted | {"reveal":{"kind":"revealed","by":"submit"},"required":"enforced","commits":2} | [{"type":"read-validity","id":2,"value":"b","phase":"commit","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'form-submit-observed': 'idle/stacked/earlier-focused | ignored | {} | []',
		'form-submit-observed/other': 'idle/stacked/earlier-focused | ignored | {} | []',
		'form-reset': 'idle/stacked/earlier-focused | accepted | {"value":"","commits":2} | []',
		'forms-reset': 'idle/stacked/earlier-focused | ignored | {} | []',
		'forms-reset/other': 'idle/stacked/earlier-focused | ignored | {} | []',
		'validation-requested':
			'idle/stacked/earlier-focused | accepted | {"required":"enforced","commits":2} | [{"type":"read-validity","id":2,"value":"b","phase":"commit","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'validate-called':
			'idle/stacked/earlier-focused | accepted | {"required":"enforced","commits":2} | [{"type":"read-validity","id":2,"value":"b","phase":"commit","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'custom-validity-inspected':
			'idle/stacked/earlier-focused | accepted | {} | [{"type":"set-custom-validity","message":"external","target":"","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}},{"type":"read-validity","id":1,"value":"b","phase":"commit","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'custom-validity-inspected/replaced': 'idle/stacked/earlier-focused | ignored | {} | []',
		'custom-validity-inspected/stale':
			'idle/stacked/earlier-focused | accepted | {} | [{"type":"set-custom-validity","message":"external","target":"","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'wait-elapsed': 'idle/stacked/earlier-focused | ignored | {} | []',
		'submit-wait-ended': 'idle/stacked/earlier-focused | ignored | {} | []',
		'validity-read':
			'validating | accepted | {"kind":"validating","id":1,"candidate":"b","deferred":false,"shown":"pending"} | [{"type":"run-validator","id":1,"value":"b","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'validity-read/missing':
			'idle/stacked/earlier-focused | accepted | {"validity":{"kind":"valid"},"value":""} | [{"type":"report-display"}]',
		'validity-read/mismatched':
			'idle/stacked/earlier-focused | accepted | {"validity":{"kind":"invalid","flags":{"badInput":false,"customError":false,"patternMismatch":false,"rangeOverflow":false,"rangeUnderflow":false,"stepMismatch":false,"tooLong":false,"tooShort":false,"typeMismatch":true,"valueMissing":false},"errors":[{"key":"typeMismatch","message":"Enter an email"}]},"value":"b"} | [{"type":"report-display"}]',
		'validity-read/revalidate':
			'idle/stacked/earlier-focused | accepted | {} | [{"type":"read-validity","id":1,"value":"b","phase":"resolved","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'validity-read/revalidate/missing':
			'idle/stacked/earlier-focused | accepted | {} | [{"type":"read-validity","id":1,"value":"","phase":"commit","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'validity-read/revalidate/mismatched': 'idle/stacked/earlier-focused | ignored | {} | []',
		'validity-read/resolved':
			'idle/stacked/earlier-focused | accepted | {"validity":{"kind":"valid"},"value":"b"} | [{"type":"report-display"}]',
		'validity-read/stale': 'idle/stacked/earlier-focused | ignored | {} | []',
		'validator-deferred': 'idle/stacked/earlier-focused | ignored | {} | []',
		'validator-deferred/stale': 'idle/stacked/earlier-focused | ignored | {} | []',
		'validator-returned': 'idle/stacked/earlier-focused | ignored | {} | []',
		'validator-returned/errors': 'idle/stacked/earlier-focused | ignored | {} | []',
		'validator-returned/stale': 'idle/stacked/earlier-focused | ignored | {} | []',
		'validator-failed': 'idle/stacked/earlier-focused | ignored | {} | []',
		'validator-failed/stale': 'idle/stacked/earlier-focused | ignored | {} | []',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | []',
	},
	'idle/forms/stacked/earlier-focused': {
		'name-input-changed':
			'idle/forms/stacked/earlier-focused | accepted | {"name":"user"} | [{"type":"report-name","name":"user"}]',
		'disabled-input-changed':
			'idle/forms/stacked | accepted | {"disabledByInput":true,"focus":{"kind":"none"}} | [{"type":"report-disabled","disabled":true},{"type":"report-display"}]',
		'invalid-input-changed': 'idle/forms/stacked/earlier-focused | accepted | {"invalidInput":true} | []',
		'touched-input-changed':
			'idle/forms/stacked/earlier-focused | accepted | {"touchedInput":true} | [{"type":"report-display"}]',
		'dirty-input-changed':
			'idle/forms/stacked/earlier-focused | accepted | {"dirtyInput":true,"required":"enforced"} | []',
		'validation-mode-input-changed': 'idle/forms/stacked/earlier-focused | accepted | {"modeInput":"onChange"} | []',
		'validation-mode-input-changed/onBlur': 'idle/forms/stacked/earlier-focused | ignored | {} | []',
		'validation-mode-input-changed/unset': 'idle/forms/stacked/earlier-focused | accepted | {"modeInput":null} | []',
		'show-errors-input-changed':
			'idle/forms/stacked/earlier-focused | accepted | {"showsInput":"rule:onlyFocused"} | [{"type":"report-display"}]',
		'show-errors-input-changed/unset': 'idle/forms/stacked/earlier-focused | ignored | {} | []',
		'debounce-input-changed': 'idle/forms/stacked/earlier-focused | accepted | {"debounceInput":300} | []',
		'debounce-input-changed/unset': 'idle/forms/stacked/earlier-focused | ignored | {} | []',
		'fieldset-disabled-changed':
			'idle/forms/stacked | accepted | {"fieldsetDisabled":true,"focus":{"kind":"none"}} | [{"type":"report-disabled","disabled":true},{"type":"report-display"}]',
		'fieldset-disabled-changed/off': 'idle/forms/stacked/earlier-focused | ignored | {} | []',
		'form-errors-changed':
			'idle/forms/stacked/earlier-focused | accepted | {"formErrors":["Taken"]} | [{"type":"report-display"}]',
		'form-errors-changed/none': 'idle/forms/stacked/earlier-focused | ignored | {} | []',
		'form-trigger-changed':
			'idle/forms/stacked/earlier-focused | accepted | {"formTrigger":{"kind":"mode","mode":"onBlur"}} | []',
		'form-trigger-changed/unset': 'idle/forms/stacked/earlier-focused | ignored | {} | []',
		'control-registered': 'idle/forms/stacked/earlier-focused | accepted | {"filled":true,"seen":"b"} | []',
		'control-registered/other':
			'idle/stacked | accepted | {"filled":true,"focus":{"kind":"none"},"source":{"kind":"native"},"seen":"b","control":{"kind":"registered","source":"control-2","formsBy":"control-2","name":null,"handle":"input","disabled":true,"invalid":true},"earlier":[{"entry":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false},"seen":"","filled":false}],"commits":2} | [{"type":"bind-forms-events","source":"control-1","bound":null},{"type":"offer-forms-claim","except":"control-1"},{"type":"report-name","name":null}]',
		'control-registered/governed': 'idle/forms/stacked/earlier-focused | ignored | {} | []',
		'control-registered/nested':
			'idle/stacked/earlier-focused | accepted | {"filled":true,"source":{"kind":"native"},"seen":"b","control":{"kind":"registered","source":"control-1","formsBy":"control-2","name":"email","handle":"input","disabled":false,"invalid":false}} | [{"type":"bind-forms-events","source":"control-1","bound":null},{"type":"offer-forms-claim","except":"control-1"}]',
		'control-unregistered':
			'idle/onBlur | accepted | {"filled":true,"source":{"kind":"native"},"seen":"kept","control":{"kind":"registered","source":"control-2","formsBy":"control-2","name":"backup","handle":"other-input","disabled":false,"invalid":true},"earlier":[],"commits":2} | [{"type":"bind-forms-events","source":"control-1","bound":null},{"type":"offer-forms-claim","except":"control-1"},{"type":"report-name","name":"backup"}]',
		'control-unregistered/other': 'idle/forms | accepted | {"focus":{"kind":"none"},"earlier":[]} | []',
		'control-unregistered/unknown': 'idle/forms/stacked/earlier-focused | ignored | {} | []',
		'control-renamed':
			'idle/forms/stacked/earlier-focused | accepted | {"control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"mail","handle":"input","disabled":false,"invalid":false}} | [{"type":"report-name","name":"mail"}]',
		'control-renamed/other':
			'idle/forms/stacked/earlier-focused | accepted | {"earlier":[{"entry":{"kind":"registered","source":"control-2","formsBy":"control-2","name":"mail","handle":"other-input","disabled":false,"invalid":true},"seen":"kept","filled":true}]} | []',
		'control-renamed/other/same': 'idle/forms/stacked/earlier-focused | ignored | {} | []',
		'control-disabled-changed':
			'idle/forms/stacked/earlier-focused | accepted | {"control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":true,"invalid":false}} | []',
		'control-disabled-changed/other':
			'idle/forms/stacked | accepted | {"focus":{"kind":"none"},"earlier":[{"entry":{"kind":"registered","source":"control-2","formsBy":"control-2","name":"backup","handle":"other-input","disabled":true,"invalid":true},"seen":"kept","filled":true}]} | []',
		'control-invalid-changed':
			'idle/forms/stacked/earlier-focused | accepted | {"control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":true}} | []',
		'control-invalid-changed/other': 'idle/forms/stacked/earlier-focused | ignored | {} | []',
		'control-invalid-changed/other-cleared':
			'idle/forms/stacked/earlier-focused | accepted | {"earlier":[{"entry":{"kind":"registered","source":"control-2","formsBy":"control-2","name":"backup","handle":"other-input","disabled":false,"invalid":false},"seen":"kept","filled":true}]} | []',
		'control-focused': 'idle/forms/stacked | accepted | {"focus":{"kind":"focused","source":"control-1"}} | []',
		'control-focused/other': 'idle/forms/stacked/earlier-focused | ignored | {} | []',
		'control-focused/unknown':
			'idle/forms/stacked/earlier-focused | accepted | {"focus":{"kind":"focused","source":"control-3"}} | []',
		'control-focused/governed': 'idle/forms/stacked/earlier-focused | ignored | {} | []',
		'control-focus-released': 'idle/forms/stacked/earlier-focused | ignored | {} | []',
		'control-focus-released/other': 'idle/forms/stacked | accepted | {"focus":{"kind":"none"}} | []',
		'control-focus-released/governed': 'idle/forms/stacked/earlier-focused | ignored | {} | []',
		'control-blurred': 'idle/forms/stacked/earlier-focused | ignored | {} | []',
		'control-blurred/other': 'idle/forms/stacked | accepted | {"focus":{"kind":"none"}} | []',
		'control-blurred/unknown': 'idle/forms/stacked/earlier-focused | ignored | {} | []',
		'control-blurred/governed': 'idle/forms/stacked/earlier-focused | ignored | {} | []',
		'render-passed': 'idle/forms/stacked/earlier-focused | ignored | {} | []',
		'render-passed/same': 'idle/forms/stacked/earlier-focused | ignored | {} | []',
		'control-value-observed': 'idle/forms/stacked/earlier-focused | accepted | {"filled":true,"seen":"b"} | []',
		'control-value-observed/same': 'idle/forms/stacked/earlier-focused | ignored | {} | []',
		'control-value-observed/other':
			'idle/forms/stacked/earlier-focused | accepted | {"earlier":[{"entry":{"kind":"registered","source":"control-2","formsBy":"control-2","name":"backup","handle":"other-input","disabled":false,"invalid":true},"seen":"b","filled":true}]} | []',
		'control-value-observed/other/same': 'idle/forms/stacked/earlier-focused | ignored | {} | []',
		'control-value-dismissed': 'idle/forms/stacked/earlier-focused | accepted | {"seen":"b"} | []',
		'control-value-dismissed/other':
			'idle/forms/stacked/earlier-focused | accepted | {"earlier":[{"entry":{"kind":"registered","source":"control-2","formsBy":"control-2","name":"backup","handle":"other-input","disabled":false,"invalid":true},"seen":"b","filled":true}]} | []',
		'control-value-dismissed/unknown': 'idle/forms/stacked/earlier-focused | ignored | {} | []',
		'control-value-changed': 'idle/forms/stacked/earlier-focused | accepted | {"filled":true,"seen":"b"} | []',
		'control-value-changed/emptied': 'idle/forms/stacked/earlier-focused | ignored | {} | []',
		'control-value-changed/other':
			'idle/forms/stacked/earlier-focused | accepted | {"earlier":[{"entry":{"kind":"registered","source":"control-2","formsBy":"control-2","name":"backup","handle":"other-input","disabled":false,"invalid":true},"seen":"b","filled":true}]} | []',
		'control-value-changed/other/emptied':
			'idle/forms/stacked/earlier-focused | accepted | {"earlier":[{"entry":{"kind":"registered","source":"control-2","formsBy":"control-2","name":"backup","handle":"other-input","disabled":false,"invalid":true},"seen":"","filled":false}]} | []',
		'control-value-changed/unknown': 'idle/forms/stacked/earlier-focused | ignored | {} | []',
		'control-committed': 'idle/forms/stacked/earlier-focused | ignored | {} | []',
		'control-committed/deferred': 'idle/forms/stacked/earlier-focused | ignored | {} | []',
		'control-committed/other': 'idle/forms/stacked/earlier-focused | ignored | {} | []',
		'control-committed/unknown': 'idle/forms/stacked/earlier-focused | ignored | {} | []',
		'forms-observed':
			'idle/forms/stacked/earlier-focused | accepted | {"touched":true,"dirty":true,"source":{"kind":"forms","by":"control-1","status":"invalid","touched":true,"dirty":true,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[{"key":"required","message":""}],"control":{"name":"form-control"},"form":null}} | [{"type":"report-display"}]',
		'forms-observed/valid':
			'idle/forms/stacked/earlier-focused | accepted | {"touched":true,"dirty":true,"source":{"kind":"forms","by":"control-1","status":"valid","touched":true,"dirty":true,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[],"control":{"name":"form-control"},"form":null}} | [{"type":"report-display"}]',
		'forms-observed/disabled':
			'idle/forms/stacked | accepted | {"focus":{"kind":"none"},"source":{"kind":"forms","by":"control-1","status":"disabled","touched":false,"dirty":false,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[],"control":{"name":"form-control"},"form":null}} | [{"type":"report-disabled","disabled":true},{"type":"report-display"}]',
		'forms-observed/other': 'idle/forms/stacked/earlier-focused | ignored | {} | []',
		'forms-observed/pristine': 'idle/forms/stacked/earlier-focused | ignored | {} | []',
		'forms-observed/swapped':
			'idle/forms/stacked/earlier-focused | accepted | {"source":{"kind":"forms","by":"control-1","status":"invalid","touched":false,"dirty":false,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[{"key":"required","message":""}],"control":{"name":"swapped-control"},"form":null}} | [{"type":"bind-forms-events","source":"control-1","bound":{"control":{"name":"swapped-control"},"form":null}}]',
		'forms-observed/form-swapped':
			'idle/forms/stacked/earlier-focused | accepted | {"source":{"kind":"forms","by":"control-1","status":"invalid","touched":false,"dirty":false,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[{"key":"required","message":""}],"control":{"name":"form-control"},"form":{"name":"swapped-form"}}} | [{"type":"bind-forms-events","source":"control-1","bound":{"control":{"name":"form-control"},"form":{"name":"swapped-form"}}}]',
		'forms-released':
			'idle/stacked/earlier-focused | accepted | {"source":{"kind":"native"}} | [{"type":"bind-forms-events","source":"control-1","bound":null},{"type":"offer-forms-claim","except":"control-1"}]',
		'forms-released/other': 'idle/forms/stacked/earlier-focused | ignored | {} | []',
		'form-submitted':
			'idle/forms/stacked/earlier-focused | accepted | {"reveal":{"kind":"revealed","by":"submit"}} | [{"type":"report-display"}]',
		'form-submit-observed': 'idle/forms/stacked/earlier-focused | ignored | {} | []',
		'form-submit-observed/other': 'idle/forms/stacked/earlier-focused | ignored | {} | []',
		'form-reset': 'idle/forms/stacked/earlier-focused | accepted | {"value":"","commits":2} | []',
		'forms-reset': 'idle/forms/stacked/earlier-focused | ignored | {} | []',
		'forms-reset/other': 'idle/forms/stacked/earlier-focused | ignored | {} | []',
		'validation-requested':
			'idle/forms/stacked/earlier-focused | accepted | {"reveal":{"kind":"revealed","by":"request"}} | [{"type":"report-display"}]',
		'validate-called':
			'idle/forms/stacked/earlier-focused | accepted | {"reveal":{"kind":"revealed","by":"request"}} | [{"type":"report-display"}]',
		'custom-validity-inspected':
			'idle/forms/stacked/earlier-focused | accepted | {} | [{"type":"set-custom-validity","message":"external","target":"","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}},{"type":"read-validity","id":1,"value":"b","phase":"commit","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'custom-validity-inspected/replaced': 'idle/forms/stacked/earlier-focused | ignored | {} | []',
		'custom-validity-inspected/stale':
			'idle/forms/stacked/earlier-focused | accepted | {} | [{"type":"set-custom-validity","message":"external","target":"","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'wait-elapsed': 'idle/forms/stacked/earlier-focused | ignored | {} | []',
		'submit-wait-ended': 'idle/forms/stacked/earlier-focused | ignored | {} | []',
		'validity-read':
			'validating | accepted | {"kind":"validating","id":1,"candidate":"b","deferred":false,"shown":"pending"} | [{"type":"run-validator","id":1,"value":"b","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'validity-read/missing':
			'idle/forms/stacked/earlier-focused | accepted | {"validity":{"kind":"valid"},"value":""} | []',
		'validity-read/mismatched':
			'idle/forms/stacked/earlier-focused | accepted | {"validity":{"kind":"invalid","flags":{"badInput":false,"customError":false,"patternMismatch":false,"rangeOverflow":false,"rangeUnderflow":false,"stepMismatch":false,"tooLong":false,"tooShort":false,"typeMismatch":true,"valueMissing":false},"errors":[{"key":"typeMismatch","message":"Enter an email"}]},"value":"b"} | []',
		'validity-read/revalidate':
			'idle/forms/stacked/earlier-focused | accepted | {} | [{"type":"read-validity","id":1,"value":"b","phase":"resolved","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'validity-read/revalidate/missing':
			'idle/forms/stacked/earlier-focused | accepted | {} | [{"type":"read-validity","id":1,"value":"","phase":"commit","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'validity-read/revalidate/mismatched': 'idle/forms/stacked/earlier-focused | ignored | {} | []',
		'validity-read/resolved':
			'idle/forms/stacked/earlier-focused | accepted | {"validity":{"kind":"valid"},"value":"b"} | []',
		'validity-read/stale': 'idle/forms/stacked/earlier-focused | ignored | {} | []',
		'validator-deferred': 'idle/forms/stacked/earlier-focused | ignored | {} | []',
		'validator-deferred/stale': 'idle/forms/stacked/earlier-focused | ignored | {} | []',
		'validator-returned': 'idle/forms/stacked/earlier-focused | ignored | {} | []',
		'validator-returned/errors': 'idle/forms/stacked/earlier-focused | ignored | {} | []',
		'validator-returned/stale': 'idle/forms/stacked/earlier-focused | ignored | {} | []',
		'validator-failed': 'idle/forms/stacked/earlier-focused | ignored | {} | []',
		'validator-failed/stale': 'idle/forms/stacked/earlier-focused | ignored | {} | []',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | []',
	},
	'idle/stacked/disabled': {
		'name-input-changed': 'idle/stacked/disabled | accepted | {"name":"user"} | [{"type":"report-name","name":"user"}]',
		'disabled-input-changed':
			'idle/stacked/disabled | accepted | {"disabledByInput":true,"focus":{"kind":"none"}} | [{"type":"report-disabled","disabled":true},{"type":"report-display"}]',
		'invalid-input-changed': 'idle/stacked/disabled | accepted | {"invalidInput":true} | []',
		'touched-input-changed': 'idle/stacked/disabled | accepted | {"touchedInput":true} | []',
		'dirty-input-changed': 'idle/stacked/disabled | accepted | {"dirtyInput":true,"required":"enforced"} | []',
		'validation-mode-input-changed': 'idle/stacked/disabled | accepted | {"modeInput":"onChange"} | []',
		'validation-mode-input-changed/onBlur': 'idle/stacked/disabled | accepted | {"modeInput":"onBlur"} | []',
		'validation-mode-input-changed/unset': 'idle/stacked/disabled | ignored | {} | []',
		'show-errors-input-changed': 'idle/stacked/disabled | accepted | {"showsInput":"rule:onlyFocused"} | []',
		'show-errors-input-changed/unset': 'idle/stacked/disabled | ignored | {} | []',
		'debounce-input-changed': 'idle/stacked/disabled | accepted | {"debounceInput":300} | []',
		'debounce-input-changed/unset': 'idle/stacked/disabled | ignored | {} | []',
		'fieldset-disabled-changed':
			'idle/stacked/disabled | accepted | {"fieldsetDisabled":true,"focus":{"kind":"none"}} | [{"type":"report-disabled","disabled":true},{"type":"report-display"}]',
		'fieldset-disabled-changed/off': 'idle/stacked/disabled | ignored | {} | []',
		'form-errors-changed': 'idle/stacked/disabled | accepted | {"formErrors":["Taken"]} | [{"type":"report-display"}]',
		'form-errors-changed/none': 'idle/stacked/disabled | ignored | {} | []',
		'form-trigger-changed': 'idle/stacked/disabled | accepted | {"formTrigger":{"kind":"mode","mode":"onBlur"}} | []',
		'form-trigger-changed/unset': 'idle/stacked/disabled | ignored | {} | []',
		'control-registered': 'idle/stacked/disabled | accepted | {"filled":true,"seen":"b"} | []',
		'control-registered/other':
			'idle/stacked | accepted | {"filled":true,"seen":"b","control":{"kind":"registered","source":"control-2","formsBy":"control-2","name":null,"handle":"input","disabled":true,"invalid":true},"earlier":[{"entry":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false},"seen":"","filled":false}],"commits":2} | [{"type":"report-name","name":null}]',
		'control-registered/governed': 'idle/stacked/disabled | ignored | {} | []',
		'control-registered/nested':
			'idle/stacked/disabled | accepted | {"filled":true,"seen":"b","control":{"kind":"registered","source":"control-1","formsBy":"control-2","name":"email","handle":"input","disabled":false,"invalid":false}} | [{"type":"offer-forms-claim","except":"control-1"}]',
		'control-unregistered':
			'idle | accepted | {"filled":true,"focus":{"kind":"none"},"seen":"kept","control":{"kind":"registered","source":"control-2","formsBy":"control-2","name":"backup","handle":"other-input","disabled":true,"invalid":true},"earlier":[],"commits":2} | [{"type":"offer-forms-claim","except":"control-1"},{"type":"report-name","name":"backup"}]',
		'control-unregistered/other': 'idle | accepted | {"earlier":[]} | []',
		'control-unregistered/unknown': 'idle/stacked/disabled | ignored | {} | []',
		'control-renamed':
			'idle/stacked/disabled | accepted | {"control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"mail","handle":"input","disabled":false,"invalid":false}} | [{"type":"report-name","name":"mail"}]',
		'control-renamed/other':
			'idle/stacked/disabled | accepted | {"earlier":[{"entry":{"kind":"registered","source":"control-2","formsBy":"control-2","name":"mail","handle":"other-input","disabled":true,"invalid":true},"seen":"kept","filled":true}]} | []',
		'control-renamed/other/same': 'idle/stacked/disabled | ignored | {} | []',
		'control-disabled-changed':
			'idle/stacked/disabled | accepted | {"focus":{"kind":"none"},"control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":true,"invalid":false}} | []',
		'control-disabled-changed/other': 'idle/stacked/disabled | ignored | {} | []',
		'control-invalid-changed':
			'idle/stacked/disabled | accepted | {"control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":true}} | []',
		'control-invalid-changed/other': 'idle/stacked/disabled | ignored | {} | []',
		'control-invalid-changed/other-cleared':
			'idle/stacked/disabled | accepted | {"earlier":[{"entry":{"kind":"registered","source":"control-2","formsBy":"control-2","name":"backup","handle":"other-input","disabled":true,"invalid":false},"seen":"kept","filled":true}]} | []',
		'control-focused': 'idle/stacked/disabled | ignored | {} | []',
		'control-focused/other':
			'idle/stacked/disabled | accepted | {"focus":{"kind":"focused","source":"control-2"}} | []',
		'control-focused/unknown':
			'idle/stacked/disabled | accepted | {"focus":{"kind":"focused","source":"control-3"}} | []',
		'control-focused/governed': 'idle/stacked/disabled | ignored | {} | []',
		'control-focus-released': 'idle/stacked/disabled | accepted | {"focus":{"kind":"none"}} | []',
		'control-focus-released/other': 'idle/stacked/disabled | ignored | {} | []',
		'control-focus-released/governed': 'idle/stacked/disabled | ignored | {} | []',
		'control-blurred': 'idle/stacked/disabled | accepted | {"touched":true,"focus":{"kind":"none"}} | []',
		'control-blurred/other': 'idle/stacked/disabled | accepted | {"touched":true} | []',
		'control-blurred/unknown': 'idle/stacked/disabled | ignored | {} | []',
		'control-blurred/governed': 'idle/stacked/disabled | ignored | {} | []',
		'render-passed': 'idle/stacked/disabled | ignored | {} | []',
		'render-passed/same': 'idle/stacked/disabled | ignored | {} | []',
		'control-value-observed':
			'idle/stacked/disabled | accepted | {"dirty":true,"filled":true,"required":"enforced","seen":"b","commits":2} | [{"type":"clear-form-error","name":"email"}]',
		'control-value-observed/same': 'idle/stacked/disabled | ignored | {} | []',
		'control-value-observed/other':
			'idle/stacked/disabled | accepted | {"earlier":[{"entry":{"kind":"registered","source":"control-2","formsBy":"control-2","name":"backup","handle":"other-input","disabled":true,"invalid":true},"seen":"b","filled":true}]} | []',
		'control-value-observed/other/same': 'idle/stacked/disabled | ignored | {} | []',
		'control-value-dismissed': 'idle/stacked/disabled | accepted | {"seen":"b"} | []',
		'control-value-dismissed/other':
			'idle/stacked/disabled | accepted | {"earlier":[{"entry":{"kind":"registered","source":"control-2","formsBy":"control-2","name":"backup","handle":"other-input","disabled":true,"invalid":true},"seen":"b","filled":true}]} | []',
		'control-value-dismissed/unknown': 'idle/stacked/disabled | ignored | {} | []',
		'control-value-changed':
			'idle/stacked/disabled | accepted | {"dirty":true,"filled":true,"required":"enforced","seen":"b","commits":2} | [{"type":"clear-form-error","name":"email"}]',
		'control-value-changed/emptied': 'idle/stacked/disabled | ignored | {} | []',
		'control-value-changed/other':
			'idle/stacked/disabled | accepted | {"earlier":[{"entry":{"kind":"registered","source":"control-2","formsBy":"control-2","name":"backup","handle":"other-input","disabled":true,"invalid":true},"seen":"b","filled":true}]} | []',
		'control-value-changed/other/emptied':
			'idle/stacked/disabled | accepted | {"earlier":[{"entry":{"kind":"registered","source":"control-2","formsBy":"control-2","name":"backup","handle":"other-input","disabled":true,"invalid":true},"seen":"","filled":false}]} | []',
		'control-value-changed/unknown': 'idle/stacked/disabled | ignored | {} | []',
		'control-committed':
			'idle/stacked/disabled | accepted | {"touched":true,"commits":2} | [{"type":"read-validity","id":2,"value":"b","phase":"commit","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'control-committed/deferred':
			'committing | accepted | {"kind":"committing","touched":true,"commits":2} | [{"type":"await-submit"}]',
		'control-committed/other': 'idle/stacked/disabled | ignored | {} | []',
		'control-committed/unknown': 'idle/stacked/disabled | ignored | {} | []',
		'forms-observed':
			'idle/forms/stacked | accepted | {"touched":true,"dirty":true,"source":{"kind":"forms","by":"control-1","status":"invalid","touched":true,"dirty":true,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[{"key":"required","message":""}],"control":{"name":"form-control"},"form":null},"commits":2} | [{"type":"bind-forms-events","source":"control-1","bound":{"control":{"name":"form-control"},"form":null}}]',
		'forms-observed/valid':
			'idle/forms/stacked | accepted | {"touched":true,"dirty":true,"source":{"kind":"forms","by":"control-1","status":"valid","touched":true,"dirty":true,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[],"control":{"name":"form-control"},"form":null},"commits":2} | [{"type":"bind-forms-events","source":"control-1","bound":{"control":{"name":"form-control"},"form":null}}]',
		'forms-observed/disabled':
			'idle/forms/stacked | accepted | {"focus":{"kind":"none"},"source":{"kind":"forms","by":"control-1","status":"disabled","touched":false,"dirty":false,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[],"control":{"name":"form-control"},"form":null},"commits":2} | [{"type":"bind-forms-events","source":"control-1","bound":{"control":{"name":"form-control"},"form":null}},{"type":"report-disabled","disabled":true},{"type":"report-display"}]',
		'forms-observed/other': 'idle/stacked/disabled | ignored | {} | []',
		'forms-observed/pristine':
			'idle/forms/stacked | accepted | {"source":{"kind":"forms","by":"control-1","status":"invalid","touched":false,"dirty":false,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[{"key":"required","message":""}],"control":{"name":"form-control"},"form":null},"commits":2} | [{"type":"bind-forms-events","source":"control-1","bound":{"control":{"name":"form-control"},"form":null}}]',
		'forms-observed/swapped':
			'idle/forms/stacked | accepted | {"source":{"kind":"forms","by":"control-1","status":"invalid","touched":false,"dirty":false,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[{"key":"required","message":""}],"control":{"name":"swapped-control"},"form":null},"commits":2} | [{"type":"bind-forms-events","source":"control-1","bound":{"control":{"name":"swapped-control"},"form":null}}]',
		'forms-observed/form-swapped':
			'idle/forms/stacked | accepted | {"source":{"kind":"forms","by":"control-1","status":"invalid","touched":false,"dirty":false,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[{"key":"required","message":""}],"control":{"name":"form-control"},"form":{"name":"swapped-form"}},"commits":2} | [{"type":"bind-forms-events","source":"control-1","bound":{"control":{"name":"form-control"},"form":{"name":"swapped-form"}}}]',
		'forms-released': 'idle/stacked/disabled | ignored | {} | []',
		'forms-released/other': 'idle/stacked/disabled | ignored | {} | []',
		'form-submitted':
			'idle/stacked/disabled | accepted | {"reveal":{"kind":"revealed","by":"submit"},"required":"enforced","commits":2} | [{"type":"read-validity","id":2,"value":"b","phase":"commit","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'form-submit-observed': 'idle/stacked/disabled | ignored | {} | []',
		'form-submit-observed/other': 'idle/stacked/disabled | ignored | {} | []',
		'form-reset': 'idle/stacked/disabled | accepted | {"value":"","commits":2} | []',
		'forms-reset': 'idle/stacked/disabled | ignored | {} | []',
		'forms-reset/other': 'idle/stacked/disabled | ignored | {} | []',
		'validation-requested':
			'idle/stacked/disabled | accepted | {"required":"enforced","commits":2} | [{"type":"read-validity","id":2,"value":"b","phase":"commit","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'validate-called':
			'idle/stacked/disabled | accepted | {"required":"enforced","commits":2} | [{"type":"read-validity","id":2,"value":"b","phase":"commit","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'custom-validity-inspected':
			'idle/stacked/disabled | accepted | {} | [{"type":"set-custom-validity","message":"external","target":"","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}},{"type":"read-validity","id":1,"value":"b","phase":"commit","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'custom-validity-inspected/replaced': 'idle/stacked/disabled | ignored | {} | []',
		'custom-validity-inspected/stale':
			'idle/stacked/disabled | accepted | {} | [{"type":"set-custom-validity","message":"external","target":"","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'wait-elapsed': 'idle/stacked/disabled | ignored | {} | []',
		'submit-wait-ended': 'idle/stacked/disabled | ignored | {} | []',
		'validity-read':
			'validating | accepted | {"kind":"validating","id":1,"candidate":"b","deferred":false,"shown":"pending"} | [{"type":"run-validator","id":1,"value":"b","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'validity-read/missing':
			'idle/stacked/disabled | accepted | {"validity":{"kind":"valid"},"value":""} | [{"type":"report-display"}]',
		'validity-read/mismatched':
			'idle/stacked/disabled | accepted | {"validity":{"kind":"invalid","flags":{"badInput":false,"customError":false,"patternMismatch":false,"rangeOverflow":false,"rangeUnderflow":false,"stepMismatch":false,"tooLong":false,"tooShort":false,"typeMismatch":true,"valueMissing":false},"errors":[{"key":"typeMismatch","message":"Enter an email"}]},"value":"b"} | [{"type":"report-display"}]',
		'validity-read/revalidate':
			'idle/stacked/disabled | accepted | {} | [{"type":"read-validity","id":1,"value":"b","phase":"resolved","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'validity-read/revalidate/missing':
			'idle/stacked/disabled | accepted | {} | [{"type":"read-validity","id":1,"value":"","phase":"commit","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'validity-read/revalidate/mismatched': 'idle/stacked/disabled | ignored | {} | []',
		'validity-read/resolved':
			'idle/stacked/disabled | accepted | {"validity":{"kind":"valid"},"value":"b"} | [{"type":"report-display"}]',
		'validity-read/stale': 'idle/stacked/disabled | ignored | {} | []',
		'validator-deferred': 'idle/stacked/disabled | ignored | {} | []',
		'validator-deferred/stale': 'idle/stacked/disabled | ignored | {} | []',
		'validator-returned': 'idle/stacked/disabled | ignored | {} | []',
		'validator-returned/errors': 'idle/stacked/disabled | ignored | {} | []',
		'validator-returned/stale': 'idle/stacked/disabled | ignored | {} | []',
		'validator-failed': 'idle/stacked/disabled | ignored | {} | []',
		'validator-failed/stale': 'idle/stacked/disabled | ignored | {} | []',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | []',
	},
	'idle/forms': {
		'name-input-changed': 'idle/forms | accepted | {"name":"user"} | [{"type":"report-name","name":"user"}]',
		'disabled-input-changed':
			'idle/forms | accepted | {"disabledByInput":true} | [{"type":"report-disabled","disabled":true},{"type":"report-display"}]',
		'invalid-input-changed': 'idle/forms | accepted | {"invalidInput":true} | []',
		'touched-input-changed': 'idle/forms | accepted | {"touchedInput":true} | [{"type":"report-display"}]',
		'dirty-input-changed': 'idle/forms | accepted | {"dirtyInput":true,"required":"enforced"} | []',
		'validation-mode-input-changed': 'idle/forms | accepted | {"modeInput":"onChange"} | []',
		'validation-mode-input-changed/onBlur': 'idle/forms | ignored | {} | []',
		'validation-mode-input-changed/unset': 'idle/forms | accepted | {"modeInput":null} | []',
		'show-errors-input-changed': 'idle/forms | accepted | {"showsInput":"rule:onlyFocused"} | []',
		'show-errors-input-changed/unset': 'idle/forms | ignored | {} | []',
		'debounce-input-changed': 'idle/forms | accepted | {"debounceInput":300} | []',
		'debounce-input-changed/unset': 'idle/forms | ignored | {} | []',
		'fieldset-disabled-changed':
			'idle/forms | accepted | {"fieldsetDisabled":true} | [{"type":"report-disabled","disabled":true},{"type":"report-display"}]',
		'fieldset-disabled-changed/off': 'idle/forms | ignored | {} | []',
		'form-errors-changed': 'idle/forms | accepted | {"formErrors":["Taken"]} | [{"type":"report-display"}]',
		'form-errors-changed/none': 'idle/forms | ignored | {} | []',
		'form-trigger-changed': 'idle/forms | accepted | {"formTrigger":{"kind":"mode","mode":"onBlur"}} | []',
		'form-trigger-changed/unset': 'idle/forms | ignored | {} | []',
		'control-registered': 'idle/forms | accepted | {"filled":true,"seen":"b"} | []',
		'control-registered/other':
			'idle/stacked | accepted | {"filled":true,"source":{"kind":"native"},"seen":"b","control":{"kind":"registered","source":"control-2","formsBy":"control-2","name":null,"handle":"input","disabled":true,"invalid":true},"earlier":[{"entry":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false},"seen":"","filled":false}],"commits":2} | [{"type":"bind-forms-events","source":"control-1","bound":null},{"type":"offer-forms-claim","except":"control-1"},{"type":"report-name","name":null}]',
		'control-registered/governed': 'idle/forms | ignored | {} | []',
		'control-registered/nested':
			'idle/onBlur | accepted | {"filled":true,"source":{"kind":"native"},"seen":"b","control":{"kind":"registered","source":"control-1","formsBy":"control-2","name":"email","handle":"input","disabled":false,"invalid":false}} | [{"type":"bind-forms-events","source":"control-1","bound":null},{"type":"offer-forms-claim","except":"control-1"}]',
		'control-unregistered':
			'idle/onBlur | accepted | {"source":{"kind":"native"},"control":{"kind":"none"},"commits":2} | [{"type":"bind-forms-events","source":"control-1","bound":null},{"type":"offer-forms-claim","except":"control-1"},{"type":"report-name","name":null}]',
		'control-unregistered/other': 'idle/forms | ignored | {} | []',
		'control-unregistered/unknown': 'idle/forms | ignored | {} | []',
		'control-renamed':
			'idle/forms | accepted | {"control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"mail","handle":"input","disabled":false,"invalid":false}} | [{"type":"report-name","name":"mail"}]',
		'control-renamed/other': 'idle/forms | ignored | {} | []',
		'control-renamed/other/same': 'idle/forms | ignored | {} | []',
		'control-disabled-changed':
			'idle/forms | accepted | {"control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":true,"invalid":false}} | []',
		'control-disabled-changed/other': 'idle/forms | ignored | {} | []',
		'control-invalid-changed':
			'idle/forms | accepted | {"control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":true}} | []',
		'control-invalid-changed/other': 'idle/forms | accepted | {"forced":["control-2"]} | []',
		'control-invalid-changed/other-cleared': 'idle/forms | ignored | {} | []',
		'control-focused': 'idle/forms | accepted | {"focus":{"kind":"focused","source":"control-1"}} | []',
		'control-focused/other': 'idle/forms | accepted | {"focus":{"kind":"focused","source":"control-2"}} | []',
		'control-focused/unknown': 'idle/forms | accepted | {"focus":{"kind":"focused","source":"control-3"}} | []',
		'control-focused/governed': 'idle/forms | ignored | {} | []',
		'control-focus-released': 'idle/forms | ignored | {} | []',
		'control-focus-released/other': 'idle/forms | ignored | {} | []',
		'control-focus-released/governed': 'idle/forms | ignored | {} | []',
		'control-blurred': 'idle/forms | ignored | {} | []',
		'control-blurred/other': 'idle/forms | ignored | {} | []',
		'control-blurred/unknown': 'idle/forms | ignored | {} | []',
		'control-blurred/governed': 'idle/forms | ignored | {} | []',
		'render-passed': 'idle/forms | ignored | {} | []',
		'render-passed/same': 'idle/forms | ignored | {} | []',
		'control-value-observed': 'idle/forms | accepted | {"filled":true,"seen":"b"} | []',
		'control-value-observed/same': 'idle/forms | ignored | {} | []',
		'control-value-observed/other': 'idle/forms | ignored | {} | []',
		'control-value-observed/other/same': 'idle/forms | ignored | {} | []',
		'control-value-dismissed': 'idle/forms | accepted | {"seen":"b"} | []',
		'control-value-dismissed/other': 'idle/forms | ignored | {} | []',
		'control-value-dismissed/unknown': 'idle/forms | ignored | {} | []',
		'control-value-changed': 'idle/forms | accepted | {"filled":true,"seen":"b"} | []',
		'control-value-changed/emptied': 'idle/forms | ignored | {} | []',
		'control-value-changed/other': 'idle/forms | ignored | {} | []',
		'control-value-changed/other/emptied': 'idle/forms | ignored | {} | []',
		'control-value-changed/unknown': 'idle/forms | ignored | {} | []',
		'control-committed': 'idle/forms | ignored | {} | []',
		'control-committed/deferred': 'idle/forms | ignored | {} | []',
		'control-committed/other': 'idle/forms | ignored | {} | []',
		'control-committed/unknown': 'idle/forms | ignored | {} | []',
		'forms-observed':
			'idle/forms/touched | accepted | {"touched":true,"dirty":true,"source":{"kind":"forms","by":"control-1","status":"invalid","touched":true,"dirty":true,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[{"key":"required","message":""}],"control":{"name":"form-control"},"form":null}} | [{"type":"report-display"}]',
		'forms-observed/valid':
			'idle/forms/touched | accepted | {"touched":true,"dirty":true,"source":{"kind":"forms","by":"control-1","status":"valid","touched":true,"dirty":true,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[],"control":{"name":"form-control"},"form":null}} | [{"type":"report-display"}]',
		'forms-observed/disabled':
			'idle/forms | accepted | {"source":{"kind":"forms","by":"control-1","status":"disabled","touched":false,"dirty":false,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[],"control":{"name":"form-control"},"form":null}} | [{"type":"report-disabled","disabled":true},{"type":"report-display"}]',
		'forms-observed/other': 'idle/forms | ignored | {} | []',
		'forms-observed/pristine': 'idle/forms | ignored | {} | []',
		'forms-observed/swapped':
			'idle/forms | accepted | {"source":{"kind":"forms","by":"control-1","status":"invalid","touched":false,"dirty":false,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[{"key":"required","message":""}],"control":{"name":"swapped-control"},"form":null}} | [{"type":"bind-forms-events","source":"control-1","bound":{"control":{"name":"swapped-control"},"form":null}}]',
		'forms-observed/form-swapped':
			'idle/forms | accepted | {"source":{"kind":"forms","by":"control-1","status":"invalid","touched":false,"dirty":false,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[{"key":"required","message":""}],"control":{"name":"form-control"},"form":{"name":"swapped-form"}}} | [{"type":"bind-forms-events","source":"control-1","bound":{"control":{"name":"form-control"},"form":{"name":"swapped-form"}}}]',
		'forms-released':
			'idle/onBlur | accepted | {"source":{"kind":"native"}} | [{"type":"bind-forms-events","source":"control-1","bound":null},{"type":"offer-forms-claim","except":"control-1"}]',
		'forms-released/other': 'idle/forms | ignored | {} | []',
		'form-submitted':
			'idle/forms/revealed | accepted | {"reveal":{"kind":"revealed","by":"submit"}} | [{"type":"report-display"}]',
		'form-submit-observed': 'idle/forms | ignored | {} | []',
		'form-submit-observed/other': 'idle/forms | ignored | {} | []',
		'form-reset': 'idle/forms | accepted | {"value":"","commits":2} | []',
		'forms-reset': 'idle/forms | ignored | {} | []',
		'forms-reset/other': 'idle/forms | ignored | {} | []',
		'validation-requested':
			'idle/forms/revealed | accepted | {"reveal":{"kind":"revealed","by":"request"}} | [{"type":"report-display"}]',
		'validate-called':
			'idle/forms/revealed | accepted | {"reveal":{"kind":"revealed","by":"request"}} | [{"type":"report-display"}]',
		'custom-validity-inspected':
			'idle/forms | accepted | {} | [{"type":"set-custom-validity","message":"external","target":"","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}},{"type":"read-validity","id":1,"value":"b","phase":"commit","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'custom-validity-inspected/replaced': 'idle/forms | ignored | {} | []',
		'custom-validity-inspected/stale':
			'idle/forms | accepted | {} | [{"type":"set-custom-validity","message":"external","target":"","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'wait-elapsed': 'idle/forms | ignored | {} | []',
		'submit-wait-ended': 'idle/forms | ignored | {} | []',
		'validity-read':
			'validating | accepted | {"kind":"validating","id":1,"candidate":"b","deferred":false,"shown":"pending"} | [{"type":"run-validator","id":1,"value":"b","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'validity-read/missing': 'idle/forms | accepted | {"validity":{"kind":"valid"},"value":""} | []',
		'validity-read/mismatched':
			'idle/forms | accepted | {"validity":{"kind":"invalid","flags":{"badInput":false,"customError":false,"patternMismatch":false,"rangeOverflow":false,"rangeUnderflow":false,"stepMismatch":false,"tooLong":false,"tooShort":false,"typeMismatch":true,"valueMissing":false},"errors":[{"key":"typeMismatch","message":"Enter an email"}]},"value":"b"} | []',
		'validity-read/revalidate':
			'idle/forms | accepted | {} | [{"type":"read-validity","id":1,"value":"b","phase":"resolved","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'validity-read/revalidate/missing':
			'idle/forms | accepted | {} | [{"type":"read-validity","id":1,"value":"","phase":"commit","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'validity-read/revalidate/mismatched': 'idle/forms | ignored | {} | []',
		'validity-read/resolved': 'idle/forms | accepted | {"validity":{"kind":"valid"},"value":"b"} | []',
		'validity-read/stale': 'idle/forms | ignored | {} | []',
		'validator-deferred': 'idle/forms | ignored | {} | []',
		'validator-deferred/stale': 'idle/forms | ignored | {} | []',
		'validator-returned': 'idle/forms | ignored | {} | []',
		'validator-returned/errors': 'idle/forms | ignored | {} | []',
		'validator-returned/stale': 'idle/forms | ignored | {} | []',
		'validator-failed': 'idle/forms | ignored | {} | []',
		'validator-failed/stale': 'idle/forms | ignored | {} | []',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | []',
	},
	'idle/forms/other': {
		'name-input-changed': 'idle/forms/other | accepted | {"name":"user"} | [{"type":"report-name","name":"user"}]',
		'disabled-input-changed':
			'idle/forms/other | accepted | {"disabledByInput":true} | [{"type":"report-disabled","disabled":true},{"type":"report-display"}]',
		'invalid-input-changed': 'idle/forms/other | accepted | {"invalidInput":true} | []',
		'touched-input-changed': 'idle/forms/other | accepted | {"touchedInput":true} | []',
		'dirty-input-changed': 'idle/forms/other | accepted | {"dirtyInput":true,"required":"enforced"} | []',
		'validation-mode-input-changed': 'idle/forms/other | accepted | {"modeInput":"onChange"} | []',
		'validation-mode-input-changed/onBlur': 'idle/forms/other | ignored | {} | []',
		'validation-mode-input-changed/unset':
			'idle/forms/other | accepted | {"modeInput":null} | [{"type":"report-display"}]',
		'show-errors-input-changed':
			'idle/forms/other | accepted | {"showsInput":"rule:onlyFocused"} | [{"type":"report-display"}]',
		'show-errors-input-changed/unset': 'idle/forms/other | ignored | {} | []',
		'debounce-input-changed': 'idle/forms/other | accepted | {"debounceInput":300} | []',
		'debounce-input-changed/unset': 'idle/forms/other | ignored | {} | []',
		'fieldset-disabled-changed':
			'idle/forms/other | accepted | {"fieldsetDisabled":true} | [{"type":"report-disabled","disabled":true},{"type":"report-display"}]',
		'fieldset-disabled-changed/off': 'idle/forms/other | ignored | {} | []',
		'form-errors-changed': 'idle/forms/other | accepted | {"formErrors":["Taken"]} | [{"type":"report-display"}]',
		'form-errors-changed/none': 'idle/forms/other | ignored | {} | []',
		'form-trigger-changed': 'idle/forms/other | accepted | {"formTrigger":{"kind":"mode","mode":"onBlur"}} | []',
		'form-trigger-changed/unset': 'idle/forms/other | ignored | {} | []',
		'control-registered':
			'idle/onBlur | accepted | {"touched":false,"dirty":false,"source":{"kind":"native"},"seen":"b","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}} | [{"type":"bind-forms-events","source":"control-2","bound":null},{"type":"offer-forms-claim","except":"control-2"},{"type":"report-name","name":"email"},{"type":"report-display"}]',
		'control-registered/other':
			'idle/forms/nested | accepted | {"seen":"b","control":{"kind":"registered","source":"control-2","formsBy":"control-2","name":null,"handle":"input","disabled":true,"invalid":true}} | []',
		'control-registered/governed': 'idle/forms/other | ignored | {} | []',
		'control-registered/nested':
			'idle/forms/nested | accepted | {"seen":"b","control":{"kind":"registered","source":"control-1","formsBy":"control-2","name":"email","handle":"input","disabled":false,"invalid":false}} | [{"type":"report-name","name":"email"}]',
		'control-unregistered': 'idle/forms/other | ignored | {} | []',
		'control-unregistered/other': 'idle/forms/other | ignored | {} | []',
		'control-unregistered/unknown': 'idle/forms/other | ignored | {} | []',
		'control-renamed': 'idle/forms/other | ignored | {} | []',
		'control-renamed/other': 'idle/forms/other | ignored | {} | []',
		'control-renamed/other/same': 'idle/forms/other | ignored | {} | []',
		'control-disabled-changed': 'idle/forms/other | ignored | {} | []',
		'control-disabled-changed/other': 'idle/forms/other | ignored | {} | []',
		'control-invalid-changed': 'idle/forms/other | accepted | {"forced":["control-1"]} | []',
		'control-invalid-changed/other': 'idle/forms/other | accepted | {"forced":["control-2"]} | []',
		'control-invalid-changed/other-cleared': 'idle/forms/other | ignored | {} | []',
		'control-focused': 'idle/forms/other | accepted | {"focus":{"kind":"focused","source":"control-1"}} | []',
		'control-focused/other': 'idle/forms/other | accepted | {"focus":{"kind":"focused","source":"control-2"}} | []',
		'control-focused/unknown': 'idle/forms/other | accepted | {"focus":{"kind":"focused","source":"control-3"}} | []',
		'control-focused/governed': 'idle/forms/other | ignored | {} | []',
		'control-focus-released': 'idle/forms/other | ignored | {} | []',
		'control-focus-released/other': 'idle/forms/other | ignored | {} | []',
		'control-focus-released/governed': 'idle/forms/other | ignored | {} | []',
		'control-blurred': 'idle/forms/other | ignored | {} | []',
		'control-blurred/other': 'idle/forms/other | ignored | {} | []',
		'control-blurred/unknown': 'idle/forms/other | ignored | {} | []',
		'control-blurred/governed': 'idle/forms/other | ignored | {} | []',
		'render-passed': 'idle/forms/other | ignored | {} | []',
		'render-passed/same': 'idle/forms/other | ignored | {} | []',
		'control-value-observed': 'idle/forms/other | ignored | {} | []',
		'control-value-observed/same': 'idle/forms/other | ignored | {} | []',
		'control-value-observed/other': 'idle/forms/other | ignored | {} | []',
		'control-value-observed/other/same': 'idle/forms/other | ignored | {} | []',
		'control-value-dismissed': 'idle/forms/other | ignored | {} | []',
		'control-value-dismissed/other': 'idle/forms/other | ignored | {} | []',
		'control-value-dismissed/unknown': 'idle/forms/other | ignored | {} | []',
		'control-value-changed': 'idle/forms/other | ignored | {} | []',
		'control-value-changed/emptied': 'idle/forms/other | ignored | {} | []',
		'control-value-changed/other': 'idle/forms/other | ignored | {} | []',
		'control-value-changed/other/emptied': 'idle/forms/other | ignored | {} | []',
		'control-value-changed/unknown': 'idle/forms/other | ignored | {} | []',
		'control-committed': 'idle/forms/other | ignored | {} | []',
		'control-committed/deferred': 'idle/forms/other | ignored | {} | []',
		'control-committed/other': 'idle/forms/other | ignored | {} | []',
		'control-committed/unknown': 'idle/forms/other | ignored | {} | []',
		'forms-observed': 'idle/forms/other | ignored | {} | []',
		'forms-observed/valid': 'idle/forms/other | ignored | {} | []',
		'forms-observed/disabled': 'idle/forms/other | ignored | {} | []',
		'forms-observed/other':
			'idle/forms/other | accepted | {"filled":false,"source":{"kind":"forms","by":"control-2","status":"valid","touched":true,"dirty":true,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[],"control":{"name":"form-control"},"form":null}} | [{"type":"report-display"}]',
		'forms-observed/pristine': 'idle/forms/other | ignored | {} | []',
		'forms-observed/swapped': 'idle/forms/other | ignored | {} | []',
		'forms-observed/form-swapped': 'idle/forms/other | ignored | {} | []',
		'forms-released': 'idle/forms/other | ignored | {} | []',
		'forms-released/other':
			'idle/onBlur | accepted | {"touched":false,"dirty":false,"filled":false,"source":{"kind":"native"}} | [{"type":"bind-forms-events","source":"control-2","bound":null},{"type":"offer-forms-claim","except":"control-2"},{"type":"report-display"}]',
		'form-submitted': 'idle/forms/other | accepted | {"reveal":{"kind":"revealed","by":"submit"}} | []',
		'form-submit-observed': 'idle/forms/other | ignored | {} | []',
		'form-submit-observed/other': 'idle/forms/other | ignored | {} | []',
		'form-reset':
			'idle/forms/other | accepted | {"touched":false,"dirty":false,"filled":false,"value":"","commits":2} | [{"type":"report-display"}]',
		'forms-reset': 'idle/forms/other | ignored | {} | []',
		'forms-reset/other': 'idle/forms/other | ignored | {} | []',
		'validation-requested': 'idle/forms/other | accepted | {"reveal":{"kind":"revealed","by":"request"}} | []',
		'validate-called': 'idle/forms/other | accepted | {"reveal":{"kind":"revealed","by":"request"}} | []',
		'custom-validity-inspected':
			'idle/forms/other | accepted | {} | [{"type":"set-custom-validity","message":"external","target":"","control":{"kind":"none"}},{"type":"read-validity","id":1,"value":"b","phase":"commit","control":{"kind":"none"}}]',
		'custom-validity-inspected/replaced': 'idle/forms/other | ignored | {} | []',
		'custom-validity-inspected/stale':
			'idle/forms/other | accepted | {} | [{"type":"set-custom-validity","message":"external","target":"","control":{"kind":"none"}}]',
		'wait-elapsed': 'idle/forms/other | ignored | {} | []',
		'submit-wait-ended': 'idle/forms/other | ignored | {} | []',
		'validity-read':
			'validating | accepted | {"kind":"validating","id":1,"candidate":"b","deferred":false,"shown":"pending"} | [{"type":"run-validator","id":1,"value":"b","control":{"kind":"none"}}]',
		'validity-read/missing': 'idle/forms/other | accepted | {"validity":{"kind":"valid"},"value":""} | []',
		'validity-read/mismatched':
			'idle/forms/other | accepted | {"validity":{"kind":"invalid","flags":{"badInput":false,"customError":false,"patternMismatch":false,"rangeOverflow":false,"rangeUnderflow":false,"stepMismatch":false,"tooLong":false,"tooShort":false,"typeMismatch":true,"valueMissing":false},"errors":[{"key":"typeMismatch","message":"Enter an email"}]},"value":"b"} | []',
		'validity-read/revalidate':
			'idle/forms/other | accepted | {} | [{"type":"read-validity","id":1,"value":"b","phase":"resolved","control":{"kind":"none"}}]',
		'validity-read/revalidate/missing':
			'idle/forms/other | accepted | {} | [{"type":"read-validity","id":1,"value":"","phase":"commit","control":{"kind":"none"}}]',
		'validity-read/revalidate/mismatched': 'idle/forms/other | ignored | {} | []',
		'validity-read/resolved': 'idle/forms/other | accepted | {"validity":{"kind":"valid"},"value":"b"} | []',
		'validity-read/stale': 'idle/forms/other | ignored | {} | []',
		'validator-deferred': 'idle/forms/other | ignored | {} | []',
		'validator-deferred/stale': 'idle/forms/other | ignored | {} | []',
		'validator-returned': 'idle/forms/other | ignored | {} | []',
		'validator-returned/errors': 'idle/forms/other | ignored | {} | []',
		'validator-returned/stale': 'idle/forms/other | ignored | {} | []',
		'validator-failed': 'idle/forms/other | ignored | {} | []',
		'validator-failed/stale': 'idle/forms/other | ignored | {} | []',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | []',
	},
	'idle/forms/nested': {
		'name-input-changed': 'idle/forms/nested | accepted | {"name":"user"} | [{"type":"report-name","name":"user"}]',
		'disabled-input-changed':
			'idle/forms/nested | accepted | {"disabledByInput":true} | [{"type":"report-disabled","disabled":true},{"type":"report-display"}]',
		'invalid-input-changed': 'idle/forms/nested | accepted | {"invalidInput":true} | []',
		'touched-input-changed': 'idle/forms/nested | accepted | {"touchedInput":true} | []',
		'dirty-input-changed': 'idle/forms/nested | accepted | {"dirtyInput":true,"required":"enforced"} | []',
		'validation-mode-input-changed': 'idle/forms/nested | accepted | {"modeInput":"onChange"} | []',
		'validation-mode-input-changed/onBlur': 'idle/forms/nested | ignored | {} | []',
		'validation-mode-input-changed/unset': 'idle/forms/nested | accepted | {"modeInput":null} | []',
		'show-errors-input-changed':
			'idle/forms/nested | accepted | {"showsInput":"rule:onlyFocused"} | [{"type":"report-display"}]',
		'show-errors-input-changed/unset': 'idle/forms/nested | ignored | {} | []',
		'debounce-input-changed': 'idle/forms/nested | accepted | {"debounceInput":300} | []',
		'debounce-input-changed/unset': 'idle/forms/nested | ignored | {} | []',
		'fieldset-disabled-changed':
			'idle/forms/nested | accepted | {"fieldsetDisabled":true} | [{"type":"report-disabled","disabled":true},{"type":"report-display"}]',
		'fieldset-disabled-changed/off': 'idle/forms/nested | ignored | {} | []',
		'form-errors-changed': 'idle/forms/nested | accepted | {"formErrors":["Taken"]} | [{"type":"report-display"}]',
		'form-errors-changed/none': 'idle/forms/nested | ignored | {} | []',
		'form-trigger-changed': 'idle/forms/nested | accepted | {"formTrigger":{"kind":"mode","mode":"onBlur"}} | []',
		'form-trigger-changed/unset': 'idle/forms/nested | ignored | {} | []',
		'control-registered':
			'idle/onBlur | accepted | {"filled":true,"reveal":{"kind":"hidden"},"source":{"kind":"native"},"seen":"b","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}} | [{"type":"bind-forms-events","source":"control-2","bound":null},{"type":"offer-forms-claim","except":"control-2"},{"type":"report-display"}]',
		'control-registered/other':
			'idle/forms/stacked/nested | accepted | {"filled":true,"seen":"b","control":{"kind":"registered","source":"control-2","formsBy":"control-2","name":null,"handle":"input","disabled":true,"invalid":true},"earlier":[{"entry":{"kind":"registered","source":"control-1","formsBy":"control-2","name":"email","handle":"input","disabled":false,"invalid":false},"seen":"","filled":false}],"commits":2} | [{"type":"report-name","name":null}]',
		'control-registered/governed': 'idle/forms/nested | ignored | {} | []',
		'control-registered/nested': 'idle/forms/nested | accepted | {"filled":true,"seen":"b"} | []',
		'control-unregistered':
			'idle/forms/other | accepted | {"control":{"kind":"none"}} | [{"type":"report-name","name":null}]',
		'control-unregistered/other': 'idle/forms/nested | ignored | {} | []',
		'control-unregistered/unknown': 'idle/forms/nested | ignored | {} | []',
		'control-renamed':
			'idle/forms/nested | accepted | {"control":{"kind":"registered","source":"control-1","formsBy":"control-2","name":"mail","handle":"input","disabled":false,"invalid":false}} | [{"type":"report-name","name":"mail"}]',
		'control-renamed/other': 'idle/forms/nested | ignored | {} | []',
		'control-renamed/other/same': 'idle/forms/nested | ignored | {} | []',
		'control-disabled-changed':
			'idle/forms/nested | accepted | {"control":{"kind":"registered","source":"control-1","formsBy":"control-2","name":"email","handle":"input","disabled":true,"invalid":false}} | []',
		'control-disabled-changed/other': 'idle/forms/nested | ignored | {} | []',
		'control-invalid-changed':
			'idle/forms/nested | accepted | {"control":{"kind":"registered","source":"control-1","formsBy":"control-2","name":"email","handle":"input","disabled":false,"invalid":true}} | []',
		'control-invalid-changed/other': 'idle/forms/nested | accepted | {"forced":["control-2"]} | []',
		'control-invalid-changed/other-cleared': 'idle/forms/nested | ignored | {} | []',
		'control-focused': 'idle/forms/nested | accepted | {"focus":{"kind":"focused","source":"control-1"}} | []',
		'control-focused/other': 'idle/forms/nested | accepted | {"focus":{"kind":"focused","source":"control-2"}} | []',
		'control-focused/unknown': 'idle/forms/nested | accepted | {"focus":{"kind":"focused","source":"control-3"}} | []',
		'control-focused/governed': 'idle/forms/nested | ignored | {} | []',
		'control-focus-released': 'idle/forms/nested | ignored | {} | []',
		'control-focus-released/other': 'idle/forms/nested | ignored | {} | []',
		'control-focus-released/governed': 'idle/forms/nested | ignored | {} | []',
		'control-blurred': 'idle/forms/nested | ignored | {} | []',
		'control-blurred/other': 'idle/forms/nested | ignored | {} | []',
		'control-blurred/unknown': 'idle/forms/nested | ignored | {} | []',
		'control-blurred/governed': 'idle/forms/nested | ignored | {} | []',
		'render-passed': 'idle/forms/nested | ignored | {} | []',
		'render-passed/same': 'idle/forms/nested | ignored | {} | []',
		'control-value-observed': 'idle/forms/nested | accepted | {"filled":true,"seen":"b"} | []',
		'control-value-observed/same': 'idle/forms/nested | ignored | {} | []',
		'control-value-observed/other': 'idle/forms/nested | ignored | {} | []',
		'control-value-observed/other/same': 'idle/forms/nested | ignored | {} | []',
		'control-value-dismissed': 'idle/forms/nested | accepted | {"seen":"b"} | []',
		'control-value-dismissed/other': 'idle/forms/nested | ignored | {} | []',
		'control-value-dismissed/unknown': 'idle/forms/nested | ignored | {} | []',
		'control-value-changed': 'idle/forms/nested | accepted | {"filled":true,"seen":"b"} | []',
		'control-value-changed/emptied': 'idle/forms/nested | ignored | {} | []',
		'control-value-changed/other': 'idle/forms/nested | ignored | {} | []',
		'control-value-changed/other/emptied': 'idle/forms/nested | ignored | {} | []',
		'control-value-changed/unknown': 'idle/forms/nested | ignored | {} | []',
		'control-committed': 'idle/forms/nested | ignored | {} | []',
		'control-committed/deferred': 'idle/forms/nested | ignored | {} | []',
		'control-committed/other': 'idle/forms/nested | ignored | {} | []',
		'control-committed/unknown': 'idle/forms/nested | ignored | {} | []',
		'forms-observed': 'idle/forms/nested | ignored | {} | []',
		'forms-observed/valid': 'idle/forms/nested | ignored | {} | []',
		'forms-observed/disabled': 'idle/forms/nested | ignored | {} | []',
		'forms-observed/other':
			'idle/forms/nested | accepted | {"touched":true,"dirty":true,"source":{"kind":"forms","by":"control-2","status":"valid","touched":true,"dirty":true,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[],"control":{"name":"form-control"},"form":null}} | [{"type":"report-display"}]',
		'forms-observed/pristine': 'idle/forms/nested | ignored | {} | []',
		'forms-observed/swapped': 'idle/forms/nested | ignored | {} | []',
		'forms-observed/form-swapped': 'idle/forms/nested | ignored | {} | []',
		'forms-released': 'idle/forms/nested | ignored | {} | []',
		'forms-released/other':
			'idle/onBlur | accepted | {"reveal":{"kind":"hidden"},"source":{"kind":"native"}} | [{"type":"bind-forms-events","source":"control-2","bound":null},{"type":"offer-forms-claim","except":"control-2"},{"type":"report-display"}]',
		'form-submitted': 'idle/forms/nested | ignored | {} | []',
		'form-submit-observed': 'idle/forms/nested | ignored | {} | []',
		'form-submit-observed/other': 'idle/forms/nested | ignored | {} | []',
		'form-reset':
			'idle/forms/nested | accepted | {"reveal":{"kind":"hidden"},"value":"","commits":2} | [{"type":"report-display"}]',
		'forms-reset': 'idle/forms/nested | ignored | {} | []',
		'forms-reset/other': 'idle/forms/nested | accepted | {"reveal":{"kind":"hidden"}} | [{"type":"report-display"}]',
		'validation-requested': 'idle/forms/nested | accepted | {"reveal":{"kind":"revealed","by":"request"}} | []',
		'validate-called': 'idle/forms/nested | accepted | {"reveal":{"kind":"revealed","by":"request"}} | []',
		'custom-validity-inspected':
			'idle/forms/nested | accepted | {} | [{"type":"set-custom-validity","message":"external","target":"","control":{"kind":"registered","source":"control-1","formsBy":"control-2","name":"email","handle":"input","disabled":false,"invalid":false}},{"type":"read-validity","id":1,"value":"b","phase":"commit","control":{"kind":"registered","source":"control-1","formsBy":"control-2","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'custom-validity-inspected/replaced': 'idle/forms/nested | ignored | {} | []',
		'custom-validity-inspected/stale':
			'idle/forms/nested | accepted | {} | [{"type":"set-custom-validity","message":"external","target":"","control":{"kind":"registered","source":"control-1","formsBy":"control-2","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'wait-elapsed': 'idle/forms/nested | ignored | {} | []',
		'submit-wait-ended': 'idle/forms/nested | ignored | {} | []',
		'validity-read':
			'validating | accepted | {"kind":"validating","id":1,"candidate":"b","deferred":false,"shown":"pending"} | [{"type":"run-validator","id":1,"value":"b","control":{"kind":"registered","source":"control-1","formsBy":"control-2","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'validity-read/missing': 'idle/forms/nested | accepted | {"validity":{"kind":"valid"},"value":""} | []',
		'validity-read/mismatched':
			'idle/forms/nested | accepted | {"validity":{"kind":"invalid","flags":{"badInput":false,"customError":false,"patternMismatch":false,"rangeOverflow":false,"rangeUnderflow":false,"stepMismatch":false,"tooLong":false,"tooShort":false,"typeMismatch":true,"valueMissing":false},"errors":[{"key":"typeMismatch","message":"Enter an email"}]},"value":"b"} | []',
		'validity-read/revalidate':
			'idle/forms/nested | accepted | {} | [{"type":"read-validity","id":1,"value":"b","phase":"resolved","control":{"kind":"registered","source":"control-1","formsBy":"control-2","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'validity-read/revalidate/missing':
			'idle/forms/nested | accepted | {} | [{"type":"read-validity","id":1,"value":"","phase":"commit","control":{"kind":"registered","source":"control-1","formsBy":"control-2","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'validity-read/revalidate/mismatched': 'idle/forms/nested | ignored | {} | []',
		'validity-read/resolved': 'idle/forms/nested | accepted | {"validity":{"kind":"valid"},"value":"b"} | []',
		'validity-read/stale': 'idle/forms/nested | ignored | {} | []',
		'validator-deferred': 'idle/forms/nested | ignored | {} | []',
		'validator-deferred/stale': 'idle/forms/nested | ignored | {} | []',
		'validator-returned': 'idle/forms/nested | ignored | {} | []',
		'validator-returned/errors': 'idle/forms/nested | ignored | {} | []',
		'validator-returned/stale': 'idle/forms/nested | ignored | {} | []',
		'validator-failed': 'idle/forms/nested | ignored | {} | []',
		'validator-failed/stale': 'idle/forms/nested | ignored | {} | []',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | []',
	},
	'idle/forms/touched': {
		'name-input-changed': 'idle/forms/touched | accepted | {"name":"user"} | [{"type":"report-name","name":"user"}]',
		'disabled-input-changed':
			'idle/forms/touched | accepted | {"disabledByInput":true} | [{"type":"report-disabled","disabled":true},{"type":"report-display"}]',
		'invalid-input-changed': 'idle/forms/touched | accepted | {"invalidInput":true} | []',
		'touched-input-changed': 'idle/forms/touched | accepted | {"touchedInput":true} | []',
		'dirty-input-changed': 'idle/forms/touched | accepted | {"dirtyInput":true,"required":"enforced"} | []',
		'validation-mode-input-changed':
			'idle/forms/touched | accepted | {"modeInput":"onChange"} | [{"type":"report-display"}]',
		'validation-mode-input-changed/onBlur': 'idle/forms/touched | ignored | {} | []',
		'validation-mode-input-changed/unset':
			'idle/forms/touched | accepted | {"modeInput":null} | [{"type":"report-display"}]',
		'show-errors-input-changed':
			'idle/forms/touched | accepted | {"showsInput":"rule:onlyFocused"} | [{"type":"report-display"}]',
		'show-errors-input-changed/unset': 'idle/forms/touched | ignored | {} | []',
		'debounce-input-changed': 'idle/forms/touched | accepted | {"debounceInput":300} | []',
		'debounce-input-changed/unset': 'idle/forms/touched | ignored | {} | []',
		'fieldset-disabled-changed':
			'idle/forms/touched | accepted | {"fieldsetDisabled":true} | [{"type":"report-disabled","disabled":true},{"type":"report-display"}]',
		'fieldset-disabled-changed/off': 'idle/forms/touched | ignored | {} | []',
		'form-errors-changed': 'idle/forms/touched | accepted | {"formErrors":["Taken"]} | [{"type":"report-display"}]',
		'form-errors-changed/none': 'idle/forms/touched | ignored | {} | []',
		'form-trigger-changed': 'idle/forms/touched | accepted | {"formTrigger":{"kind":"mode","mode":"onBlur"}} | []',
		'form-trigger-changed/unset': 'idle/forms/touched | ignored | {} | []',
		'control-registered': 'idle/forms/touched | accepted | {"filled":true,"seen":"b"} | []',
		'control-registered/other':
			'idle/stacked | accepted | {"touched":false,"filled":true,"source":{"kind":"native"},"seen":"b","control":{"kind":"registered","source":"control-2","formsBy":"control-2","name":null,"handle":"input","disabled":true,"invalid":true},"earlier":[{"entry":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false},"seen":"","filled":false}],"commits":2} | [{"type":"bind-forms-events","source":"control-1","bound":null},{"type":"offer-forms-claim","except":"control-1"},{"type":"report-name","name":null},{"type":"report-display"}]',
		'control-registered/governed': 'idle/forms/touched | ignored | {} | []',
		'control-registered/nested':
			'idle/onBlur | accepted | {"touched":false,"filled":true,"source":{"kind":"native"},"seen":"b","control":{"kind":"registered","source":"control-1","formsBy":"control-2","name":"email","handle":"input","disabled":false,"invalid":false}} | [{"type":"bind-forms-events","source":"control-1","bound":null},{"type":"offer-forms-claim","except":"control-1"},{"type":"report-display"}]',
		'control-unregistered':
			'idle/onBlur | accepted | {"touched":false,"source":{"kind":"native"},"control":{"kind":"none"},"commits":2} | [{"type":"bind-forms-events","source":"control-1","bound":null},{"type":"offer-forms-claim","except":"control-1"},{"type":"report-name","name":null},{"type":"report-display"}]',
		'control-unregistered/other': 'idle/forms/touched | ignored | {} | []',
		'control-unregistered/unknown': 'idle/forms/touched | ignored | {} | []',
		'control-renamed':
			'idle/forms/touched | accepted | {"control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"mail","handle":"input","disabled":false,"invalid":false}} | [{"type":"report-name","name":"mail"}]',
		'control-renamed/other': 'idle/forms/touched | ignored | {} | []',
		'control-renamed/other/same': 'idle/forms/touched | ignored | {} | []',
		'control-disabled-changed':
			'idle/forms/touched | accepted | {"control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":true,"invalid":false}} | []',
		'control-disabled-changed/other': 'idle/forms/touched | ignored | {} | []',
		'control-invalid-changed':
			'idle/forms/touched | accepted | {"control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":true}} | []',
		'control-invalid-changed/other': 'idle/forms/touched | accepted | {"forced":["control-2"]} | []',
		'control-invalid-changed/other-cleared': 'idle/forms/touched | ignored | {} | []',
		'control-focused': 'idle/forms/touched | accepted | {"focus":{"kind":"focused","source":"control-1"}} | []',
		'control-focused/other': 'idle/forms/touched | accepted | {"focus":{"kind":"focused","source":"control-2"}} | []',
		'control-focused/unknown': 'idle/forms/touched | accepted | {"focus":{"kind":"focused","source":"control-3"}} | []',
		'control-focused/governed': 'idle/forms/touched | ignored | {} | []',
		'control-focus-released': 'idle/forms/touched | ignored | {} | []',
		'control-focus-released/other': 'idle/forms/touched | ignored | {} | []',
		'control-focus-released/governed': 'idle/forms/touched | ignored | {} | []',
		'control-blurred': 'idle/forms/touched | ignored | {} | []',
		'control-blurred/other': 'idle/forms/touched | ignored | {} | []',
		'control-blurred/unknown': 'idle/forms/touched | ignored | {} | []',
		'control-blurred/governed': 'idle/forms/touched | ignored | {} | []',
		'render-passed': 'idle/forms/touched | ignored | {} | []',
		'render-passed/same': 'idle/forms/touched | ignored | {} | []',
		'control-value-observed': 'idle/forms/touched | accepted | {"filled":true,"seen":"b"} | []',
		'control-value-observed/same': 'idle/forms/touched | ignored | {} | []',
		'control-value-observed/other': 'idle/forms/touched | ignored | {} | []',
		'control-value-observed/other/same': 'idle/forms/touched | ignored | {} | []',
		'control-value-dismissed': 'idle/forms/touched | accepted | {"seen":"b"} | []',
		'control-value-dismissed/other': 'idle/forms/touched | ignored | {} | []',
		'control-value-dismissed/unknown': 'idle/forms/touched | ignored | {} | []',
		'control-value-changed': 'idle/forms/touched | accepted | {"filled":true,"seen":"b"} | []',
		'control-value-changed/emptied': 'idle/forms/touched | ignored | {} | []',
		'control-value-changed/other': 'idle/forms/touched | ignored | {} | []',
		'control-value-changed/other/emptied': 'idle/forms/touched | ignored | {} | []',
		'control-value-changed/unknown': 'idle/forms/touched | ignored | {} | []',
		'control-committed': 'idle/forms/touched | ignored | {} | []',
		'control-committed/deferred': 'idle/forms/touched | ignored | {} | []',
		'control-committed/other': 'idle/forms/touched | ignored | {} | []',
		'control-committed/unknown': 'idle/forms/touched | ignored | {} | []',
		'forms-observed':
			'idle/forms/touched | accepted | {"dirty":true,"source":{"kind":"forms","by":"control-1","status":"invalid","touched":true,"dirty":true,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[{"key":"required","message":""}],"control":{"name":"form-control"},"form":null}} | []',
		'forms-observed/valid':
			'idle/forms/touched | accepted | {"dirty":true,"source":{"kind":"forms","by":"control-1","status":"valid","touched":true,"dirty":true,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[],"control":{"name":"form-control"},"form":null}} | [{"type":"report-display"}]',
		'forms-observed/disabled':
			'idle/forms | accepted | {"touched":false,"source":{"kind":"forms","by":"control-1","status":"disabled","touched":false,"dirty":false,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[],"control":{"name":"form-control"},"form":null}} | [{"type":"report-disabled","disabled":true},{"type":"report-display"}]',
		'forms-observed/other': 'idle/forms/touched | ignored | {} | []',
		'forms-observed/pristine':
			'idle/forms | accepted | {"touched":false,"source":{"kind":"forms","by":"control-1","status":"invalid","touched":false,"dirty":false,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[{"key":"required","message":""}],"control":{"name":"form-control"},"form":null}} | [{"type":"report-display"}]',
		'forms-observed/swapped':
			'idle/forms | accepted | {"touched":false,"source":{"kind":"forms","by":"control-1","status":"invalid","touched":false,"dirty":false,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[{"key":"required","message":""}],"control":{"name":"swapped-control"},"form":null}} | [{"type":"bind-forms-events","source":"control-1","bound":{"control":{"name":"swapped-control"},"form":null}},{"type":"report-display"}]',
		'forms-observed/form-swapped':
			'idle/forms | accepted | {"touched":false,"source":{"kind":"forms","by":"control-1","status":"invalid","touched":false,"dirty":false,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[{"key":"required","message":""}],"control":{"name":"form-control"},"form":{"name":"swapped-form"}}} | [{"type":"bind-forms-events","source":"control-1","bound":{"control":{"name":"form-control"},"form":{"name":"swapped-form"}}},{"type":"report-display"}]',
		'forms-released':
			'idle/onBlur | accepted | {"touched":false,"source":{"kind":"native"}} | [{"type":"bind-forms-events","source":"control-1","bound":null},{"type":"offer-forms-claim","except":"control-1"},{"type":"report-display"}]',
		'forms-released/other': 'idle/forms/touched | ignored | {} | []',
		'form-submitted': 'idle/forms/revealed | accepted | {"reveal":{"kind":"revealed","by":"submit"}} | []',
		'form-submit-observed': 'idle/forms/touched | ignored | {} | []',
		'form-submit-observed/other': 'idle/forms/touched | ignored | {} | []',
		'form-reset':
			'idle/forms/touched | accepted | {"touched":false,"value":"","commits":2} | [{"type":"report-display"}]',
		'forms-reset': 'idle/forms/touched | ignored | {} | []',
		'forms-reset/other': 'idle/forms/touched | ignored | {} | []',
		'validation-requested': 'idle/forms/revealed | accepted | {"reveal":{"kind":"revealed","by":"request"}} | []',
		'validate-called': 'idle/forms/revealed | accepted | {"reveal":{"kind":"revealed","by":"request"}} | []',
		'custom-validity-inspected':
			'idle/forms/touched | accepted | {} | [{"type":"set-custom-validity","message":"external","target":"","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}},{"type":"read-validity","id":1,"value":"b","phase":"commit","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'custom-validity-inspected/replaced': 'idle/forms/touched | ignored | {} | []',
		'custom-validity-inspected/stale':
			'idle/forms/touched | accepted | {} | [{"type":"set-custom-validity","message":"external","target":"","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'wait-elapsed': 'idle/forms/touched | ignored | {} | []',
		'submit-wait-ended': 'idle/forms/touched | ignored | {} | []',
		'validity-read':
			'validating | accepted | {"kind":"validating","id":1,"candidate":"b","deferred":false,"shown":"pending"} | [{"type":"run-validator","id":1,"value":"b","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'validity-read/missing': 'idle/forms/touched | accepted | {"validity":{"kind":"valid"},"value":""} | []',
		'validity-read/mismatched':
			'idle/forms/touched | accepted | {"validity":{"kind":"invalid","flags":{"badInput":false,"customError":false,"patternMismatch":false,"rangeOverflow":false,"rangeUnderflow":false,"stepMismatch":false,"tooLong":false,"tooShort":false,"typeMismatch":true,"valueMissing":false},"errors":[{"key":"typeMismatch","message":"Enter an email"}]},"value":"b"} | []',
		'validity-read/revalidate':
			'idle/forms/touched | accepted | {} | [{"type":"read-validity","id":1,"value":"b","phase":"resolved","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'validity-read/revalidate/missing':
			'idle/forms/touched | accepted | {} | [{"type":"read-validity","id":1,"value":"","phase":"commit","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'validity-read/revalidate/mismatched': 'idle/forms/touched | ignored | {} | []',
		'validity-read/resolved': 'idle/forms/touched | accepted | {"validity":{"kind":"valid"},"value":"b"} | []',
		'validity-read/stale': 'idle/forms/touched | ignored | {} | []',
		'validator-deferred': 'idle/forms/touched | ignored | {} | []',
		'validator-deferred/stale': 'idle/forms/touched | ignored | {} | []',
		'validator-returned': 'idle/forms/touched | ignored | {} | []',
		'validator-returned/errors': 'idle/forms/touched | ignored | {} | []',
		'validator-returned/stale': 'idle/forms/touched | ignored | {} | []',
		'validator-failed': 'idle/forms/touched | ignored | {} | []',
		'validator-failed/stale': 'idle/forms/touched | ignored | {} | []',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | []',
	},
	'idle/forms/untracked': {
		'name-input-changed': 'idle/forms/untracked | accepted | {"name":"user"} | [{"type":"report-name","name":"user"}]',
		'disabled-input-changed':
			'idle/forms/untracked | accepted | {"disabledByInput":true} | [{"type":"report-disabled","disabled":true},{"type":"report-display"}]',
		'invalid-input-changed': 'idle/forms/untracked | accepted | {"invalidInput":true} | []',
		'touched-input-changed': 'idle/forms/untracked | accepted | {"touchedInput":true} | [{"type":"report-display"}]',
		'dirty-input-changed': 'idle/forms/untracked | accepted | {"dirtyInput":true,"required":"enforced"} | []',
		'validation-mode-input-changed': 'idle/forms/untracked | accepted | {"modeInput":"onChange"} | []',
		'validation-mode-input-changed/onBlur': 'idle/forms/untracked | ignored | {} | []',
		'validation-mode-input-changed/unset': 'idle/forms/untracked | accepted | {"modeInput":null} | []',
		'show-errors-input-changed': 'idle/forms/untracked | accepted | {"showsInput":"rule:onlyFocused"} | []',
		'show-errors-input-changed/unset': 'idle/forms/untracked | ignored | {} | []',
		'debounce-input-changed': 'idle/forms/untracked | accepted | {"debounceInput":300} | []',
		'debounce-input-changed/unset': 'idle/forms/untracked | ignored | {} | []',
		'fieldset-disabled-changed':
			'idle/forms/untracked | accepted | {"fieldsetDisabled":true} | [{"type":"report-disabled","disabled":true},{"type":"report-display"}]',
		'fieldset-disabled-changed/off': 'idle/forms/untracked | ignored | {} | []',
		'form-errors-changed': 'idle/forms/untracked | accepted | {"formErrors":["Taken"]} | [{"type":"report-display"}]',
		'form-errors-changed/none': 'idle/forms/untracked | ignored | {} | []',
		'form-trigger-changed': 'idle/forms/untracked | accepted | {"formTrigger":{"kind":"mode","mode":"onBlur"}} | []',
		'form-trigger-changed/unset': 'idle/forms/untracked | ignored | {} | []',
		'control-registered': 'idle/forms/untracked | accepted | {"filled":true,"seen":"b"} | []',
		'control-registered/other':
			'idle/stacked | accepted | {"filled":true,"source":{"kind":"native"},"seen":"b","control":{"kind":"registered","source":"control-2","formsBy":"control-2","name":null,"handle":"input","disabled":true,"invalid":true},"earlier":[{"entry":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false},"seen":"","filled":false}],"commits":2} | [{"type":"bind-forms-events","source":"control-1","bound":null},{"type":"offer-forms-claim","except":"control-1"},{"type":"report-name","name":null}]',
		'control-registered/governed': 'idle/forms/untracked | ignored | {} | []',
		'control-registered/nested':
			'idle/onBlur | accepted | {"filled":true,"source":{"kind":"native"},"seen":"b","control":{"kind":"registered","source":"control-1","formsBy":"control-2","name":"email","handle":"input","disabled":false,"invalid":false}} | [{"type":"bind-forms-events","source":"control-1","bound":null},{"type":"offer-forms-claim","except":"control-1"}]',
		'control-unregistered':
			'idle/onBlur | accepted | {"source":{"kind":"native"},"control":{"kind":"none"},"commits":2} | [{"type":"bind-forms-events","source":"control-1","bound":null},{"type":"offer-forms-claim","except":"control-1"},{"type":"report-name","name":null}]',
		'control-unregistered/other': 'idle/forms/untracked | ignored | {} | []',
		'control-unregistered/unknown': 'idle/forms/untracked | ignored | {} | []',
		'control-renamed':
			'idle/forms/untracked | accepted | {"control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"mail","handle":"input","disabled":false,"invalid":false}} | [{"type":"report-name","name":"mail"}]',
		'control-renamed/other': 'idle/forms/untracked | ignored | {} | []',
		'control-renamed/other/same': 'idle/forms/untracked | ignored | {} | []',
		'control-disabled-changed':
			'idle/forms/untracked | accepted | {"control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":true,"invalid":false}} | []',
		'control-disabled-changed/other': 'idle/forms/untracked | ignored | {} | []',
		'control-invalid-changed':
			'idle/forms/untracked | accepted | {"control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":true}} | []',
		'control-invalid-changed/other': 'idle/forms/untracked | accepted | {"forced":["control-2"]} | []',
		'control-invalid-changed/other-cleared': 'idle/forms/untracked | ignored | {} | []',
		'control-focused': 'idle/forms/untracked | accepted | {"focus":{"kind":"focused","source":"control-1"}} | []',
		'control-focused/other': 'idle/forms/untracked | accepted | {"focus":{"kind":"focused","source":"control-2"}} | []',
		'control-focused/unknown':
			'idle/forms/untracked | accepted | {"focus":{"kind":"focused","source":"control-3"}} | []',
		'control-focused/governed': 'idle/forms/untracked | ignored | {} | []',
		'control-focus-released': 'idle/forms/untracked | ignored | {} | []',
		'control-focus-released/other': 'idle/forms/untracked | ignored | {} | []',
		'control-focus-released/governed': 'idle/forms/untracked | ignored | {} | []',
		'control-blurred': 'idle/forms/untracked | ignored | {} | []',
		'control-blurred/other': 'idle/forms/untracked | ignored | {} | []',
		'control-blurred/unknown': 'idle/forms/untracked | ignored | {} | []',
		'control-blurred/governed': 'idle/forms/untracked | ignored | {} | []',
		'render-passed': 'idle/forms/untracked | ignored | {} | []',
		'render-passed/same': 'idle/forms/untracked | ignored | {} | []',
		'control-value-observed': 'idle/forms/untracked | accepted | {"filled":true,"seen":"b"} | []',
		'control-value-observed/same': 'idle/forms/untracked | ignored | {} | []',
		'control-value-observed/other': 'idle/forms/untracked | ignored | {} | []',
		'control-value-observed/other/same': 'idle/forms/untracked | ignored | {} | []',
		'control-value-dismissed': 'idle/forms/untracked | accepted | {"seen":"b"} | []',
		'control-value-dismissed/other': 'idle/forms/untracked | ignored | {} | []',
		'control-value-dismissed/unknown': 'idle/forms/untracked | ignored | {} | []',
		'control-value-changed': 'idle/forms/untracked | accepted | {"filled":true,"seen":"b"} | []',
		'control-value-changed/emptied': 'idle/forms/untracked | ignored | {} | []',
		'control-value-changed/other': 'idle/forms/untracked | ignored | {} | []',
		'control-value-changed/other/emptied': 'idle/forms/untracked | ignored | {} | []',
		'control-value-changed/unknown': 'idle/forms/untracked | ignored | {} | []',
		'control-committed': 'idle/forms/untracked | ignored | {} | []',
		'control-committed/deferred': 'idle/forms/untracked | ignored | {} | []',
		'control-committed/other': 'idle/forms/untracked | ignored | {} | []',
		'control-committed/unknown': 'idle/forms/untracked | ignored | {} | []',
		'forms-observed':
			'idle/forms/touched | accepted | {"touched":true,"dirty":true,"source":{"kind":"forms","by":"control-1","status":"invalid","touched":true,"dirty":true,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[{"key":"required","message":""}],"control":{"name":"form-control"},"form":null}} | [{"type":"report-display"}]',
		'forms-observed/valid':
			'idle/forms/touched | accepted | {"touched":true,"dirty":true,"source":{"kind":"forms","by":"control-1","status":"valid","touched":true,"dirty":true,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[],"control":{"name":"form-control"},"form":null}} | [{"type":"report-display"}]',
		'forms-observed/disabled':
			'idle/forms | accepted | {"source":{"kind":"forms","by":"control-1","status":"disabled","touched":false,"dirty":false,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[],"control":{"name":"form-control"},"form":null}} | [{"type":"report-disabled","disabled":true},{"type":"report-display"}]',
		'forms-observed/other': 'idle/forms/untracked | ignored | {} | []',
		'forms-observed/pristine':
			'idle/forms | accepted | {"source":{"kind":"forms","by":"control-1","status":"invalid","touched":false,"dirty":false,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[{"key":"required","message":""}],"control":{"name":"form-control"},"form":null}} | []',
		'forms-observed/swapped':
			'idle/forms | accepted | {"source":{"kind":"forms","by":"control-1","status":"invalid","touched":false,"dirty":false,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[{"key":"required","message":""}],"control":{"name":"swapped-control"},"form":null}} | [{"type":"bind-forms-events","source":"control-1","bound":{"control":{"name":"swapped-control"},"form":null}}]',
		'forms-observed/form-swapped':
			'idle/forms | accepted | {"source":{"kind":"forms","by":"control-1","status":"invalid","touched":false,"dirty":false,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[{"key":"required","message":""}],"control":{"name":"form-control"},"form":{"name":"swapped-form"}}} | [{"type":"bind-forms-events","source":"control-1","bound":{"control":{"name":"form-control"},"form":{"name":"swapped-form"}}}]',
		'forms-released':
			'idle/onBlur | accepted | {"source":{"kind":"native"}} | [{"type":"bind-forms-events","source":"control-1","bound":null},{"type":"offer-forms-claim","except":"control-1"}]',
		'forms-released/other': 'idle/forms/untracked | ignored | {} | []',
		'form-submitted':
			'idle/forms/untracked | accepted | {"reveal":{"kind":"revealed","by":"submit"}} | [{"type":"report-display"}]',
		'form-submit-observed':
			'idle/forms/untracked | accepted | {"reveal":{"kind":"revealed","by":"submit"}} | [{"type":"report-display"}]',
		'form-submit-observed/other': 'idle/forms/untracked | ignored | {} | []',
		'form-reset': 'idle/forms/untracked | accepted | {"value":"","commits":2} | []',
		'forms-reset': 'idle/forms/untracked | ignored | {} | []',
		'forms-reset/other': 'idle/forms/untracked | ignored | {} | []',
		'validation-requested':
			'idle/forms/untracked | accepted | {"reveal":{"kind":"revealed","by":"request"}} | [{"type":"report-display"}]',
		'validate-called':
			'idle/forms/untracked | accepted | {"reveal":{"kind":"revealed","by":"request"}} | [{"type":"report-display"}]',
		'custom-validity-inspected':
			'idle/forms/untracked | accepted | {} | [{"type":"set-custom-validity","message":"external","target":"","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}},{"type":"read-validity","id":1,"value":"b","phase":"commit","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'custom-validity-inspected/replaced': 'idle/forms/untracked | ignored | {} | []',
		'custom-validity-inspected/stale':
			'idle/forms/untracked | accepted | {} | [{"type":"set-custom-validity","message":"external","target":"","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'wait-elapsed': 'idle/forms/untracked | ignored | {} | []',
		'submit-wait-ended': 'idle/forms/untracked | ignored | {} | []',
		'validity-read':
			'validating | accepted | {"kind":"validating","id":1,"candidate":"b","deferred":false,"shown":"pending"} | [{"type":"run-validator","id":1,"value":"b","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'validity-read/missing': 'idle/forms/untracked | accepted | {"validity":{"kind":"valid"},"value":""} | []',
		'validity-read/mismatched':
			'idle/forms/untracked | accepted | {"validity":{"kind":"invalid","flags":{"badInput":false,"customError":false,"patternMismatch":false,"rangeOverflow":false,"rangeUnderflow":false,"stepMismatch":false,"tooLong":false,"tooShort":false,"typeMismatch":true,"valueMissing":false},"errors":[{"key":"typeMismatch","message":"Enter an email"}]},"value":"b"} | []',
		'validity-read/revalidate':
			'idle/forms/untracked | accepted | {} | [{"type":"read-validity","id":1,"value":"b","phase":"resolved","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'validity-read/revalidate/missing':
			'idle/forms/untracked | accepted | {} | [{"type":"read-validity","id":1,"value":"","phase":"commit","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'validity-read/revalidate/mismatched': 'idle/forms/untracked | ignored | {} | []',
		'validity-read/resolved': 'idle/forms/untracked | accepted | {"validity":{"kind":"valid"},"value":"b"} | []',
		'validity-read/stale': 'idle/forms/untracked | ignored | {} | []',
		'validator-deferred': 'idle/forms/untracked | ignored | {} | []',
		'validator-deferred/stale': 'idle/forms/untracked | ignored | {} | []',
		'validator-returned': 'idle/forms/untracked | ignored | {} | []',
		'validator-returned/errors': 'idle/forms/untracked | ignored | {} | []',
		'validator-returned/stale': 'idle/forms/untracked | ignored | {} | []',
		'validator-failed': 'idle/forms/untracked | ignored | {} | []',
		'validator-failed/stale': 'idle/forms/untracked | ignored | {} | []',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | []',
	},
	'idle/forms/revealed': {
		'name-input-changed': 'idle/forms/revealed | accepted | {"name":"user"} | [{"type":"report-name","name":"user"}]',
		'disabled-input-changed':
			'idle/forms/revealed | accepted | {"disabledByInput":true} | [{"type":"report-disabled","disabled":true},{"type":"report-display"}]',
		'invalid-input-changed': 'idle/forms/revealed | accepted | {"invalidInput":true} | []',
		'touched-input-changed': 'idle/forms/revealed | accepted | {"touchedInput":true} | []',
		'dirty-input-changed': 'idle/forms/revealed | accepted | {"dirtyInput":true,"required":"enforced"} | []',
		'validation-mode-input-changed': 'idle/forms/revealed | accepted | {"modeInput":"onChange"} | []',
		'validation-mode-input-changed/onBlur': 'idle/forms/revealed | ignored | {} | []',
		'validation-mode-input-changed/unset': 'idle/forms/revealed | accepted | {"modeInput":null} | []',
		'show-errors-input-changed':
			'idle/forms/revealed | accepted | {"showsInput":"rule:onlyFocused"} | [{"type":"report-display"}]',
		'show-errors-input-changed/unset': 'idle/forms/revealed | ignored | {} | []',
		'debounce-input-changed': 'idle/forms/revealed | accepted | {"debounceInput":300} | []',
		'debounce-input-changed/unset': 'idle/forms/revealed | ignored | {} | []',
		'fieldset-disabled-changed':
			'idle/forms/revealed | accepted | {"fieldsetDisabled":true} | [{"type":"report-disabled","disabled":true},{"type":"report-display"}]',
		'fieldset-disabled-changed/off': 'idle/forms/revealed | ignored | {} | []',
		'form-errors-changed': 'idle/forms/revealed | accepted | {"formErrors":["Taken"]} | [{"type":"report-display"}]',
		'form-errors-changed/none': 'idle/forms/revealed | ignored | {} | []',
		'form-trigger-changed': 'idle/forms/revealed | accepted | {"formTrigger":{"kind":"mode","mode":"onBlur"}} | []',
		'form-trigger-changed/unset': 'idle/forms/revealed | ignored | {} | []',
		'control-registered': 'idle/forms/revealed | accepted | {"filled":true,"seen":"b"} | []',
		'control-registered/other':
			'idle/stacked | accepted | {"touched":false,"filled":true,"reveal":{"kind":"hidden"},"source":{"kind":"native"},"seen":"b","control":{"kind":"registered","source":"control-2","formsBy":"control-2","name":null,"handle":"input","disabled":true,"invalid":true},"earlier":[{"entry":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false},"seen":"","filled":false}],"commits":2} | [{"type":"bind-forms-events","source":"control-1","bound":null},{"type":"offer-forms-claim","except":"control-1"},{"type":"report-name","name":null},{"type":"report-display"}]',
		'control-registered/governed': 'idle/forms/revealed | ignored | {} | []',
		'control-registered/nested':
			'idle/onBlur | accepted | {"touched":false,"filled":true,"reveal":{"kind":"hidden"},"source":{"kind":"native"},"seen":"b","control":{"kind":"registered","source":"control-1","formsBy":"control-2","name":"email","handle":"input","disabled":false,"invalid":false}} | [{"type":"bind-forms-events","source":"control-1","bound":null},{"type":"offer-forms-claim","except":"control-1"},{"type":"report-display"}]',
		'control-unregistered':
			'idle/onBlur | accepted | {"touched":false,"reveal":{"kind":"hidden"},"source":{"kind":"native"},"control":{"kind":"none"},"commits":2} | [{"type":"bind-forms-events","source":"control-1","bound":null},{"type":"offer-forms-claim","except":"control-1"},{"type":"report-name","name":null},{"type":"report-display"}]',
		'control-unregistered/other': 'idle/forms/revealed | ignored | {} | []',
		'control-unregistered/unknown': 'idle/forms/revealed | ignored | {} | []',
		'control-renamed':
			'idle/forms/revealed | accepted | {"control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"mail","handle":"input","disabled":false,"invalid":false}} | [{"type":"report-name","name":"mail"}]',
		'control-renamed/other': 'idle/forms/revealed | ignored | {} | []',
		'control-renamed/other/same': 'idle/forms/revealed | ignored | {} | []',
		'control-disabled-changed':
			'idle/forms/revealed | accepted | {"control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":true,"invalid":false}} | []',
		'control-disabled-changed/other': 'idle/forms/revealed | ignored | {} | []',
		'control-invalid-changed':
			'idle/forms/revealed | accepted | {"control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":true}} | []',
		'control-invalid-changed/other': 'idle/forms/revealed | accepted | {"forced":["control-2"]} | []',
		'control-invalid-changed/other-cleared': 'idle/forms/revealed | ignored | {} | []',
		'control-focused': 'idle/forms/revealed | accepted | {"focus":{"kind":"focused","source":"control-1"}} | []',
		'control-focused/other': 'idle/forms/revealed | accepted | {"focus":{"kind":"focused","source":"control-2"}} | []',
		'control-focused/unknown':
			'idle/forms/revealed | accepted | {"focus":{"kind":"focused","source":"control-3"}} | []',
		'control-focused/governed': 'idle/forms/revealed | ignored | {} | []',
		'control-focus-released': 'idle/forms/revealed | ignored | {} | []',
		'control-focus-released/other': 'idle/forms/revealed | ignored | {} | []',
		'control-focus-released/governed': 'idle/forms/revealed | ignored | {} | []',
		'control-blurred': 'idle/forms/revealed | ignored | {} | []',
		'control-blurred/other': 'idle/forms/revealed | ignored | {} | []',
		'control-blurred/unknown': 'idle/forms/revealed | ignored | {} | []',
		'control-blurred/governed': 'idle/forms/revealed | ignored | {} | []',
		'render-passed': 'idle/forms/revealed | ignored | {} | []',
		'render-passed/same': 'idle/forms/revealed | ignored | {} | []',
		'control-value-observed': 'idle/forms/revealed | accepted | {"filled":true,"seen":"b"} | []',
		'control-value-observed/same': 'idle/forms/revealed | ignored | {} | []',
		'control-value-observed/other': 'idle/forms/revealed | ignored | {} | []',
		'control-value-observed/other/same': 'idle/forms/revealed | ignored | {} | []',
		'control-value-dismissed': 'idle/forms/revealed | accepted | {"seen":"b"} | []',
		'control-value-dismissed/other': 'idle/forms/revealed | ignored | {} | []',
		'control-value-dismissed/unknown': 'idle/forms/revealed | ignored | {} | []',
		'control-value-changed': 'idle/forms/revealed | accepted | {"filled":true,"seen":"b"} | []',
		'control-value-changed/emptied': 'idle/forms/revealed | ignored | {} | []',
		'control-value-changed/other': 'idle/forms/revealed | ignored | {} | []',
		'control-value-changed/other/emptied': 'idle/forms/revealed | ignored | {} | []',
		'control-value-changed/unknown': 'idle/forms/revealed | ignored | {} | []',
		'control-committed': 'idle/forms/revealed | ignored | {} | []',
		'control-committed/deferred': 'idle/forms/revealed | ignored | {} | []',
		'control-committed/other': 'idle/forms/revealed | ignored | {} | []',
		'control-committed/unknown': 'idle/forms/revealed | ignored | {} | []',
		'forms-observed':
			'idle/forms/revealed | accepted | {"dirty":true,"source":{"kind":"forms","by":"control-1","status":"invalid","touched":true,"dirty":true,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[{"key":"required","message":""}],"control":{"name":"form-control"},"form":null}} | []',
		'forms-observed/valid':
			'idle/forms/revealed | accepted | {"dirty":true,"source":{"kind":"forms","by":"control-1","status":"valid","touched":true,"dirty":true,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[],"control":{"name":"form-control"},"form":null}} | [{"type":"report-display"}]',
		'forms-observed/disabled':
			'idle/forms/revealed | accepted | {"touched":false,"source":{"kind":"forms","by":"control-1","status":"disabled","touched":false,"dirty":false,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[],"control":{"name":"form-control"},"form":null}} | [{"type":"report-disabled","disabled":true},{"type":"report-display"}]',
		'forms-observed/other': 'idle/forms/revealed | ignored | {} | []',
		'forms-observed/pristine':
			'idle/forms/revealed | accepted | {"touched":false,"source":{"kind":"forms","by":"control-1","status":"invalid","touched":false,"dirty":false,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[{"key":"required","message":""}],"control":{"name":"form-control"},"form":null}} | []',
		'forms-observed/swapped':
			'idle/forms/revealed | accepted | {"touched":false,"source":{"kind":"forms","by":"control-1","status":"invalid","touched":false,"dirty":false,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[{"key":"required","message":""}],"control":{"name":"swapped-control"},"form":null}} | [{"type":"bind-forms-events","source":"control-1","bound":{"control":{"name":"swapped-control"},"form":null}}]',
		'forms-observed/form-swapped':
			'idle/forms/revealed | accepted | {"touched":false,"source":{"kind":"forms","by":"control-1","status":"invalid","touched":false,"dirty":false,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[{"key":"required","message":""}],"control":{"name":"form-control"},"form":{"name":"swapped-form"}}} | [{"type":"bind-forms-events","source":"control-1","bound":{"control":{"name":"form-control"},"form":{"name":"swapped-form"}}}]',
		'forms-released':
			'idle/onBlur | accepted | {"touched":false,"reveal":{"kind":"hidden"},"source":{"kind":"native"}} | [{"type":"bind-forms-events","source":"control-1","bound":null},{"type":"offer-forms-claim","except":"control-1"},{"type":"report-display"}]',
		'forms-released/other': 'idle/forms/revealed | ignored | {} | []',
		'form-submitted': 'idle/forms/revealed | ignored | {} | []',
		'form-submit-observed': 'idle/forms/revealed | ignored | {} | []',
		'form-submit-observed/other': 'idle/forms/revealed | ignored | {} | []',
		'form-reset':
			'idle/forms/touched | accepted | {"touched":false,"reveal":{"kind":"hidden"},"value":"","commits":2} | [{"type":"report-display"}]',
		'forms-reset': 'idle/forms/touched | accepted | {"reveal":{"kind":"hidden"}} | []',
		'forms-reset/other': 'idle/forms/revealed | ignored | {} | []',
		'validation-requested': 'idle/forms/revealed | accepted | {"reveal":{"kind":"revealed","by":"request"}} | []',
		'validate-called': 'idle/forms/revealed | accepted | {"reveal":{"kind":"revealed","by":"request"}} | []',
		'custom-validity-inspected':
			'idle/forms/revealed | accepted | {} | [{"type":"set-custom-validity","message":"external","target":"","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}},{"type":"read-validity","id":1,"value":"b","phase":"commit","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'custom-validity-inspected/replaced': 'idle/forms/revealed | ignored | {} | []',
		'custom-validity-inspected/stale':
			'idle/forms/revealed | accepted | {} | [{"type":"set-custom-validity","message":"external","target":"","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'wait-elapsed': 'idle/forms/revealed | ignored | {} | []',
		'submit-wait-ended': 'idle/forms/revealed | ignored | {} | []',
		'validity-read':
			'validating | accepted | {"kind":"validating","id":1,"candidate":"b","deferred":false,"shown":"pending"} | [{"type":"run-validator","id":1,"value":"b","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'validity-read/missing': 'idle/forms/revealed | accepted | {"validity":{"kind":"valid"},"value":""} | []',
		'validity-read/mismatched':
			'idle/forms/revealed | accepted | {"validity":{"kind":"invalid","flags":{"badInput":false,"customError":false,"patternMismatch":false,"rangeOverflow":false,"rangeUnderflow":false,"stepMismatch":false,"tooLong":false,"tooShort":false,"typeMismatch":true,"valueMissing":false},"errors":[{"key":"typeMismatch","message":"Enter an email"}]},"value":"b"} | []',
		'validity-read/revalidate':
			'idle/forms/revealed | accepted | {} | [{"type":"read-validity","id":1,"value":"b","phase":"resolved","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'validity-read/revalidate/missing':
			'idle/forms/revealed | accepted | {} | [{"type":"read-validity","id":1,"value":"","phase":"commit","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'validity-read/revalidate/mismatched': 'idle/forms/revealed | ignored | {} | []',
		'validity-read/resolved': 'idle/forms/revealed | accepted | {"validity":{"kind":"valid"},"value":"b"} | []',
		'validity-read/stale': 'idle/forms/revealed | ignored | {} | []',
		'validator-deferred': 'idle/forms/revealed | ignored | {} | []',
		'validator-deferred/stale': 'idle/forms/revealed | ignored | {} | []',
		'validator-returned': 'idle/forms/revealed | ignored | {} | []',
		'validator-returned/errors': 'idle/forms/revealed | ignored | {} | []',
		'validator-returned/stale': 'idle/forms/revealed | ignored | {} | []',
		'validator-failed': 'idle/forms/revealed | ignored | {} | []',
		'validator-failed/stale': 'idle/forms/revealed | ignored | {} | []',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | []',
	},
	debouncing: {
		'name-input-changed': 'debouncing | accepted | {"name":"user"} | [{"type":"report-name","name":"user"}]',
		'disabled-input-changed':
			'debouncing | accepted | {"disabledByInput":true} | [{"type":"report-disabled","disabled":true},{"type":"report-display"}]',
		'invalid-input-changed': 'debouncing | accepted | {"invalidInput":true} | []',
		'touched-input-changed': 'debouncing | accepted | {"touchedInput":true} | []',
		'dirty-input-changed': 'debouncing | accepted | {"dirtyInput":true,"required":"enforced"} | []',
		'validation-mode-input-changed': 'debouncing | ignored | {} | []',
		'validation-mode-input-changed/onBlur': 'debouncing | accepted | {"modeInput":"onBlur"} | []',
		'validation-mode-input-changed/unset': 'debouncing | accepted | {"modeInput":null} | []',
		'show-errors-input-changed': 'debouncing | accepted | {"showsInput":"rule:onlyFocused"} | []',
		'show-errors-input-changed/unset': 'debouncing | ignored | {} | []',
		'debounce-input-changed': 'debouncing | ignored | {} | []',
		'debounce-input-changed/unset': 'debouncing | accepted | {"debounceInput":null} | []',
		'fieldset-disabled-changed':
			'debouncing | accepted | {"fieldsetDisabled":true} | [{"type":"report-disabled","disabled":true},{"type":"report-display"}]',
		'fieldset-disabled-changed/off': 'debouncing | ignored | {} | []',
		'form-errors-changed': 'debouncing | accepted | {"formErrors":["Taken"]} | [{"type":"report-display"}]',
		'form-errors-changed/none': 'debouncing | ignored | {} | []',
		'form-trigger-changed': 'debouncing | accepted | {"formTrigger":{"kind":"mode","mode":"onBlur"}} | []',
		'form-trigger-changed/unset': 'debouncing | ignored | {} | []',
		'control-registered': 'debouncing | accepted | {"filled":true,"seen":"b"} | []',
		'control-registered/other':
			'idle/stacked | accepted | {"kind":"idle","filled":true,"seen":"b","control":{"kind":"registered","source":"control-2","formsBy":"control-2","name":null,"handle":"input","disabled":true,"invalid":true},"earlier":[{"entry":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false},"seen":"","filled":false}],"commits":2} | [{"type":"cancel-timer"},{"type":"report-name","name":null}]',
		'control-registered/governed': 'debouncing | ignored | {} | []',
		'control-registered/nested':
			'debouncing | accepted | {"filled":true,"seen":"b","control":{"kind":"registered","source":"control-1","formsBy":"control-2","name":"email","handle":"input","disabled":false,"invalid":false}} | [{"type":"offer-forms-claim","except":"control-1"}]',
		'control-unregistered':
			'idle/onChange/debounced | accepted | {"kind":"idle","control":{"kind":"none"},"commits":2} | [{"type":"cancel-timer"},{"type":"offer-forms-claim","except":"control-1"},{"type":"report-name","name":null}]',
		'control-unregistered/other': 'debouncing | ignored | {} | []',
		'control-unregistered/unknown': 'debouncing | ignored | {} | []',
		'control-renamed':
			'debouncing | accepted | {"control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"mail","handle":"input","disabled":false,"invalid":false}} | [{"type":"report-name","name":"mail"}]',
		'control-renamed/other': 'debouncing | ignored | {} | []',
		'control-renamed/other/same': 'debouncing | ignored | {} | []',
		'control-disabled-changed':
			'debouncing | accepted | {"control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":true,"invalid":false}} | []',
		'control-disabled-changed/other': 'debouncing | ignored | {} | []',
		'control-invalid-changed':
			'debouncing | accepted | {"control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":true}} | []',
		'control-invalid-changed/other': 'debouncing | accepted | {"forced":["control-2"]} | []',
		'control-invalid-changed/other-cleared': 'debouncing | ignored | {} | []',
		'control-focused': 'debouncing | accepted | {"focus":{"kind":"focused","source":"control-1"}} | []',
		'control-focused/other': 'debouncing | accepted | {"focus":{"kind":"focused","source":"control-2"}} | []',
		'control-focused/unknown': 'debouncing | accepted | {"focus":{"kind":"focused","source":"control-3"}} | []',
		'control-focused/governed': 'debouncing | ignored | {} | []',
		'control-focus-released': 'debouncing | ignored | {} | []',
		'control-focus-released/other': 'debouncing | ignored | {} | []',
		'control-focus-released/governed': 'debouncing | ignored | {} | []',
		'control-blurred': 'debouncing | accepted | {"touched":true} | []',
		'control-blurred/other': 'debouncing | ignored | {} | []',
		'control-blurred/unknown': 'debouncing | ignored | {} | []',
		'control-blurred/governed': 'debouncing | ignored | {} | []',
		'render-passed': 'debouncing | ignored | {} | []',
		'render-passed/same': 'debouncing | ignored | {} | []',
		'control-value-observed':
			'debouncing | accepted | {"dirty":true,"filled":true,"required":"enforced","seen":"b","commits":2,"awaited":"b"} | [{"type":"clear-form-error","name":"email"},{"type":"cancel-timer"},{"type":"start-timer","duration":300}]',
		'control-value-observed/same': 'debouncing | ignored | {} | []',
		'control-value-observed/other': 'debouncing | ignored | {} | []',
		'control-value-observed/other/same': 'debouncing | ignored | {} | []',
		'control-value-dismissed': 'debouncing | accepted | {"seen":"b"} | []',
		'control-value-dismissed/other': 'debouncing | ignored | {} | []',
		'control-value-dismissed/unknown': 'debouncing | ignored | {} | []',
		'control-value-changed':
			'debouncing | accepted | {"dirty":true,"filled":true,"required":"enforced","seen":"b","commits":2,"awaited":"b"} | [{"type":"clear-form-error","name":"email"},{"type":"cancel-timer"},{"type":"start-timer","duration":300}]',
		'control-value-changed/emptied': 'debouncing | ignored | {} | []',
		'control-value-changed/other': 'debouncing | ignored | {} | []',
		'control-value-changed/other/emptied': 'debouncing | ignored | {} | []',
		'control-value-changed/unknown': 'debouncing | ignored | {} | []',
		'control-committed':
			'idle/onChange/debounced | accepted | {"kind":"idle","touched":true,"commits":2} | [{"type":"cancel-timer"},{"type":"read-validity","id":2,"value":"b","phase":"commit","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'control-committed/deferred':
			'committing | accepted | {"kind":"committing","touched":true,"commits":2} | [{"type":"cancel-timer"},{"type":"await-submit"}]',
		'control-committed/other': 'debouncing | ignored | {} | []',
		'control-committed/unknown': 'debouncing | ignored | {} | []',
		'forms-observed':
			'idle/forms/touched | accepted | {"kind":"idle","touched":true,"dirty":true,"source":{"kind":"forms","by":"control-1","status":"invalid","touched":true,"dirty":true,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[{"key":"required","message":""}],"control":{"name":"form-control"},"form":null},"commits":2} | [{"type":"cancel-timer"},{"type":"bind-forms-events","source":"control-1","bound":{"control":{"name":"form-control"},"form":null}},{"type":"report-display"}]',
		'forms-observed/valid':
			'idle/forms/touched | accepted | {"kind":"idle","touched":true,"dirty":true,"source":{"kind":"forms","by":"control-1","status":"valid","touched":true,"dirty":true,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[],"control":{"name":"form-control"},"form":null},"commits":2} | [{"type":"cancel-timer"},{"type":"bind-forms-events","source":"control-1","bound":{"control":{"name":"form-control"},"form":null}},{"type":"report-display"}]',
		'forms-observed/disabled':
			'idle/forms | accepted | {"kind":"idle","source":{"kind":"forms","by":"control-1","status":"disabled","touched":false,"dirty":false,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[],"control":{"name":"form-control"},"form":null},"commits":2} | [{"type":"cancel-timer"},{"type":"bind-forms-events","source":"control-1","bound":{"control":{"name":"form-control"},"form":null}},{"type":"report-disabled","disabled":true},{"type":"report-display"}]',
		'forms-observed/other': 'debouncing | ignored | {} | []',
		'forms-observed/pristine':
			'idle/forms | accepted | {"kind":"idle","source":{"kind":"forms","by":"control-1","status":"invalid","touched":false,"dirty":false,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[{"key":"required","message":""}],"control":{"name":"form-control"},"form":null},"commits":2} | [{"type":"cancel-timer"},{"type":"bind-forms-events","source":"control-1","bound":{"control":{"name":"form-control"},"form":null}}]',
		'forms-observed/swapped':
			'idle/forms | accepted | {"kind":"idle","source":{"kind":"forms","by":"control-1","status":"invalid","touched":false,"dirty":false,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[{"key":"required","message":""}],"control":{"name":"swapped-control"},"form":null},"commits":2} | [{"type":"cancel-timer"},{"type":"bind-forms-events","source":"control-1","bound":{"control":{"name":"swapped-control"},"form":null}}]',
		'forms-observed/form-swapped':
			'idle/forms | accepted | {"kind":"idle","source":{"kind":"forms","by":"control-1","status":"invalid","touched":false,"dirty":false,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[{"key":"required","message":""}],"control":{"name":"form-control"},"form":{"name":"swapped-form"}},"commits":2} | [{"type":"cancel-timer"},{"type":"bind-forms-events","source":"control-1","bound":{"control":{"name":"form-control"},"form":{"name":"swapped-form"}}}]',
		'forms-released': 'debouncing | ignored | {} | []',
		'forms-released/other': 'debouncing | ignored | {} | []',
		'form-submitted':
			'idle/onChange/debounced | accepted | {"kind":"idle","reveal":{"kind":"revealed","by":"submit"},"required":"enforced","commits":2} | [{"type":"cancel-timer"},{"type":"read-validity","id":2,"value":"b","phase":"commit","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'form-submit-observed': 'debouncing | ignored | {} | []',
		'form-submit-observed/other': 'debouncing | ignored | {} | []',
		'form-reset':
			'idle/onChange/debounced | accepted | {"kind":"idle","value":"","commits":2} | [{"type":"cancel-timer"}]',
		'forms-reset': 'debouncing | ignored | {} | []',
		'forms-reset/other': 'debouncing | ignored | {} | []',
		'validation-requested':
			'idle/onChange/debounced | accepted | {"kind":"idle","required":"enforced","commits":2} | [{"type":"cancel-timer"},{"type":"read-validity","id":2,"value":"b","phase":"commit","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'validate-called':
			'idle/onChange/debounced | accepted | {"kind":"idle","required":"enforced","commits":2} | [{"type":"cancel-timer"},{"type":"read-validity","id":2,"value":"b","phase":"commit","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'custom-validity-inspected':
			'debouncing | accepted | {} | [{"type":"set-custom-validity","message":"external","target":"","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'custom-validity-inspected/replaced': 'debouncing | ignored | {} | []',
		'custom-validity-inspected/stale':
			'debouncing | accepted | {} | [{"type":"set-custom-validity","message":"external","target":"","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'wait-elapsed':
			'idle/onChange/debounced | accepted | {"kind":"idle","commits":2} | [{"type":"read-validity","id":2,"value":"a","phase":"commit","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'submit-wait-ended': 'debouncing | ignored | {} | []',
		'validity-read': 'debouncing | ignored | {} | []',
		'validity-read/missing': 'debouncing | ignored | {} | []',
		'validity-read/mismatched': 'debouncing | ignored | {} | []',
		'validity-read/revalidate': 'debouncing | ignored | {} | []',
		'validity-read/revalidate/missing': 'debouncing | ignored | {} | []',
		'validity-read/revalidate/mismatched': 'debouncing | ignored | {} | []',
		'validity-read/resolved': 'debouncing | ignored | {} | []',
		'validity-read/stale': 'debouncing | ignored | {} | []',
		'validator-deferred': 'debouncing | ignored | {} | []',
		'validator-deferred/stale': 'debouncing | ignored | {} | []',
		'validator-returned': 'debouncing | ignored | {} | []',
		'validator-returned/errors': 'debouncing | ignored | {} | []',
		'validator-returned/stale': 'debouncing | ignored | {} | []',
		'validator-failed': 'debouncing | ignored | {} | []',
		'validator-failed/stale': 'debouncing | ignored | {} | []',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | [{"type":"cancel-timer"}]',
	},
	committing: {
		'name-input-changed': 'committing | accepted | {"name":"user"} | [{"type":"report-name","name":"user"}]',
		'disabled-input-changed':
			'committing | accepted | {"disabledByInput":true} | [{"type":"report-disabled","disabled":true},{"type":"report-display"}]',
		'invalid-input-changed': 'committing | accepted | {"invalidInput":true} | []',
		'touched-input-changed': 'committing | accepted | {"touchedInput":true} | []',
		'dirty-input-changed': 'committing | accepted | {"dirtyInput":true,"required":"enforced"} | []',
		'validation-mode-input-changed': 'committing | accepted | {"modeInput":"onChange"} | []',
		'validation-mode-input-changed/onBlur': 'committing | accepted | {"modeInput":"onBlur"} | []',
		'validation-mode-input-changed/unset': 'committing | ignored | {} | []',
		'show-errors-input-changed': 'committing | accepted | {"showsInput":"rule:onlyFocused"} | []',
		'show-errors-input-changed/unset': 'committing | ignored | {} | []',
		'debounce-input-changed': 'committing | accepted | {"debounceInput":300} | []',
		'debounce-input-changed/unset': 'committing | ignored | {} | []',
		'fieldset-disabled-changed':
			'committing | accepted | {"fieldsetDisabled":true} | [{"type":"report-disabled","disabled":true},{"type":"report-display"}]',
		'fieldset-disabled-changed/off': 'committing | ignored | {} | []',
		'form-errors-changed': 'committing | accepted | {"formErrors":["Taken"]} | [{"type":"report-display"}]',
		'form-errors-changed/none': 'committing | ignored | {} | []',
		'form-trigger-changed': 'committing | accepted | {"formTrigger":{"kind":"mode","mode":"onBlur"}} | []',
		'form-trigger-changed/unset': 'committing | ignored | {} | []',
		'control-registered': 'committing | accepted | {"filled":true,"seen":"b"} | []',
		'control-registered/other':
			'idle/stacked | accepted | {"kind":"idle","filled":true,"seen":"b","control":{"kind":"registered","source":"control-2","formsBy":"control-2","name":null,"handle":"input","disabled":true,"invalid":true},"earlier":[{"entry":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false},"seen":"","filled":false}],"commits":2} | [{"type":"cancel-submit-wait"},{"type":"report-name","name":null}]',
		'control-registered/governed': 'committing | ignored | {} | []',
		'control-registered/nested':
			'committing | accepted | {"filled":true,"seen":"b","control":{"kind":"registered","source":"control-1","formsBy":"control-2","name":"email","handle":"input","disabled":false,"invalid":false}} | [{"type":"offer-forms-claim","except":"control-1"}]',
		'control-unregistered':
			'idle | accepted | {"kind":"idle","control":{"kind":"none"},"commits":2} | [{"type":"cancel-submit-wait"},{"type":"offer-forms-claim","except":"control-1"},{"type":"report-name","name":null}]',
		'control-unregistered/other': 'committing | ignored | {} | []',
		'control-unregistered/unknown': 'committing | ignored | {} | []',
		'control-renamed':
			'committing | accepted | {"control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"mail","handle":"input","disabled":false,"invalid":false}} | [{"type":"report-name","name":"mail"}]',
		'control-renamed/other': 'committing | ignored | {} | []',
		'control-renamed/other/same': 'committing | ignored | {} | []',
		'control-disabled-changed':
			'committing | accepted | {"control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":true,"invalid":false}} | []',
		'control-disabled-changed/other': 'committing | ignored | {} | []',
		'control-invalid-changed':
			'committing | accepted | {"control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":true}} | []',
		'control-invalid-changed/other': 'committing | accepted | {"forced":["control-2"]} | []',
		'control-invalid-changed/other-cleared': 'committing | ignored | {} | []',
		'control-focused': 'committing | accepted | {"focus":{"kind":"focused","source":"control-1"}} | []',
		'control-focused/other': 'committing | accepted | {"focus":{"kind":"focused","source":"control-2"}} | []',
		'control-focused/unknown': 'committing | accepted | {"focus":{"kind":"focused","source":"control-3"}} | []',
		'control-focused/governed': 'committing | ignored | {} | []',
		'control-focus-released': 'committing | ignored | {} | []',
		'control-focus-released/other': 'committing | ignored | {} | []',
		'control-focus-released/governed': 'committing | ignored | {} | []',
		'control-blurred': 'committing | accepted | {} | []',
		'control-blurred/other': 'committing | ignored | {} | []',
		'control-blurred/unknown': 'committing | ignored | {} | []',
		'control-blurred/governed': 'committing | ignored | {} | []',
		'render-passed': 'committing | ignored | {} | []',
		'render-passed/same': 'committing | ignored | {} | []',
		'control-value-observed':
			'committing | accepted | {"dirty":true,"filled":true,"required":"enforced","seen":"b"} | [{"type":"clear-form-error","name":"email"}]',
		'control-value-observed/same': 'committing | ignored | {} | []',
		'control-value-observed/other': 'committing | ignored | {} | []',
		'control-value-observed/other/same': 'committing | ignored | {} | []',
		'control-value-dismissed': 'committing | accepted | {"seen":"b"} | []',
		'control-value-dismissed/other': 'committing | ignored | {} | []',
		'control-value-dismissed/unknown': 'committing | ignored | {} | []',
		'control-value-changed':
			'committing | accepted | {"dirty":true,"filled":true,"required":"enforced","seen":"b"} | [{"type":"clear-form-error","name":"email"}]',
		'control-value-changed/emptied': 'committing | ignored | {} | []',
		'control-value-changed/other': 'committing | ignored | {} | []',
		'control-value-changed/other/emptied': 'committing | ignored | {} | []',
		'control-value-changed/unknown': 'committing | ignored | {} | []',
		'control-committed':
			'idle | accepted | {"kind":"idle","commits":2} | [{"type":"cancel-submit-wait"},{"type":"read-validity","id":2,"value":"b","phase":"commit","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'control-committed/deferred':
			'committing | accepted | {"commits":2} | [{"type":"cancel-submit-wait"},{"type":"await-submit"}]',
		'control-committed/other': 'committing | ignored | {} | []',
		'control-committed/unknown': 'committing | ignored | {} | []',
		'forms-observed':
			'idle/forms/touched | accepted | {"kind":"idle","dirty":true,"source":{"kind":"forms","by":"control-1","status":"invalid","touched":true,"dirty":true,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[{"key":"required","message":""}],"control":{"name":"form-control"},"form":null},"commits":2} | [{"type":"cancel-submit-wait"},{"type":"bind-forms-events","source":"control-1","bound":{"control":{"name":"form-control"},"form":null}}]',
		'forms-observed/valid':
			'idle/forms/touched | accepted | {"kind":"idle","dirty":true,"source":{"kind":"forms","by":"control-1","status":"valid","touched":true,"dirty":true,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[],"control":{"name":"form-control"},"form":null},"commits":2} | [{"type":"cancel-submit-wait"},{"type":"bind-forms-events","source":"control-1","bound":{"control":{"name":"form-control"},"form":null}}]',
		'forms-observed/disabled':
			'idle/forms | accepted | {"kind":"idle","touched":false,"source":{"kind":"forms","by":"control-1","status":"disabled","touched":false,"dirty":false,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[],"control":{"name":"form-control"},"form":null},"commits":2} | [{"type":"cancel-submit-wait"},{"type":"bind-forms-events","source":"control-1","bound":{"control":{"name":"form-control"},"form":null}},{"type":"report-disabled","disabled":true},{"type":"report-display"}]',
		'forms-observed/other': 'committing | ignored | {} | []',
		'forms-observed/pristine':
			'idle/forms | accepted | {"kind":"idle","touched":false,"source":{"kind":"forms","by":"control-1","status":"invalid","touched":false,"dirty":false,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[{"key":"required","message":""}],"control":{"name":"form-control"},"form":null},"commits":2} | [{"type":"cancel-submit-wait"},{"type":"bind-forms-events","source":"control-1","bound":{"control":{"name":"form-control"},"form":null}}]',
		'forms-observed/swapped':
			'idle/forms | accepted | {"kind":"idle","touched":false,"source":{"kind":"forms","by":"control-1","status":"invalid","touched":false,"dirty":false,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[{"key":"required","message":""}],"control":{"name":"swapped-control"},"form":null},"commits":2} | [{"type":"cancel-submit-wait"},{"type":"bind-forms-events","source":"control-1","bound":{"control":{"name":"swapped-control"},"form":null}}]',
		'forms-observed/form-swapped':
			'idle/forms | accepted | {"kind":"idle","touched":false,"source":{"kind":"forms","by":"control-1","status":"invalid","touched":false,"dirty":false,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[{"key":"required","message":""}],"control":{"name":"form-control"},"form":{"name":"swapped-form"}},"commits":2} | [{"type":"cancel-submit-wait"},{"type":"bind-forms-events","source":"control-1","bound":{"control":{"name":"form-control"},"form":{"name":"swapped-form"}}}]',
		'forms-released': 'committing | ignored | {} | []',
		'forms-released/other': 'committing | ignored | {} | []',
		'form-submitted':
			'idle | accepted | {"kind":"idle","reveal":{"kind":"revealed","by":"submit"},"required":"enforced","commits":2} | [{"type":"cancel-submit-wait"},{"type":"read-validity","id":2,"value":"b","phase":"commit","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'form-submit-observed': 'committing | ignored | {} | []',
		'form-submit-observed/other': 'committing | ignored | {} | []',
		'form-reset':
			'idle | accepted | {"kind":"idle","touched":false,"value":"","commits":2} | [{"type":"cancel-submit-wait"}]',
		'forms-reset': 'committing | ignored | {} | []',
		'forms-reset/other': 'committing | ignored | {} | []',
		'validation-requested':
			'idle | accepted | {"kind":"idle","required":"enforced","commits":2} | [{"type":"cancel-submit-wait"},{"type":"read-validity","id":2,"value":"b","phase":"commit","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'validate-called':
			'idle | accepted | {"kind":"idle","required":"enforced","commits":2} | [{"type":"cancel-submit-wait"},{"type":"read-validity","id":2,"value":"b","phase":"commit","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'custom-validity-inspected':
			'committing | accepted | {} | [{"type":"set-custom-validity","message":"external","target":"","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'custom-validity-inspected/replaced': 'committing | ignored | {} | []',
		'custom-validity-inspected/stale':
			'committing | accepted | {} | [{"type":"set-custom-validity","message":"external","target":"","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'wait-elapsed': 'committing | ignored | {} | []',
		'submit-wait-ended':
			'idle | accepted | {"kind":"idle","commits":2} | [{"type":"read-validity","id":2,"value":"c","phase":"commit","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'validity-read': 'committing | ignored | {} | []',
		'validity-read/missing': 'committing | ignored | {} | []',
		'validity-read/mismatched': 'committing | ignored | {} | []',
		'validity-read/revalidate': 'committing | ignored | {} | []',
		'validity-read/revalidate/missing': 'committing | ignored | {} | []',
		'validity-read/revalidate/mismatched': 'committing | ignored | {} | []',
		'validity-read/resolved': 'committing | ignored | {} | []',
		'validity-read/stale': 'committing | ignored | {} | []',
		'validator-deferred': 'committing | ignored | {} | []',
		'validator-deferred/stale': 'committing | ignored | {} | []',
		'validator-returned': 'committing | ignored | {} | []',
		'validator-returned/errors': 'committing | ignored | {} | []',
		'validator-returned/stale': 'committing | ignored | {} | []',
		'validator-failed': 'committing | ignored | {} | []',
		'validator-failed/stale': 'committing | ignored | {} | []',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | [{"type":"cancel-submit-wait"}]',
	},
	validating: {
		'name-input-changed': 'validating | accepted | {"name":"user"} | [{"type":"report-name","name":"user"}]',
		'disabled-input-changed':
			'validating | accepted | {"disabledByInput":true} | [{"type":"report-disabled","disabled":true},{"type":"report-display"}]',
		'invalid-input-changed': 'validating | accepted | {"invalidInput":true} | []',
		'touched-input-changed': 'validating | accepted | {"touchedInput":true} | []',
		'dirty-input-changed': 'validating | accepted | {"dirtyInput":true,"required":"enforced"} | []',
		'validation-mode-input-changed': 'validating | accepted | {"modeInput":"onChange"} | []',
		'validation-mode-input-changed/onBlur': 'validating | accepted | {"modeInput":"onBlur"} | []',
		'validation-mode-input-changed/unset': 'validating | ignored | {} | []',
		'show-errors-input-changed': 'validating | accepted | {"showsInput":"rule:onlyFocused"} | []',
		'show-errors-input-changed/unset': 'validating | ignored | {} | []',
		'debounce-input-changed': 'validating | accepted | {"debounceInput":300} | []',
		'debounce-input-changed/unset': 'validating | ignored | {} | []',
		'fieldset-disabled-changed':
			'validating | accepted | {"fieldsetDisabled":true} | [{"type":"report-disabled","disabled":true},{"type":"report-display"}]',
		'fieldset-disabled-changed/off': 'validating | ignored | {} | []',
		'form-errors-changed': 'validating | accepted | {"formErrors":["Taken"]} | [{"type":"report-display"}]',
		'form-errors-changed/none': 'validating | ignored | {} | []',
		'form-trigger-changed': 'validating | accepted | {"formTrigger":{"kind":"mode","mode":"onBlur"}} | []',
		'form-trigger-changed/unset': 'validating | ignored | {} | []',
		'control-registered': 'validating | accepted | {"filled":true,"seen":"b"} | []',
		'control-registered/other':
			'idle/stacked | accepted | {"kind":"idle","filled":true,"seen":"b","control":{"kind":"registered","source":"control-2","formsBy":"control-2","name":null,"handle":"input","disabled":true,"invalid":true},"earlier":[{"entry":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false},"seen":"","filled":false}],"commits":2} | [{"type":"report-name","name":null}]',
		'control-registered/governed': 'validating | ignored | {} | []',
		'control-registered/nested':
			'validating | accepted | {"filled":true,"seen":"b","control":{"kind":"registered","source":"control-1","formsBy":"control-2","name":"email","handle":"input","disabled":false,"invalid":false}} | [{"type":"offer-forms-claim","except":"control-1"}]',
		'control-unregistered':
			'idle | accepted | {"kind":"idle","control":{"kind":"none"},"commits":2} | [{"type":"offer-forms-claim","except":"control-1"},{"type":"report-name","name":null}]',
		'control-unregistered/other': 'validating | ignored | {} | []',
		'control-unregistered/unknown': 'validating | ignored | {} | []',
		'control-renamed':
			'validating | accepted | {"control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"mail","handle":"input","disabled":false,"invalid":false}} | [{"type":"report-name","name":"mail"}]',
		'control-renamed/other': 'validating | ignored | {} | []',
		'control-renamed/other/same': 'validating | ignored | {} | []',
		'control-disabled-changed':
			'validating | accepted | {"control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":true,"invalid":false}} | []',
		'control-disabled-changed/other': 'validating | ignored | {} | []',
		'control-invalid-changed':
			'validating | accepted | {"control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":true}} | []',
		'control-invalid-changed/other': 'validating | accepted | {"forced":["control-2"]} | []',
		'control-invalid-changed/other-cleared': 'validating | ignored | {} | []',
		'control-focused': 'validating | accepted | {"focus":{"kind":"focused","source":"control-1"}} | []',
		'control-focused/other': 'validating | accepted | {"focus":{"kind":"focused","source":"control-2"}} | []',
		'control-focused/unknown': 'validating | accepted | {"focus":{"kind":"focused","source":"control-3"}} | []',
		'control-focused/governed': 'validating | ignored | {} | []',
		'control-focus-released': 'validating | ignored | {} | []',
		'control-focus-released/other': 'validating | ignored | {} | []',
		'control-focus-released/governed': 'validating | ignored | {} | []',
		'control-blurred': 'validating | accepted | {"touched":true} | []',
		'control-blurred/other': 'validating | ignored | {} | []',
		'control-blurred/unknown': 'validating | ignored | {} | []',
		'control-blurred/governed': 'validating | ignored | {} | []',
		'render-passed': 'validating | ignored | {} | []',
		'render-passed/same': 'validating | ignored | {} | []',
		'control-value-observed':
			'idle | accepted | {"kind":"idle","dirty":true,"filled":true,"required":"enforced","seen":"b","commits":2} | [{"type":"clear-form-error","name":"email"}]',
		'control-value-observed/same': 'validating | ignored | {} | []',
		'control-value-observed/other': 'validating | ignored | {} | []',
		'control-value-observed/other/same': 'validating | ignored | {} | []',
		'control-value-dismissed': 'validating | accepted | {"seen":"b"} | []',
		'control-value-dismissed/other': 'validating | ignored | {} | []',
		'control-value-dismissed/unknown': 'validating | ignored | {} | []',
		'control-value-changed':
			'idle | accepted | {"kind":"idle","dirty":true,"filled":true,"required":"enforced","seen":"b","commits":2} | [{"type":"clear-form-error","name":"email"}]',
		'control-value-changed/emptied': 'validating | ignored | {} | []',
		'control-value-changed/other': 'validating | ignored | {} | []',
		'control-value-changed/other/emptied': 'validating | ignored | {} | []',
		'control-value-changed/unknown': 'validating | ignored | {} | []',
		'control-committed':
			'idle | accepted | {"kind":"idle","touched":true,"commits":2} | [{"type":"read-validity","id":2,"value":"b","phase":"commit","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'control-committed/deferred':
			'committing | accepted | {"kind":"committing","touched":true,"commits":2} | [{"type":"await-submit"}]',
		'control-committed/other': 'validating | ignored | {} | []',
		'control-committed/unknown': 'validating | ignored | {} | []',
		'forms-observed':
			'idle/forms/touched | accepted | {"kind":"idle","touched":true,"dirty":true,"source":{"kind":"forms","by":"control-1","status":"invalid","touched":true,"dirty":true,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[{"key":"required","message":""}],"control":{"name":"form-control"},"form":null},"commits":2} | [{"type":"bind-forms-events","source":"control-1","bound":{"control":{"name":"form-control"},"form":null}}]',
		'forms-observed/valid':
			'idle/forms/touched | accepted | {"kind":"idle","touched":true,"dirty":true,"source":{"kind":"forms","by":"control-1","status":"valid","touched":true,"dirty":true,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[],"control":{"name":"form-control"},"form":null},"commits":2} | [{"type":"bind-forms-events","source":"control-1","bound":{"control":{"name":"form-control"},"form":null}}]',
		'forms-observed/disabled':
			'idle/forms | accepted | {"kind":"idle","source":{"kind":"forms","by":"control-1","status":"disabled","touched":false,"dirty":false,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[],"control":{"name":"form-control"},"form":null},"commits":2} | [{"type":"bind-forms-events","source":"control-1","bound":{"control":{"name":"form-control"},"form":null}},{"type":"report-disabled","disabled":true},{"type":"report-display"}]',
		'forms-observed/other': 'validating | ignored | {} | []',
		'forms-observed/pristine':
			'idle/forms | accepted | {"kind":"idle","source":{"kind":"forms","by":"control-1","status":"invalid","touched":false,"dirty":false,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[{"key":"required","message":""}],"control":{"name":"form-control"},"form":null},"commits":2} | [{"type":"bind-forms-events","source":"control-1","bound":{"control":{"name":"form-control"},"form":null}}]',
		'forms-observed/swapped':
			'idle/forms | accepted | {"kind":"idle","source":{"kind":"forms","by":"control-1","status":"invalid","touched":false,"dirty":false,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[{"key":"required","message":""}],"control":{"name":"swapped-control"},"form":null},"commits":2} | [{"type":"bind-forms-events","source":"control-1","bound":{"control":{"name":"swapped-control"},"form":null}}]',
		'forms-observed/form-swapped':
			'idle/forms | accepted | {"kind":"idle","source":{"kind":"forms","by":"control-1","status":"invalid","touched":false,"dirty":false,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[{"key":"required","message":""}],"control":{"name":"form-control"},"form":{"name":"swapped-form"}},"commits":2} | [{"type":"bind-forms-events","source":"control-1","bound":{"control":{"name":"form-control"},"form":{"name":"swapped-form"}}}]',
		'forms-released': 'validating | ignored | {} | []',
		'forms-released/other': 'validating | ignored | {} | []',
		'form-submitted':
			'idle | accepted | {"kind":"idle","reveal":{"kind":"revealed","by":"submit"},"required":"enforced","commits":2} | [{"type":"read-validity","id":2,"value":"b","phase":"commit","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'form-submit-observed': 'validating | ignored | {} | []',
		'form-submit-observed/other': 'validating | ignored | {} | []',
		'form-reset': 'idle | accepted | {"kind":"idle","value":"","commits":2} | []',
		'forms-reset': 'validating | ignored | {} | []',
		'forms-reset/other': 'validating | ignored | {} | []',
		'validation-requested':
			'idle | accepted | {"kind":"idle","required":"enforced","commits":2} | [{"type":"read-validity","id":2,"value":"b","phase":"commit","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'validate-called':
			'idle | accepted | {"kind":"idle","required":"enforced","commits":2} | [{"type":"read-validity","id":2,"value":"b","phase":"commit","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'custom-validity-inspected':
			'validating | accepted | {} | [{"type":"set-custom-validity","message":"external","target":"","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'custom-validity-inspected/replaced': 'validating | ignored | {} | []',
		'custom-validity-inspected/stale':
			'validating | accepted | {} | [{"type":"set-custom-validity","message":"external","target":"","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'wait-elapsed': 'validating | ignored | {} | []',
		'submit-wait-ended': 'validating | ignored | {} | []',
		'validity-read': 'validating | ignored | {} | []',
		'validity-read/missing': 'validating | ignored | {} | []',
		'validity-read/mismatched': 'validating | ignored | {} | []',
		'validity-read/revalidate': 'validating | ignored | {} | []',
		'validity-read/revalidate/missing': 'validating | ignored | {} | []',
		'validity-read/revalidate/mismatched': 'validating | ignored | {} | []',
		'validity-read/resolved': 'validating | ignored | {} | []',
		'validity-read/stale': 'validating | ignored | {} | []',
		'validator-deferred':
			'validating/deferred | accepted | {"validity":{"kind":"pending"},"value":"a","deferred":true} | [{"type":"report-display"}]',
		'validator-deferred/stale': 'validating | ignored | {} | []',
		'validator-returned':
			'idle | accepted | {"kind":"idle","validity":{"kind":"valid"},"value":"a"} | [{"type":"report-display"}]',
		'validator-returned/errors':
			'idle/custom | accepted | {"kind":"idle","validity":{"kind":"invalid","flags":{"badInput":false,"customError":true,"patternMismatch":false,"rangeOverflow":false,"rangeUnderflow":false,"stepMismatch":false,"tooLong":false,"tooShort":false,"typeMismatch":false,"valueMissing":false},"errors":[{"key":"customError","message":"Taken"},{"key":"customError","message":"Too short"}]},"value":"a","custom":{"kind":"installed","message":"Taken\\nToo short","displaced":"","target":""}} | [{"type":"set-custom-validity","message":"Taken\\nToo short","target":"","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}},{"type":"report-display"}]',
		'validator-returned/stale': 'validating | ignored | {} | []',
		'validator-failed': 'idle | accepted | {"kind":"idle"} | []',
		'validator-failed/stale': 'validating | ignored | {} | []',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | []',
	},
	'validating/previous': {
		'name-input-changed': 'validating/previous | accepted | {"name":"user"} | [{"type":"report-name","name":"user"}]',
		'disabled-input-changed':
			'validating/previous | accepted | {"disabledByInput":true} | [{"type":"report-disabled","disabled":true},{"type":"report-display"}]',
		'invalid-input-changed': 'validating/previous | accepted | {"invalidInput":true} | []',
		'touched-input-changed': 'validating/previous | accepted | {"touchedInput":true} | []',
		'dirty-input-changed': 'validating/previous | accepted | {"dirtyInput":true,"required":"enforced"} | []',
		'validation-mode-input-changed': 'validating/previous | accepted | {"modeInput":"onChange"} | []',
		'validation-mode-input-changed/onBlur': 'validating/previous | accepted | {"modeInput":"onBlur"} | []',
		'validation-mode-input-changed/unset': 'validating/previous | ignored | {} | []',
		'show-errors-input-changed':
			'validating/previous | accepted | {"showsInput":"rule:onlyFocused"} | [{"type":"report-display"}]',
		'show-errors-input-changed/unset': 'validating/previous | ignored | {} | []',
		'debounce-input-changed': 'validating/previous | accepted | {"debounceInput":300} | []',
		'debounce-input-changed/unset': 'validating/previous | ignored | {} | []',
		'fieldset-disabled-changed':
			'validating/previous | accepted | {"fieldsetDisabled":true} | [{"type":"report-disabled","disabled":true},{"type":"report-display"}]',
		'fieldset-disabled-changed/off': 'validating/previous | ignored | {} | []',
		'form-errors-changed': 'validating/previous | accepted | {"formErrors":["Taken"]} | [{"type":"report-display"}]',
		'form-errors-changed/none': 'validating/previous | ignored | {} | []',
		'form-trigger-changed': 'validating/previous | accepted | {"formTrigger":{"kind":"mode","mode":"onBlur"}} | []',
		'form-trigger-changed/unset': 'validating/previous | ignored | {} | []',
		'control-registered': 'validating/previous | accepted | {"filled":true,"seen":"b"} | []',
		'control-registered/other':
			'idle/stacked | accepted | {"kind":"idle","filled":true,"seen":"b","control":{"kind":"registered","source":"control-2","formsBy":"control-2","name":null,"handle":"input","disabled":true,"invalid":true},"earlier":[{"entry":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false},"seen":"","filled":false}],"commits":2} | [{"type":"report-name","name":null}]',
		'control-registered/governed': 'validating/previous | ignored | {} | []',
		'control-registered/nested':
			'validating/previous | accepted | {"filled":true,"seen":"b","control":{"kind":"registered","source":"control-1","formsBy":"control-2","name":"email","handle":"input","disabled":false,"invalid":false}} | [{"type":"offer-forms-claim","except":"control-1"}]',
		'control-unregistered':
			'idle/invalid | accepted | {"kind":"idle","control":{"kind":"none"},"commits":2} | [{"type":"offer-forms-claim","except":"control-1"},{"type":"report-name","name":null}]',
		'control-unregistered/other': 'validating/previous | ignored | {} | []',
		'control-unregistered/unknown': 'validating/previous | ignored | {} | []',
		'control-renamed':
			'validating/previous | accepted | {"control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"mail","handle":"input","disabled":false,"invalid":false}} | [{"type":"report-name","name":"mail"}]',
		'control-renamed/other': 'validating/previous | ignored | {} | []',
		'control-renamed/other/same': 'validating/previous | ignored | {} | []',
		'control-disabled-changed':
			'validating/previous | accepted | {"control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":true,"invalid":false}} | []',
		'control-disabled-changed/other': 'validating/previous | ignored | {} | []',
		'control-invalid-changed':
			'validating/previous | accepted | {"control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":true}} | []',
		'control-invalid-changed/other': 'validating/previous | accepted | {"forced":["control-2"]} | []',
		'control-invalid-changed/other-cleared': 'validating/previous | ignored | {} | []',
		'control-focused': 'validating/previous | accepted | {"focus":{"kind":"focused","source":"control-1"}} | []',
		'control-focused/other': 'validating/previous | accepted | {"focus":{"kind":"focused","source":"control-2"}} | []',
		'control-focused/unknown':
			'validating/previous | accepted | {"focus":{"kind":"focused","source":"control-3"}} | []',
		'control-focused/governed': 'validating/previous | ignored | {} | []',
		'control-focus-released': 'validating/previous | ignored | {} | []',
		'control-focus-released/other': 'validating/previous | ignored | {} | []',
		'control-focus-released/governed': 'validating/previous | ignored | {} | []',
		'control-blurred': 'validating/previous | accepted | {"touched":true} | []',
		'control-blurred/other': 'validating/previous | ignored | {} | []',
		'control-blurred/unknown': 'validating/previous | ignored | {} | []',
		'control-blurred/governed': 'validating/previous | ignored | {} | []',
		'render-passed': 'validating/previous | ignored | {} | []',
		'render-passed/same': 'validating/previous | ignored | {} | []',
		'control-value-observed':
			'idle/invalid | accepted | {"kind":"idle","dirty":true,"filled":true,"required":"enforced","seen":"b","commits":2} | [{"type":"clear-form-error","name":"email"},{"type":"read-validity","id":2,"value":"b","phase":"revalidate","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'control-value-observed/same': 'validating/previous | ignored | {} | []',
		'control-value-observed/other': 'validating/previous | ignored | {} | []',
		'control-value-observed/other/same': 'validating/previous | ignored | {} | []',
		'control-value-dismissed': 'validating/previous | accepted | {"seen":"b"} | []',
		'control-value-dismissed/other': 'validating/previous | ignored | {} | []',
		'control-value-dismissed/unknown': 'validating/previous | ignored | {} | []',
		'control-value-changed':
			'idle/invalid | accepted | {"kind":"idle","dirty":true,"filled":true,"required":"enforced","seen":"b","commits":2} | [{"type":"clear-form-error","name":"email"},{"type":"read-validity","id":2,"value":"b","phase":"revalidate","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'control-value-changed/emptied': 'validating/previous | ignored | {} | []',
		'control-value-changed/other': 'validating/previous | ignored | {} | []',
		'control-value-changed/other/emptied': 'validating/previous | ignored | {} | []',
		'control-value-changed/unknown': 'validating/previous | ignored | {} | []',
		'control-committed':
			'idle/invalid | accepted | {"kind":"idle","touched":true,"commits":2} | [{"type":"read-validity","id":2,"value":"b","phase":"commit","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'control-committed/deferred':
			'committing | accepted | {"kind":"committing","touched":true,"commits":2} | [{"type":"await-submit"}]',
		'control-committed/other': 'validating/previous | ignored | {} | []',
		'control-committed/unknown': 'validating/previous | ignored | {} | []',
		'forms-observed':
			'idle/forms/touched | accepted | {"kind":"idle","touched":true,"dirty":true,"source":{"kind":"forms","by":"control-1","status":"invalid","touched":true,"dirty":true,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[{"key":"required","message":""}],"control":{"name":"form-control"},"form":null},"validity":{"kind":"unchecked"},"commits":2} | [{"type":"bind-forms-events","source":"control-1","bound":{"control":{"name":"form-control"},"form":null}},{"type":"report-display"}]',
		'forms-observed/valid':
			'idle/forms/touched | accepted | {"kind":"idle","touched":true,"dirty":true,"source":{"kind":"forms","by":"control-1","status":"valid","touched":true,"dirty":true,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[],"control":{"name":"form-control"},"form":null},"validity":{"kind":"unchecked"},"commits":2} | [{"type":"bind-forms-events","source":"control-1","bound":{"control":{"name":"form-control"},"form":null}},{"type":"report-display"}]',
		'forms-observed/disabled':
			'idle/forms | accepted | {"kind":"idle","source":{"kind":"forms","by":"control-1","status":"disabled","touched":false,"dirty":false,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[],"control":{"name":"form-control"},"form":null},"validity":{"kind":"unchecked"},"commits":2} | [{"type":"bind-forms-events","source":"control-1","bound":{"control":{"name":"form-control"},"form":null}},{"type":"report-disabled","disabled":true},{"type":"report-display"}]',
		'forms-observed/other': 'validating/previous | ignored | {} | []',
		'forms-observed/pristine':
			'idle/forms | accepted | {"kind":"idle","source":{"kind":"forms","by":"control-1","status":"invalid","touched":false,"dirty":false,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[{"key":"required","message":""}],"control":{"name":"form-control"},"form":null},"validity":{"kind":"unchecked"},"commits":2} | [{"type":"bind-forms-events","source":"control-1","bound":{"control":{"name":"form-control"},"form":null}},{"type":"report-display"}]',
		'forms-observed/swapped':
			'idle/forms | accepted | {"kind":"idle","source":{"kind":"forms","by":"control-1","status":"invalid","touched":false,"dirty":false,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[{"key":"required","message":""}],"control":{"name":"swapped-control"},"form":null},"validity":{"kind":"unchecked"},"commits":2} | [{"type":"bind-forms-events","source":"control-1","bound":{"control":{"name":"swapped-control"},"form":null}},{"type":"report-display"}]',
		'forms-observed/form-swapped':
			'idle/forms | accepted | {"kind":"idle","source":{"kind":"forms","by":"control-1","status":"invalid","touched":false,"dirty":false,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[{"key":"required","message":""}],"control":{"name":"form-control"},"form":{"name":"swapped-form"}},"validity":{"kind":"unchecked"},"commits":2} | [{"type":"bind-forms-events","source":"control-1","bound":{"control":{"name":"form-control"},"form":{"name":"swapped-form"}}},{"type":"report-display"}]',
		'forms-released': 'validating/previous | ignored | {} | []',
		'forms-released/other': 'validating/previous | ignored | {} | []',
		'form-submitted':
			'idle/invalid | accepted | {"kind":"idle","reveal":{"kind":"revealed","by":"submit"},"required":"enforced","commits":2} | [{"type":"read-validity","id":2,"value":"b","phase":"commit","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'form-submit-observed': 'validating/previous | ignored | {} | []',
		'form-submit-observed/other': 'validating/previous | ignored | {} | []',
		'form-reset':
			'idle | accepted | {"kind":"idle","validity":{"kind":"unchecked"},"value":"","commits":2} | [{"type":"report-display"}]',
		'forms-reset': 'validating/previous | ignored | {} | []',
		'forms-reset/other': 'validating/previous | ignored | {} | []',
		'validation-requested':
			'idle/invalid | accepted | {"kind":"idle","required":"enforced","commits":2} | [{"type":"read-validity","id":2,"value":"b","phase":"commit","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'validate-called':
			'idle/invalid | accepted | {"kind":"idle","required":"enforced","commits":2} | [{"type":"read-validity","id":2,"value":"b","phase":"commit","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'custom-validity-inspected':
			'validating/previous | accepted | {} | [{"type":"set-custom-validity","message":"external","target":"","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'custom-validity-inspected/replaced': 'validating/previous | ignored | {} | []',
		'custom-validity-inspected/stale':
			'validating/previous | accepted | {} | [{"type":"set-custom-validity","message":"external","target":"","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'wait-elapsed': 'validating/previous | ignored | {} | []',
		'submit-wait-ended': 'validating/previous | ignored | {} | []',
		'validity-read': 'validating/previous | ignored | {} | []',
		'validity-read/missing': 'validating/previous | ignored | {} | []',
		'validity-read/mismatched': 'validating/previous | ignored | {} | []',
		'validity-read/revalidate': 'validating/previous | ignored | {} | []',
		'validity-read/revalidate/missing': 'validating/previous | ignored | {} | []',
		'validity-read/revalidate/mismatched': 'validating/previous | ignored | {} | []',
		'validity-read/resolved': 'validating/previous | ignored | {} | []',
		'validity-read/stale': 'validating/previous | ignored | {} | []',
		'validator-deferred': 'validating/deferred | accepted | {"deferred":true} | []',
		'validator-deferred/stale': 'validating/previous | ignored | {} | []',
		'validator-returned':
			'idle | accepted | {"kind":"idle","validity":{"kind":"valid"},"value":"a"} | [{"type":"report-display"}]',
		'validator-returned/errors':
			'idle/custom | accepted | {"kind":"idle","validity":{"kind":"invalid","flags":{"badInput":false,"customError":true,"patternMismatch":false,"rangeOverflow":false,"rangeUnderflow":false,"stepMismatch":false,"tooLong":false,"tooShort":false,"typeMismatch":false,"valueMissing":false},"errors":[{"key":"customError","message":"Taken"},{"key":"customError","message":"Too short"}]},"value":"a","custom":{"kind":"installed","message":"Taken\\nToo short","displaced":"","target":""}} | [{"type":"set-custom-validity","message":"Taken\\nToo short","target":"","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}},{"type":"report-display"}]',
		'validator-returned/stale': 'validating/previous | ignored | {} | []',
		'validator-failed': 'idle/invalid | accepted | {"kind":"idle"} | []',
		'validator-failed/stale': 'validating/previous | ignored | {} | []',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | []',
	},
	'validating/deferred': {
		'name-input-changed': 'validating/deferred | accepted | {"name":"user"} | [{"type":"report-name","name":"user"}]',
		'disabled-input-changed':
			'validating/deferred | accepted | {"disabledByInput":true} | [{"type":"report-disabled","disabled":true},{"type":"report-display"}]',
		'invalid-input-changed': 'validating/deferred | accepted | {"invalidInput":true} | []',
		'touched-input-changed': 'validating/deferred | accepted | {"touchedInput":true} | []',
		'dirty-input-changed': 'validating/deferred | accepted | {"dirtyInput":true,"required":"enforced"} | []',
		'validation-mode-input-changed': 'validating/deferred | accepted | {"modeInput":"onChange"} | []',
		'validation-mode-input-changed/onBlur': 'validating/deferred | accepted | {"modeInput":"onBlur"} | []',
		'validation-mode-input-changed/unset': 'validating/deferred | ignored | {} | []',
		'show-errors-input-changed':
			'validating/deferred | accepted | {"showsInput":"rule:onlyFocused"} | [{"type":"report-display"}]',
		'show-errors-input-changed/unset': 'validating/deferred | ignored | {} | []',
		'debounce-input-changed': 'validating/deferred | accepted | {"debounceInput":300} | []',
		'debounce-input-changed/unset': 'validating/deferred | ignored | {} | []',
		'fieldset-disabled-changed':
			'validating/deferred | accepted | {"fieldsetDisabled":true} | [{"type":"report-disabled","disabled":true},{"type":"report-display"}]',
		'fieldset-disabled-changed/off': 'validating/deferred | ignored | {} | []',
		'form-errors-changed': 'validating/deferred | accepted | {"formErrors":["Taken"]} | [{"type":"report-display"}]',
		'form-errors-changed/none': 'validating/deferred | ignored | {} | []',
		'form-trigger-changed': 'validating/deferred | accepted | {"formTrigger":{"kind":"mode","mode":"onBlur"}} | []',
		'form-trigger-changed/unset': 'validating/deferred | ignored | {} | []',
		'control-registered': 'validating/deferred | accepted | {"filled":true,"seen":"b"} | []',
		'control-registered/other':
			'idle/stacked | accepted | {"kind":"idle","filled":true,"seen":"b","control":{"kind":"registered","source":"control-2","formsBy":"control-2","name":null,"handle":"input","disabled":true,"invalid":true},"earlier":[{"entry":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false},"seen":"","filled":false}],"commits":2} | [{"type":"report-name","name":null}]',
		'control-registered/governed': 'validating/deferred | ignored | {} | []',
		'control-registered/nested':
			'validating/deferred | accepted | {"filled":true,"seen":"b","control":{"kind":"registered","source":"control-1","formsBy":"control-2","name":"email","handle":"input","disabled":false,"invalid":false}} | [{"type":"offer-forms-claim","except":"control-1"}]',
		'control-unregistered':
			'idle | accepted | {"kind":"idle","control":{"kind":"none"},"commits":2} | [{"type":"offer-forms-claim","except":"control-1"},{"type":"report-name","name":null}]',
		'control-unregistered/other': 'validating/deferred | ignored | {} | []',
		'control-unregistered/unknown': 'validating/deferred | ignored | {} | []',
		'control-renamed':
			'validating/deferred | accepted | {"control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"mail","handle":"input","disabled":false,"invalid":false}} | [{"type":"report-name","name":"mail"}]',
		'control-renamed/other': 'validating/deferred | ignored | {} | []',
		'control-renamed/other/same': 'validating/deferred | ignored | {} | []',
		'control-disabled-changed':
			'validating/deferred | accepted | {"control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":true,"invalid":false}} | []',
		'control-disabled-changed/other': 'validating/deferred | ignored | {} | []',
		'control-invalid-changed':
			'validating/deferred | accepted | {"control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":true}} | []',
		'control-invalid-changed/other': 'validating/deferred | accepted | {"forced":["control-2"]} | []',
		'control-invalid-changed/other-cleared': 'validating/deferred | ignored | {} | []',
		'control-focused': 'validating/deferred | accepted | {"focus":{"kind":"focused","source":"control-1"}} | []',
		'control-focused/other': 'validating/deferred | accepted | {"focus":{"kind":"focused","source":"control-2"}} | []',
		'control-focused/unknown':
			'validating/deferred | accepted | {"focus":{"kind":"focused","source":"control-3"}} | []',
		'control-focused/governed': 'validating/deferred | ignored | {} | []',
		'control-focus-released': 'validating/deferred | ignored | {} | []',
		'control-focus-released/other': 'validating/deferred | ignored | {} | []',
		'control-focus-released/governed': 'validating/deferred | ignored | {} | []',
		'control-blurred': 'validating/deferred | accepted | {"touched":true} | []',
		'control-blurred/other': 'validating/deferred | ignored | {} | []',
		'control-blurred/unknown': 'validating/deferred | ignored | {} | []',
		'control-blurred/governed': 'validating/deferred | ignored | {} | []',
		'render-passed': 'validating/deferred | ignored | {} | []',
		'render-passed/same': 'validating/deferred | ignored | {} | []',
		'control-value-observed':
			'idle | accepted | {"kind":"idle","dirty":true,"filled":true,"required":"enforced","seen":"b","commits":2} | [{"type":"clear-form-error","name":"email"}]',
		'control-value-observed/same': 'validating/deferred | ignored | {} | []',
		'control-value-observed/other': 'validating/deferred | ignored | {} | []',
		'control-value-observed/other/same': 'validating/deferred | ignored | {} | []',
		'control-value-dismissed': 'validating/deferred | accepted | {"seen":"b"} | []',
		'control-value-dismissed/other': 'validating/deferred | ignored | {} | []',
		'control-value-dismissed/unknown': 'validating/deferred | ignored | {} | []',
		'control-value-changed':
			'idle | accepted | {"kind":"idle","dirty":true,"filled":true,"required":"enforced","seen":"b","commits":2} | [{"type":"clear-form-error","name":"email"}]',
		'control-value-changed/emptied': 'validating/deferred | ignored | {} | []',
		'control-value-changed/other': 'validating/deferred | ignored | {} | []',
		'control-value-changed/other/emptied': 'validating/deferred | ignored | {} | []',
		'control-value-changed/unknown': 'validating/deferred | ignored | {} | []',
		'control-committed':
			'idle | accepted | {"kind":"idle","touched":true,"commits":2} | [{"type":"read-validity","id":2,"value":"b","phase":"commit","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'control-committed/deferred':
			'committing | accepted | {"kind":"committing","touched":true,"commits":2} | [{"type":"await-submit"}]',
		'control-committed/other': 'validating/deferred | ignored | {} | []',
		'control-committed/unknown': 'validating/deferred | ignored | {} | []',
		'forms-observed':
			'idle/forms/touched | accepted | {"kind":"idle","touched":true,"dirty":true,"source":{"kind":"forms","by":"control-1","status":"invalid","touched":true,"dirty":true,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[{"key":"required","message":""}],"control":{"name":"form-control"},"form":null},"validity":{"kind":"unchecked"},"commits":2} | [{"type":"bind-forms-events","source":"control-1","bound":{"control":{"name":"form-control"},"form":null}},{"type":"report-display"}]',
		'forms-observed/valid':
			'idle/forms/touched | accepted | {"kind":"idle","touched":true,"dirty":true,"source":{"kind":"forms","by":"control-1","status":"valid","touched":true,"dirty":true,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[],"control":{"name":"form-control"},"form":null},"validity":{"kind":"unchecked"},"commits":2} | [{"type":"bind-forms-events","source":"control-1","bound":{"control":{"name":"form-control"},"form":null}},{"type":"report-display"}]',
		'forms-observed/disabled':
			'idle/forms | accepted | {"kind":"idle","source":{"kind":"forms","by":"control-1","status":"disabled","touched":false,"dirty":false,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[],"control":{"name":"form-control"},"form":null},"validity":{"kind":"unchecked"},"commits":2} | [{"type":"bind-forms-events","source":"control-1","bound":{"control":{"name":"form-control"},"form":null}},{"type":"report-disabled","disabled":true},{"type":"report-display"}]',
		'forms-observed/other': 'validating/deferred | ignored | {} | []',
		'forms-observed/pristine':
			'idle/forms | accepted | {"kind":"idle","source":{"kind":"forms","by":"control-1","status":"invalid","touched":false,"dirty":false,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[{"key":"required","message":""}],"control":{"name":"form-control"},"form":null},"validity":{"kind":"unchecked"},"commits":2} | [{"type":"bind-forms-events","source":"control-1","bound":{"control":{"name":"form-control"},"form":null}},{"type":"report-display"}]',
		'forms-observed/swapped':
			'idle/forms | accepted | {"kind":"idle","source":{"kind":"forms","by":"control-1","status":"invalid","touched":false,"dirty":false,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[{"key":"required","message":""}],"control":{"name":"swapped-control"},"form":null},"validity":{"kind":"unchecked"},"commits":2} | [{"type":"bind-forms-events","source":"control-1","bound":{"control":{"name":"swapped-control"},"form":null}},{"type":"report-display"}]',
		'forms-observed/form-swapped':
			'idle/forms | accepted | {"kind":"idle","source":{"kind":"forms","by":"control-1","status":"invalid","touched":false,"dirty":false,"submitted":false,"filled":false,"matched":null,"tracksSubmit":true,"errors":[{"key":"required","message":""}],"control":{"name":"form-control"},"form":{"name":"swapped-form"}},"validity":{"kind":"unchecked"},"commits":2} | [{"type":"bind-forms-events","source":"control-1","bound":{"control":{"name":"form-control"},"form":{"name":"swapped-form"}}},{"type":"report-display"}]',
		'forms-released': 'validating/deferred | ignored | {} | []',
		'forms-released/other': 'validating/deferred | ignored | {} | []',
		'form-submitted':
			'idle | accepted | {"kind":"idle","reveal":{"kind":"revealed","by":"submit"},"required":"enforced","commits":2} | [{"type":"read-validity","id":2,"value":"b","phase":"commit","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'form-submit-observed': 'validating/deferred | ignored | {} | []',
		'form-submit-observed/other': 'validating/deferred | ignored | {} | []',
		'form-reset':
			'idle | accepted | {"kind":"idle","validity":{"kind":"unchecked"},"value":"","commits":2} | [{"type":"report-display"}]',
		'forms-reset': 'validating/deferred | ignored | {} | []',
		'forms-reset/other': 'validating/deferred | ignored | {} | []',
		'validation-requested':
			'idle | accepted | {"kind":"idle","required":"enforced","commits":2} | [{"type":"read-validity","id":2,"value":"b","phase":"commit","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'validate-called':
			'idle | accepted | {"kind":"idle","required":"enforced","commits":2} | [{"type":"read-validity","id":2,"value":"b","phase":"commit","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'custom-validity-inspected':
			'validating/deferred | accepted | {} | [{"type":"set-custom-validity","message":"external","target":"","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'custom-validity-inspected/replaced': 'validating/deferred | ignored | {} | []',
		'custom-validity-inspected/stale':
			'validating/deferred | accepted | {} | [{"type":"set-custom-validity","message":"external","target":"","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}}]',
		'wait-elapsed': 'validating/deferred | ignored | {} | []',
		'submit-wait-ended': 'validating/deferred | ignored | {} | []',
		'validity-read': 'validating/deferred | ignored | {} | []',
		'validity-read/missing': 'validating/deferred | ignored | {} | []',
		'validity-read/mismatched': 'validating/deferred | ignored | {} | []',
		'validity-read/revalidate': 'validating/deferred | ignored | {} | []',
		'validity-read/revalidate/missing': 'validating/deferred | ignored | {} | []',
		'validity-read/revalidate/mismatched': 'validating/deferred | ignored | {} | []',
		'validity-read/resolved': 'validating/deferred | ignored | {} | []',
		'validity-read/stale': 'validating/deferred | ignored | {} | []',
		'validator-deferred': 'validating/deferred | ignored | {} | []',
		'validator-deferred/stale': 'validating/deferred | ignored | {} | []',
		'validator-returned': 'idle | accepted | {"kind":"idle","validity":{"kind":"valid"}} | [{"type":"report-display"}]',
		'validator-returned/errors':
			'idle/custom | accepted | {"kind":"idle","validity":{"kind":"invalid","flags":{"badInput":false,"customError":true,"patternMismatch":false,"rangeOverflow":false,"rangeUnderflow":false,"stepMismatch":false,"tooLong":false,"tooShort":false,"typeMismatch":false,"valueMissing":false},"errors":[{"key":"customError","message":"Taken"},{"key":"customError","message":"Too short"}]},"custom":{"kind":"installed","message":"Taken\\nToo short","displaced":"","target":""}} | [{"type":"set-custom-validity","message":"Taken\\nToo short","target":"","control":{"kind":"registered","source":"control-1","formsBy":"control-1","name":"email","handle":"input","disabled":false,"invalid":false}},{"type":"report-display"}]',
		'validator-returned/stale': 'validating/deferred | ignored | {} | []',
		'validator-failed': 'idle | accepted | {"kind":"idle"} | []',
		'validator-failed/stale': 'validating/deferred | ignored | {} | []',
		destroyed: 'destroyed | accepted | {"kind":"destroyed"} | []',
	},
	destroyed: {
		'name-input-changed': 'destroyed | ignored | {} | []',
		'disabled-input-changed': 'destroyed | ignored | {} | []',
		'invalid-input-changed': 'destroyed | ignored | {} | []',
		'touched-input-changed': 'destroyed | ignored | {} | []',
		'dirty-input-changed': 'destroyed | ignored | {} | []',
		'validation-mode-input-changed': 'destroyed | ignored | {} | []',
		'validation-mode-input-changed/onBlur': 'destroyed | ignored | {} | []',
		'validation-mode-input-changed/unset': 'destroyed | ignored | {} | []',
		'show-errors-input-changed': 'destroyed | ignored | {} | []',
		'show-errors-input-changed/unset': 'destroyed | ignored | {} | []',
		'debounce-input-changed': 'destroyed | ignored | {} | []',
		'debounce-input-changed/unset': 'destroyed | ignored | {} | []',
		'fieldset-disabled-changed': 'destroyed | ignored | {} | []',
		'fieldset-disabled-changed/off': 'destroyed | ignored | {} | []',
		'form-errors-changed': 'destroyed | ignored | {} | []',
		'form-errors-changed/none': 'destroyed | ignored | {} | []',
		'form-trigger-changed': 'destroyed | ignored | {} | []',
		'form-trigger-changed/unset': 'destroyed | ignored | {} | []',
		'control-registered': 'destroyed | ignored | {} | []',
		'control-registered/other': 'destroyed | ignored | {} | []',
		'control-registered/governed': 'destroyed | ignored | {} | []',
		'control-registered/nested': 'destroyed | ignored | {} | []',
		'control-unregistered': 'destroyed | ignored | {} | []',
		'control-unregistered/other': 'destroyed | ignored | {} | []',
		'control-unregistered/unknown': 'destroyed | ignored | {} | []',
		'control-renamed': 'destroyed | ignored | {} | []',
		'control-renamed/other': 'destroyed | ignored | {} | []',
		'control-renamed/other/same': 'destroyed | ignored | {} | []',
		'control-disabled-changed': 'destroyed | ignored | {} | []',
		'control-disabled-changed/other': 'destroyed | ignored | {} | []',
		'control-invalid-changed': 'destroyed | ignored | {} | []',
		'control-invalid-changed/other': 'destroyed | ignored | {} | []',
		'control-invalid-changed/other-cleared': 'destroyed | ignored | {} | []',
		'control-focused': 'destroyed | ignored | {} | []',
		'control-focused/other': 'destroyed | ignored | {} | []',
		'control-focused/unknown': 'destroyed | ignored | {} | []',
		'control-focused/governed': 'destroyed | ignored | {} | []',
		'control-focus-released': 'destroyed | ignored | {} | []',
		'control-focus-released/other': 'destroyed | ignored | {} | []',
		'control-focus-released/governed': 'destroyed | ignored | {} | []',
		'control-blurred': 'destroyed | ignored | {} | []',
		'control-blurred/other': 'destroyed | ignored | {} | []',
		'control-blurred/unknown': 'destroyed | ignored | {} | []',
		'control-blurred/governed': 'destroyed | ignored | {} | []',
		'render-passed': 'destroyed | ignored | {} | []',
		'render-passed/same': 'destroyed | ignored | {} | []',
		'control-value-observed': 'destroyed | ignored | {} | []',
		'control-value-observed/same': 'destroyed | ignored | {} | []',
		'control-value-observed/other': 'destroyed | ignored | {} | []',
		'control-value-observed/other/same': 'destroyed | ignored | {} | []',
		'control-value-dismissed': 'destroyed | ignored | {} | []',
		'control-value-dismissed/other': 'destroyed | ignored | {} | []',
		'control-value-dismissed/unknown': 'destroyed | ignored | {} | []',
		'control-value-changed': 'destroyed | ignored | {} | []',
		'control-value-changed/emptied': 'destroyed | ignored | {} | []',
		'control-value-changed/other': 'destroyed | ignored | {} | []',
		'control-value-changed/other/emptied': 'destroyed | ignored | {} | []',
		'control-value-changed/unknown': 'destroyed | ignored | {} | []',
		'control-committed': 'destroyed | ignored | {} | []',
		'control-committed/deferred': 'destroyed | ignored | {} | []',
		'control-committed/other': 'destroyed | ignored | {} | []',
		'control-committed/unknown': 'destroyed | ignored | {} | []',
		'forms-observed': 'destroyed | ignored | {} | []',
		'forms-observed/valid': 'destroyed | ignored | {} | []',
		'forms-observed/disabled': 'destroyed | ignored | {} | []',
		'forms-observed/other': 'destroyed | ignored | {} | []',
		'forms-observed/pristine': 'destroyed | ignored | {} | []',
		'forms-observed/swapped': 'destroyed | ignored | {} | []',
		'forms-observed/form-swapped': 'destroyed | ignored | {} | []',
		'forms-released': 'destroyed | ignored | {} | []',
		'forms-released/other': 'destroyed | ignored | {} | []',
		'form-submitted': 'destroyed | ignored | {} | []',
		'form-submit-observed': 'destroyed | ignored | {} | []',
		'form-submit-observed/other': 'destroyed | ignored | {} | []',
		'form-reset': 'destroyed | ignored | {} | []',
		'forms-reset': 'destroyed | ignored | {} | []',
		'forms-reset/other': 'destroyed | ignored | {} | []',
		'validation-requested': 'destroyed | ignored | {} | []',
		'validate-called': 'destroyed | ignored | {} | []',
		'custom-validity-inspected': 'destroyed | ignored | {} | []',
		'custom-validity-inspected/replaced': 'destroyed | ignored | {} | []',
		'custom-validity-inspected/stale': 'destroyed | ignored | {} | []',
		'wait-elapsed': 'destroyed | ignored | {} | []',
		'submit-wait-ended': 'destroyed | ignored | {} | []',
		'validity-read': 'destroyed | ignored | {} | []',
		'validity-read/missing': 'destroyed | ignored | {} | []',
		'validity-read/mismatched': 'destroyed | ignored | {} | []',
		'validity-read/revalidate': 'destroyed | ignored | {} | []',
		'validity-read/revalidate/missing': 'destroyed | ignored | {} | []',
		'validity-read/revalidate/mismatched': 'destroyed | ignored | {} | []',
		'validity-read/resolved': 'destroyed | ignored | {} | []',
		'validity-read/stale': 'destroyed | ignored | {} | []',
		'validator-deferred': 'destroyed | ignored | {} | []',
		'validator-deferred/stale': 'destroyed | ignored | {} | []',
		'validator-returned': 'destroyed | ignored | {} | []',
		'validator-returned/errors': 'destroyed | ignored | {} | []',
		'validator-returned/stale': 'destroyed | ignored | {} | []',
		'validator-failed': 'destroyed | ignored | {} | []',
		'validator-failed/stale': 'destroyed | ignored | {} | []',
		destroyed: 'destroyed | ignored | {} | []',
	},
};

function declared(source: string, union: string, discriminant: string): string[] {
	const typed = source.indexOf(`export type ${union}`);
	const start = typed === -1 ? source.indexOf(`export interface ${union}`) : typed;
	if (start === -1) throw new Error(`${union} is not declared in brn-field-model.ts`);
	const end = source.indexOf('\n\n', start);
	const block = source.slice(start, end === -1 ? undefined : end);
	const found = [...block.matchAll(new RegExp(`\\b${discriminant}: '([^']+)'`, 'g'))].map((match) => match[1] ?? '');
	return [...new Set(found)].sort();
}

function typeOf(column: string): string {
	return column.split('/')[0] ?? column;
}

function run(start: TestState, events: readonly TestEvent[], under: BrnFieldContext = context): TestState {
	return events.reduce((state, event) => nextBrnFieldState(state, event, under).state, start);
}

describe('field transition table', () => {
	for (const row of Object.keys(table) as Row[]) {
		describe(row, () => {
			for (const column of Object.keys(table[row]) as ColumnName[]) {
				test(column, () => {
					expect(outcomeOf(row, column)).toBe(table[row][column]);
				});
			}
		});
	}

	describe('coverage', () => {
		let stateKinds: string[] = [];
		let sourceKinds: string[] = [];
		let validityKinds: string[] = [];
		let customKinds: string[] = [];
		let eventTypes: string[] = [];

		it('reads the declared kinds and event types', async () => {
			const source = await commands.readFile('field-next/src/lib/model/brn-field-model.ts');
			stateKinds = [
				...declared(source, 'BrnFieldState', 'kind'),
				...declared(source, 'BrnFieldIdle', 'kind'),
				...declared(source, 'BrnFieldDebouncing', 'kind'),
				...declared(source, 'BrnFieldValidating', 'kind'),
			].sort();
			sourceKinds = declared(source, 'BrnFieldSource', 'kind');
			validityKinds = declared(source, 'BrnFieldVerdict =', 'kind');
			customKinds = declared(source, 'BrnFieldCustomValidity', 'kind');
			eventTypes = declared(source, 'BrnFieldEvent', 'type');
			expect(eventTypes.length).toBeGreaterThan(0);
		});

		it('has a row for every state kind, every source and every validation mode', () => {
			const rows = Object.keys(table);
			expect(stateKinds).toEqual(['debouncing', 'destroyed', 'idle', 'validating']);
			for (const kind of stateKinds) expect(rows).toContain(kind);
			expect(sourceKinds).toEqual(['forms', 'native']);
			expect(rows).toContain('idle/forms');
			expect(rows).toContain('idle/forms/touched');
			expect(rows).toContain('idle/onBlur');
			expect(rows).toContain('idle/onChange');
			expect(rows).toContain('idle/onChange/debounced');
			expect(rows).toContain('idle/forms/untracked');
			expect(rows).toContain('idle/forms/revealed');
		});

		it('has a row for a shown error, an installed custom error and a deferred validator', () => {
			const rows = Object.keys(table);
			expect(validityKinds).toEqual(['invalid', 'pending', 'unchecked', 'valid']);
			expect(rows).toContain('idle/invalid');
			expect(customKinds).toEqual(['installed', 'none']);
			expect(rows).toContain('idle/custom');
			expect(rows).toContain('validating/deferred');
			expect(rows).toContain('idle/settling');
			expect(rows).toContain('idle/rule');
		});

		it('has a representative state of the right kind for every row', () => {
			expect(Object.entries(starts).map(([row, state]) => [row, rowOf(state)])).toEqual(
				Object.keys(starts).map((row) => [row, row]),
			);
		});

		it('has a column for every event type, and every row has every column', () => {
			expect([...new Set(Object.keys(columns).map(typeOf))].sort()).toEqual(eventTypes);
			expect(Object.entries(columns).map(([column, sent]) => [column, sent.type])).toEqual(
				Object.keys(columns).map((column) => [column, typeOf(column)]),
			);
			for (const row of Object.keys(table) as Row[]) expect(Object.keys(table[row])).toEqual(Object.keys(columns));
		});
	});
});

describe('a field that validates natively', () => {
	it('reports a missing value only once the field was changed or submitted', () => {
		const untouched = run(idle, [{ type: 'validity-read', id: 1, value: '', phase: 'commit', native: missing }]);
		expect(untouched).toMatchObject({ validity: { kind: 'valid' } });
		const submitted = run(idle, [
			{ type: 'form-submitted', value: '' },
			{ type: 'validity-read', id: 2, value: '', phase: 'commit', native: missing },
			{ type: 'validator-returned', id: 2, errors: [], native: missing },
		]);
		expect(submitted).toMatchObject({
			reveal: { kind: 'revealed', by: 'submit' },
			validity: { kind: 'invalid', errors: [{ key: 'valueMissing', message: 'Fill out this field' }] },
		});
	});

	it('drops the result of a validator that a later change overtook', () => {
		const state = run(idle, [
			{ type: 'validation-requested', value: 'a' },
			{ type: 'validity-read', id: 2, value: 'a', phase: 'commit', native: present },
			{ type: 'control-value-changed', source: SOURCE, value: 'ab', filled: true },
			{ type: 'validator-returned', id: 2, errors: ['Taken'], native: present },
		]);
		expect(state).toMatchObject({ kind: 'idle', validity: { kind: 'unchecked' }, commits: 3 });
	});

	it('keeps a rejected validator from retiring the state it published', () => {
		const state = run(idle, [
			{ type: 'validation-requested', value: 'a' },
			{ type: 'validity-read', id: 2, value: 'a', phase: 'commit', native: present },
			{ type: 'validator-deferred', id: 2, native: present },
			{ type: 'validator-failed', id: 2 },
		]);
		expect(state).toMatchObject({ kind: 'idle', validity: { kind: 'pending' } });
	});

	it('validates on blur when the form above it says so and the field says nothing', () => {
		const step = nextBrnFieldState(
			idle,
			{ type: 'control-blurred', source: SOURCE, role: 'own', value: 'a' },
			{ ...context, trigger: { kind: 'mode', mode: 'onBlur' } },
		);
		expect(step.commands).toMatchObject([
			{ type: 'read-validity', phase: 'commit', value: 'a' },
			{ type: 'await-render' },
		]);
	});

	it('validates nothing for a control that has no field around it', () => {
		const step = nextBrnFieldState(idle, { type: 'form-submitted', value: '' }, ignoring);
		expect(step.commands).toEqual([]);
		expect(step.state).toMatchObject({ reveal: { kind: 'revealed', by: 'submit' }, validity: { kind: 'unchecked' } });
	});

	it('is not valid or invalid while its fieldset is disabled, unless the application says invalid', () => {
		const invalid = starts['idle/invalid'];
		expect(brnFieldFacts(invalid, context).valid).toBe(false);
		expect(brnFieldFacts({ ...invalid, fieldsetDisabled: true }, context)).toMatchObject({
			disabled: true,
			valid: null,
		});
		expect(brnFieldFacts({ ...invalid, fieldsetDisabled: true, formErrors: ['Taken'] }, context).valid).toBe(false);
	});
});

const FORMS_CONTROL = { name: 'control' } as const;

describe('a field whose validity Angular forms own', () => {
	const base = context;
	const invalid = {
		status: 'invalid',
		touched: false,
		dirty: false,
		submitted: false,
		filled: false,
		matched: null,
		tracksSubmit: true,
		errors: [{ key: 'required', message: '' }],
		control: FORMS_CONTROL,
		form: null,
	} as const;

	it('shows the error once touched or once the form was submitted, on blur mode', () => {
		const context = { ...base, trigger: { kind: 'mode', mode: 'onBlur' } } as const;
		const bound = run(idle, [{ type: 'forms-observed', source: SOURCE, facts: invalid }]);
		expect(brnFieldValidityOf(bound, context)).toEqual({ kind: 'unchecked' });
		const touched = run(bound, [{ type: 'forms-observed', source: SOURCE, facts: { ...invalid, touched: true } }]);
		expect(brnFieldValidityOf(touched, context)).toMatchObject({ kind: 'invalid', flags: { valueMissing: true } });
		const submitted = run(bound, [{ type: 'forms-observed', source: SOURCE, facts: { ...invalid, submitted: true } }]);
		expect(brnFieldValidityOf(submitted, context).kind).toBe('invalid');
		const reset = run(submitted, [{ type: 'forms-observed', source: SOURCE, facts: invalid }]);
		expect(brnFieldValidityOf(reset, context)).toEqual({ kind: 'unchecked' });
	});

	it('shows the error only after a submit on submit mode, and once dirty on change mode', () => {
		const touched = run(idle, [{ type: 'forms-observed', source: SOURCE, facts: { ...invalid, touched: true } }]);
		expect(brnFieldValidityOf(touched, { ...context, trigger: { kind: 'mode', mode: 'onSubmit' } }).kind).toBe(
			'unchecked',
		);
		expect(brnFieldValidityOf(touched, { ...context, trigger: { kind: 'mode', mode: 'onChange' } }).kind).toBe(
			'unchecked',
		);
		const dirty = run(idle, [{ type: 'forms-observed', source: SOURCE, facts: { ...invalid, dirty: true } }]);
		expect(brnFieldValidityOf(dirty, { ...context, trigger: { kind: 'mode', mode: 'onChange' } }).kind).toBe('invalid');
		expect(brnFieldValidityOf(dirty, { ...context, trigger: { kind: 'mode', mode: 'onBlur' } }).kind).toBe('unchecked');
		const submitted = run(touched, [{ type: 'form-submitted', value: '' }]);
		expect(brnFieldValidityOf(submitted, { ...context, trigger: { kind: 'mode', mode: 'onSubmit' } }).kind).toBe(
			'invalid',
		);
	});

	it('forgets the submit of its form when the forms library resets the control, and only then', () => {
		const pristine = run(idle, [
			{ type: 'forms-observed', source: SOURCE, facts: { ...invalid, touched: true } },
			{ type: 'form-submitted', value: '' },
			{ type: 'forms-observed', source: SOURCE, facts: invalid },
		]);
		expect(pristine).toMatchObject({ reveal: { kind: 'revealed', by: 'submit' } });
		const state = run(pristine, [{ type: 'forms-reset', source: SOURCE }]);
		expect(state).toMatchObject({ reveal: { kind: 'hidden' } });
		expect(brnFieldValidityOf(state, context)).toEqual({ kind: 'unchecked' });
	});

	it('shows by the rule it was given, whatever the mode', () => {
		const shows: BrnFieldContext = {
			...base,
			trigger: { kind: 'rule', shows: (field: BrnFieldSnapshot) => field.invalid && field.focused },
		};
		const bound = run(idle, [
			{ type: 'forms-observed', source: SOURCE, facts: { ...invalid, touched: true, submitted: true } },
		]);
		expect(brnFieldValidityOf(bound, shows).kind).toBe('unchecked');
		const focused = run(bound, [{ type: 'control-focused', source: SOURCE, role: 'own' }]);
		expect(brnFieldValidityOf(focused, shows).kind).toBe('invalid');
		expect(brnFieldSnapshot(focused, shows)).toMatchObject({ invalid: true, submitted: true, errors: ['required'] });
	});

	it('shows by the answer of a 1.x error state matcher when the adapter passed one on', () => {
		const matched = run(idle, [{ type: 'forms-observed', source: SOURCE, facts: { ...invalid, matched: true } }]);
		expect(brnFieldValidityOf(matched, context).kind).toBe('invalid');
		const unmatched = run(idle, [
			{ type: 'forms-observed', source: SOURCE, facts: { ...invalid, touched: true, submitted: true, matched: false } },
		]);
		expect(brnFieldValidityOf(unmatched, context).kind).toBe('unchecked');
	});

	it('mirrors a pending async validator as pending, and maps validator keys onto the native flags', () => {
		const context = { ...base, trigger: { kind: 'mode', mode: 'onBlur' } } as const;
		const pending = run(idle, [
			{ type: 'forms-observed', source: SOURCE, facts: { ...invalid, status: 'pending', dirty: true, errors: [] } },
		]);
		expect(brnFieldValidityOf(pending, { ...context, trigger: { kind: 'mode', mode: 'onChange' } })).toEqual({
			kind: 'pending',
		});
		const mixed = run(idle, [
			{
				type: 'forms-observed',
				source: SOURCE,
				facts: {
					...invalid,
					touched: true,
					errors: [
						{ key: 'minlength', message: '' },
						{ key: 'email', message: 'Not an email' },
						{ key: 'taken', message: 'Taken' },
					],
				},
			},
		]);
		expect(brnFieldValidityOf(mixed, context)).toMatchObject({
			kind: 'invalid',
			flags: { tooShort: true, typeMismatch: true, customError: true, valueMissing: false },
		});
	});

	it('shows the verdict at once when validation is requested', () => {
		const state = run(idle, [
			{ type: 'forms-observed', source: SOURCE, facts: invalid },
			{ type: 'validation-requested', value: '' },
		]);
		expect(brnFieldValidityOf(state, context).kind).toBe('invalid');
	});
});
