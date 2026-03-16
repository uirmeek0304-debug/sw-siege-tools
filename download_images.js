const fs = require("fs");
const https = require("https");

const monsters = JSON.parse(fs.readFileSync("monsters.json","utf8"));

if (!fs.existsSync("images")) {
  fs.mkdirSync("images");
}

function download(url, path) {
  return new Promise(resolve => {
    const file = fs.createWriteStream(path);

    https.get(url, response => {
      response.pipe(file);

      file.on("finish", () => {
        file.close();
        resolve();
      });
    }).on("error", () => {
      resolve();
    });
  });
}

async function run() {

  for (const m of monsters) {

    if (!m.image) continue;

    const filename = m.image.split("/").pop();

    const path = "images/" + filename;

    if (fs.existsSync(path)) continue;

    console.log("download", filename);

    await download(m.image, path);

  }

  console.log("完了");
}

run();