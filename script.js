// ---------- settings ----------
const BASE_URL = "https://www.thecocktaildb.com/api/json/v1/1/";
const MAX_DRINKS = 7;

// ---------- page elements ----------
const drinksBox = document.getElementById("drinks");
const message = document.getElementById("message");
const resultTitle = document.getElementById("result-title");
const searchForm = document.getElementById("search-form");
const searchInput = document.getElementById("search-input");
const typeFilter = document.getElementById("type-filter");
const sortSelect = document.getElementById("sort-select");
const groupList = document.getElementById("group");
const countBox = document.getElementById("count");
const hint = document.getElementById("hint");
const meterFill = document.getElementById("meter-fill");
const clearBtn = document.getElementById("clear-btn");
const themeBtn = document.getElementById("theme-btn");
const modal = document.getElementById("modal");
const modalBody = document.getElementById("modal-body");

// ---------- data ----------
let drinks = [];
let todayDrink = null;
let group = loadGroup();

// ---------- helpers ----------
function createElement(tag, text, className) {
  const element = document.createElement(tag);
  if (text) {
    element.textContent = text;
  }
  if (className) {
    element.className = className;
  }
  return element;
}

function createImage(drink) {
  const image = document.createElement("img");
  image.src = drink.strDrinkThumb;
  image.alt = drink.strDrink;
  return image;
}

function shortText(text) {
  if (!text) {
    return "No instructions";
  }
  return text.slice(0, 15) + "...";
}

function getIngredients(drink) {
  const list = [];
  for (let i = 1; i <= 15; i++) {
    const name = drink["strIngredient" + i];
    const measure = drink["strMeasure" + i] || "";
    if (name) {
      list.push((measure + " " + name).trim());
    }
  }
  return list;
}

// ---------- saving ----------
function loadGroup() {
  try {
    const saved = localStorage.getItem("drinkGroup");
    return saved ? JSON.parse(saved) : [];
  } catch (error) {
    return [];
  }
}

function saveGroup() {
  try {
    localStorage.setItem("drinkGroup", JSON.stringify(group));
  } catch (error) {
    console.log("Group could not be saved");
  }
}

// ---------- API ----------
async function fetchDrinks(path) {
  const response = await fetch(BASE_URL + path);
  if (!response.ok) {
    throw new Error("Request failed");
  }
  const data = await response.json();
  return Array.isArray(data.drinks) ? data.drinks : [];
}

async function loadDrinks(path, title) {
  drinks = [];
  drinksBox.innerHTML = "";
  resultTitle.textContent = title;
  message.textContent = "Loading drinks...";

  try {
    drinks = await fetchDrinks(path);
    showDrinks();
  } catch (error) {
    message.textContent = "Could not load drinks. Check your internet and try again.";
  }
}

async function loadTodayDrink() {
  const name = document.getElementById("today-name");
  const info = document.getElementById("today-info");
  const image = document.getElementById("today-img");

  try {
    const result = await fetchDrinks("random.php");
    todayDrink = result[0];
    name.textContent = todayDrink.strDrink;
    info.textContent =
      todayDrink.strCategory + ", served in: " + todayDrink.strGlass;
    image.src = todayDrink.strDrinkThumb;
    image.alt = todayDrink.strDrink;
  } catch (error) {
    name.textContent = "No pick right now";
    info.textContent = "Press Show another to try again.";
  }
}

// ---------- drink cards ----------
function getVisibleDrinks() {
  let list = [...drinks];

  if (typeFilter.value !== "all") {
    list = list.filter(drink => drink.strAlcoholic === typeFilter.value);
  }

  if (sortSelect.value === "az") {
    list.sort((a, b) => a.strDrink.localeCompare(b.strDrink));
  } else if (sortSelect.value === "za") {
    list.sort((a, b) => b.strDrink.localeCompare(a.strDrink));
  }

  return list;
}

function createCard(drink) {
  const card = createElement("article", "", "card");
  const info = createElement("div", "", "info");
  const actions = createElement("div", "", "actions");

  const isAdded = group.some(item => item.id === drink.idDrink);
  const addButton = createElement(
    "button",
    isAdded ? "Added" : "Add to group",
    "primary"
  );
  addButton.disabled = isAdded;
  addButton.addEventListener("click", () => addToGroup(drink));

  const detailsButton = createElement("button", "Details");
  detailsButton.addEventListener("click", () => showDetails(drink));

  actions.append(addButton, detailsButton);
  info.append(
    createElement("h3", drink.strDrink),
    createElement("p", drink.strCategory, "category"),
    createElement("p", shortText(drink.strInstructions)),
    actions
  );
  card.append(createImage(drink), info);
  return card;
}

function showDrinks() {
  const list = getVisibleDrinks();
  drinksBox.innerHTML = "";
  message.textContent = "";

  if (list.length === 0) {
    message.textContent = "Not found. Try another name or type.";
    return;
  }

  list.forEach(drink => drinksBox.append(createCard(drink)));
}

// ---------- group ----------
function addToGroup(drink) {
  if (group.length >= MAX_DRINKS) {
    alert("You can not add more than 7 drinks to a group!");
    return;
  }

  group.push({
    id: drink.idDrink,
    name: drink.strDrink,
    image: drink.strDrinkThumb,
    type: drink.strAlcoholic
  });
  updateGroup();
  showDrinks();
}

function removeFromGroup(id) {
  group = group.filter(item => item.id !== id);
  updateGroup();
  showDrinks();
}

function createGroupItem(item) {
  const row = createElement("li");
  const image = document.createElement("img");
  image.src = item.image;
  image.alt = "";

  const remove = createElement("button", "✕", "remove");
  remove.setAttribute("aria-label", "Remove " + item.name);
  remove.addEventListener("click", () => removeFromGroup(item.id));

  row.append(image, createElement("span", item.name), remove);
  return row;
}

function updateGroup() {
  groupList.innerHTML = "";
  group.forEach(item => groupList.append(createGroupItem(item)));

  const left = MAX_DRINKS - group.length;
  countBox.textContent = group.length;
  meterFill.style.width = (group.length / MAX_DRINKS) * 100 + "%";
  hint.textContent = left > 0
    ? "You can add " + left + " more."
    : "Your group is full.";

  const alcoholic = group.filter(item => item.type === "Alcoholic").length;
  const soft = group.filter(item => item.type === "Non alcoholic").length;
  document.getElementById("alcoholic-count").textContent = alcoholic;
  document.getElementById("soft-count").textContent = soft;

  clearBtn.disabled = group.length === 0;
  saveGroup();
}

// ---------- details modal ----------
function addDetail(label, value) {
  const row = createElement("p");
  row.append(createElement("strong", label + ": "), value || "Not listed");
  modalBody.append(row);
}

function showDetails(drink) {
  modalBody.innerHTML = "";
  modalBody.append(createImage(drink), createElement("h2", drink.strDrink));

  addDetail("Category", drink.strCategory);
  addDetail("Type", drink.strAlcoholic);
  addDetail("Glass", drink.strGlass);
  addDetail("IBA group", drink.strIBA);
  addDetail("Tags", drink.strTags);

  const list = createElement("ul");
  getIngredients(drink).forEach(text => {
    list.append(createElement("li", text));
  });
  modalBody.append(createElement("h3", "Ingredients"), list);

  addDetail("Instructions", drink.strInstructions);
  modal.showModal();
}

// ---------- events ----------
searchForm.addEventListener("submit", event => {
  event.preventDefault();
  const name = searchInput.value.trim();

  if (name === "") {
    loadDrinks("search.php?f=a", "Popular drinks");
  } else {
    loadDrinks(
      "search.php?s=" + encodeURIComponent(name),
      "Results for " + name
    );
  }
});

typeFilter.addEventListener("change", showDrinks);
sortSelect.addEventListener("change", showDrinks);

clearBtn.addEventListener("click", () => {
  group = [];
  updateGroup();
  showDrinks();
});

themeBtn.addEventListener("click", () => {
  const isDark = document.body.classList.toggle("dark");
  themeBtn.textContent = isDark ? "Light mode" : "Dark mode";
});

document.getElementById("close").addEventListener("click", () => {
  modal.close();
});

document.getElementById("today-next").addEventListener("click", loadTodayDrink);

document.getElementById("today-details").addEventListener("click", () => {
  if (todayDrink) {
    showDetails(todayDrink);
  }
});

// ---------- start ----------
updateGroup();
loadDrinks("search.php?f=a", "Popular drinks");
loadTodayDrink();