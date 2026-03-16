const fs = require("fs");
const path = require("path");

const RAW_FILE = path.join(__dirname, "monsters_raw.json");
const INPUT_FILE = path.join(__dirname, "monsters_awakened.json");
const OUTPUT_FILE = path.join(__dirname, "monsters_awakened_with_star.json");
const DEBUG_FILE = path.join(__dirname, "star_debug_report.json");

// ------------------------------
// 配列候補を全部集める
// ------------------------------
function findAllArrays(obj, currentPath = "root", results = []) {
  if (Array.isArray(obj)) {
    results.push({
      path: currentPath,
      length: obj.length,
      sample: obj[0] || null,
    });
    return results;
  }

  if (obj && typeof obj === "object") {
    for (const [key, value] of Object.entries(obj)) {
      findAllArrays(value, `${currentPath}.${key}`, results);
    }
  }

  return results;
}

// ------------------------------
// natural_stars と com2us_id を持つ配列を選ぶ
// ------------------------------
function pickMonsterArray(arrays) {
  const candidates = arrays.filter((entry) => {
    const s = entry.sample;
    return (
      s &&
      typeof s === "object" &&
      !Array.isArray(s) &&
      "com2us_id" in s &&
      "natural_stars" in s
    );
  });

  if (candidates.length === 0) {
    return null;
  }

  candidates.sort((a, b) => b.length - a.length);
  return candidates[0];
}

// ------------------------------
// 配列JSONを読む
// ------------------------------
function readJsonArray(filePath, label) {
  const json = JSON.parse(fs.readFileSync(filePath, "utf8"));
  if (!Array.isArray(json)) {
    throw new Error(`${label} は配列ではありません`);
  }
  return json;
}

// ------------------------------
// root.xxx.yyy のパスから値を取る
// ------------------------------
function getValueByPath(obj, dotPath) {
  return dotPath
    .split(".")
    .slice(1)
    .reduce((acc, key) => acc[key], obj);
}

// ------------------------------
// メイン
// ------------------------------
function main() {
  if (!fs.existsSync(RAW_FILE)) {
    throw new Error(`見つかりません: ${RAW_FILE}`);
  }
  if (!fs.existsSync(INPUT_FILE)) {
    throw new Error(`見つかりません: ${INPUT_FILE}`);
  }

  const rawJson = JSON.parse(fs.readFileSync(RAW_FILE, "utf8"));
  const awakenedMonsters = readJsonArray(INPUT_FILE, "monsters_awakened.json");

  const allArrays = findAllArrays(rawJson);
  const picked = pickMonsterArray(allArrays);

  if (!picked) {
    fs.writeFileSync(
      DEBUG_FILE,
      JSON.stringify(
        {
          error: "com2us_id と natural_stars を持つ配列が見つかりませんでした",
          arrayCandidates: allArrays.slice(0, 100),
        },
        null,
        2
      ),
      "utf8"
    );
    throw new Error("monsters_raw.json から対象配列を特定できませんでした");
  }

  const rawMonsters = getValueByPath(rawJson, picked.path);

  console.log(`採用したraw配列: ${picked.path}`);
  console.log(`raw件数: ${rawMonsters.length}`);
  console.log(`awakened件数: ${awakenedMonsters.length}`);
  console.log("raw先頭サンプル:", rawMonsters[0]);

  // 重要: raw.id ではなく raw.com2us_id で対応づける
  const starMap = new Map();
  for (const m of rawMonsters) {
    const key = Number(m.com2us_id);
    const star = Number(m.natural_stars);

    if (Number.isFinite(key) && Number.isFinite(star)) {
      starMap.set(key, star);
    }
  }

  const result = [];
  const missing = [];

  for (const m of awakenedMonsters) {
    const id = Number(m.id);
    const star = starMap.get(id);

    if (star === undefined || Number.isNaN(star)) {
      missing.push({
        id: m.id,
        displayName: m.displayName || m.name,
      });

      result.push({
        ...m,
        star: null,
      });
    } else {
      result.push({
        ...m,
        star,
      });
    }
  }

  fs.writeFileSync(OUTPUT_FILE, JSON.stringify(result, null, 2), "utf8");
  fs.writeFileSync(
    DEBUG_FILE,
    JSON.stringify(
      {
        pickedPath: picked.path,
        rawCount: rawMonsters.length,
        awakenedCount: awakenedMonsters.length,
        matchedCount: result.length - missing.length,
        missingCount: missing.length,
        rawSample: rawMonsters[0],
        awakenedSample: awakenedMonsters[0],
        missingSamples: missing.slice(0, 30),
      },
      null,
      2
    ),
    "utf8"
  );

  console.log("================================");
  console.log("star追加完了");
  console.log("================================");
  console.log(`成功     : ${result.length - missing.length}`);
  console.log(`未取得   : ${missing.length}`);
  console.log(`出力     : ${OUTPUT_FILE}`);
  console.log(`デバッグ : ${DEBUG_FILE}`);
}

main();