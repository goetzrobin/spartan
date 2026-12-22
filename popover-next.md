# popover-next

[All checks](README.md)

## ✅ popover-next--detached-triggers › each trigger outside the popover opens the one popup next to itself, with its payload [detached-conformance-5]

<img width="480" alt="screenshot" src="25c1c200044cff5b.png">

## ✅ popover-next--cancel-close-signal-form › with a dirty form, outside presses and Escape are cancelled, and Save closes

<img width="480" alt="screenshot" src="efdc91d27d6b209d.png">

## ✅ popover-next--cancel-close-signal-form › with a pristine form, an outside press closes it, also after a save

<img width="480" alt="screenshot" src="6e6752c0dfac527c.png">

## ✅ popover-next--cancel-close-reactive-form › with a dirty form, outside presses and Escape are cancelled, and Save closes

<img width="480" alt="screenshot" src="3a4e376fea6a8307.png">

## ✅ popover-next--cancel-close-reactive-form › with a pristine form, an outside press closes it, also after a save

<img width="480" alt="screenshot" src="7d54a96f8d9ebe47.png">

## ✅ popover-next--cancel-close-template-form › with a dirty form, outside presses and Escape are cancelled, and Save closes

<img width="480" alt="screenshot" src="942535aca478f480.png">

## ✅ popover-next--cancel-close-template-form › with a pristine form, an outside press closes it, also after a save

<img width="480" alt="screenshot" src="67c7c454066be364.png">

## ✅ popover-next--cancel-close-signal-form, the field binding › a signal-form field inside the moved content binds both ways [ngp-55]

<img width="480" alt="screenshot" src="f277d2409dbbe899.png">

## ✅ popover-next--hover › opens after the delay, not before

<img width="480" alt="screenshot" src="7e422a073da388e3.png">

## ✅ popover-next--hover › stays open while the pointer crosses into the popup

<img width="480" alt="screenshot" src="a063c6f007b2e32d.png">

## ✅ popover-next--hover › closes after closeDelay once the pointer leaves

<img width="480" alt="screenshot" src="a0e4b946f267774b.png">

## ✅ popover-next--hover › a click on the trigger keeps it open after the pointer leaves

<img width="480" alt="screenshot" src="6c63ffe26c94d40a.png">

## ✅ popover-next--hover › a touch pointer entering the trigger does not open it

<img width="480" alt="screenshot" src="b8055a1f58db7713.png">

## ✅ popover-next server rendering and hydration › the server leaves the defaultOpen popup out and marks the trigger open [ng-23]

<img width="480" alt="screenshot" src="c8c294b422d42cba.png">

## ✅ popover-next server rendering and hydration › the page hydrates without errors, then shows the popup its trigger points at, with the server ids [ng-22, ng-23]

<img width="480" alt="screenshot" src="e8e4032de68adcf8.png">

## ✅ popover-next recycled rows › follow: the popup stays with its row, hidden while the row is scrolled out

<img width="480" alt="screenshot" src="e119b22db5eb8506.png">

## ✅ popover-next recycled rows › close: scrolling closes the popup when its button moves to another row

<img width="480" alt="screenshot" src="d7f5b783ff828207.png">

## ✅ popover-next tanstack users › keyed by position, follow: the open menu moves down with its user when a signup arrives

<img width="480" alt="screenshot" src="03c3bb4f00e8f661.png">

## ✅ popover-next tanstack users › keyed by position, follow: deleting the open user hides the menu

<img width="480" alt="screenshot" src="752b802bbd694eef.png">

## ✅ popover-next tanstack users › keyed by position, close: a new signup closes the open menu

<img width="480" alt="screenshot" src="ede21eaee1869a20.png">

## ✅ popover-next tanstack users › keyed by user: the menu moves down with its user

<img width="480" alt="screenshot" src="617de6eff64cec38.png">

## ✅ popover-next--near-viewport-edge › keeps content at its own width rather than squeezing it into the space left [old-pop-22]

<img width="480" alt="screenshot" src="58066a441ac297f4.png">

## ✅ popover-next--near-viewport-edge › follows a trigger that scrolls out of view instead of holding itself against the edge [old-pop-23]

<img width="480" alt="screenshot" src="8272f5267d284bf4.png">

## ✅ popover-next--close-on-scroll › closes when the page scrolls [ngp-60, old-pop-24]

<img width="480" alt="screenshot" src="7533fd67d0fca2a3.png">

## ✅ popover-next--scroll-container › keeps the panel on its trigger when the enclosing container scrolls [old-pop-25]

<img width="480" alt="screenshot" src="56308be13e72554e.png">

## ✅ popover-next--near-viewport-edge with a real scrollbar beside it › a press on a vertical scrollbar sends no click and closes nothing, a press on its padding closes

<img width="480" alt="screenshot" src="79c406307d1a5a0a.png">

## ✅ popover-next--near-viewport-edge with a real scrollbar beside it › a press on a horizontal scrollbar sends no click and closes nothing, a press on its padding closes

<img width="480" alt="screenshot" src="70f9dddd5c93a95c.png">

## ✅ compared on 1.x and next: 1.x › centred content too wide for the edge moves inward and keeps its width (spartan-ng/spartan#1866)

```
Error: expect(received).toBeCloseTo(expected, precision)

Expected: 560
Received: 141

Expected precision:    0
Expected difference: < 0.5
Received difference:   419

  28 | 			const box = await dialog.boundingBox();
  29 | 			const viewport = page.viewportSize();
> 30 | 			expect(box?.width).toBeCloseTo(560, 0);
```

<img width="480" alt="screenshot" src="ea528633c1ebe24c.png">

## ✅ compared on 1.x and next: 1.x › a card can be the trigger, from the mouse and the keyboard (spartan-ng/spartan#1781)

```
Error: expect(locator).toBeVisible() failed

Locator: getByRole('dialog')
Expected: visible
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" getByRole('dialog') with timeout 5000ms
  - waiting for getByRole('dialog')


```

<img width="480" alt="screenshot" src="239ee77f4b1fc069.png">

## ✅ compared on 1.x and next: next › centred content too wide for the edge moves inward and keeps its width (spartan-ng/spartan#1866)

<img width="480" alt="screenshot" src="baa194348ba0ed5a.png">

## ✅ compared on 1.x and next: next › a card can be the trigger, from the mouse and the keyboard (spartan-ng/spartan#1781)

<img width="480" alt="screenshot" src="6819bd0f75f7c4a5.png">

## ✅ popover-next--default › opens from the trigger, is labelled by its title, and returns focus when closed [conformance-18, conformance-20, conformance-21, title-2]

<img width="480" alt="screenshot" src="799875e13466b40d.png">

## ✅ popover-next--default › a press outside closes it and still reaches the button underneath [old-pop-27]

<img width="480" alt="screenshot" src="1a6e82a693f6d42b.png">

## ✅ popover-next--default › fades out on close without flashing back before it is removed

<img width="480" alt="screenshot" src="09e99ec49adbe9d6.png">

## ✅ popover-next--default › a non-modal popup takes focus with tabindex -1 and no aria-modal; Close, then a press outside, close it [old-pop-26]

<img width="480" alt="screenshot" src="a45afd3fcd698e8b.png">

## ✅ popover-next--default › Tab to the trigger and Enter opens it non-modal; Escape closes it back to the trigger [old-pop-28]

<img width="480" alt="screenshot" src="0cbf38a4bff2d2bc.png">

## ✅ popover-next--default › Space opens it, Tab moves through the content, Escape closes it, and Space opens it again [old-pop-29]

<img width="480" alt="screenshot" src="b6a59aa580ce7a47.png">

## ✅ popover-next--default › Enter opens it, focus moves inside, Escape closes it [ng-6, old-pop-10, old-pop-11]

<img width="480" alt="screenshot" src="fec6ccc1dc9e6b69.png">

## ✅ popover-next--escape-with-tooltip › Escape closes the popover while a tooltip inside it is open

<img width="480" alt="screenshot" src="e7ca52f2ccc66148.png">

## ✅ popover-next--nested-popover › pressing inside the inner popover keeps both open; Escape closes the top one first [ngp-48, ngp-49]

<img width="480" alt="screenshot" src="f3e3c980bce33273.png">

## ✅ popover-next--nested-popover › two popovers open at once have different ids, each named by its trigger's aria-controls [old-pop-20]

<img width="480" alt="screenshot" src="0cc23dc8dadd6f87.png">

## ✅ popover-next--cancel-close › with unsaved changes, outside presses and Escape are cancelled, and Save closes (spartan-ng/spartan#1103)

<img width="480" alt="screenshot" src="846e68db81f9228d.png">

## ✅ popover-next--detached-triggers › each trigger outside the popover opens the one popup next to itself, with its payload [detached-conformance-5]

<img width="480" alt="screenshot" src="04e51ee25a922d03.png">

## ✅ popover-next--cancel-close-signal-form › with a dirty form, outside presses and Escape are cancelled, and Save closes

<img width="480" alt="screenshot" src="2341de8017f70412.png">

## ✅ popover-next--cancel-close-signal-form › with a pristine form, an outside press closes it, also after a save

<img width="480" alt="screenshot" src="06aae1cef2303cae.png">

## ✅ popover-next--cancel-close-reactive-form › with a dirty form, outside presses and Escape are cancelled, and Save closes

<img width="480" alt="screenshot" src="06abea2a95f6c7a7.png">

## ✅ popover-next--cancel-close-reactive-form › with a pristine form, an outside press closes it, also after a save

<img width="480" alt="screenshot" src="0e16c07a9fd82c15.png">

## ✅ popover-next--cancel-close-template-form › with a dirty form, outside presses and Escape are cancelled, and Save closes

<img width="480" alt="screenshot" src="7efc245e84373e98.png">

## ✅ popover-next--cancel-close-template-form › with a pristine form, an outside press closes it, also after a save

<img width="480" alt="screenshot" src="78ef7ea91dd2be7e.png">

## ✅ popover-next--cancel-close-signal-form, the field binding › a signal-form field inside the moved content binds both ways [ngp-55]

<img width="480" alt="screenshot" src="c490de8e893fe91c.png">

## ✅ popover-next--hover › opens after the delay, not before

<img width="480" alt="screenshot" src="1f3c89eded01d559.png">

## ✅ popover-next--hover › stays open while the pointer crosses into the popup

<img width="480" alt="screenshot" src="f4ad5c2ecb8b3502.png">

## ✅ popover-next--hover › closes after closeDelay once the pointer leaves

<img width="480" alt="screenshot" src="c79a9874474fe2e4.png">

## ✅ popover-next--hover › a click on the trigger keeps it open after the pointer leaves

<img width="480" alt="screenshot" src="306276dc95e45005.png">

## ✅ popover-next--hover › a touch pointer entering the trigger does not open it

<img width="480" alt="screenshot" src="74dae66610c8a49d.png">

## ✅ popover-next server rendering and hydration › the server leaves the defaultOpen popup out and marks the trigger open [ng-23]

<img width="480" alt="screenshot" src="31a64b9c5553ae82.png">

## ✅ popover-next server rendering and hydration › the page hydrates without errors, then shows the popup its trigger points at, with the server ids [ng-22, ng-23]

<img width="480" alt="screenshot" src="b09a28a57ac76b49.png">

## ✅ popover-next recycled rows › follow: the popup stays with its row, hidden while the row is scrolled out

<img width="480" alt="screenshot" src="1515159fc0ce5232.png">

## ✅ popover-next recycled rows › close: scrolling closes the popup when its button moves to another row

<img width="480" alt="screenshot" src="f4683871bda70865.png">

## ✅ popover-next tanstack users › keyed by position, follow: the open menu moves down with its user when a signup arrives

<img width="480" alt="screenshot" src="fd63ff5893cbd22c.png">

## ✅ popover-next tanstack users › keyed by position, follow: deleting the open user hides the menu

<img width="480" alt="screenshot" src="21a196910b8d8e00.png">

## ✅ popover-next tanstack users › keyed by position, close: a new signup closes the open menu

<img width="480" alt="screenshot" src="d0e91d9ffc6bb984.png">

## ✅ popover-next tanstack users › keyed by user: the menu moves down with its user

<img width="480" alt="screenshot" src="2d08c892e59303f7.png">

## ✅ popover-next--near-viewport-edge › keeps content at its own width rather than squeezing it into the space left [old-pop-22]

<img width="480" alt="screenshot" src="546114e4e9dc3020.png">

## ✅ popover-next--near-viewport-edge › follows a trigger that scrolls out of view instead of holding itself against the edge [old-pop-23]

<img width="480" alt="screenshot" src="f51399da029ab28d.png">

## ✅ popover-next--close-on-scroll › closes when the page scrolls [ngp-60, old-pop-24]

<img width="480" alt="screenshot" src="0b090276747227c4.png">

## ✅ popover-next--scroll-container › keeps the panel on its trigger when the enclosing container scrolls [old-pop-25]

<img width="480" alt="screenshot" src="1343573ce38e44c4.png">

## ✅ popover-next--near-viewport-edge with a real scrollbar beside it › a press on a vertical scrollbar sends no click and closes nothing, a press on its padding closes

<img width="480" alt="screenshot" src="36100c1712c1f783.png">

## ✅ popover-next--near-viewport-edge with a real scrollbar beside it › a press on a horizontal scrollbar sends no click and closes nothing, a press on its padding closes

<img width="480" alt="screenshot" src="6967cdebc05f4d56.png">

## ✅ compared on 1.x and next: 1.x › centred content too wide for the edge moves inward and keeps its width (spartan-ng/spartan#1866)

```
Error: expect(received).toBeCloseTo(expected, precision)

Expected: 560
Received: 141

Expected precision:    0
Expected difference: < 0.5
Received difference:   419

  28 | 			const box = await dialog.boundingBox();
  29 | 			const viewport = page.viewportSize();
> 30 | 			expect(box?.width).toBeCloseTo(560, 0);
```

<img width="480" alt="screenshot" src="9979f7b9fce78e81.png">

## ✅ compared on 1.x and next: 1.x › a card can be the trigger, from the mouse and the keyboard (spartan-ng/spartan#1781)

```
Error: expect(locator).toBeVisible() failed

Locator: getByRole('dialog')
Expected: visible
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" getByRole('dialog') with timeout 5000ms
  - waiting for getByRole('dialog')


```

<img width="480" alt="screenshot" src="4a6de9fe5193e715.png">

## ✅ compared on 1.x and next: next › centred content too wide for the edge moves inward and keeps its width (spartan-ng/spartan#1866)

<img width="480" alt="screenshot" src="97f12d7ef54701f5.png">

## ✅ compared on 1.x and next: next › a card can be the trigger, from the mouse and the keyboard (spartan-ng/spartan#1781)

<img width="480" alt="screenshot" src="12e854e3d64b45b3.png">

## ✅ popover-next--default › opens from the trigger, is labelled by its title, and returns focus when closed [conformance-18, conformance-20, conformance-21, title-2]

<img width="480" alt="screenshot" src="9d2be86adcd6d890.png">

## ✅ popover-next--default › a press outside closes it and still reaches the button underneath [old-pop-27]

<img width="480" alt="screenshot" src="8e6136ce398f7ff7.png">

## ✅ popover-next--default › fades out on close without flashing back before it is removed

<img width="480" alt="screenshot" src="27edc15cfa7eb8ff.png">

## ✅ popover-next--default › a non-modal popup takes focus with tabindex -1 and no aria-modal; Close, then a press outside, close it [old-pop-26]

<img width="480" alt="screenshot" src="2bce231ded77f802.png">

## ✅ popover-next--default › Tab to the trigger and Enter opens it non-modal; Escape closes it back to the trigger [old-pop-28]

<img width="480" alt="screenshot" src="bd98ad0220fc3e2e.png">

## ✅ popover-next--default › Space opens it, Tab moves through the content, Escape closes it, and Space opens it again [old-pop-29]

<img width="480" alt="screenshot" src="98d8cd586b9bcb44.png">

## ✅ popover-next--default › Enter opens it, focus moves inside, Escape closes it [ng-6, old-pop-10, old-pop-11]

<img width="480" alt="screenshot" src="8aa88aa2797ac4a0.png">

## ✅ popover-next--escape-with-tooltip › Escape closes the popover while a tooltip inside it is open

<img width="480" alt="screenshot" src="932733e0558d7a15.png">

## ✅ popover-next--nested-popover › pressing inside the inner popover keeps both open; Escape closes the top one first [ngp-48, ngp-49]

<img width="480" alt="screenshot" src="b90e0f74968678f7.png">

## ✅ popover-next--nested-popover › two popovers open at once have different ids, each named by its trigger's aria-controls [old-pop-20]

<img width="480" alt="screenshot" src="1471bfe5706e2f73.png">

## ✅ popover-next--cancel-close › with unsaved changes, outside presses and Escape are cancelled, and Save closes (spartan-ng/spartan#1103)

<img width="480" alt="screenshot" src="4a032fc8c9a462f0.png">
