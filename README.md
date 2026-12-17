# One-Pass Byte-Table IBAN Mod-97

[![make.fun competition](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9.svg)](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)
[![make.fun rank](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/jinan86/bulk-iban-mod97-dec17/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)
[![make.fun reward](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/jinan86/bulk-iban-mod97-dec17/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)

Entry for the make.fun competition [Fastest Bulk IBAN Checksum Validator in Node](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9).

`main.ts` (Node.js standard library only, run as `node main.ts`) reads the
one `/input/<id>.in` file, one candidate IBAN per line, and writes
`<CC> VALID` or `<CC> INVALID` per line to `/output/<id>.out`
(`XX INVALID` when fewer than two leading ASCII letters remain after
spaces are stripped and the line is upper-cased). An IBAN is valid iff it
is 15..34 characters, matches `/^[A-Z]{2}\d{2}[A-Z0-9]+$/`, and the
ISO 13616 mod-97 check (first four characters moved to the end, letters
replaced by 10..35) leaves remainder 1.

Speed notes: a single pass over the raw bytes with one 256-entry
classification table (spaces skipped, case folded by the table), the
first four characters kept as a six-digit head number, and the rest of
the line folded into a running remainder reduced mod 97 only when it
reaches 1e7 — no BigInt, no regular expressions, no per-line strings.
Answers are written as raw bytes into one preallocated buffer. This
shape was the fastest of several variants timed on the kit's
95,189-line practice input, and it reproduces all three public
examples byte for byte.

Run it with:

```sh
node main.ts
```

(`MAKEFUN_INPUT_DIR` / `MAKEFUN_OUTPUT_DIR` override `/input` and
`/output` when set.)
