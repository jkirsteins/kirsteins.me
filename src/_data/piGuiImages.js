const fs = require("fs");
const path = require("path");
const { webpSize } = require("../../scripts/webp-size.js");

const dir = path.join(__dirname, "..", "img", "pi-gui");

module.exports = Object.fromEntries(
  fs.existsSync(dir)
    ? fs
        .readdirSync(dir)
        .filter((file) => file.endsWith(".webp"))
        .map((file) => {
          const { width, height } = webpSize(fs.readFileSync(path.join(dir, file)));
          return [file, { width: width / 2, height: height / 2 }];
        })
    : [],
);
