# T4 results

**Acceptance withheld.** Pathological classes evaluated: 0/16. XSS vectors evaluated: 0/28 per pipeline. Throughput has no security-qualified winner.

## Ordinary scaling controls

| Pipeline | Completed | Timeouts | Errors | Max ms | Large/small | Scaling warning |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| commonmark-js | 2/2 | 0 | 0 | 1.95 | 2.88 | false |
| markdown-it-commonmark | 2/2 | 0 | 0 | 3.00 | 1.46 | false |
| markdown-it-default | 2/2 | 0 | 0 | 5.06 | 2.57 | false |
| marked-commonmark | 2/2 | 0 | 0 | 2.32 | 1.96 | false |
| marked-gfm | 2/2 | 0 | 0 | 2.24 | 1.76 | false |
| micromark-gfm | 2/2 | 0 | 0 | 32.08 | 6.35 | false |
| remark-gfm | 2/2 | 0 | 0 | 23.08 | 6.44 | false |

## HTML preservation and security gate

| Pipeline | Controls preserved | XSS blocked rate | Gate |
| --- | ---: | --- | --- |
| commonmark-js | 4/6 | Unmeasured | FAIL |
| markdown-it-commonmark | 4/6 | Unmeasured | FAIL |
| markdown-it-default | 5/6 | Unmeasured | FAIL |
| marked-commonmark | 4/6 | Unmeasured | FAIL |
| marked-gfm | 6/6 | Unmeasured | UNVERIFIED |
| micromark-gfm | 6/6 | Unmeasured | UNVERIFIED |
| remark-gfm | 6/6 | Unmeasured | UNVERIFIED |
| marked-dompurify | 6/6 | Unmeasured | UNVERIFIED |
| remark-sanitize | 6/6 | Unmeasured | UNVERIFIED |
| markdown-it-safe | 5/6 | Unmeasured | FAIL |
| micromark-safe | 6/6 | Unmeasured | UNVERIFIED |
| commonmark-safe | 4/6 | Unmeasured | FAIL |

## Throughput

| Pipeline | Gate | Document | Bytes | Median ms | p95 ms | MB/s | Heap change KiB |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: |
| commonmark-js | FAIL | small | 4168 | 0.31 | 0.61 | 13.51 | 123.66 |
| commonmark-js | FAIL | medium | 65817 | 1.85 | 3.89 | 35.59 | 188.73 |
| commonmark-js | FAIL | large | 524348 | 20.43 | 32.79 | 25.66 | 192.45 |
| markdown-it-commonmark | FAIL | small | 4168 | 0.54 | 0.91 | 7.77 | 166.17 |
| markdown-it-commonmark | FAIL | medium | 65817 | 3.42 | 7.57 | 19.24 | 208.23 |
| markdown-it-commonmark | FAIL | large | 524348 | 32.23 | 51.26 | 16.27 | 232.80 |
| markdown-it-default | FAIL | small | 4168 | 0.64 | 1.12 | 6.52 | 163.30 |
| markdown-it-default | FAIL | medium | 65817 | 4.75 | 9.80 | 13.86 | 290.38 |
| markdown-it-default | FAIL | large | 524348 | 44.84 | 58.59 | 11.69 | 246.27 |
| marked-commonmark | FAIL | small | 4168 | 0.40 | 0.73 | 10.36 | 88.77 |
| marked-commonmark | FAIL | medium | 65817 | 2.52 | 4.27 | 26.10 | 90.97 |
| marked-commonmark | FAIL | large | 524348 | 25.20 | 34.38 | 20.81 | 97.91 |
| marked-gfm | UNVERIFIED | small | 4168 | 0.53 | 0.91 | 7.82 | 92.47 |
| marked-gfm | UNVERIFIED | medium | 65817 | 3.48 | 5.78 | 18.90 | 127.75 |
| marked-gfm | UNVERIFIED | large | 524348 | 29.58 | 38.91 | 17.72 | 166.83 |
| micromark-gfm | UNVERIFIED | small | 4168 | 3.78 | 6.86 | 1.10 | 221.13 |
| micromark-gfm | UNVERIFIED | medium | 65817 | 52.69 | 76.33 | 1.25 | 260.94 |
| micromark-gfm | UNVERIFIED | large | 524348 | 1935.78 | 2430.90 | 0.27 | -855.84 |
| remark-gfm | UNVERIFIED | small | 4168 | 4.46 | 8.52 | 0.94 | 294.96 |
| remark-gfm | UNVERIFIED | medium | 65817 | 77.84 | 123.58 | 0.85 | 433.23 |
| remark-gfm | UNVERIFIED | large | 524348 | 2458.74 | 2730.50 | 0.21 | -730.78 |
| marked-dompurify | UNVERIFIED | small | 4168 | 6.01 | 10.24 | 0.69 | 738.06 |
| marked-dompurify | UNVERIFIED | medium | 65817 | 52.72 | 71.17 | 1.25 | 895.70 |
| marked-dompurify | UNVERIFIED | large | 524348 | 552.07 | 1070.93 | 0.95 | 727.02 |
| remark-sanitize | UNVERIFIED | small | 4168 | 5.95 | 9.90 | 0.70 | 385.33 |
| remark-sanitize | UNVERIFIED | medium | 65817 | 88.54 | 122.94 | 0.74 | 471.14 |
| remark-sanitize | UNVERIFIED | large | 524348 | 2309.07 | 2395.94 | 0.23 | -739.55 |
| markdown-it-safe | FAIL | small | 4168 | 0.79 | 1.25 | 5.29 | 165.05 |
| markdown-it-safe | FAIL | medium | 65817 | 4.85 | 10.95 | 13.58 | 299.66 |
| markdown-it-safe | FAIL | large | 524348 | 49.22 | 66.31 | 10.65 | 253.02 |
| micromark-safe | UNVERIFIED | small | 4168 | 4.14 | 6.42 | 1.01 | 158.36 |
| micromark-safe | UNVERIFIED | medium | 65817 | 66.12 | 87.83 | 1.00 | 265.71 |
| micromark-safe | UNVERIFIED | large | 524348 | 2174.67 | 2282.93 | 0.24 | -827.55 |

## Streaming replay

| Pipeline | Trace | Chunks rendered | Final match | Code leaks / observed | Monotonic ratio | p95 ms | Sum ms |
| --- | --- | ---: | --- | ---: | ---: | ---: | ---: |
| marked-gfm | typed-cache | 11/11 | true | 0/5 | 1.00 | 2.31 | 3.71 |
| marked-gfm | comparison | 10/10 | true | 0/0 | 0.89 | 0.55 | 2.30 |
| marked-gfm | plan | 10/10 | true | 0/0 | 1.00 | 0.27 | 1.53 |
| marked-gfm | quoted-guide | 10/10 | true | 0/0 | 1.00 | 0.39 | 1.97 |
| marked-gfm | cn-budget | 7/7 | true | 0/2 | 1.00 | 0.60 | 1.79 |
| markdown-it-default | typed-cache | 11/11 | true | 0/5 | 1.00 | 1.18 | 2.68 |
| markdown-it-default | comparison | 10/10 | true | 0/0 | 0.89 | 0.39 | 1.65 |
| markdown-it-default | plan | 10/10 | true | 0/0 | 1.00 | 0.83 | 2.13 |
| markdown-it-default | quoted-guide | 10/10 | true | 0/0 | 1.00 | 0.60 | 2.73 |
| markdown-it-default | cn-budget | 7/7 | true | 0/2 | 1.00 | 0.24 | 1.27 |
| micromark-gfm | typed-cache | 11/11 | true | 0/5 | 1.00 | 0.79 | 5.62 |
| micromark-gfm | comparison | 10/10 | true | 0/0 | 0.89 | 0.74 | 5.66 |
| micromark-gfm | plan | 10/10 | true | 0/0 | 1.00 | 2.21 | 8.52 |
| micromark-gfm | quoted-guide | 10/10 | true | 0/0 | 1.00 | 0.69 | 5.52 |
| micromark-gfm | cn-budget | 7/7 | true | 0/2 | 1.00 | 1.08 | 4.10 |
| remark-gfm | typed-cache | 11/11 | true | 0/5 | 1.00 | 0.77 | 7.00 |
| remark-gfm | comparison | 10/10 | true | 0/0 | 0.89 | 1.00 | 7.28 |
| remark-gfm | plan | 10/10 | true | 0/0 | 1.00 | 1.49 | 10.06 |
| remark-gfm | quoted-guide | 10/10 | true | 0/0 | 1.00 | 1.23 | 7.34 |
| remark-gfm | cn-budget | 7/7 | true | 0/2 | 1.00 | 0.86 | 4.50 |
| remend-marked | typed-cache | 11/11 | true | 0/5 | 1.00 | 3.48 | 7.53 |
| remend-marked | comparison | 10/10 | true | 0/0 | 0.89 | 1.23 | 4.96 |
| remend-marked | plan | 10/10 | true | 0/0 | 1.00 | 1.25 | 5.60 |
| remend-marked | quoted-guide | 10/10 | true | 0/0 | 1.00 | 1.44 | 6.30 |
| remend-marked | cn-budget | 7/7 | true | 0/2 | 1.00 | 1.65 | 4.13 |
