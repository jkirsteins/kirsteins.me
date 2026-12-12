function webpSize(buffer) {
  if (
    buffer.length < 20 ||
    buffer.toString("latin1", 0, 4) !== "RIFF" ||
    buffer.toString("latin1", 8, 12) !== "WEBP"
  ) {
    throw new Error("not a WebP file");
  }
  if (buffer.readUInt32LE(4) + 8 !== buffer.length) {
    throw new Error("truncated or padded WebP file");
  }

  const chunks = [];
  let offset = 12;
  while (offset < buffer.length) {
    if (offset + 8 > buffer.length) {
      throw new Error("truncated WebP chunk header");
    }
    const tag = buffer.toString("latin1", offset, offset + 4);
    const size = buffer.readUInt32LE(offset + 4);
    const end = offset + 8 + size + (size % 2);
    if (end > buffer.length) {
      throw new Error(`truncated WebP chunk "${tag}"`);
    }
    chunks.push({ tag, size });
    offset = end;
  }
  if (!chunks.some((c) => (c.tag === "VP8 " || c.tag === "VP8L") && c.size > 0)) {
    throw new Error("WebP file has no image data");
  }

  const first = chunks[0];
  if (first.tag === "VP8 ") {
    if (first.size < 10 || buffer[23] !== 0x9d || buffer[24] !== 0x01 || buffer[25] !== 0x2a) {
      throw new Error('malformed "VP8 " header');
    }
    return {
      width: buffer.readUInt16LE(26) & 0x3fff,
      height: buffer.readUInt16LE(28) & 0x3fff,
    };
  }
  if (first.tag === "VP8L") {
    if (first.size < 5 || buffer[20] !== 0x2f) {
      throw new Error('malformed "VP8L" header');
    }
    const bits = buffer.readUInt32LE(21);
    return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 };
  }
  if (first.tag === "VP8X") {
    if (first.size < 10) {
      throw new Error('malformed "VP8X" header');
    }
    return { width: buffer.readUIntLE(24, 3) + 1, height: buffer.readUIntLE(27, 3) + 1 };
  }
  throw new Error(`unsupported WebP chunk "${first.tag}"`);
}

module.exports = { webpSize };
