/**
 * SW5e Offline Zero-Dependency QR Code Encoder (ISO/IEC 18004:2015, Versions 1-40)
 * Classic-JS bundle exposing global SW5E_QRCODEGEN matching Nayuki qrcodegen API:
 *   SW5E_QRCODEGEN.QrCode.encodeBinary(dataBytes, ecc)
 *   SW5E_QRCODEGEN.QrCode.encodeSegments(segs, ecc, minVer, maxVer, mask, boostEcl)
 *   SW5E_QRCODEGEN.QrSegment.makeBytes(dataBytes)
 *   SW5E_QRCODEGEN.QrCode.Ecc.{LOW, MEDIUM, QUARTILE, HIGH}
 *
 * Clean-room pure-JS implementation of ISO/IEC 18004:2015. Zero external dependencies.
 */
(function (root) {
  "use strict";

  const MIN_VERSION = 1;
  const MAX_VERSION = 40;
  const PENALTY_N1 = 3;
  const PENALTY_N2 = 3;
  const PENALTY_N3 = 40;
  const PENALTY_N4 = 10;

  // Exact ISO/IEC 18004:2015 Table 9: ECC codewords per block, indexed by [ecc.ordinal][version]
  const ECC_CODEWORDS_PER_BLOCK = [
    // Low (0)
    [-1, 7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22, 24, 28, 30, 28, 28, 28, 28, 30, 30, 26, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
    // Medium (1)
    [-1, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26, 26, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28],
    // Quartile (2)
    [-1, 13, 22, 18, 26, 18, 24, 18, 22, 20, 24, 28, 26, 24, 20, 30, 24, 28, 28, 26, 30, 28, 30, 30, 30, 30, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
    // High (3)
    [-1, 17, 28, 22, 16, 22, 28, 26, 26, 24, 28, 24, 28, 22, 24, 24, 30, 28, 28, 26, 28, 30, 24, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30]
  ];

  // Exact ISO/IEC 18004:2015 Table 9: Number of error correction blocks, indexed by [ecc.ordinal][version]
  const NUM_ERROR_CORRECTION_BLOCKS = [
    // Low (0)
    [-1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6, 6, 6, 6, 7, 8, 8, 9, 9, 10, 12, 12, 12, 13, 14, 15, 16, 17, 18, 19, 19, 20, 21, 22, 24, 25],
    // Medium (1)
    [-1, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17, 18, 20, 21, 23, 25, 26, 28, 29, 31, 33, 35, 37, 38, 40, 43, 45, 47, 49],
    // Quartile (2)
    [-1, 1, 1, 2, 2, 4, 4, 6, 6, 8, 8, 8, 10, 12, 16, 12, 17, 16, 18, 21, 20, 23, 23, 25, 27, 29, 34, 34, 35, 38, 40, 43, 45, 48, 51, 53, 56, 59, 62, 65, 68],
    // High (3)
    [-1, 1, 1, 2, 4, 4, 4, 5, 6, 8, 8, 11, 11, 16, 16, 18, 16, 19, 21, 25, 25, 25, 34, 30, 32, 35, 37, 40, 42, 45, 48, 51, 54, 57, 60, 63, 66, 70, 74, 77, 81]
  ];

  function getBit(x, i) {
    return ((x >>> i) & 1) !== 0;
  }

  function appendBits(val, len, bb) {
    if (len < 0 || len > 31 || (val >>> len) !== 0) {
      throw new RangeError("Value out of range");
    }
    for (let i = len - 1; i >= 0; i--) {
      bb.push((val >>> i) & 1);
    }
  }

  function reedSolomonMultiply(x, y) {
    let z = 0;
    for (let i = 7; i >= 0; i--) {
      z = (z << 1) ^ ((z >>> 7) * 0x11d);
      z ^= ((y >>> i) & 1) * x;
    }
    return z;
  }

  function reedSolomonComputeDivisor(degree) {
    const result = new Uint8Array(degree);
    result[degree - 1] = 1;
    let rootVal = 1;
    for (let i = 0; i < degree; i++) {
      for (let j = 0; j < degree; j++) {
        result[j] = reedSolomonMultiply(result[j], rootVal);
        if (j + 1 < degree) result[j] ^= result[j + 1];
      }
      rootVal = reedSolomonMultiply(rootVal, 0x02);
    }
    return result;
  }

  function reedSolomonComputeRemainder(data, divisor) {
    const result = new Uint8Array(divisor.length);
    for (let i = 0; i < data.length; i++) {
      const factor = data[i] ^ result[0];
      result.copyWithin(0, 1);
      result[result.length - 1] = 0;
      for (let j = 0; j < divisor.length; j++) {
        result[j] ^= reedSolomonMultiply(divisor[j], factor);
      }
    }
    return result;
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

  function getNumDataCodewords(ver, ecl) {
    return Math.floor(getNumRawDataModules(ver) / 8) -
      ECC_CODEWORDS_PER_BLOCK[ecl.ordinal][ver] * NUM_ERROR_CORRECTION_BLOCKS[ecl.ordinal][ver];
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

  class Ecc {
    constructor(ordinal, formatBits) {
      this.ordinal = ordinal;
      this.formatBits = formatBits;
    }
  }
  Ecc.LOW = new Ecc(0, 1);
  Ecc.MEDIUM = new Ecc(1, 0);
  Ecc.QUARTILE = new Ecc(2, 3);
  Ecc.HIGH = new Ecc(3, 2);

  class Mode {
    constructor(modeBits, numBitsCharCount) {
      this.modeBits = modeBits;
      this.numBitsCharCount = numBitsCharCount;
    }
    numCharCountBits(ver) {
      return this.numBitsCharCount[Math.floor((ver + 7) / 17)];
    }
  }
  Mode.NUMERIC = new Mode(0x1, [10, 12, 14]);
  Mode.ALPHANUMERIC = new Mode(0x2, [9, 11, 13]);
  Mode.BYTE = new Mode(0x4, [8, 16, 16]);
  Mode.KANJI = new Mode(0x8, [8, 10, 12]);
  Mode.ECI = new Mode(0x7, [0, 0, 0]);

  class QrSegment {
    constructor(mode, numChars, bitData) {
      this.mode = mode;
      this.numChars = numChars;
      this.bitData = bitData;
    }
    getData() {
      return this.bitData.slice();
    }
    static makeBytes(data) {
      const bb = [];
      for (let i = 0; i < data.length; i++) {
        appendBits(data[i] & 0xff, 8, bb);
      }
      return new QrSegment(Mode.BYTE, data.length, bb);
    }
    static getTotalBits(segs, version) {
      let result = 0;
      for (let i = 0; i < segs.length; i++) {
        const seg = segs[i];
        const ccbits = seg.mode.numCharCountBits(version);
        if (seg.numChars >= (1 << ccbits)) return Infinity;
        result += 4 + ccbits + seg.bitData.length;
      }
      return result;
    }
  }
  QrSegment.Mode = Mode;

  class QrCode {
    constructor(version, errorCorrectionLevel, dataCodewords, msk) {
      this.version = version;
      this.errorCorrectionLevel = errorCorrectionLevel;
      this.size = version * 4 + 17;
      this.modules = [];
      this.isFunction = [];
      for (let y = 0; y < this.size; y++) {
        this.modules.push(new Array(this.size).fill(false));
        this.isFunction.push(new Array(this.size).fill(false));
      }

      this._drawFunctionPatterns();
      const allCodewords = this._addEccAndInterleave(dataCodewords);
      this._drawCodewords(allCodewords);

      if (msk === -1) {
        let minPenalty = Infinity;
        for (let i = 0; i < 8; i++) {
          this._applyMask(i);
          this._drawFormatBits(i);
          const penalty = this._getPenaltyScore();
          if (penalty < minPenalty) {
            msk = i;
            minPenalty = penalty;
          }
          this._applyMask(i);
        }
      }
      this.mask = msk;
      this._applyMask(msk);
      this._drawFormatBits(msk);
      this.isFunction = [];
    }

    getModule(x, y) {
      return 0 <= x && x < this.size && 0 <= y && y < this.size && this.modules[y][x];
    }

    _setFunctionModule(x, y, isDark) {
      this.modules[y][x] = isDark;
      this.isFunction[y][x] = true;
    }

    _drawFunctionPatterns() {
      const sz = this.size;
      // Timing patterns
      for (let i = 0; i < sz; i++) {
        this._setFunctionModule(6, i, i % 2 === 0);
        this._setFunctionModule(i, 6, i % 2 === 0);
      }
      // Finder patterns
      this._drawFinderPattern(3, 3);
      this._drawFinderPattern(sz - 4, 3);
      this._drawFinderPattern(3, sz - 4);

      // Alignment patterns
      const alignPatPos = getAlignmentPatternPositions(this.version);
      const numAlign = alignPatPos.length;
      for (let i = 0; i < numAlign; i++) {
        for (let j = 0; j < numAlign; j++) {
          if (!((i === 0 && j === 0) || (i === 0 && j === numAlign - 1) || (i === numAlign - 1 && j === 0))) {
            this._drawAlignmentPattern(alignPatPos[i], alignPatPos[j]);
          }
        }
      }

      // Format bits placeholders + dark module
      this._drawFormatBits(0);
      // Version bits for version >= 7
      this._drawVersion();
    }

    _drawFormatBits(mask) {
      const data = (this.errorCorrectionLevel.formatBits << 3) | mask;
      let rem = data;
      for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
      const bits = ((data << 10) | rem) ^ 0x5412;

      for (let i = 0; i <= 5; i++) this._setFunctionModule(8, i, getBit(bits, i));
      this._setFunctionModule(8, 7, getBit(bits, 6));
      this._setFunctionModule(8, 8, getBit(bits, 7));
      this._setFunctionModule(7, 8, getBit(bits, 8));
      for (let i = 9; i < 15; i++) this._setFunctionModule(14 - i, 8, getBit(bits, i));

      for (let i = 0; i < 8; i++) this._setFunctionModule(this.size - 1 - i, 8, getBit(bits, i));
      for (let i = 8; i < 15; i++) this._setFunctionModule(8, this.size - 15 + i, getBit(bits, i));
      this._setFunctionModule(8, this.size - 8, true);
    }

    _drawVersion() {
      if (this.version < 7) return;
      let rem = this.version;
      for (let i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25);
      const bits = (this.version << 12) | rem;
      for (let i = 0; i < 18; i++) {
        const bit = getBit(bits, i);
        const a = this.size - 11 + (i % 3);
        const b = Math.floor(i / 3);
        this._setFunctionModule(a, b, bit);
        this._setFunctionModule(b, a, bit);
      }
    }

    _drawFinderPattern(x, y) {
      for (let dy = -4; dy <= 4; dy++) {
        for (let dx = -4; dx <= 4; dx++) {
          const dist = Math.max(Math.abs(dx), Math.abs(dy));
          const xx = x + dx;
          const yy = y + dy;
          if (0 <= xx && xx < this.size && 0 <= yy && yy < this.size) {
            this._setFunctionModule(xx, yy, dist !== 2 && dist !== 4);
          }
        }
      }
    }

    _drawAlignmentPattern(x, y) {
      for (let dy = -2; dy <= 2; dy++) {
        for (let dx = -2; dx <= 2; dx++) {
          this._setFunctionModule(x + dx, y + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
        }
      }
    }

    _addEccAndInterleave(data) {
      const ver = this.version;
      const ecl = this.errorCorrectionLevel;
      const numBlocks = NUM_ERROR_CORRECTION_BLOCKS[ecl.ordinal][ver];
      const blockEccLen = ECC_CODEWORDS_PER_BLOCK[ecl.ordinal][ver];
      const rawCodewords = Math.floor(getNumRawDataModules(ver) / 8);
      const numShortBlocks = numBlocks - (rawCodewords % numBlocks);
      const shortBlockLen = Math.floor(rawCodewords / numBlocks);

      const blocks = [];
      const rsDiv = reedSolomonComputeDivisor(blockEccLen);
      for (let i = 0, k = 0; i < numBlocks; i++) {
        const datLen = shortBlockLen - blockEccLen + (i < numShortBlocks ? 0 : 1);
        const dat = data.slice(k, k + datLen);
        k += datLen;
        const ecc = reedSolomonComputeRemainder(dat, rsDiv);
        blocks.push({ dat, ecc });
      }

      const result = [];
      const maxDatLen = shortBlockLen - blockEccLen + (numShortBlocks < numBlocks ? 1 : 0);
      for (let i = 0; i < maxDatLen; i++) {
        for (let j = 0; j < blocks.length; j++) {
          if (i < blocks[j].dat.length) result.push(blocks[j].dat[i]);
        }
      }
      for (let i = 0; i < blockEccLen; i++) {
        for (let j = 0; j < blocks.length; j++) {
          result.push(blocks[j].ecc[i]);
        }
      }
      return result;
    }

    _drawCodewords(data) {
      let i = 0;
      for (let right = this.size - 1; right >= 1; right -= 2) {
        if (right === 6) right = 5;
        for (let vert = 0; vert < this.size; vert++) {
          for (let j = 0; j < 2; j++) {
            const x = right - j;
            const upward = ((right + 1) & 2) === 0;
            const y = upward ? this.size - 1 - vert : vert;
            if (!this.isFunction[y][x] && i < data.length * 8) {
              this.modules[y][x] = getBit(data[i >>> 3], 7 - (i & 7));
              i++;
            }
          }
        }
      }
    }

    _applyMask(mask) {
      for (let y = 0; y < this.size; y++) {
        for (let x = 0; x < this.size; x++) {
          let invert;
          switch (mask) {
            case 0: invert = (x + y) % 2 === 0; break;
            case 1: invert = y % 2 === 0; break;
            case 2: invert = x % 3 === 0; break;
            case 3: invert = (x + y) % 3 === 0; break;
            case 4: invert = (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0; break;
            case 5: invert = ((x * y) % 2) + ((x * y) % 3) === 0; break;
            case 6: invert = (((x * y) % 2) + ((x * y) % 3)) % 2 === 0; break;
            case 7: invert = (((x + y) % 2) + ((x * y) % 3)) % 2 === 0; break;
            default: throw new RangeError("Invalid mask");
          }
          if (!this.isFunction[y][x] && invert) {
            this.modules[y][x] = !this.modules[y][x];
          }
        }
      }
    }

    _getPenaltyScore() {
      let result = 0;
      const sz = this.size;

      // Adjacent modules in row having same color, and finder-like patterns
      for (let y = 0; y < sz; y++) {
        let runColor = false;
        let runX = 0;
        const runHistory = [0, 0, 0, 0, 0, 0, 0];
        for (let x = 0; x < sz; x++) {
          if (this.modules[y][x] === runColor) {
            runX++;
            if (runX === 5) result += PENALTY_N1;
            else if (runX > 5) result++;
          } else {
            this._finderPenaltyAddHistory(runX, runHistory);
            if (!runColor) result += this._finderPenaltyCountPatterns(runHistory) * PENALTY_N3;
            runColor = this.modules[y][x];
            runX = 1;
          }
        }
        result += this._finderPenaltyTerminateAndCount(runColor, runX, runHistory) * PENALTY_N3;
      }

      // Adjacent modules in column having same color, and finder-like patterns
      for (let x = 0; x < sz; x++) {
        let runColor = false;
        let runY = 0;
        const runHistory = [0, 0, 0, 0, 0, 0, 0];
        for (let y = 0; y < sz; y++) {
          if (this.modules[y][x] === runColor) {
            runY++;
            if (runY === 5) result += PENALTY_N1;
            else if (runY > 5) result++;
          } else {
            this._finderPenaltyAddHistory(runY, runHistory);
            if (!runColor) result += this._finderPenaltyCountPatterns(runHistory) * PENALTY_N3;
            runColor = this.modules[y][x];
            runY = 1;
          }
        }
        result += this._finderPenaltyTerminateAndCount(runColor, runY, runHistory) * PENALTY_N3;
      }

      // 2x2 blocks of modules having same color
      for (let y = 0; y < sz - 1; y++) {
        for (let x = 0; x < sz - 1; x++) {
          const color = this.modules[y][x];
          if (color === this.modules[y][x + 1] &&
              color === this.modules[y + 1][x] &&
              color === this.modules[y + 1][x + 1]) {
            result += PENALTY_N2;
          }
        }
      }

      // Balance of dark and light modules
      let dark = 0;
      for (let y = 0; y < sz; y++) {
        for (let x = 0; x < sz; x++) {
          if (this.modules[y][x]) dark++;
        }
      }
      const total = sz * sz;
      const k = Math.ceil(Math.abs(dark * 20 - total * 10) / total) - 1;
      result += k * PENALTY_N4;
      return result;
    }

    _finderPenaltyCountPatterns(runHistory) {
      const n = runHistory[1];
      const core = n > 0 && runHistory[2] === n && runHistory[3] === n * 3 && runHistory[4] === n && runHistory[5] === n;
      return (core && runHistory[0] >= n * 4 && runHistory[6] >= n ? 1 : 0) +
             (core && runHistory[6] >= n * 4 && runHistory[0] >= n ? 1 : 0);
    }

    _finderPenaltyTerminateAndCount(currentRunColor, currentRunLength, runHistory) {
      if (currentRunColor) {
        this._finderPenaltyAddHistory(currentRunLength, runHistory);
        currentRunLength = 0;
      }
      currentRunLength += this.size;
      this._finderPenaltyAddHistory(currentRunLength, runHistory);
      return this._finderPenaltyCountPatterns(runHistory);
    }

    _finderPenaltyAddHistory(currentRunLength, runHistory) {
      if (runHistory[0] === 0) currentRunLength += this.size;
      runHistory.pop();
      runHistory.unshift(currentRunLength);
    }

    static encodeBinary(data, ecl) {
      const bytes = data instanceof Uint8Array ? data : Uint8Array.from(data);
      const seg = QrSegment.makeBytes(bytes);
      return QrCode.encodeSegments([seg], ecl, MIN_VERSION, MAX_VERSION, -1, false);
    }

    static encodeSegments(segs, ecl, minVersion = 1, maxVersion = 40, mask = -1, boostEcl = true) {
      if (!(MIN_VERSION <= minVersion && minVersion <= maxVersion && maxVersion <= MAX_VERSION)) {
        throw new RangeError("Version out of range");
      }
      let version;
      let dataUsedBits;
      for (version = minVersion; ; version++) {
        const dataCapacityBits = getNumDataCodewords(version, ecl) * 8;
        const usedBits = QrSegment.getTotalBits(segs, version);
        if (usedBits <= dataCapacityBits) {
          dataUsedBits = usedBits;
          break;
        }
        if (version >= maxVersion) {
          throw new RangeError("Data too long");
        }
      }

      if (boostEcl) {
        for (const newEcl of [Ecc.MEDIUM, Ecc.QUARTILE, Ecc.HIGH]) {
          if (dataUsedBits <= getNumDataCodewords(version, newEcl) * 8) {
            ecl = newEcl;
          }
        }
      }

      const bb = [];
      for (const seg of segs) {
        appendBits(seg.mode.modeBits, 4, bb);
        appendBits(seg.numChars, seg.mode.numCharCountBits(version), bb);
        for (const b of seg.getData()) bb.push(b);
      }

      const dataCapacityBits = getNumDataCodewords(version, ecl) * 8;
      appendBits(0, Math.min(4, dataCapacityBits - bb.length), bb);
      appendBits(0, (8 - (bb.length % 8)) % 8, bb);

      for (let padByte = 0xec; bb.length < dataCapacityBits; padByte ^= 0xec ^ 0x11) {
        appendBits(padByte, 8, bb);
      }

      const dataCodewords = new Uint8Array(Math.ceil(bb.length / 8));
      for (let i = 0; i < bb.length; i++) {
        dataCodewords[i >>> 3] |= bb[i] << (7 - (i & 7));
      }
      return new QrCode(version, ecl, dataCodewords, mask);
    }

    static getByteCapacity(version, ecl) {
      if (version < MIN_VERSION || version > MAX_VERSION) return 0;
      const ccBits = Mode.BYTE.numCharCountBits(version);
      return Math.floor((getNumDataCodewords(version, ecl) * 8 - 4 - ccBits) / 8);
    }
  }

  QrCode.Ecc = Ecc;
  QrCode.MIN_VERSION = MIN_VERSION;
  QrCode.MAX_VERSION = MAX_VERSION;

  const api = {
    QrCode,
    QrSegment,
    Ecc,
    Mode,
    ECC_CODEWORDS_PER_BLOCK,
    NUM_ERROR_CORRECTION_BLOCKS,
    getNumRawDataModules,
    getNumDataCodewords,
    getAlignmentPatternPositions
  };

  if (root) {
    root.SW5E_QRCODEGEN = api;
  }
  if (typeof module === "object" && module && module.exports) {
    module.exports = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : (typeof window !== "undefined" ? window : this));
