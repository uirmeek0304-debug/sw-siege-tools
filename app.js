const state = {
  monsters: [],
  battles: [],
  monsterMap: new Map(),

  searchDefense: [],
  registerDefense: [],
  registerAttack: [],

  searchResults: [],
  addedBattles: [],

  registerTarget: "defense",
  currentTab: "searchTab",
};

const els = {
  monsterCountBadge: document.getElementById("monsterCountBadge"),
  battleCountBadge: document.getElementById("battleCountBadge"),

  tabButtons: document.querySelectorAll(".tab-btn"),
  tabPanels: document.querySelectorAll(".tab-panel"),

  searchDefenseSlots: document.getElementById("searchDefenseSlots"),
  clearSearchDefenseBtn: document.getElementById("clearSearchDefenseBtn"),
  searchDefenseBtn: document.getElementById("searchDefenseBtn"),
  searchMonsterInput: document.getElementById("searchMonsterInput"),
  searchStarFilter: document.getElementById("searchStarFilter"),
  searchElementFilter: document.getElementById("searchElementFilter"),
  searchMonsterResultInfo: document.getElementById("searchMonsterResultInfo"),
  searchMonsterList: document.getElementById("searchMonsterList"),
  sortSelect: document.getElementById("sortSelect"),
  searchSummary: document.getElementById("searchSummary"),
  battleResults: document.getElementById("battleResults"),

  registerDefenseSlots: document.getElementById("registerDefenseSlots"),
  registerAttackSlots: document.getElementById("registerAttackSlots"),
  clearRegisterDefenseBtn: document.getElementById("clearRegisterDefenseBtn"),
  clearRegisterAttackBtn: document.getElementById("clearRegisterAttackBtn"),
  winRateInput: document.getElementById("winRateInput"),
  addBattleBtn: document.getElementById("addBattleBtn"),
  exportAddedBattlesBtn: document.getElementById("exportAddedBattlesBtn"),
  exportMergedBattlesBtn: document.getElementById("exportMergedBattlesBtn"),
  registerMessage: document.getElementById("registerMessage"),
  registerMonsterInput: document.getElementById("registerMonsterInput"),
  registerStarFilter: document.getElementById("registerStarFilter"),
  registerElementFilter: document.getElementById("registerElementFilter"),
  registerMonsterResultInfo: document.getElementById("registerMonsterResultInfo"),
  registerMonsterList: document.getElementById("registerMonsterList"),
  addedBattleList: document.getElementById("addedBattleList"),
  addedCountBadge: document.getElementById("addedCountBadge"),
  registerTargetButtons: document.querySelectorAll(".segment-btn"),
};

document.addEventListener("DOMContentLoaded", init);

async function init() {
  bindEvents();
  renderAllSlots();
  renderAddedBattles();
  renderBattleResults([]);

  try {
    const [monsters, battles] = await Promise.all([
      loadJSON("monsters_awakened_with_star.json"),
      loadJSON("battles.json"),
    ]);

    state.monsters = preprocessMonsters(monsters);
    state.battles = preprocessBattles(battles);
    state.monsterMap = new Map(state.monsters.map((m) => [m.id, m]));

    updateTopBadges();
    renderMonsterSearchList("search");
    renderMonsterSearchList("register");
    setMessage("データ読み込み完了", "ok");
  } catch (error) {
    console.error(error);
    setMessage("データ読み込みに失敗しました。", "error");
    els.searchSummary.textContent =
      "データ読み込みに失敗しました。ファイル名とローカルサーバー起動を確認してください。";
  }
}

function bindEvents() {
  els.tabButtons.forEach((btn) => {
    btn.addEventListener("click", () => switchTab(btn.dataset.tab));
  });

  els.searchMonsterInput.addEventListener(
    "input",
    debounce(() => renderMonsterSearchList("search"), 180)
  );
  els.registerMonsterInput.addEventListener(
    "input",
    debounce(() => renderMonsterSearchList("register"), 180)
  );

  els.searchStarFilter.addEventListener("change", () => renderMonsterSearchList("search"));
  els.registerStarFilter.addEventListener("change", () => renderMonsterSearchList("register"));
  els.searchElementFilter.addEventListener("change", () => renderMonsterSearchList("search"));
  els.registerElementFilter.addEventListener("change", () => renderMonsterSearchList("register"));

  els.clearSearchDefenseBtn.addEventListener("click", () => {
    state.searchDefense = [];
    renderSearchDefenseSlots();
    renderMonsterSearchList("search");
    els.searchSummary.textContent = "防衛を3体選んで「この防衛で検索」を押してください。";
    renderBattleResults([]);
  });

  els.searchDefenseBtn.addEventListener("click", () => {
    if (state.searchDefense.length !== 3) {
      els.searchSummary.textContent = "防衛を3体選んでください。";
      return;
    }
    runDefenseSearch();
  });

  els.sortSelect.addEventListener("change", () => {
    renderBattleResults([...state.searchResults]);
  });

  els.clearRegisterDefenseBtn.addEventListener("click", () => {
    state.registerDefense = [];
    renderRegisterDefenseSlots();
    renderMonsterSearchList("register");
  });

  els.clearRegisterAttackBtn.addEventListener("click", () => {
    state.registerAttack = [];
    renderRegisterAttackSlots();
    renderMonsterSearchList("register");
  });

  els.registerTargetButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      state.registerTarget = btn.dataset.registerTarget;
      els.registerTargetButtons.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
    });
  });

  els.addBattleBtn.addEventListener("click", addBattleToList);
  els.exportAddedBattlesBtn.addEventListener("click", exportAddedBattlesOnly);
  els.exportMergedBattlesBtn.addEventListener("click", exportMergedBattles);
}

async function loadJSON(path) {
  const response = await fetch(path);
  if (!response.ok) {
    throw new Error(`${path} の読み込みに失敗しました`);
  }
  return await response.json();
}

function preprocessMonsters(monsters) {
  return monsters.map((monster) => {
    const aliases = Array.isArray(monster.aliases) ? monster.aliases : [];
    return {
      ...monster,
      aliases,
      star: Number(monster.star) || null,
      searchText: normalizeText(
        [monster.name || "", monster.displayName || "", ...aliases].join(" ")
      ),
      elementClass: getElementClass(monster.element),
    };
  });
}

function preprocessBattles(battles) {
  const normalized = battles.map((battle) => ({
    defense: normalizeLeaderTeam(battle.defense),
    attack: normalizeLeaderTeam(battle.attack),
    winRate: Number(battle.winRate) || 0,
  }));

  return mergeBattleListKeepBest(normalized);
}

function updateTopBadges() {
  els.monsterCountBadge.textContent = `モンスター: ${state.monsters.length}体`;
  els.battleCountBadge.textContent = `攻めデータ: ${state.battles.length}件`;
  els.addedCountBadge.textContent = `追加件数: ${state.addedBattles.length}`;
}

function switchTab(tabId) {
  state.currentTab = tabId;
  els.tabButtons.forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.tab === tabId);
  });
  els.tabPanels.forEach((panel) => {
    panel.classList.toggle("active", panel.id === tabId);
  });
}

function renderMonsterSearchList(mode) {
  const query = mode === "search" ? els.searchMonsterInput.value : els.registerMonsterInput.value;
  const starFilter = mode === "search" ? els.searchStarFilter.value : els.registerStarFilter.value;
  const elementFilter = mode === "search" ? els.searchElementFilter.value : els.registerElementFilter.value;

  const normalizedQuery = normalizeText(query || "");
  let results = state.monsters;

  if (starFilter !== "all") {
    const star = Number(starFilter);
    results = results.filter((m) => Number(m.star) === star);
  }

  if (elementFilter !== "all") {
    results = results.filter((m) => String(m.element || "") === elementFilter);
  }

  if (normalizedQuery) {
    results = results
      .filter((monster) => monster.searchText.includes(normalizedQuery))
      .sort((a, b) => getMonsterMatchScore(b, normalizedQuery) - getMonsterMatchScore(a, normalizedQuery));
  } else {
    results = [...results].sort((a, b) => {
      const starDiff = (Number(b.star) || 0) - (Number(a.star) || 0);
      if (starDiff !== 0) return starDiff;

      const elementOrder = { 火: 1, 水: 2, 風: 3, 光: 4, 闇: 5 };
      const elementDiff = (elementOrder[a.element] || 99) - (elementOrder[b.element] || 99);
      if (elementDiff !== 0) return elementDiff;

      return String(a.displayName || a.name).localeCompare(String(b.displayName || b.name), "ja");
    });
  }

  results = results.slice(0, 120);

  if (mode === "search") {
    els.searchMonsterResultInfo.textContent = `${results.length}件表示`;
    renderMonsterCards(results, els.searchMonsterList, mode);
  } else {
    els.registerMonsterResultInfo.textContent = `${results.length}件表示`;
    renderMonsterCards(results, els.registerMonsterList, mode);
  }
}

function getMonsterMatchScore(monster, query) {
  const name = normalizeText(monster.name || "");
  const displayName = normalizeText(monster.displayName || "");
  const aliases = (monster.aliases || []).map((a) => normalizeText(a));

  if (name === query || displayName === query || aliases.includes(query)) return 300;
  if (name.startsWith(query) || displayName.startsWith(query) || aliases.some((a) => a.startsWith(query))) return 200;
  return 100;
}

function renderMonsterCards(monsters, container, mode) {
  if (!monsters.length) {
    container.innerHTML = `<div class="empty-state">該当モンスターがありません</div>`;
    return;
  }

  container.innerHTML = "";

  monsters.forEach((monster) => {
    const disabled = isMonsterDisabled(monster.id, mode);

    const card = document.createElement("button");
    card.className = `monster-card ${monster.elementClass} ${disabled ? "disabled" : ""}`;
    card.type = "button";
    card.title = monster.displayName || monster.name;

    card.innerHTML = `
      <img src="${monster.image}" alt="${escapeHtml(monster.displayName || monster.name)}" loading="lazy">
      <div class="monster-star">${renderStars(monster.star)}</div>
    `;

    if (!disabled) {
      card.addEventListener("click", () => {
        if (mode === "search") {
          addMonsterToSearchDefense(monster.id);
        } else {
          addMonsterToRegisterTarget(monster.id);
        }
      });
    }

    container.appendChild(card);
  });
}

function isMonsterDisabled(monsterId, mode) {
  if (mode === "search") {
    return state.searchDefense.includes(monsterId);
  }
  return state.registerDefense.includes(monsterId) || state.registerAttack.includes(monsterId);
}

function addMonsterToSearchDefense(monsterId) {
  if (state.searchDefense.includes(monsterId)) return;
  if (state.searchDefense.length >= 3) return;

  state.searchDefense.push(monsterId);
  renderSearchDefenseSlots();
  renderMonsterSearchList("search");
}

function runDefenseSearch() {
  const selectedDefense = normalizeLeaderTeam(state.searchDefense);

  const matched = state.battles.filter((battle) =>
    isSameLeaderTeam(battle.defense, selectedDefense)
  );

  state.searchResults = matched;

  const defenseNames = selectedDefense.map((id) => getMonsterNameById(id)).join(" / ");

  if (!matched.length) {
    els.searchSummary.innerHTML = `
      <strong>対象防衛:</strong> ${escapeHtml(defenseNames)}<br>
      一致する攻めデータはありません。
    `;
    renderBattleResults([]);
    return;
  }

  els.searchSummary.innerHTML = `
    <strong>対象防衛:</strong> ${escapeHtml(defenseNames)}<br>
    一致件数: ${matched.length}件
  `;

  renderBattleResults([...matched]);
}

function renderBattleResults(results) {
  const sorted = sortBattleResults(results, els.sortSelect.value);

  if (!sorted.length) {
    els.battleResults.innerHTML = `<div class="empty-state">表示する攻め候補がありません</div>`;
    return;
  }

  els.battleResults.innerHTML = "";

  sorted.forEach((battle) => {
    const card = document.createElement("div");
    card.className = "result-card";

    card.innerHTML = `
      <div class="result-top">
        <div>
          <div class="team-label">対象防衛</div>
          <div class="team-line">${renderTeamLineHTML(battle.defense)}</div>
        </div>
        <div class="result-meta">
          <span class="meta-pill score">おすすめ ${calcBattleScore(battle).toFixed(1)}</span>
          <span class="meta-pill">勝率 ${battle.winRate}%</span>
        </div>
      </div>

      <div>
        <div class="team-label">攻め候補</div>
        <div class="team-line">${renderTeamLineHTML(battle.attack)}</div>
      </div>
    `;

    els.battleResults.appendChild(card);
  });
}

function sortBattleResults(results, sortType) {
  const copied = [...results];
  copied.sort((a, b) => {
    if (sortType === "winRate") {
      return b.winRate - a.winRate;
    }
    return calcBattleScore(b) - calcBattleScore(a);
  });
  return copied;
}

function calcBattleScore(battle) {
  const stars = battle.attack
    .map((id) => state.monsterMap.get(id)?.star || 0)
    .reduce((sum, value) => sum + value, 0);

  return battle.winRate + stars * 0.1;
}

function addMonsterToRegisterTarget(monsterId) {
  if (state.registerDefense.includes(monsterId) || state.registerAttack.includes(monsterId)) return;

  if (state.registerTarget === "defense") {
    if (state.registerDefense.length >= 3) return;
    state.registerDefense.push(monsterId);
    renderRegisterDefenseSlots();
  } else {
    if (state.registerAttack.length >= 3) return;
    state.registerAttack.push(monsterId);
    renderRegisterAttackSlots();
  }

  renderMonsterSearchList("register");
}

function addBattleToList() {
  const defense = normalizeLeaderTeam(state.registerDefense);
  const attack = normalizeLeaderTeam(state.registerAttack);
  const winRate = Number(els.winRateInput.value);

  if (defense.length !== 3) {
    setMessage("防衛3体を選んでください。", "error");
    return;
  }

  if (attack.length !== 3) {
    setMessage("攻め3体を選んでください。", "error");
    return;
  }

  if (Number.isNaN(winRate) || winRate < 0 || winRate > 100) {
    setMessage("勝率は 0〜100 の数値で入力してください。", "error");
    return;
  }

  const newBattle = {
    defense,
    attack,
    winRate,
  };

  const existingIndex = state.addedBattles.findIndex(
    (battle) =>
      isSameLeaderTeam(battle.defense, defense) &&
      isSameLeaderTeam(battle.attack, attack)
  );

  if (existingIndex >= 0) {
    const current = state.addedBattles[existingIndex];
    if (winRate > current.winRate) {
      state.addedBattles[existingIndex] = newBattle;
      setMessage("同じ組み合わせがあったため、より高い winRate で上書きしました。", "warn");
    } else {
      setMessage("同じ組み合わせがあったため、既存の高い winRate を維持しました。", "warn");
    }
  } else {
    state.addedBattles.unshift(newBattle);
    setMessage("追加しました。", "ok");
  }

  state.addedBattles = mergeBattleListKeepBest(state.addedBattles);

  state.registerDefense = [];
  state.registerAttack = [];
  els.winRateInput.value = "";

  renderRegisterDefenseSlots();
  renderRegisterAttackSlots();
  renderMonsterSearchList("register");
  updateTopBadges();
  renderAddedBattles();
}

function renderAddedBattles() {
  els.addedCountBadge.textContent = `追加件数: ${state.addedBattles.length}`;

  if (!state.addedBattles.length) {
    els.addedBattleList.innerHTML = `<div class="empty-state">まだ追加データはありません</div>`;
    return;
  }

  els.addedBattleList.innerHTML = "";

  state.addedBattles.forEach((battle, index) => {
    const card = document.createElement("div");
    card.className = "result-card";

    card.innerHTML = `
      <div class="result-top">
        <div class="result-meta">
          <span class="meta-pill">勝率 ${battle.winRate}%</span>
        </div>
        <div>
          <button class="danger-btn" type="button" data-remove-index="${index}">削除</button>
        </div>
      </div>

      <div style="margin-bottom: 12px;">
        <div class="team-label">防衛</div>
        <div class="team-line">${renderTeamLineHTML(battle.defense)}</div>
      </div>

      <div>
        <div class="team-label">攻め</div>
        <div class="team-line">${renderTeamLineHTML(battle.attack)}</div>
      </div>
    `;

    card.querySelector("[data-remove-index]").addEventListener("click", () => {
      state.addedBattles.splice(index, 1);
      updateTopBadges();
      renderAddedBattles();
      setMessage("追加データを削除しました。", "warn");
    });

    els.addedBattleList.appendChild(card);
  });
}

function exportAddedBattlesOnly() {
  if (!state.addedBattles.length) {
    setMessage("出力する追加データがありません。", "error");
    return;
  }

  downloadJSON(state.addedBattles, `battles_added_${formatDateForFileName(new Date())}.json`);
  setMessage("追加分だけJSON出力しました。", "ok");
}

function exportMergedBattles() {
  const merged = mergeBattleListKeepBest([...state.battles, ...state.addedBattles]);
  downloadJSON(merged, `battles_merged_${formatDateForFileName(new Date())}.json`);
  setMessage("統合版 battles.json を出力しました。", "ok");
}

function renderAllSlots() {
  renderSearchDefenseSlots();
  renderRegisterDefenseSlots();
  renderRegisterAttackSlots();
}

function renderSearchDefenseSlots() {
  renderSlots(els.searchDefenseSlots, state.searchDefense, (index) => {
    state.searchDefense.splice(index, 1);
    renderSearchDefenseSlots();
    renderMonsterSearchList("search");
  });
}

function renderRegisterDefenseSlots() {
  renderSlots(els.registerDefenseSlots, state.registerDefense, (index) => {
    state.registerDefense.splice(index, 1);
    renderRegisterDefenseSlots();
    renderMonsterSearchList("register");
  });
}

function renderRegisterAttackSlots() {
  renderSlots(els.registerAttackSlots, state.registerAttack, (index) => {
    state.registerAttack.splice(index, 1);
    renderRegisterAttackSlots();
    renderMonsterSearchList("register");
  });
}

function renderSlots(container, teamIds, onRemove) {
  container.innerHTML = "";

  for (let i = 0; i < 3; i++) {
    const id = teamIds[i];
    const slot = document.createElement("div");
    slot.className = `slot-card ${id ? "filled" : ""} ${i === 0 ? "leader-slot" : ""}`;

    const roleLabel = i === 0 ? "リーダー" : `${i + 1}枠`;

    if (!id) {
      slot.innerHTML = `
        <div class="slot-badge ${i === 0 ? "leader" : ""}">${roleLabel}</div>
        <div class="slot-empty">＋</div>
        <div class="slot-name">空き枠</div>
      `;
    } else {
      const monster = state.monsterMap.get(id);
      slot.innerHTML = `
        <div class="slot-badge ${i === 0 ? "leader" : ""}">${roleLabel}</div>
        <button class="slot-remove-btn" type="button">×</button>
        <img src="${monster.image}" alt="${escapeHtml(monster.displayName || monster.name)}">
        <div class="slot-name">${escapeHtml(monster.displayName || monster.name)}</div>
      `;

      slot.querySelector(".slot-remove-btn").addEventListener("click", () => onRemove(i));
    }

    container.appendChild(slot);
  }
}

function renderTeamLineHTML(teamIds) {
  return teamIds
    .map((id, index) => {
      const monster = state.monsterMap.get(id);
      if (!monster) {
        return `
          <div class="team-monster">
            <div class="team-monster-name">不明ID: ${id}</div>
            <div class="team-monster-role">${index === 0 ? "Leader" : `Slot ${index + 1}`}</div>
          </div>
        `;
      }

      return `
        <div class="team-monster">
          <img src="${monster.image}" alt="${escapeHtml(monster.displayName || monster.name)}" loading="lazy">
          <div class="team-monster-name">${escapeHtml(monster.displayName || monster.name)}</div>
          <div class="team-monster-role">${index === 0 ? "Leader" : `Slot ${index + 1}`}</div>
        </div>
      `;
    })
    .join("");
}

function getMonsterNameById(id) {
  const monster = state.monsterMap.get(id);
  return monster ? monster.displayName || monster.name : `ID:${id}`;
}

function setMessage(message, type = "ok") {
  els.registerMessage.textContent = message;

  if (type === "ok") {
    els.registerMessage.style.borderColor = "rgba(51,194,127,0.35)";
    els.registerMessage.style.background = "rgba(51,194,127,0.08)";
  } else if (type === "warn") {
    els.registerMessage.style.borderColor = "rgba(255,184,77,0.35)";
    els.registerMessage.style.background = "rgba(255,184,77,0.08)";
  } else {
    els.registerMessage.style.borderColor = "rgba(255,107,107,0.35)";
    els.registerMessage.style.background = "rgba(255,107,107,0.08)";
  }
}

function normalizeText(text) {
  return String(text || "")
    .normalize("NFKC")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

function normalizeLeaderTeam(arr) {
  if (!Array.isArray(arr)) return [];
  const ids = arr.map(Number).filter(Number.isFinite);
  if (ids.length !== 3) return ids;

  return [ids[0], ...ids.slice(1).sort((a, b) => a - b)];
}

function isSameLeaderTeam(a, b) {
  if (a.length !== b.length) return false;
  return a.every((value, index) => value === b[index]);
}

function mergeBattleListKeepBest(list) {
  const map = new Map();

  list.forEach((battle) => {
    const defense = normalizeLeaderTeam(battle.defense);
    const attack = normalizeLeaderTeam(battle.attack);
    const winRate = Number(battle.winRate) || 0;

    if (defense.length !== 3 || attack.length !== 3) return;

    const key = `${defense.join("-")}__${attack.join("-")}`;
    const current = map.get(key);

    if (!current || winRate > current.winRate) {
      map.set(key, { defense, attack, winRate });
    }
  });

  return [...map.values()];
}

function renderStars(star) {
  const n = Number(star);
  if (!Number.isFinite(n) || n <= 0) return "";
  return "★".repeat(n);
}

function getElementClass(element) {
  const map = {
    "火": "element-fire",
    "水": "element-water",
    "風": "element-wind",
    "光": "element-light",
    "闇": "element-dark",
  };
  return map[element] || "";
}

function debounce(fn, delay = 180) {
  let timer = null;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
}

function downloadJSON(data, filename) {
  const jsonText = JSON.stringify(data, null, 2);
  const blob = new Blob([jsonText], { type: "application/json" });
  const url = URL.createObjectURL(blob);

  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();

  URL.revokeObjectURL(url);
}

function formatDateForFileName(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  const h = String(date.getHours()).padStart(2, "0");
  const min = String(date.getMinutes()).padStart(2, "0");
  const s = String(date.getSeconds()).padStart(2, "0");
  return `${y}${m}${d}_${h}${min}${s}`;
}

function escapeHtml(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}