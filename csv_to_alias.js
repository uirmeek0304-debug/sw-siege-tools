const fs = require("fs");

const csv = fs.readFileSync("monster_jp.csv", "utf8");

const lines = csv.split("\n");

const result = {};

for (let line of lines) {
  if (!line.trim()) continue;

  const [en, jp] = line.split(",");

  if (!en || !jp) continue;

  result[en.trim()] = [jp.trim()];
}

fs.writeFileSync(
  "monster_aliases.js",
  "module.exports = " + JSON.stringify(result, null, 2),
  "utf8"
);

console.log("monster_aliases.js 作成完了");