# @spartan-ng/brain/date-time

Secondary entry point of `@spartan-ng/brain`. It can be used by importing from `@spartan-ng/brain/date-time`.

## The Hijri calendar

`provideHijriDateAdapter` counts in the Umm al-Qura calendar from 1 August 1924 to 16 November 2077. For a date outside,
a step of months or years, the start or end of a month, and a year, month or day that is set count from the nearest end:
the start of the month of 1 January 2100 is 18 October 2077. A step of days or hours counts from the date itself.

Its table of month starts is copied unchanged from `@tabby_ai/hijri-converter` 1.0.5. The notices are in
`src/lib/hijri-month-starts.LICENSE.txt`. Two things to know about it:

- 740 of its 1,896 months start on another day than in the `islamic-umalqura` calendar of `Intl` (ICU 78.3), mostly by
  one day. All months from 1420 to 1449 (1999 to 2028) are the same.
- Eight months between 1925 and 1945 have 28 or 31 days: 1343-9, 1345-5, 1345-8, 1348-11, 1348-12, 1349-10, 1349-11 and
  1364-8. A Hijri month has 29 or 30. The cause is unknown.
