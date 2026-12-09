const fs = require("fs");
const path = require("path");
const { webpSize } = require("../scripts/webp-size.js");

const valid = fs.readFileSync(path.join(__dirname, "..", "src/img/pi-gui/hero.webp"));

let failed = 0;
function check(ok, label) {
  console.log(`  ${ok ? "✓" : "✗"} ${label}`);
  if (!ok) failed++;
}
function throws(buffer) {
  try {
    webpSize(buffer);
    return false;
  } catch {
    return true;
  }
}

console.log("Checking webpSize...");

const { width, height } = webpSize(valid);
check(width % 2 === 0 && width >= 640 && height % 2 === 0, `whole file reads ${width}x${height}`);
check(throws(valid.subarray(0, 30)), "first 30 bytes throw");
check(throws(valid.subarray(0, valid.length - 1)), "file without its last byte throws");
check(throws(Buffer.concat([valid, Buffer.from([0])])), "file with one extra zero byte throws");
const riff = Buffer.from(valid);
riff.writeUInt32LE(riff.readUInt32LE(4) - 2, 4);
check(throws(riff), "RIFF size field 2 less throws");
const fourcc = Buffer.from(valid);
fourcc.write("WEBQ", 8, "latin1");
check(throws(fourcc), "WEBQ at offset 8 throws");

console.log(`\n${failed} failed`);
if (failed > 0) process.exit(1);
console.log("webpSize test passed.");
