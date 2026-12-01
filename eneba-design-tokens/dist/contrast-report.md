# Contrast report (WCAG 2.x), generated

Alpha colors are composited over their background (and alpha backgrounds over `purple.700`).
AA normal text ≥ 4.5, AA large/bold ≥ 3.0.

| Pair | Ratio | AA text | AA large |
|---|---|---|---|
| text.primary on bg.page | 10.57 | pass | pass |
| text.secondary on bg.page | 7.97 | pass | pass |
| text.muted on bg.page | 5.83 | pass | pass |
| text.soft on bg.page | 7.55 | pass | pass |
| text.subtle on card body | 7.87 | pass | pass |
| text.subtle on bg.page | 4.79 | pass | pass |
| text.disabled on bg.page | 2.81 | FAIL | FAIL |
| black on yellow.500 (primary btn) | 14.40 | pass | pass |
| black on yellow.600 (hover) | 10.17 | pass | pass |
| link yellow on bg.page | 7.25 | pass | pass |
| link yellow on surface-raised | 5.64 | pass | pass |
| region.ok teal on card body | 7.65 | pass | pass |
| region.restricted pink on card body | 5.66 | pass | pass |
| discount lime on card body | 11.29 | pass | pass |
| white on pink.500 btn | 3.07 | FAIL | pass |
| white on pink.700 btn | 5.10 | pass | pass |
| purple.950 on teal.300 (cashback) | 11.00 | pass | pass |
| white on surface-raised | 8.23 | pass | pass |
| white on tooltip | 16.45 | pass | pass |

Takeaways: use `text.subtle` (#b3aac9) and `text.disabled` only for non-essential labels. Never encode status (region OK / restricted) by color alone: pair with an icon + text, as eneba.com does ("Can be activated in …").
