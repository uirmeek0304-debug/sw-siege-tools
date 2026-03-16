const fs = require("fs");
const path = require("path");

const INPUT_FILE = path.join(__dirname, "monsters.json");
const OUTPUT_FILE = path.join(__dirname, "monsters_awakened.json");
const REMOVED_FILE = path.join(__dirname, "monsters_removed_preawakened.json");

function getTensDigit(num) {
  return Math.floor(num / 10) % 10;
}

function isAwakened(monsterId) {
  return getTensDigit(monsterId) === 1;
}

function main() {
  if (!fs.existsSync(INPUT_FILE)) {
    console.error(`入力ファイルが見つかりません: ${INPUT_FILE}`);
    process.exit(1);
  }

  const raw = fs.readFileSync(INPUT_FILE, "utf8");
  const monsters = JSON.parse(raw);

  if (!Array.isArray(monsters)) {
    console.error("monsters.json の形式が配列ではありません。");
    process.exit(1);
  }

  const awakened = [];
  const removed = [];

  for (const monster of monsters) {
    if (isAwakened(Number(monster.id))) {
      awakened.push(monster);
    } else {
      removed.push(monster);
    }
  }

  fs.writeFileSync(OUTPUT_FILE, JSON.stringify(awakened, null, 2), "utf8");
  fs.writeFileSync(REMOVED_FILE, JSON.stringify(removed, null, 2), "utf8");

  console.log("================================");
  console.log("覚醒後フィルタ完了");
  console.log("================================");
  console.log(`元データ : ${monsters.length}`);
  console.log(`覚醒後   : ${awakened.length}`);
  console.log(`削除     : ${removed.length}`);
  console.log(`出力     : ${OUTPUT_FILE}`);
  console.log(`削除一覧 : ${REMOVED_FILE}`);

  console.log("---- 確認用サンプル（先頭10件）----");
  awakened.slice(0, 10).forEach((m) => {
    console.log(`KEEP   id=${m.id} tens=${getTensDigit(m.id)} name=${m.displayName || m.name}`);
  });
  removed.slice(0, 10).forEach((m) => {
    console.log(`REMOVE id=${m.id} tens=${getTensDigit(m.id)} name=${m.displayName || m.name}`);
  });
}

main();