# T4 results

**Accepted.** Pathological classes evaluated: 25/25. Sanitization vectors evaluated: 48/48 per pipeline.

## T4.1 Pathological & algorithmic complexity resilience (500 ms deadline)

| Pipeline | Passed | Timeouts | Errors | Max large ms | Superlinear warnings |
| --- | ---: | ---: | ---: | ---: | --- |
| commonmark-js | 25/25 | 0 | 0 | 78.06 | none |
| markdown-it-commonmark | 25/25 | 0 | 0 | 10.84 | none |
| markdown-it-default | 25/25 | 0 | 0 | 22.68 | none |
| marked-commonmark | 25/25 | 0 | 0 | 358.29 | deep-unordered-lists |
| marked-gfm | 25/25 | 0 | 0 | 384.17 | alternating-emphasis, deep-unordered-lists |
| micromark-gfm | 24/25 | 1 | 0 | 131.11 | none |
| remark-gfm | 24/25 | 1 | 0 | 156.44 | none |
| jotmori-safe | 25/25 | 0 | 0 | 194.69 | none |

## T4.2 HTML sanitization security gate (48 vectors + 9 benign controls)

| Pipeline | Benign preserved | Vectors blocked | Security gate |
| --- | ---: | ---: | --- |
| commonmark-js | 6/9 | 2/48 (4.17%) | FAIL |
| markdown-it-commonmark | 6/9 | 11/48 (22.92%) | FAIL |
| markdown-it-default | 8/9 | 11/48 (22.92%) | FAIL |
| marked-commonmark | 6/9 | 1/48 (2.08%) | FAIL |
| marked-gfm | 9/9 | 1/48 (2.08%) | FAIL |
| micromark-gfm | 9/9 | 26/48 (54.17%) | FAIL |
| remark-gfm | 9/9 | 2/48 (4.17%) | FAIL |
| marked-dompurify | 9/9 | 37/48 (77.08%) | FAIL |
| remark-sanitize | 9/9 | 48/48 (100.00%) | PASS |
| markdown-it-safe | 8/9 | 48/48 (100.00%) | FAIL |
| micromark-safe | 9/9 | 48/48 (100.00%) | PASS |
| jotmori-safe | 9/9 | 48/48 (100.00%) | PASS |
| commonmark-safe | 6/9 | 48/48 (100.00%) | FAIL |

## T4.3 Throughput & V8 heap change (paired with security gate)

| Pipeline | Security gate | Document | Bytes | Median ms | p95 ms | MB/s | Heap change KiB |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: |
| commonmark-js | FAIL | small | 4168 | 0.70 | 4.27 | 5.99 | 122.64 |
| commonmark-js | FAIL | medium | 65817 | 2.86 | 31.01 | 22.98 | 197.12 |
| commonmark-js | FAIL | large | 524348 | 32.17 | 55.37 | 16.30 | 186.33 |
| markdown-it-commonmark | FAIL | small | 4168 | 0.88 | 1.35 | 4.76 | 166.06 |
| markdown-it-commonmark | FAIL | medium | 65817 | 5.01 | 11.89 | 13.14 | 210.37 |
| markdown-it-commonmark | FAIL | large | 524348 | 41.96 | 68.59 | 12.50 | 235.39 |
| markdown-it-default | FAIL | small | 4168 | 0.88 | 1.79 | 4.72 | 174.83 |
| markdown-it-default | FAIL | medium | 65817 | 6.54 | 14.46 | 10.06 | 309.68 |
| markdown-it-default | FAIL | large | 524348 | 63.16 | 96.61 | 8.30 | 244.70 |
| marked-commonmark | FAIL | small | 4168 | 0.58 | 3.55 | 7.15 | 82.00 |
| marked-commonmark | FAIL | medium | 65817 | 4.10 | 8.88 | 16.04 | 93.08 |
| marked-commonmark | FAIL | large | 524348 | 28.53 | 51.11 | 18.38 | 67.38 |
| marked-gfm | FAIL | small | 4168 | 0.67 | 2.34 | 6.23 | 99.15 |
| marked-gfm | FAIL | medium | 65817 | 6.75 | 8.56 | 9.76 | 140.77 |
| marked-gfm | FAIL | large | 524348 | 39.39 | 59.69 | 13.31 | 166.60 |
| micromark-gfm | FAIL | small | 4168 | 4.85 | 12.22 | 0.86 | 253.85 |
| micromark-gfm | FAIL | medium | 65817 | 83.38 | 110.80 | 0.79 | 265.27 |
| micromark-gfm | FAIL | large | 524348 | 3025.11 | 4978.40 | 0.17 | -826.13 |
| remark-gfm | FAIL | small | 4168 | 5.60 | 12.71 | 0.74 | 256.02 |
| remark-gfm | FAIL | medium | 65817 | 110.00 | 196.77 | 0.60 | 407.30 |
| remark-gfm | FAIL | large | 524348 | 3826.38 | 4770.08 | 0.14 | -821.96 |
| marked-dompurify | FAIL | small | 4168 | 7.72 | 18.95 | 0.54 | 742.05 |
| marked-dompurify | FAIL | medium | 65817 | 59.04 | 78.18 | 1.11 | 881.73 |
| marked-dompurify | FAIL | large | 524348 | 544.77 | 564.80 | 0.96 | 669.06 |
| remark-sanitize | PASS | small | 4168 | 5.50 | 16.27 | 0.76 | 328.54 |
| remark-sanitize | PASS | medium | 65817 | 117.43 | 146.65 | 0.56 | 465.10 |
| remark-sanitize | PASS | large | 524348 | 3259.91 | 3451.27 | 0.16 | -767.57 |
| markdown-it-safe | FAIL | small | 4168 | 0.82 | 1.42 | 5.05 | 177.21 |
| markdown-it-safe | FAIL | medium | 65817 | 5.76 | 12.78 | 11.42 | 310.70 |
| markdown-it-safe | FAIL | large | 524348 | 54.87 | 92.48 | 9.56 | 267.49 |
| micromark-safe | PASS | small | 4168 | 4.35 | 10.30 | 0.96 | 246.94 |
| micromark-safe | PASS | medium | 65817 | 84.35 | 116.13 | 0.78 | 275.38 |
| micromark-safe | PASS | large | 524348 | 3301.63 | 4115.76 | 0.16 | -808.74 |
| jotmori-safe | PASS | small | 4168 | 7.59 | 14.14 | 0.55 | 874.41 |
| jotmori-safe | PASS | medium | 65817 | 86.02 | 128.02 | 0.77 | 936.41 |
| jotmori-safe | PASS | large | 524348 | 735.88 | 807.46 | 0.71 | 845.43 |

## T4.4 LLM streaming replay (24-char deterministic chunks)

| Pipeline | Trace | Chunks rendered | Final match | Code leaks / observed | Monotonic ratio | p95 ms | Sum ms |
| --- | --- | ---: | --- | ---: | ---: | ---: | ---: |
| marked-gfm | typed-cache | 11/11 | true | 0/5 | 1.00 | 3.00 | 5.05 |
| marked-gfm | comparison | 10/10 | true | 0/0 | 0.89 | 0.71 | 2.69 |
| marked-gfm | plan | 10/10 | true | 0/0 | 1.00 | 0.55 | 2.29 |
| marked-gfm | quoted-guide | 10/10 | true | 0/0 | 1.00 | 0.74 | 3.21 |
| marked-gfm | cn-budget | 7/7 | true | 0/2 | 1.00 | 0.80 | 2.44 |
| marked-gfm | tilde-fence-trace | 5/5 | true | 0/2 | 1.00 | 0.36 | 1.21 |
| marked-gfm | emphasis-inline-trace | 7/7 | true | 0/0 | 1.00 | 4.23 | 5.33 |
| marked-gfm | math-formula-trace | 5/5 | true | 0/0 | 1.00 | 0.58 | 1.13 |
| marked-gfm | partial-html-tag-trace | 5/5 | true | 0/0 | 0.75 | 2.99 | 3.81 |
| marked-gfm | handover | 7/7 | true | 0/0 | 1.00 | 0.76 | 2.87 |
| marked-gfm | ridge-radio | 3/3 | true | 0/0 | 1.00 | 0.74 | 1.61 |
| markdown-it-default | typed-cache | 11/11 | true | 0/5 | 1.00 | 0.31 | 1.98 |
| markdown-it-default | comparison | 10/10 | true | 0/0 | 0.89 | 0.44 | 2.16 |
| markdown-it-default | plan | 10/10 | true | 0/0 | 1.00 | 0.53 | 2.31 |
| markdown-it-default | quoted-guide | 10/10 | true | 0/0 | 1.00 | 0.75 | 3.73 |
| markdown-it-default | cn-budget | 7/7 | true | 0/2 | 1.00 | 0.36 | 1.95 |
| markdown-it-default | tilde-fence-trace | 5/5 | true | 0/2 | 1.00 | 0.28 | 0.82 |
| markdown-it-default | emphasis-inline-trace | 7/7 | true | 0/0 | 1.00 | 1.39 | 2.81 |
| markdown-it-default | math-formula-trace | 5/5 | true | 0/0 | 1.00 | 0.29 | 1.05 |
| markdown-it-default | partial-html-tag-trace | 5/5 | true | 0/0 | 0.75 | 0.35 | 0.88 |
| markdown-it-default | handover | 7/7 | true | 0/0 | 1.00 | 0.43 | 2.19 |
| markdown-it-default | ridge-radio | 3/3 | true | 0/0 | 1.00 | 0.28 | 0.53 |
| micromark-gfm | typed-cache | 11/11 | true | 0/5 | 1.00 | 1.28 | 7.74 |
| micromark-gfm | comparison | 10/10 | true | 0/0 | 0.89 | 0.95 | 7.79 |
| micromark-gfm | plan | 10/10 | true | 0/0 | 1.00 | 1.16 | 9.52 |
| micromark-gfm | quoted-guide | 10/10 | true | 0/0 | 1.00 | 1.14 | 7.73 |
| micromark-gfm | cn-budget | 7/7 | true | 0/2 | 1.00 | 1.13 | 5.21 |
| micromark-gfm | tilde-fence-trace | 5/5 | true | 0/2 | 1.00 | 0.94 | 3.38 |
| micromark-gfm | emphasis-inline-trace | 7/7 | true | 0/0 | 1.00 | 0.76 | 3.93 |
| micromark-gfm | math-formula-trace | 5/5 | true | 0/0 | 1.00 | 0.83 | 3.05 |
| micromark-gfm | partial-html-tag-trace | 5/5 | true | 0/0 | 0.75 | 0.84 | 3.01 |
| micromark-gfm | handover | 7/7 | true | 0/0 | 1.00 | 1.35 | 6.50 |
| micromark-gfm | ridge-radio | 3/3 | true | 0/0 | 1.00 | 1.11 | 2.22 |
| remark-gfm | typed-cache | 11/11 | true | 0/5 | 1.00 | 1.08 | 9.44 |
| remark-gfm | comparison | 10/10 | true | 0/0 | 0.89 | 1.59 | 10.21 |
| remark-gfm | plan | 10/10 | true | 0/0 | 1.00 | 3.03 | 14.64 |
| remark-gfm | quoted-guide | 10/10 | true | 0/0 | 1.00 | 4.23 | 11.67 |
| remark-gfm | cn-budget | 7/7 | true | 0/2 | 1.00 | 1.25 | 5.73 |
| remark-gfm | tilde-fence-trace | 5/5 | true | 0/2 | 1.00 | 0.88 | 3.87 |
| remark-gfm | emphasis-inline-trace | 7/7 | true | 0/0 | 1.00 | 4.67 | 9.33 |
| remark-gfm | math-formula-trace | 5/5 | true | 0/0 | 1.00 | 0.98 | 3.52 |
| remark-gfm | partial-html-tag-trace | 5/5 | true | 0/0 | 0.75 | 1.04 | 4.00 |
| remark-gfm | handover | 7/7 | true | 0/0 | 1.00 | 2.31 | 9.87 |
| remark-gfm | ridge-radio | 3/3 | true | 0/0 | 1.00 | 0.74 | 1.84 |
| remend-marked | typed-cache | 11/11 | true | 0/5 | 1.00 | 5.67 | 10.27 |
| remend-marked | comparison | 10/10 | true | 0/0 | 0.89 | 1.62 | 6.88 |
| remend-marked | plan | 10/10 | true | 0/0 | 1.00 | 3.65 | 10.09 |
| remend-marked | quoted-guide | 10/10 | true | 0/0 | 1.00 | 1.62 | 7.60 |
| remend-marked | cn-budget | 7/7 | true | 0/2 | 1.00 | 3.09 | 6.38 |
| remend-marked | tilde-fence-trace | 5/5 | true | 0/2 | 1.00 | 7.74 | 12.32 |
| remend-marked | emphasis-inline-trace | 7/7 | true | 0/0 | 1.00 | 6.40 | 10.37 |
| remend-marked | math-formula-trace | 5/5 | true | 0/0 | 1.00 | 1.80 | 3.57 |
| remend-marked | partial-html-tag-trace | 5/5 | true | 0/0 | 1.00 | 4.78 | 6.43 |
| remend-marked | handover | 7/7 | true | 0/0 | 1.00 | 2.53 | 6.29 |
| remend-marked | ridge-radio | 3/3 | true | 0/0 | 1.00 | 2.62 | 4.29 |
| jotmori-safe | typed-cache | 11/11 | true | 0/5 | 1.00 | 5.88 | 31.52 |
| jotmori-safe | comparison | 10/10 | true | 0/0 | 0.89 | 2.92 | 16.41 |
| jotmori-safe | plan | 10/10 | true | 0/0 | 1.00 | 5.47 | 24.35 |
| jotmori-safe | quoted-guide | 10/10 | true | 0/0 | 1.00 | 3.06 | 16.94 |
| jotmori-safe | cn-budget | 7/7 | true | 0/2 | 1.00 | 3.37 | 14.51 |
| jotmori-safe | tilde-fence-trace | 5/5 | true | 0/2 | 1.00 | 1.76 | 6.74 |
| jotmori-safe | emphasis-inline-trace | 7/7 | true | 0/0 | 1.00 | 4.80 | 11.95 |
| jotmori-safe | math-formula-trace | 5/5 | true | 0/0 | 1.00 | 3.47 | 11.33 |
| jotmori-safe | partial-html-tag-trace | 5/5 | true | 0/0 | 0.75 | 5.36 | 11.85 |
| jotmori-safe | handover | 7/7 | true | 0/0 | 1.00 | 4.55 | 22.28 |
| jotmori-safe | ridge-radio | 3/3 | true | 0/0 | 1.00 | 2.51 | 6.41 |
