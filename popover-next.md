# popover-next

[All checks](README.md)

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

<img width="720" alt="recording" src="799875e13466b40d.gif">

| Before | After | Difference |
| --- | --- | --- |
| ![before](799875e13466b40d.before.png) | ![after](799875e13466b40d.after.png) | ![difference](799875e13466b40d.diff.png) |

## ✅ popover-next--default › a press outside closes it and still reaches the button underneath

<img width="720" alt="recording" src="e6ea101bce543326.gif">

| Before | After | Difference |
| --- | --- | --- |
| ![before](e6ea101bce543326.before.png) | ![after](e6ea101bce543326.after.png) | ![difference](e6ea101bce543326.diff.png) |

## ✅ popover-next--default › Enter opens it, focus moves inside, Escape closes it [ng-6]

<img width="720" alt="recording" src="b4e63d48149980e9.gif">

| Before | After | Difference |
| --- | --- | --- |
| ![before](b4e63d48149980e9.before.png) | ![after](b4e63d48149980e9.after.png) | ![difference](b4e63d48149980e9.diff.png) |

## ✅ popover-next--escape-with-tooltip › Escape closes the popover while a tooltip inside it is open

<img width="480" alt="screenshot" src="e7ca52f2ccc66148.png">

## ✅ popover-next--nested-popover › pressing inside the inner popover keeps both open; Escape closes the top one first [ngp-48, ngp-49]

<img width="480" alt="screenshot" src="f3e3c980bce33273.png">

## ✅ popover-next--cancel-close › with unsaved changes, outside presses and Escape are cancelled, and Save closes (spartan-ng/spartan#1103)

<img width="480" alt="screenshot" src="846e68db81f9228d.png">
