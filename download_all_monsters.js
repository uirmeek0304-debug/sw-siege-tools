const fs = require("fs");

async function fetchJson(url) {
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} : ${url}`);
  }
  return res.json();
}

async function main() {
  let url = "https://swarfarm.com/api/v2/monsters/";
  let allResults = [];
  let page = 1;

  while (url) {
    console.log(`取得中: page ${page} -> ${url}`);
    const data = await fetchJson(url);

    if (Array.isArray(data.results)) {
      allResults = allResults.concat(data.results);
    }

    url = data.next;
    page += 1;
  }

  const output = {
    count: allResults.length,
    results: allResults
  };

  fs.writeFileSync(
    "monsters_raw.json",
    JSON.stringify(output, null, 2),
    "utf8"
  );

  console.log(`monsters_raw.json 保存完了: ${allResults.length}件`);
}

main().catch(err => {
  console.error("失敗:", err);
});