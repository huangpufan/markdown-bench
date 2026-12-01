# T4 results

**Accepted.** Pathological classes evaluated: 16/16. Sanitization vectors evaluated: 28/28 per pipeline.

## T4.1 Pathological & algorithmic complexity resilience (500 ms deadline)

| Pipeline | Passed | Timeouts | Errors | Max large ms | Superlinear warnings |
| --- | ---: | ---: | ---: | ---: | --- |
| commonmark-js | 16/16 | 0 | 0 | 85.87 | deep-unordered-lists |
| markdown-it-commonmark | 16/16 | 0 | 0 | 18.02 | none |
| markdown-it-default | 16/16 | 0 | 0 | 20.38 | none |
| marked-commonmark | 16/16 | 0 | 0 | 366.94 | alternating-emphasis, deep-unordered-lists |
| marked-gfm | 16/16 | 0 | 0 | 378.64 | alternating-emphasis, deep-unordered-lists |
| micromark-gfm | 15/16 | 1 | 0 | 122.83 | none |
| remark-gfm | 15/16 | 1 | 0 | 129.49 | none |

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
| commonmark-js | FAIL | small | 4168 | 0.37 | 0.72 | 11.14 | 124.85 |
| commonmark-js | FAIL | medium | 65817 | 1.99 | 3.57 | 32.99 | 193.80 |
| commonmark-js | FAIL | large | 524348 | 25.48 | 35.96 | 20.58 | 194.03 |
| markdown-it-commonmark | FAIL | small | 4168 | 0.64 | 1.53 | 6.52 | 161.27 |
| markdown-it-commonmark | FAIL | medium | 65817 | 3.78 | 9.11 | 17.40 | 206.70 |
| markdown-it-commonmark | FAIL | large | 524348 | 32.60 | 60.92 | 16.09 | 236.00 |
| markdown-it-default | FAIL | small | 4168 | 0.69 | 1.80 | 6.08 | 149.59 |
| markdown-it-default | FAIL | medium | 65817 | 6.63 | 11.47 | 9.93 | 290.45 |
| markdown-it-default | FAIL | large | 524348 | 63.61 | 75.94 | 8.24 | 262.60 |
| marked-commonmark | FAIL | small | 4168 | 0.50 | 1.21 | 8.30 | 78.73 |
| marked-commonmark | FAIL | medium | 65817 | 4.07 | 10.96 | 16.16 | 91.86 |
| marked-commonmark | FAIL | large | 524348 | 29.90 | 41.43 | 17.53 | 98.35 |
| marked-gfm | FAIL | small | 4168 | 0.57 | 1.24 | 7.30 | 92.34 |
| marked-gfm | FAIL | medium | 65817 | 3.96 | 6.30 | 16.61 | 119.61 |
| marked-gfm | FAIL | large | 524348 | 33.18 | 45.62 | 15.80 | 158.44 |
| micromark-gfm | FAIL | small | 4168 | 4.68 | 6.21 | 0.89 | 163.26 |
| micromark-gfm | FAIL | medium | 65817 | 65.32 | 89.81 | 1.01 | 578.88 |
| micromark-gfm | FAIL | large | 524348 | 2691.48 | 2907.78 | 0.19 | -791.55 |
| remark-gfm | FAIL | small | 4168 | 6.42 | 10.29 | 0.65 | 288.70 |
| remark-gfm | FAIL | medium | 65817 | 97.63 | 135.77 | 0.67 | 426.17 |
| remark-gfm | FAIL | large | 524348 | 2243.74 | 2266.91 | 0.23 | -811.77 |
| marked-dompurify | FAIL | small | 4168 | 4.88 | 7.62 | 0.85 | 745.70 |
| marked-dompurify | FAIL | medium | 65817 | 50.05 | 81.87 | 1.31 | 887.69 |
| marked-dompurify | FAIL | large | 524348 | 425.54 | 435.34 | 1.23 | 687.20 |
| remark-sanitize | PASS | small | 4168 | 5.15 | 10.08 | 0.81 | 314.59 |
| remark-sanitize | PASS | medium | 65817 | 104.39 | 150.92 | 0.63 | 450.73 |
| remark-sanitize | PASS | large | 524348 | 2877.20 | 3185.15 | 0.18 | -805.12 |
| markdown-it-safe | FAIL | small | 4168 | 0.83 | 1.33 | 5.04 | 168.46 |
| markdown-it-safe | FAIL | medium | 65817 | 6.09 | 12.67 | 10.81 | 285.34 |
| markdown-it-safe | FAIL | large | 524348 | 59.55 | 84.57 | 8.80 | 254.40 |
| micromark-safe | PASS | small | 4168 | 5.01 | 8.16 | 0.83 | 155.80 |
| micromark-safe | PASS | medium | 65817 | 69.16 | 93.75 | 0.95 | 522.89 |
| micromark-safe | PASS | large | 524348 | 2430.88 | 2793.50 | 0.22 | -824.87 |

## T4.4 LLM streaming replay (24-char deterministic chunks)

| Pipeline | Trace | Chunks rendered | Final match | Code leaks / observed | Monotonic ratio | p95 ms | Sum ms |
| --- | --- | ---: | --- | ---: | ---: | ---: | ---: |
| marked-gfm | typed-cache | 11/11 | true | 0/5 | 1.00 | 2.46 | 4.64 |
| marked-gfm | comparison | 10/10 | true | 0/0 | 0.89 | 0.49 | 2.04 |
| marked-gfm | plan | 10/10 | true | 0/0 | 1.00 | 0.23 | 1.41 |
| marked-gfm | quoted-guide | 10/10 | true | 0/0 | 1.00 | 0.55 | 2.34 |
| marked-gfm | cn-budget | 7/7 | true | 0/2 | 1.00 | 0.63 | 1.83 |
| markdown-it-default | typed-cache | 11/11 | true | 0/5 | 1.00 | 0.23 | 1.55 |
| markdown-it-default | comparison | 10/10 | true | 0/0 | 0.89 | 0.41 | 1.96 |
| markdown-it-default | plan | 10/10 | true | 0/0 | 1.00 | 0.41 | 1.96 |
| markdown-it-default | quoted-guide | 10/10 | true | 0/0 | 1.00 | 0.67 | 2.88 |
| markdown-it-default | cn-budget | 7/7 | true | 0/2 | 1.00 | 0.35 | 1.34 |
| micromark-gfm | typed-cache | 11/11 | true | 0/5 | 1.00 | 0.59 | 5.24 |
| micromark-gfm | comparison | 10/10 | true | 0/0 | 0.89 | 0.70 | 5.74 |
| micromark-gfm | plan | 10/10 | true | 0/0 | 1.00 | 1.56 | 7.48 |
| micromark-gfm | quoted-guide | 10/10 | true | 0/0 | 1.00 | 1.80 | 7.35 |
| micromark-gfm | cn-budget | 7/7 | true | 0/2 | 1.00 | 0.83 | 3.92 |
| remark-gfm | typed-cache | 11/11 | true | 0/5 | 1.00 | 0.81 | 6.76 |
| remark-gfm | comparison | 10/10 | true | 0/0 | 0.89 | 1.93 | 9.96 |
| remark-gfm | plan | 10/10 | true | 0/0 | 1.00 | 2.78 | 12.02 |
| remark-gfm | quoted-guide | 10/10 | true | 0/0 | 1.00 | 1.62 | 8.32 |
| remark-gfm | cn-budget | 7/7 | true | 0/2 | 1.00 | 2.03 | 5.77 |
| remend-marked | typed-cache | 11/11 | true | 0/5 | 1.00 | 4.46 | 8.49 |
| remend-marked | comparison | 10/10 | true | 0/0 | 0.89 | 1.28 | 5.20 |
| remend-marked | plan | 10/10 | true | 0/0 | 1.00 | 1.31 | 5.86 |
| remend-marked | quoted-guide | 10/10 | true | 0/0 | 1.00 | 1.38 | 5.68 |
| remend-marked | cn-budget | 7/7 | true | 0/2 | 1.00 | 1.67 | 4.18 |
