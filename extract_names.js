const fs = require("fs");

const monsters = JSON.parse(fs.readFileSync("monsters.json", "utf8"));

const names = monsters
  .map(m => m.name)
  .filter(Boolean);

fs.writeFileSync(
  "monster_names.txt",
  names.join("\n"),
  "utf8"
);

console.log("monster_names.txt 作成完了:", names.length);