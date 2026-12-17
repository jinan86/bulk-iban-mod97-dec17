// Fastest bulk IBAN checksum validator (Node, standard library only).
//
// One pass over the input bytes. A 256-entry table classifies each byte:
//   0 space, 1 newline, 2 other, 3..12 digit (value t-3),
//   26..51 letter (value t-16, upper-case byte t+39)
// Spaces are skipped and letters are upper-cased by the table, so a line
// is judged on its non-space characters exactly as the brief requires.
//
// The first four characters (country code + check digits) are kept as the
// number `head` (each letter contributes its two-digit value 10..35, so
// head always has six digits). The rest of the line is folded into `rem`,
// the running value of that digit string, reduced mod 97 whenever it
// reaches 1e7 (rem * 100 + 35 then still fits a 32-bit int). Moving the
// first four characters to the end gives tail * 10^6 + head, and
// 10^6 mod 97 = 27, so the line is valid iff it matches the pattern,
// is 15..34 characters long, and ((rem % 97) * 27 + head) % 97 === 1.
//
// Answers are written as raw bytes into one preallocated buffer: the
// country code (or XX when the first two non-space characters are not
// both ASCII letters), a space, then VALID or INVALID and a newline.
// The tail branch tests digits before letters because most IBAN
// characters are digits; this shape was the fastest of the variants
// timed on the kit's 95k-line practice input.
const fs = process.getBuiltinModule('node:fs');

const T = new Uint8Array(256).fill(2);
T[32] = 0;
T[10] = 1;
for (let c = 48; c <= 57; c++) T[c] = 3 + (c - 48);
for (let c = 65; c <= 90; c++) T[c] = 16 + (c - 55);
for (let c = 97; c <= 122; c++) T[c] = 16 + (c - 87);

const inDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
const name = fs.readdirSync(inDir).find((f) => f.endsWith('.in'));
const buf = fs.readFileSync(inDir + '/' + name);
const n = buf.length;
// At most 11 output bytes per input line, and a line is at least the
// newline byte, so 11 * n + 64 always holds the whole answer.
const out = Buffer.allocUnsafe(n * 11 + 64);

let o = 0; // write position in out
let pos = 0; // non-space characters seen on this line
let c0 = 0; // upper-case first letter byte, 0 if not an ASCII letter
let c1 = 0; // upper-case second letter byte, 0 if not an ASCII letter
let bad = 0; // pattern already broken on this line
let head = 0; // first four characters as a six-digit number
let rem = 0; // running value of the rest of the line

function emit(valid) {
  if (c0 && c1) {
    out[o] = c0;
    out[o + 1] = c1;
  } else {
    out[o] = 88; // X
    out[o + 1] = 88;
  }
  out[o + 2] = 32;
  if (valid) {
    out[o + 3] = 86; // V
    out[o + 4] = 65; // A
    out[o + 5] = 76; // L
    out[o + 6] = 73; // I
    out[o + 7] = 68; // D
    out[o + 8] = 10;
    o += 9;
  } else {
    out[o + 3] = 73; // I
    out[o + 4] = 78; // N
    out[o + 5] = 86; // V
    out[o + 6] = 65; // A
    out[o + 7] = 76; // L
    out[o + 8] = 73; // I
    out[o + 9] = 68; // D
    out[o + 10] = 10;
    o += 11;
  }
}

for (let i = 0; i < n; i++) {
  const t = T[buf[i]];
  if (pos >= 4) {
    // Tail of the line: digits and letters fold into rem.
    if (t >= 3 && t < 16) {
      if (rem >= 10000000) rem %= 97;
      rem = rem * 10 + t - 3;
      pos++;
    } else if (t >= 16) {
      if (rem >= 10000000) rem %= 97;
      rem = rem * 100 + t - 16;
      pos++;
    } else if (t === 0) {
      continue; // space
    } else if (t === 1) {
      emit(
        !bad && pos >= 15 && pos <= 34 &&
          ((rem % 97) * 27 + head) % 97 === 1,
      );
      pos = 0;
      c0 = 0;
      c1 = 0;
      bad = 0;
      head = 0;
      rem = 0;
    } else {
      bad = 1;
      pos++;
    }
    continue;
  }
  // Head of the line: fewer than four non-space characters so far.
  if (t === 0) continue; // space
  if (t === 1) {
    emit(false); // too short to be an IBAN
    pos = 0;
    c0 = 0;
    c1 = 0;
    bad = 0;
    head = 0;
    rem = 0;
    continue;
  }
  if (pos === 0) {
    if (t >= 16) {
      c0 = t + 39;
      head = t - 16;
    } else bad = 1;
  } else if (pos === 1) {
    if (t >= 16) {
      c1 = t + 39;
      head = head * 100 + t - 16;
    } else bad = 1;
  } else if (t >= 3 && t < 16) {
    head = head * 10 + t - 3; // check digit
  } else bad = 1;
  pos++;
}

// The kit ends every line with LF; answer a trailing partial line too,
// so no input line is ever dropped.
if (n > 0 && buf[n - 1] !== 10) {
  emit(
    !bad && pos >= 15 && pos <= 34 && ((rem % 97) * 27 + head) % 97 === 1,
  );
}

fs.writeFileSync(outDir + '/' + name.slice(0, -3) + '.out', out.subarray(0, o));
