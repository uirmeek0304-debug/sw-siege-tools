const fs = require("fs");
const aliasMap = require("./monster_aliases.js");

const raw = JSON.parse(fs.readFileSync("monsters_raw.json", "utf8"));
const source = raw.results || [];

/*
除外ルール
・natural_stars 1 → 素材モンスター
・name がない → 不要データ
*/
const filtered = source.filter(m => {
  if (!m.name) return false;
  if (!m.natural_stars) return false;
  if (m.natural_stars < 2) return false;
  return true;
});

// 属性番号/文字列 → 日本語
function toElementJa(value) {
  const map = {
    1: "火",
    2: "水",
    3: "風",
    4: "光",
    5: "闇"
  };

  if (typeof value === "number") {
    return map[value] || "";
  }

  if (typeof value === "string") {
    const lower = value.toLowerCase();
    if (lower.includes("fire")) return "火";
    if (lower.includes("water")) return "水";
    if (lower.includes("wind")) return "風";
    if (lower.includes("light")) return "光";
    if (lower.includes("dark")) return "闇";
  }

  return "";
}

// 表示名
function makeDisplayName(monster) {
  const name = monster.name || "";
  const element = toElementJa(monster.element);
  return `${name}（${element}）`;
}

// ローカル画像パス
function makeImageUrl(monster) {
  if (!monster.image_filename) return "";
  return `images/${monster.image_filename}`;
}

const monsters = filtered
  .map((m, i) => {
    const name = m.name || "";

    return {
      id: m.com2us_id || m.id || i + 1,
      name: name,
      displayName: makeDisplayName(m),
      aliases: aliasMap[name] || [],
      element: toElementJa(m.element),
      image: makeImageUrl(m)
    };
  })
  .filter(m => m.name);

fs.writeFileSync(
  "monsters.json",
  JSON.stringify(monsters, null, 2),
  "utf8"
);

console.log("monsters.json 作成完了:", monsters.length);