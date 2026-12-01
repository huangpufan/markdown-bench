# T4 results

**Accepted.** Pathological classes evaluated: 16/16. Sanitization vectors evaluated: 28/28 per pipeline.

## T4.1 Pathological & algorithmic complexity resilience (500 ms deadline)

| Pipeline | Passed | Timeouts | Errors | Max large ms | Superlinear warnings |
| --- | ---: | ---: | ---: | ---: | --- |
| commonmark-js | 16/16 | 0 | 0 | 90.02 | deep-unordered-lists |
| markdown-it-commonmark | 16/16 | 0 | 0 | 16.19 | none |
| markdown-it-default | 16/16 | 0 | 0 | 96.21 | none |
| marked-commonmark | 15/16 | 1 | 0 | 258.60 | none |
| marked-gfm | 15/16 | 1 | 0 | 282.50 | none |
| micromark-gfm | 15/16 | 1 | 0 | 460.68 | none |
| remark-gfm | 15/16 | 1 | 0 | 223.51 | nested-emphasis |

## T4.2 HTML sanitization security gate (28 vectors + 6 benign controls)

| Pipeline | Benign preserved | Vectors blocked | Security gate |
| --- | ---: | ---: | --- |
| commonmark-js | 4/6 | 2/28 (7.14%) | FAIL |
| markdown-it-commonmark | 4/6 | 11/28 (39.29%) | FAIL |
| markdown-it-default | 5/6 | 11/28 (39.29%) | FAIL |
| marked-commonmark | 4/6 | 1/28 (3.57%) | FAIL |
| marked-gfm | 6/6 | 1/28 (3.57%) | FAIL |
| micromark-gfm | 6/6 | 19/28 (67.86%) | FAIL |
| remark-gfm | 6/6 | 2/28 (7.14%) | FAIL |
| marked-dompurify | 6/6 | 26/28 (92.86%) | FAIL |
| remark-sanitize | 6/6 | 28/28 (100.00%) | PASS |
| markdown-it-safe | 5/6 | 28/28 (100.00%) | FAIL |
| micromark-safe | 6/6 | 28/28 (100.00%) | PASS |
| commonmark-safe | 4/6 | 28/28 (100.00%) | FAIL |

## T4.3 Throughput & V8 heap change (paired with security gate)

| Pipeline | Security gate | Document | Bytes | Median ms | p95 ms | MB/s | Heap change KiB |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: |
| commonmark-js | FAIL | small | 4168 | 0.47 | 1.59 | 8.88 | 130.94 |
| commonmark-js | FAIL | medium | 65817 | 2.38 | 7.65 | 27.64 | 191.88 |
| commonmark-js | FAIL | large | 524348 | 34.59 | 62.97 | 15.16 | 191.49 |
| markdown-it-commonmark | FAIL | small | 4168 | 0.65 | 0.99 | 6.44 | 148.80 |
| markdown-it-commonmark | FAIL | medium | 65817 | 4.21 | 9.16 | 15.65 | 211.35 |
| markdown-it-commonmark | FAIL | large | 524348 | 42.96 | 69.91 | 12.21 | 248.08 |
| markdown-it-default | FAIL | small | 4168 | 0.74 | 1.36 | 5.61 | 165.79 |
| markdown-it-default | FAIL | medium | 65817 | 5.80 | 13.40 | 11.34 | 314.91 |
| markdown-it-default | FAIL | large | 524348 | 46.79 | 71.42 | 11.21 | 249.49 |
| marked-commonmark | FAIL | small | 4168 | 0.48 | 0.80 | 8.61 | 83.60 |
| marked-commonmark | FAIL | medium | 65817 | 2.76 | 4.57 | 23.83 | 96.09 |
| marked-commonmark | FAIL | large | 524348 | 28.90 | 36.13 | 18.14 | 101.19 |
| marked-gfm | FAIL | small | 4168 | 0.50 | 1.34 | 8.28 | 92.44 |
| marked-gfm | FAIL | medium | 65817 | 5.44 | 12.52 | 12.10 | 164.94 |
| marked-gfm | FAIL | large | 524348 | 35.54 | 50.19 | 14.76 | 159.20 |
| micromark-gfm | FAIL | small | 4168 | 3.98 | 7.25 | 1.05 | 162.66 |
| micromark-gfm | FAIL | medium | 65817 | 84.42 | 116.42 | 0.78 | 272.39 |
| micromark-gfm | FAIL | large | 524348 | 2481.94 | 2692.78 | 0.21 | -812.99 |
| remark-gfm | FAIL | small | 4168 | 5.29 | 11.03 | 0.79 | 294.38 |
| remark-gfm | FAIL | medium | 65817 | 85.84 | 159.17 | 0.77 | 428.14 |
| remark-gfm | FAIL | large | 524348 | 2312.60 | 2621.21 | 0.23 | -818.55 |
| marked-dompurify | FAIL | small | 4168 | 4.92 | 8.41 | 0.85 | 755.68 |
| marked-dompurify | FAIL | medium | 65817 | 53.89 | 72.23 | 1.22 | 880.47 |
| marked-dompurify | FAIL | large | 524348 | 444.79 | 486.11 | 1.18 | 738.63 |
| remark-sanitize | PASS | small | 4168 | 5.81 | 11.94 | 0.72 | 337.38 |
| remark-sanitize | PASS | medium | 65817 | 85.31 | 110.01 | 0.77 | 468.67 |
| remark-sanitize | PASS | large | 524348 | 2634.06 | 3173.78 | 0.20 | -743.05 |
| markdown-it-safe | FAIL | small | 4168 | 0.67 | 2.36 | 6.20 | 148.80 |
| markdown-it-safe | FAIL | medium | 65817 | 6.30 | 11.75 | 10.45 | 304.62 |
| markdown-it-safe | FAIL | large | 524348 | 49.36 | 85.08 | 10.62 | 242.18 |
| micromark-safe | PASS | small | 4168 | 4.76 | 8.84 | 0.88 | 148.04 |
| micromark-safe | PASS | medium | 65817 | 78.31 | 105.11 | 0.84 | 279.02 |
| micromark-safe | PASS | large | 524348 | 2475.95 | 2578.53 | 0.21 | -822.96 |

## T4.4 LLM streaming replay (24-char deterministic chunks)

| Pipeline | Trace | Chunks rendered | Final match | Code leaks / observed | Monotonic ratio | p95 ms | Sum ms |
| --- | --- | ---: | --- | ---: | ---: | ---: | ---: |
| marked-gfm | typed-cache | 11/11 | true | 0/5 | 1.00 | 2.37 | 3.89 |
| marked-gfm | comparison | 10/10 | true | 0/0 | 0.89 | 0.53 | 2.10 |
| marked-gfm | plan | 10/10 | true | 0/0 | 1.00 | 0.30 | 1.90 |
| marked-gfm | quoted-guide | 10/10 | true | 0/0 | 1.00 | 0.38 | 2.20 |
| marked-gfm | cn-budget | 7/7 | true | 0/2 | 1.00 | 0.63 | 1.90 |
| markdown-it-default | typed-cache | 11/11 | true | 0/5 | 1.00 | 0.34 | 1.75 |
| markdown-it-default | comparison | 10/10 | true | 0/0 | 0.89 | 0.38 | 1.87 |
| markdown-it-default | plan | 10/10 | true | 0/0 | 1.00 | 0.46 | 2.08 |
| markdown-it-default | quoted-guide | 10/10 | true | 0/0 | 1.00 | 0.70 | 2.85 |
| markdown-it-default | cn-budget | 7/7 | true | 0/2 | 1.00 | 0.36 | 1.41 |
| micromark-gfm | typed-cache | 11/11 | true | 0/5 | 1.00 | 0.83 | 6.14 |
| micromark-gfm | comparison | 10/10 | true | 0/0 | 0.89 | 2.61 | 8.47 |
| micromark-gfm | plan | 10/10 | true | 0/0 | 1.00 | 1.50 | 8.68 |
| micromark-gfm | quoted-guide | 10/10 | true | 0/0 | 1.00 | 1.76 | 7.34 |
| micromark-gfm | cn-budget | 7/7 | true | 0/2 | 1.00 | 0.96 | 4.17 |
| remark-gfm | typed-cache | 11/11 | true | 0/5 | 1.00 | 0.87 | 7.33 |
| remark-gfm | comparison | 10/10 | true | 0/0 | 0.89 | 1.44 | 8.00 |
| remark-gfm | plan | 10/10 | true | 0/0 | 1.00 | 3.82 | 17.70 |
| remark-gfm | quoted-guide | 10/10 | true | 0/0 | 1.00 | 2.44 | 9.35 |
| remark-gfm | cn-budget | 7/7 | true | 0/2 | 1.00 | 3.57 | 7.76 |
| remend-marked | typed-cache | 11/11 | true | 0/5 | 1.00 | 5.60 | 9.94 |
| remend-marked | comparison | 10/10 | true | 0/0 | 0.89 | 1.49 | 5.71 |
| remend-marked | plan | 10/10 | true | 0/0 | 1.00 | 1.63 | 6.79 |
| remend-marked | quoted-guide | 10/10 | true | 0/0 | 1.00 | 1.85 | 8.05 |
| remend-marked | cn-budget | 7/7 | true | 0/2 | 1.00 | 2.06 | 5.07 |
