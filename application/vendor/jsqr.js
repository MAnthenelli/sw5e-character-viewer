/**
 * SW5e Offline Zero-Dependency QR Code Decoder (ISO/IEC 18004:2015, Versions 1-40)
 * Classic-JS bundle exposing global jsQR(data, width, height, options) matching the jsQR API:
 *   { binaryData: number[], data: string, version: number, location: { ... } } | null
 *
 * Clean-room pure-JS implementation of ISO/IEC 18004:2015. Zero external dependencies.
 */
(function (root) {
  "use strict";

  // Exact ISO/IEC 18004:2015 Table 9: ECC codewords per block, indexed by [eccOrdinal][version]
  // eccOrdinal: 0=L, 1=M, 2=Q, 3=H
  const ECC_CODEWORDS_PER_BLOCK = [
    [-1, 7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22, 24, 28, 30, 28, 28, 28, 28, 30, 30, 26, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
    [-1, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26, 26, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28],
    [-1, 13, 22, 18, 26, 18, 24, 18, 22, 20, 24, 28, 26, 24, 20, 30, 24, 28, 28, 26, 30, 28, 30, 30, 30, 30, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
    [-1, 17, 28, 22, 16, 22, 28, 26, 26, 24, 28, 24, 28, 22, 24, 24, 30, 28, 28, 26, 28, 30, 24, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30]
  ];

  // Exact ISO/IEC 18004:2015 Table 9: Number of error correction blocks, indexed by [eccOrdinal][version]
  const NUM_ERROR_CORRECTION_BLOCKS = [
    [-1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6, 6, 6, 6, 7, 8, 8, 9, 9, 10, 12, 12, 12, 13, 14, 15, 16, 17, 18, 19, 19, 20, 21, 22, 24, 25],
    [-1, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17, 18, 20, 21, 23, 25, 26, 28, 29, 31, 33, 35, 37, 38, 40, 43, 45, 47, 49],
    [-1, 1, 1, 2, 2, 4, 4, 6, 6, 8, 8, 8, 10, 12, 16, 12, 17, 16, 18, 21, 20, 23, 23, 25, 27, 29, 34, 34, 35, 38, 40, 43, 45, 48, 51, 53, 56, 59, 62, 65, 68],
    [-1, 1, 1, 2, 4, 4, 4, 5, 6, 8, 8, 11, 11, 16, 16, 18, 16, 19, 21, 25, 25, 25, 34, 30, 32, 35, 37, 40, 42, 45, 48, 51, 54, 57, 60, 63, 66, 70, 74, 77, 81]
  ];

  // Format info formatBits -> eccOrdinal: 1->L(0), 0->M(1), 3->Q(2), 2->H(3)
  const FORMAT_BITS_TO_ECC = [1, 0, 3, 2];

  // Valid format info lookup table (all 32 valid 15-bit BCH(15,5) XOR 0x5412 codewords)
  const FORMAT_INFO_TABLE = [];
  for (let eccFmt = 0; eccFmt < 4; eccFmt++) {
    for (let mask = 0; mask < 8; mask++) {
      const data = (eccFmt << 3) | mask;
      let rem = data;
      for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
      const bits = ((data << 10) | rem) ^ 0x5412;
      FORMAT_INFO_TABLE.push({ bits, eccOrdinal: FORMAT_BITS_TO_ECC[eccFmt], mask });
    }
  }

  // Valid version info lookup table (versions 7..40, 18-bit BCH(18,6))
  const VERSION_INFO_TABLE = [];
  for (let ver = 7; ver <= 40; ver++) {
    let rem = ver;
    for (let i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25);
    VERSION_INFO_TABLE.push({ bits: (ver << 12) | rem, version: ver });
  }

  const ALPHANUMERIC_CHARS = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:";

  // GF(256) log/exp tables with primitive polynomial 0x11D
  const GF_EXP = new Uint8Array(512);
  const GF_LOG = new Uint8Array(256);
  (function initGF() {
    let x = 1;
    for (let i = 0; i < 255; i++) {
      GF_EXP[i] = x;
      GF_LOG[x] = i;
      x <<= 1;
      if (x & 0x100) x ^= 0x11d;
    }
    for (let i = 255; i < 512; i++) {
      GF_EXP[i] = GF_EXP[i - 255];
    }
  })();

  function gfMul(a, b) {
    if (a === 0 || b === 0) return 0;
    return GF_EXP[GF_LOG[a] + GF_LOG[b]];
  }

  function gfInv(a) {
    if (a === 0) throw new Error("GF(256) divide by zero");
    return GF_EXP[255 - GF_LOG[a]];
  }

  function rsPolyEval(poly, x) {
    let y = poly[0];
    for (let i = 1; i < poly.length; i++) {
      y = gfMul(y, x) ^ poly[i];
    }
    return y;
  }

  function rsDecode(received, eccLen) {
    const n = received.length;
    const syndromes = new Uint8Array(eccLen);
    let hasError = false;
    for (let i = 0; i < eccLen; i++) {
      const s = rsPolyEval(received, GF_EXP[i]);
      syndromes[i] = s;
      if (s !== 0) hasError = true;
    }
    if (!hasError) return received.slice(0, n - eccLen);

    // Berlekamp-Massey algorithm to find error locator polynomial lambda(x)
    // Convention: lambda[0] = 1, lambda(x) = 1 + lambda[1]*x + ... + lambda[L]*x^L
    let C = [1];
    let B = [1];
    let L = 0;
    let m = 1;
    let b = 1;
    for (let i = 0; i < eccLen; i++) {
      let d = syndromes[i];
      for (let j = 1; j <= L; j++) {
        if (j < C.length) d ^= gfMul(C[j], syndromes[i - j]);
      }
      if (d === 0) {
        m++;
      } else {
        const T = C.slice();
        const coef = gfMul(d, gfInv(b));
        while (C.length < B.length + m) C.push(0);
        for (let j = 0; j < B.length; j++) {
          C[j + m] ^= gfMul(coef, B[j]);
        }
        if (2 * L <= i) {
          L = i + 1 - L;
          B = T;
          b = d;
          m = 1;
        } else {
          m++;
        }
      }
    }

    // Trim trailing zeros in C
    while (C.length > 1 && C[C.length - 1] === 0) C.pop();
    const numErrors = C.length - 1;
    if (numErrors === 0 || numErrors > Math.floor(eccLen / 2)) return null;

    // Chien search: find roots of C(x) = 0 for x = alpha^{-pos}
    const errPos = [];
    const errInvX = [];
    for (let pos = 0; pos < n; pos++) {
      const xi = GF_EXP[pos]; // alpha^pos
      const xiInv = gfInv(xi); // alpha^{-pos}
      let evalVal = 0;
      let pow = 1;
      for (let j = 0; j < C.length; j++) {
        evalVal ^= gfMul(C[j], pow);
        pow = gfMul(pow, xiInv);
      }
      if (evalVal === 0) {
        errPos.push(n - 1 - pos);
        errInvX.push(xi);
      }
    }
    if (errPos.length !== numErrors) return null;

    // Compute error evaluator polynomial Omega(x) = S(x) * C(x) mod x^eccLen
    const omega = new Uint8Array(eccLen);
    for (let i = 0; i < eccLen; i++) {
      let sum = 0;
      for (let j = 0; j <= i && j < C.length; j++) {
        sum ^= gfMul(syndromes[i - j], C[j]);
      }
      omega[i] = sum;
    }

    // Formal derivative C'(x) in GF(2^8): odd-indexed coefficients
    // Forney algorithm: e_k = X_k * Omega(X_k^-1) / C'(X_k^-1)
    const out = received.slice();
    for (let k = 0; k < numErrors; k++) {
      const xi = errInvX[k];
      const xiInv = gfInv(xi);
      // Evaluate Omega(xiInv)
      let num = 0;
      let pow = 1;
      for (let j = 0; j < omega.length; j++) {
        num ^= gfMul(omega[j], pow);
        pow = gfMul(pow, xiInv);
      }
      // Evaluate C'(xiInv) = sum_{j odd} C[j] * (xiInv)^(j-1)
      let den = 0;
      for (let j = 1; j < C.length; j += 2) {
        let p = 1;
        for (let t = 0; t < j - 1; t++) p = gfMul(p, xiInv);
        den ^= gfMul(C[j], p);
      }
      if (den === 0) return null;
      const errVal = gfMul(xi, gfMul(num, gfInv(den)));
      out[errPos[k]] ^= errVal;
    }

    // Verify all syndromes are zero after correction
    for (let i = 0; i < eccLen; i++) {
      if (rsPolyEval(out, GF_EXP[i]) !== 0) return null;
    }
    return out.slice(0, n - eccLen);
  }

  function popcount(x) {
    let c = 0;
    while (x) {
      c += x & 1;
      x >>>= 1;
    }
    return c;
  }

  function getNumRawDataModules(ver) {
    let result = (16 * ver + 128) * ver + 64;
    if (ver >= 2) {
      const numAlign = Math.floor(ver / 7) + 2;
      result -= (25 * numAlign - 10) * numAlign - 55;
      if (ver >= 7) result -= 36;
    }
    return result;
  }

  function getAlignmentPatternPositions(ver) {
    if (ver === 1) return [];
    const numAlign = Math.floor(ver / 7) + 2;
    const step = (ver === 32) ? 26 : Math.ceil((ver * 4 + 4) / (numAlign * 2 - 2)) * 2;
    const result = [6];
    for (let pos = ver * 4 + 10; result.length < numAlign; pos -= step) {
      result.splice(1, 0, pos);
    }
    return result;
  }

  function buildFunctionMask(version) {
    const sz = version * 4 + 17;
    const mask = new Uint8Array(sz * sz);
    const setRect = (x0, y0, w, h) => {
      for (let y = y0; y < y0 + h; y++) {
        for (let x = x0; x < x0 + w; x++) {
          if (x >= 0 && x < sz && y >= 0 && y < sz) mask[y * sz + x] = 1;
        }
      }
    };
    // Finder + separator + format areas
    setRect(0, 0, 9, 9);
    setRect(sz - 8, 0, 8, 9);
    setRect(0, sz - 8, 9, 8);
    // Timing patterns
    setRect(6, 0, 1, sz);
    setRect(0, 6, sz, 1);
    // Alignment patterns
    const pos = getAlignmentPatternPositions(version);
    const n = pos.length;
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        if (!((i === 0 && j === 0) || (i === 0 && j === n - 1) || (i === n - 1 && j === 0))) {
          setRect(pos[i] - 2, pos[j] - 2, 5, 5);
        }
      }
    }
    // Version info
    if (version >= 7) {
      setRect(sz - 11, 0, 3, 6);
      setRect(0, sz - 11, 6, 3);
    }
    return mask;
  }

  function maskBit(mask, x, y) {
    switch (mask) {
      case 0: return (x + y) % 2 === 0;
      case 1: return y % 2 === 0;
      case 2: return x % 3 === 0;
      case 3: return (x + y) % 3 === 0;
      case 4: return (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0;
      case 5: return ((x * y) % 2) + ((x * y) % 3) === 0;
      case 6: return (((x * y) % 2) + ((x * y) % 3)) % 2 === 0;
      case 7: return (((x + y) % 2) + ((x * y) % 3)) % 2 === 0;
      default: return false;
    }
  }

  function decodeFormatBits(bits) {
    let best = null;
    let bestDist = 4;
    for (let i = 0; i < FORMAT_INFO_TABLE.length; i++) {
      const entry = FORMAT_INFO_TABLE[i];
      const dist = popcount(bits ^ entry.bits);
      if (dist < bestDist) {
        bestDist = dist;
        best = entry;
      }
    }
    return best;
  }

  function decodeVersionBits(bits) {
    let best = null;
    let bestDist = 4;
    for (let i = 0; i < VERSION_INFO_TABLE.length; i++) {
      const entry = VERSION_INFO_TABLE[i];
      const dist = popcount(bits ^ entry.bits);
      if (dist < bestDist) {
        bestDist = dist;
        best = entry.version;
      }
    }
    return best;
  }

  // Adaptive local thresholding (jsQR-style 8x8 block binarizer)
  function binarize(rgba, width, height, invert) {
    const gray = new Uint8Array(width * height);
    for (let i = 0, p = 0; i < gray.length; i++, p += 4) {
      gray[i] = (0.2126 * rgba[p] + 0.7152 * rgba[p + 1] + 0.0722 * rgba[p + 2]) | 0;
    }

    const regionSize = 8;
    const hRegions = Math.ceil(width / regionSize);
    const vRegions = Math.ceil(height / regionSize);
    const regionThresh = new Uint8Array(hRegions * vRegions);

    for (let ry = 0; ry < vRegions; ry++) {
      const y0 = ry * regionSize;
      const y1 = Math.min(height, y0 + regionSize);
      for (let rx = 0; rx < hRegions; rx++) {
        const x0 = rx * regionSize;
        const x1 = Math.min(width, x0 + regionSize);
        let min = 255;
        let max = 0;
        let sum = 0;
        let count = 0;
        for (let y = y0; y < y1; y++) {
          let row = y * width;
          for (let x = x0; x < x1; x++) {
            const v = gray[row + x];
            if (v < min) min = v;
            if (v > max) max = v;
            sum += v;
            count++;
          }
        }
        let avg = sum / count;
        if (max - min <= 24) {
          avg = min / 2;
          if (ry > 0 && rx > 0) {
            const prevAvg = (
              regionThresh[(ry - 1) * hRegions + rx] +
              2 * regionThresh[ry * hRegions + (rx - 1)] +
              regionThresh[(ry - 1) * hRegions + (rx - 1)]
            ) / 4;
            if (min < prevAvg) avg = prevAvg;
          }
        }
        regionThresh[ry * hRegions + rx] = avg | 0;
      }
    }

    const out = new Uint8Array(width * height);
    for (let ry = 0; ry < vRegions; ry++) {
      const y0 = ry * regionSize;
      const y1 = Math.min(height, y0 + regionSize);
      const ryMin = Math.max(0, ry - 2);
      const ryMax = Math.min(vRegions - 1, ry + 2);
      for (let rx = 0; rx < hRegions; rx++) {
        const x0 = rx * regionSize;
        const x1 = Math.min(width, x0 + regionSize);
        const rxMin = Math.max(0, rx - 2);
        const rxMax = Math.min(hRegions - 1, rx + 2);
        let tSum = 0;
        let tCount = 0;
        for (let ty = ryMin; ty <= ryMax; ty++) {
          for (let tx = rxMin; tx <= rxMax; tx++) {
            tSum += regionThresh[ty * hRegions + tx];
            tCount++;
          }
        }
        const t = tSum / tCount;
        for (let y = y0; y < y1; y++) {
          const row = y * width;
          for (let x = x0; x < x1; x++) {
            const isDark = gray[row + x] <= t;
            out[row + x] = invert ? (isDark ? 0 : 1) : (isDark ? 1 : 0);
          }
        }
      }
    }
    return { data: out, width, height };
  }

  function bitGet(matrix, x, y) {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    if (ix < 0 || ix >= matrix.width || iy < 0 || iy >= matrix.height) return 0;
    return matrix.data[iy * matrix.width + ix];
  }

  function checkRatio(state, maxVarFactor) {
    let total = 0;
    for (let i = 0; i < 5; i++) {
      if (state[i] === 0) return false;
      total += state[i];
    }
    if (total < 7) return false;
    const modSize = total / 7;
    const maxVar = modSize * (maxVarFactor || 0.5);
    return (
      Math.abs(modSize - state[0]) < maxVar &&
      Math.abs(modSize - state[1]) < maxVar &&
      Math.abs(3 * modSize - state[2]) < 3 * maxVar &&
      Math.abs(modSize - state[3]) < maxVar &&
      Math.abs(modSize - state[4]) < maxVar
    );
  }

  function centerFromEnd(state, end) {
    return end - state[4] - state[3] - state[2] / 2;
  }

  function crossCheckVertical(matrix, startY, centerX, maxCount, originalTotal) {
    const h = matrix.height;
    const state = [0, 0, 0, 0, 0];
    let y = Math.floor(startY);
    while (y >= 0 && bitGet(matrix, centerX, y)) { state[2]++; y--; }
    if (y < 0) return NaN;
    while (y >= 0 && !bitGet(matrix, centerX, y) && state[1] <= maxCount) { state[1]++; y--; }
    if (y < 0 || state[1] > maxCount) return NaN;
    while (y >= 0 && bitGet(matrix, centerX, y) && state[0] <= maxCount) { state[0]++; y--; }
    if (state[0] > maxCount) return NaN;

    y = Math.floor(startY) + 1;
    while (y < h && bitGet(matrix, centerX, y)) { state[2]++; y++; }
    if (y >= h) return NaN;
    while (y < h && !bitGet(matrix, centerX, y) && state[3] < maxCount) { state[3]++; y++; }
    if (y >= h || state[3] >= maxCount) return NaN;
    while (y < h && bitGet(matrix, centerX, y) && state[4] < maxCount) { state[4]++; y++; }
    if (state[4] >= maxCount) return NaN;

    const total = state[0] + state[1] + state[2] + state[3] + state[4];
    if (5 * Math.abs(total - originalTotal) >= 2 * originalTotal) return NaN;
    return checkRatio(state, 0.5) ? centerFromEnd(state, y) : NaN;
  }

  function crossCheckHorizontal(matrix, startX, centerY, maxCount, originalTotal) {
    const w = matrix.width;
    const state = [0, 0, 0, 0, 0];
    let x = Math.floor(startX);
    while (x >= 0 && bitGet(matrix, x, centerY)) { state[2]++; x--; }
    if (x < 0) return NaN;
    while (x >= 0 && !bitGet(matrix, x, centerY) && state[1] <= maxCount) { state[1]++; x--; }
    if (x < 0 || state[1] > maxCount) return NaN;
    while (x >= 0 && bitGet(matrix, x, centerY) && state[0] <= maxCount) { state[0]++; x--; }
    if (state[0] > maxCount) return NaN;

    x = Math.floor(startX) + 1;
    while (x < w && bitGet(matrix, x, centerY)) { state[2]++; x++; }
    if (x >= w) return NaN;
    while (x < w && !bitGet(matrix, x, centerY) && state[3] < maxCount) { state[3]++; x++; }
    if (x >= w || state[3] >= maxCount) return NaN;
    while (x < w && bitGet(matrix, x, centerY) && state[4] < maxCount) { state[4]++; x++; }
    if (state[4] >= maxCount) return NaN;

    const total = state[0] + state[1] + state[2] + state[3] + state[4];
    if (5 * Math.abs(total - originalTotal) >= originalTotal) return NaN;
    return checkRatio(state, 0.5) ? centerFromEnd(state, x) : NaN;
  }

  function findFinderPatterns(matrix) {
    const w = matrix.width;
    const h = matrix.height;
    const skipRows = Math.max(1, Math.min(3, Math.floor((3 * h) / (4 * 97))));
    const possible = [];

    for (let y = skipRows - 1; y < h; y += skipRows) {
      const state = [0, 0, 0, 0, 0];
      let currentState = 0;
      const row = y * w;
      for (let x = 0; x < w; x++) {
        if (matrix.data[row + x]) {
          if ((currentState & 1) === 1) currentState++;
          state[currentState]++;
        } else {
          if ((currentState & 1) === 0) {
            if (currentState === 4) {
              if (checkRatio(state, 0.5)) {
                const origTotal = state[0] + state[1] + state[2] + state[3] + state[4];
                const cx0 = centerFromEnd(state, x);
                const cy = crossCheckVertical(matrix, y, cx0, state[2], origTotal);
                if (!Number.isNaN(cy)) {
                  const cx = crossCheckHorizontal(matrix, cx0, cy, state[2], origTotal);
                  if (!Number.isNaN(cx)) {
                    const estSize = origTotal / 7;
                    let merged = false;
                    for (let i = 0; i < possible.length; i++) {
                      const p = possible[i];
                      if (Math.abs(p.y - cy) <= Math.max(estSize, p.moduleSize) * 1.5 &&
                          Math.abs(p.x - cx) <= Math.max(estSize, p.moduleSize) * 1.5 &&
                          Math.abs(p.moduleSize - estSize) <= Math.max(1, p.moduleSize * 0.5)) {
                        const c = p.count;
                        p.x = (c * p.x + cx) / (c + 1);
                        p.y = (c * p.y + cy) / (c + 1);
                        p.moduleSize = (c * p.moduleSize + estSize) / (c + 1);
                        p.count = c + 1;
                        merged = true;
                        break;
                      }
                    }
                    if (!merged) {
                      possible.push({ x: cx, y: cy, moduleSize: estSize, count: 1 });
                    }
                  }
                }
                currentState = 0;
                state[0] = state[1] = state[2] = state[3] = state[4] = 0;
              } else {
                state[0] = state[2]; state[1] = state[3]; state[2] = state[4]; state[3] = 1; state[4] = 0;
                currentState = 3;
              }
            } else {
              state[++currentState]++;
            }
          } else {
            state[currentState]++;
          }
        }
      }
      if (checkRatio(state, 0.5)) {
        const origTotal = state[0] + state[1] + state[2] + state[3] + state[4];
        const cx0 = centerFromEnd(state, w);
        const cy = crossCheckVertical(matrix, y, cx0, state[2], origTotal);
        if (!Number.isNaN(cy)) {
          const cx = crossCheckHorizontal(matrix, cx0, cy, state[2], origTotal);
          if (!Number.isNaN(cx)) {
            const estSize = origTotal / 7;
            let merged = false;
            for (let i = 0; i < possible.length; i++) {
              const p = possible[i];
              if (Math.abs(p.y - cy) <= Math.max(estSize, p.moduleSize) * 1.5 &&
                  Math.abs(p.x - cx) <= Math.max(estSize, p.moduleSize) * 1.5 &&
                  Math.abs(p.moduleSize - estSize) <= Math.max(1, p.moduleSize * 0.5)) {
                const c = p.count;
                p.x = (c * p.x + cx) / (c + 1);
                p.y = (c * p.y + cy) / (c + 1);
                p.moduleSize = (c * p.moduleSize + estSize) / (c + 1);
                p.count = c + 1;
                merged = true;
                break;
              }
            }
            if (!merged) {
              possible.push({ x: cx, y: cy, moduleSize: estSize, count: 1 });
            }
          }
        }
      }
    }

    if (possible.length < 3) return [];
    possible.sort((a, b) => b.count - a.count || b.moduleSize - a.moduleSize);

    // Collect ranked valid right-triangle triplets so attemptDecodeMatrix can verify via decodeFromGrid
    const limit = Math.min(possible.length, 10);
    const candidates = [];
    for (let i = 0; i < limit - 2; i++) {
      for (let j = i + 1; j < limit - 1; j++) {
        for (let k = j + 1; k < limit; k++) {
          const ordered = orderFinderPatterns([possible[i], possible[j], possible[k]]);
          if (ordered) candidates.push(ordered);
        }
      }
    }
    candidates.sort((a, b) => a._score - b._score);
    return candidates.slice(0, 12);
  }

  function dist(a, b) {
    return Math.hypot(a.x - b.x, a.y - b.y);
  }

  function orderFinderPatterns(pts) {
    const minMod = Math.min(pts[0].moduleSize, pts[1].moduleSize, pts[2].moduleSize);
    const maxMod = Math.max(pts[0].moduleSize, pts[1].moduleSize, pts[2].moduleSize);
    if (minMod <= 0 || maxMod / minMod > 1.5) return null;
    const ab = dist(pts[0], pts[1]);
    const bc = dist(pts[1], pts[2]);
    const ac = dist(pts[0], pts[2]);
    let topLeft, pointA, pointB;
    if (bc >= ab && bc >= ac) {
      topLeft = pts[0]; pointA = pts[1]; pointB = pts[2];
    } else if (ac >= bc && ac >= ab) {
      topLeft = pts[1]; pointA = pts[0]; pointB = pts[2];
    } else {
      topLeft = pts[2]; pointA = pts[0]; pointB = pts[1];
    }
    const leg1 = dist(topLeft, pointA);
    const leg2 = dist(topLeft, pointB);
    const hyp = dist(pointA, pointB);
    if (leg1 < 5 || leg2 < 5) return null;
    if (Math.abs(leg1 - leg2) / Math.max(leg1, leg2) > 0.35) return null;
    const expectedHyp = Math.hypot(leg1, leg2);
    if (Math.abs(hyp - expectedHyp) / expectedHyp > 0.3) return null;

    // Cross product: (pointB - topLeft) x (pointA - topLeft)
    const cross = (pointB.x - topLeft.x) * (pointA.y - topLeft.y) - (pointB.y - topLeft.y) * (pointA.x - topLeft.x);
    let bottomLeft = pointA;
    let topRight = pointB;
    if (cross < 0) {
      bottomLeft = pointB;
      topRight = pointA;
    }
    const sizeSpread = (maxMod - minMod) / minMod;
    const legRatio = Math.abs(leg1 - leg2) / Math.max(leg1, leg2);
    const hypRatio = Math.abs(hyp - expectedHyp) / expectedHyp;
    const totalCount = (topLeft.count || 1) + (topRight.count || 1) + (bottomLeft.count || 1);
    const _score = sizeSpread * 2 + legRatio + hypRatio - Math.min(totalCount, 30) * 0.01;
    return { topLeft, topRight, bottomLeft, _score };
  }

  // 3x3 perspective transform helpers (square -> quad)
  function squareToQuad(p0, p1, p2, p3) {
    const dx3 = p0.x - p1.x + p2.x - p3.x;
    const dy3 = p0.y - p1.y + p2.y - p3.y;
    if (dx3 === 0 && dy3 === 0) {
      return {
        a11: p1.x - p0.x, a21: p2.x - p1.x, a31: p0.x,
        a12: p1.y - p0.y, a22: p2.y - p1.y, a32: p0.y,
        a13: 0, a23: 0, a33: 1
      };
    }
    const dx1 = p1.x - p2.x;
    const dx2 = p3.x - p2.x;
    const dy1 = p1.y - p2.y;
    const dy2 = p3.y - p2.y;
    const den = dx1 * dy2 - dx2 * dy1;
    const a13 = (dx3 * dy2 - dx2 * dy3) / den;
    const a23 = (dx1 * dy3 - dx3 * dy1) / den;
    return {
      a11: p1.x - p0.x + a13 * p1.x, a21: p3.x - p0.x + a23 * p3.x, a31: p0.x,
      a12: p1.y - p0.y + a13 * p1.y, a22: p3.y - p0.y + a23 * p3.y, a32: p0.y,
      a13, a23, a33: 1
    };
  }

  function adjoint(m) {
    return {
      a11: m.a22 * m.a33 - m.a23 * m.a32,
      a21: m.a23 * m.a31 - m.a21 * m.a33,
      a31: m.a21 * m.a32 - m.a22 * m.a31,
      a12: m.a13 * m.a32 - m.a12 * m.a33,
      a22: m.a11 * m.a33 - m.a13 * m.a31,
      a32: m.a12 * m.a31 - m.a11 * m.a32,
      a13: m.a12 * m.a23 - m.a13 * m.a22,
      a23: m.a13 * m.a21 - m.a11 * m.a23,
      a33: m.a11 * m.a22 - m.a12 * m.a21
    };
  }

  function mulMat(a, b) {
    return {
      a11: a.a11 * b.a11 + a.a21 * b.a12 + a.a31 * b.a13,
      a21: a.a11 * b.a21 + a.a21 * b.a22 + a.a31 * b.a23,
      a31: a.a11 * b.a31 + a.a21 * b.a32 + a.a31 * b.a33,
      a12: a.a12 * b.a11 + a.a22 * b.a12 + a.a32 * b.a13,
      a22: a.a12 * b.a21 + a.a22 * b.a22 + a.a32 * b.a23,
      a32: a.a12 * b.a31 + a.a22 * b.a32 + a.a32 * b.a33,
      a13: a.a13 * b.a11 + a.a23 * b.a12 + a.a33 * b.a13,
      a23: a.a13 * b.a21 + a.a23 * b.a22 + a.a33 * b.a23,
      a33: a.a13 * b.a31 + a.a23 * b.a32 + a.a33 * b.a33
    };
  }

  function buildTransform(dimension, topLeft, topRight, bottomLeft, alignment) {
    const dimMinus3 = dimension - 3.5;
    let bottomRightX, bottomRightY, sourceBRX, sourceBRY;
    if (alignment) {
      bottomRightX = alignment.x;
      bottomRightY = alignment.y;
      sourceBRX = dimMinus3 - 3;
      sourceBRY = dimMinus3 - 3;
    } else {
      bottomRightX = (topRight.x - topLeft.x) + bottomLeft.x;
      bottomRightY = (topRight.y - topLeft.y) + bottomLeft.y;
      sourceBRX = dimMinus3;
      sourceBRY = dimMinus3;
    }
    const qToS = adjoint(squareToQuad(
      { x: 3.5, y: 3.5 },
      { x: dimMinus3, y: 3.5 },
      { x: sourceBRX, y: sourceBRY },
      { x: 3.5, y: dimMinus3 }
    ));
    const sToQ = squareToQuad(
      topLeft,
      topRight,
      { x: bottomRightX, y: bottomRightY },
      bottomLeft
    );
    return mulMat(sToQ, qToS);
  }

  function mapPoint(m, x, y) {
    const den = m.a13 * x + m.a23 * y + m.a33;
    return {
      x: (m.a11 * x + m.a21 * y + m.a31) / den,
      y: (m.a12 * x + m.a22 * y + m.a32) / den
    };
  }

  function findAlignmentPattern(matrix, estX, estY, modSize) {
    const radius = Math.max(4, Math.ceil(modSize * 5));
    const minX = Math.max(0, Math.floor(estX - radius));
    const maxX = Math.min(matrix.width - 1, Math.ceil(estX + radius));
    const minY = Math.max(0, Math.floor(estY - radius));
    const maxY = Math.min(matrix.height - 1, Math.ceil(estY + radius));

    let best = null;
    let bestScore = Infinity;

    for (let y = minY; y <= maxY; y++) {
      const state = [0, 0, 0];
      let cur = 0;
      for (let x = minX; x <= maxX; x++) {
        if (bitGet(matrix, x, y)) {
          if (cur === 1) { state[2]++; cur = 2; }
          else state[cur]++;
        } else {
          if (cur === 0 && state[0] > 0) { state[1]++; cur = 1; }
          else if (cur === 1) state[1]++;
          else if (cur === 2) {
            const total = state[0] + state[1] + state[2];
            const ms = total / 3;
            const maxVar = ms * 0.6;
            if (Math.abs(state[0] - ms) < maxVar && Math.abs(state[1] - ms) < maxVar && Math.abs(state[2] - ms) < maxVar) {
              const cx = x - state[2] - state[1] / 2;
              const d = Math.hypot(cx - estX, y - estY);
              if (d < bestScore) {
                bestScore = d;
                best = { x: cx, y };
              }
            }
            state[0] = state[2]; state[1] = 1; state[2] = 0; cur = 1;
          }
        }
      }
    }
    if (!best) return null;
    // Refine vertically around best.x, best.y
    const vx = Math.round(best.x);
    let y0 = Math.round(best.y);
    while (y0 > minY && bitGet(matrix, vx, y0 - 1)) y0--;
    let y1 = Math.round(best.y);
    while (y1 < maxY && bitGet(matrix, vx, y1 + 1)) y1++;
    best.y = (y0 + y1 + 1) / 2;
    return best;
  }

  function sampleGrid(matrix, transform, dimension) {
    const grid = new Uint8Array(dimension * dimension);
    for (let y = 0; y < dimension; y++) {
      const sy = y + 0.5;
      for (let x = 0; x < dimension; x++) {
        const pt = mapPoint(transform, x + 0.5, sy);
        grid[y * dimension + x] = bitGet(matrix, pt.x, pt.y);
      }
    }
    return grid;
  }

  function decodeFromGrid(grid, dimension) {
    // 1. Decode format info (both copies, matching encoder's MSB-first bit order)
    const readFormatCopy1 = () => {
      let b = 0;
      for (let i = 0; i <= 5; i++) b |= (grid[i * dimension + 8] << i);
      b |= (grid[7 * dimension + 8] << 6);
      b |= (grid[8 * dimension + 8] << 7);
      b |= (grid[8 * dimension + 7] << 8);
      for (let i = 9; i < 15; i++) b |= (grid[8 * dimension + (14 - i)] << i);
      return b;
    };
    const readFormatCopy2 = () => {
      let b = 0;
      for (let i = 0; i < 8; i++) b |= (grid[8 * dimension + (dimension - 1 - i)] << i);
      for (let i = 8; i < 15; i++) b |= (grid[(dimension - 15 + i) * dimension + 8] << i);
      return b;
    };

    const fmt = decodeFormatBits(readFormatCopy1()) || decodeFormatBits(readFormatCopy2());
    if (!fmt) return null;

    // 2. Decode version
    let version = Math.round((dimension - 17) / 4);
    if (version >= 7) {
      let v1 = 0;
      let v2 = 0;
      for (let i = 0; i < 18; i++) {
        const a = dimension - 11 + (i % 3);
        const b = Math.floor(i / 3);
        v1 |= (grid[b * dimension + a] << i);
        v2 |= (grid[a * dimension + b] << i);
      }
      const decodedVer = decodeVersionBits(v1) || decodeVersionBits(v2);
      if (decodedVer) version = decodedVer;
    }
    if (version < 1 || version > 40 || version * 4 + 17 !== dimension) return null;

    // 3. Unmask & extract raw codewords in zigzag order
    const fnMask = buildFunctionMask(version);
    const totalCodewords = Math.floor(getNumRawDataModules(version) / 8);
    const rawCodewords = new Uint8Array(totalCodewords);
    let byteIdx = 0;
    let bitIdx = 0;
    let curByte = 0;

    for (let right = dimension - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      const upward = ((right + 1) & 2) === 0;
      for (let vert = 0; vert < dimension; vert++) {
        const y = upward ? dimension - 1 - vert : vert;
        for (let j = 0; j < 2; j++) {
          const x = right - j;
          if (!fnMask[y * dimension + x]) {
            const bit = grid[y * dimension + x] ^ (maskBit(fmt.mask, x, y) ? 1 : 0);
            curByte = (curByte << 1) | bit;
            bitIdx++;
            if (bitIdx === 8) {
              if (byteIdx < totalCodewords) rawCodewords[byteIdx++] = curByte;
              curByte = 0;
              bitIdx = 0;
            }
          }
        }
      }
    }

    // 4. De-interleave blocks & apply Reed-Solomon error correction
    const eccOrd = fmt.eccOrdinal;
    const numBlocks = NUM_ERROR_CORRECTION_BLOCKS[eccOrd][version];
    const blockEccLen = ECC_CODEWORDS_PER_BLOCK[eccOrd][version];
    const numShortBlocks = numBlocks - (totalCodewords % numBlocks);
    const shortBlockLen = Math.floor(totalCodewords / numBlocks);

    const blocks = [];
    for (let i = 0; i < numBlocks; i++) {
      const bLen = shortBlockLen + (i < numShortBlocks ? 0 : 1);
      blocks.push(new Uint8Array(bLen));
    }

    let offset = 0;
    const shortDatLen = shortBlockLen - blockEccLen;
    for (let i = 0; i < shortDatLen; i++) {
      for (let j = 0; j < numBlocks; j++) {
        blocks[j][i] = rawCodewords[offset++];
      }
    }
    for (let j = numShortBlocks; j < numBlocks; j++) {
      blocks[j][shortDatLen] = rawCodewords[offset++];
    }
    for (let i = 0; i < blockEccLen; i++) {
      for (let j = 0; j < numBlocks; j++) {
        const dLen = shortDatLen + (j < numShortBlocks ? 0 : 1);
        blocks[j][dLen + i] = rawCodewords[offset++];
      }
    }

    const dataBytes = [];
    for (let j = 0; j < numBlocks; j++) {
      const corrected = rsDecode(blocks[j], blockEccLen);
      if (!corrected) return null;
      for (let i = 0; i < corrected.length; i++) {
        dataBytes.push(corrected[i]);
      }
    }

    // 5. Decode bitstream segments
    return decodeBitstream(new Uint8Array(dataBytes), version);
  }

  function decodeBitstream(bytes, version) {
    let bitPos = 0;
    const totalBits = bytes.length * 8;
    const readBits = (n) => {
      if (n === 0) return 0;
      if (bitPos + n > totalBits) return -1;
      let val = 0;
      for (let i = 0; i < n; i++) {
        const bp = bitPos + i;
        val = (val << 1) | ((bytes[bp >>> 3] >>> (7 - (bp & 7))) & 1);
      }
      bitPos += n;
      return val;
    };

    const ccGroup = version <= 9 ? 0 : (version <= 26 ? 1 : 2);
    const numCCBits = [10, 12, 14][ccGroup];
    const alphaCCBits = [9, 11, 13][ccGroup];
    const byteCCBits = [8, 16, 16][ccGroup];

    const binaryData = [];
    while (bitPos + 4 <= totalBits) {
      const mode = readBits(4);
      if (mode === 0) break; // Terminator
      if (mode === 7) {
        // ECI
        const first = readBits(8);
        if (first < 0) return null;
        if ((first & 0x80) === 0) continue;
        if ((first & 0xc0) === 0x80) { readBits(8); continue; }
        if ((first & 0xe0) === 0xc0) { readBits(16); continue; }
        return null;
      } else if (mode === 4) {
        // Byte mode (primary for SW5e QR transfer)
        const count = readBits(byteCCBits);
        if (count < 0) return null;
        for (let i = 0; i < count; i++) {
          const b = readBits(8);
          if (b < 0) return null;
          binaryData.push(b);
        }
      } else if (mode === 1) {
        // Numeric mode
        let count = readBits(numCCBits);
        if (count < 0) return null;
        let str = "";
        while (count >= 3) {
          const v = readBits(10);
          if (v < 0 || v >= 1000) return null;
          str += String(v).padStart(3, "0");
          count -= 3;
        }
        if (count === 2) {
          const v = readBits(7);
          if (v < 0 || v >= 100) return null;
          str += String(v).padStart(2, "0");
        } else if (count === 1) {
          const v = readBits(4);
          if (v < 0 || v >= 10) return null;
          str += String(v);
        }
        for (let i = 0; i < str.length; i++) binaryData.push(str.charCodeAt(i));
      } else if (mode === 2) {
        // Alphanumeric mode
        let count = readBits(alphaCCBits);
        if (count < 0) return null;
        let str = "";
        while (count >= 2) {
          const v = readBits(11);
          if (v < 0) return null;
          str += ALPHANUMERIC_CHARS[Math.floor(v / 45)] + ALPHANUMERIC_CHARS[v % 45];
          count -= 2;
        }
        if (count === 1) {
          const v = readBits(6);
          if (v < 0 || v >= 45) return null;
          str += ALPHANUMERIC_CHARS[v];
        }
        for (let i = 0; i < str.length; i++) binaryData.push(str.charCodeAt(i));
      } else {
        // Unsupported mode (e.g. Kanji/Structured Append)
        return null;
      }
    }

    let text = "";
    try {
      if (typeof TextDecoder === "function") {
        text = new TextDecoder("utf-8", { fatal: false }).decode(new Uint8Array(binaryData));
      } else {
        for (let i = 0; i < binaryData.length; i++) text += String.fromCharCode(binaryData[i]);
      }
    } catch {
      text = "";
    }

    return { binaryData, data: text, version };
  }

  function attemptDecodeTriplet(matrix, finders) {
    const { topLeft, topRight, bottomLeft } = finders;

    const avgModSize = (topLeft.moduleSize + topRight.moduleSize + bottomLeft.moduleSize) / 3;
    const distTop = dist(topLeft, topRight);
    const distLeft = dist(topLeft, bottomLeft);
    const avgDist = (distTop + distLeft) / 2;
    const estDimRaw = Math.round(avgDist / avgModSize) + 7;

    // Candidate dimensions: snapped to 4*v+17, plus neighbors in case moduleSize estimate is slightly off
    const baseVer = Math.max(1, Math.min(40, Math.round((estDimRaw - 17) / 4)));
    const candidateVersions = [];
    for (const delta of [0, -1, 1, -2, 2]) {
      const v = baseVer + delta;
      if (v >= 1 && v <= 40 && !candidateVersions.includes(v)) candidateVersions.push(v);
    }

    for (let ci = 0; ci < candidateVersions.length; ci++) {
      const ver = candidateVersions[ci];
      const dim = ver * 4 + 17;
      const modSizeEst = avgDist / (dim - 7);

      // Try alignment-refined homography first for version >= 2
      let alignment = null;
      if (ver >= 2) {
        const alignOffset = (dim - 10) / (dim - 7);
        const estAX = topLeft.x + (topRight.x - topLeft.x) * alignOffset + (bottomLeft.x - topLeft.x) * alignOffset;
        const estAY = topLeft.y + (topRight.y - topLeft.y) * alignOffset + (bottomLeft.y - topLeft.y) * alignOffset;
        alignment = findAlignmentPattern(matrix, estAX, estAY, modSizeEst);
      }

      const attempts = alignment ? [alignment, null] : [null];
      for (let ai = 0; ai < attempts.length; ai++) {
        const tf = buildTransform(dim, topLeft, topRight, bottomLeft, attempts[ai]);
        const grid = sampleGrid(matrix, tf, dim);
        const decoded = decodeFromGrid(grid, dim);
        if (decoded) {
          const tlCorner = mapPoint(tf, 0, 0);
          const trCorner = mapPoint(tf, dim, 0);
          const blCorner = mapPoint(tf, 0, dim);
          const brCorner = mapPoint(tf, dim, dim);
          return {
            binaryData: decoded.binaryData,
            data: decoded.data,
            version: decoded.version,
            location: {
              topLeftCorner: tlCorner,
              topRightCorner: trCorner,
              bottomLeftCorner: blCorner,
              bottomRightCorner: brCorner,
              topLeftFinderPattern: { x: topLeft.x, y: topLeft.y },
              topRightFinderPattern: { x: topRight.x, y: topRight.y },
              bottomLeftFinderPattern: { x: bottomLeft.x, y: bottomLeft.y },
              bottomRightAlignmentPattern: attempts[ai] ? { x: attempts[ai].x, y: attempts[ai].y } : undefined
            }
          };
        }
      }
    }
    return null;
  }

  function attemptDecodeMatrix(matrix) {
    const candidates = findFinderPatterns(matrix);
    if (!candidates || !candidates.length) return null;
    for (let i = 0; i < candidates.length; i++) {
      const res = attemptDecodeTriplet(matrix, candidates[i]);
      if (res) return res;
    }
    return null;
  }

  function jsQR(data, width, height, options) {
    if (!data || !width || !height || data.length < width * height * 4) return null;
    const opts = options && typeof options === "object" ? options : {};
    const inv = opts.inversionAttempts || "attemptBoth";

    if (inv === "dontInvert") {
      return attemptDecodeMatrix(binarize(data, width, height, false));
    }
    if (inv === "onlyInvert") {
      return attemptDecodeMatrix(binarize(data, width, height, true));
    }
    if (inv === "invertFirst") {
      return attemptDecodeMatrix(binarize(data, width, height, true)) ||
             attemptDecodeMatrix(binarize(data, width, height, false));
    }
    return attemptDecodeMatrix(binarize(data, width, height, false)) ||
           attemptDecodeMatrix(binarize(data, width, height, true));
  }

  if (root) {
    root.jsQR = jsQR;
  }
  if (typeof module === "object" && module && module.exports) {
    module.exports = jsQR;
  }
})(typeof globalThis !== "undefined" ? globalThis : (typeof window !== "undefined" ? window : this));
