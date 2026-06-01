let cmsContent = null;
let editSnapshot = null;
let isEditing = false;
let credentials = null;

const loginScreen = document.querySelector("[data-login-screen]");
const adminApp = document.querySelector("[data-admin-app]");
const loginForm = document.querySelector("[data-login-form]");
const loginStatusEl = document.querySelector("#login-status");
const usernameEl = document.querySelector("#cms-username");
const passwordEl = document.querySelector("#cms-password");
const credentialSummary = document.querySelector("#credential-summary");
const credentialEditButton = document.querySelector("#credential-edit-button");
const credentialForm = document.querySelector("#credential-form");
const credentialStatusEl = document.querySelector("#credential-status");
const currentUsernameEl = document.querySelector("#current-username");
const settingsUsernameEl = document.querySelector("#settings-username");
const settingsPasswordEl = document.querySelector("#settings-password");
const settingsConfirmPasswordEl = document.querySelector("#settings-confirm-password");
const form = document.querySelector("#cms-form");
const statusEl = document.querySelector("#save-status");
const editButton = document.querySelector("#edit-button");
const saveButton = document.querySelector("#save-button");
const cancelButton = document.querySelector("#cancel-button");
const logoutButton = document.querySelector("#logout-button");
const trustAlbumEditor = document.querySelector("#trust-album-editor");
const trustEditor = document.querySelector("#trust-editor");
const servicesEditor = document.querySelector("#services-editor");
const processEditor = document.querySelector("#process-editor");
const projectStylesEditor = document.querySelector("#project-styles-editor");
const testimonialsEditor = document.querySelector("#testimonials-editor");
const fallbackLogin = { username: "admin", password: "admin123" };

const field = (name, label, value = "", type = "input", rows = 2) => {
  const safeValue = value ?? "";
  if (type === "textarea") {
    return `<label>${label}<textarea data-dynamic name="${name}" rows="${rows}">${escapeHtml(safeValue)}</textarea></label>`;
  }
  return `<label>${label}<input data-dynamic name="${name}" value="${escapeAttr(safeValue)}" /></label>`;
};

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

function escapeAttr(value) {
  return escapeHtml(value).replaceAll('"', "&quot;");
}

function getPath(source, path) {
  return path.split(".").reduce((value, key) => value?.[key], source);
}

function setPath(target, path, value) {
  const keys = path.split(".");
  let cursor = target;
  keys.slice(0, -1).forEach((key, index) => {
    const nextKey = keys[index + 1];
    if (cursor[key] === undefined) cursor[key] = Number.isInteger(Number(nextKey)) ? [] : {};
    cursor = cursor[key];
  });
  cursor[keys.at(-1)] = value;
}

async function fetchWithTimeout(url, options = {}, timeoutMs = 3000) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timeout);
  }
}

function fillStaticFields() {
  form.querySelectorAll("[name]:not([data-dynamic])").forEach((input) => {
    input.value = getPath(cmsContent, input.name) ?? "";
  });
}

function refreshImagePreviews() {
  document.querySelectorAll("[data-image-upload]").forEach((uploader) => {
    const pathName = uploader.dataset.imageUpload;
    const preview = uploader.querySelector("img");
    const value = getPath(cmsContent, pathName);
    if (preview && value) preview.src = value;
  });
}

function applyEditState() {
  form.querySelectorAll("input, textarea, button").forEach((control) => {
    control.disabled = !isEditing;
  });
  editButton.hidden = isEditing;
  saveButton.hidden = !isEditing;
  cancelButton.hidden = !isEditing;
}

function renderServices() {
  servicesEditor.innerHTML = cmsContent.services.items
    .map((item, index) => `
      <div class="repeat-item">
        <div class="repeat-head">服務 ${index + 1}</div>
        <div class="grid-3">
          ${field(`services.items.${index}.icon`, "Icon", item.icon)}
          ${field(`services.items.${index}.title`, "標題", item.title)}
          ${field(`services.items.${index}.body`, "內容", item.body, "textarea", 3)}
        </div>
      </div>
    `)
    .join("");
}

function renderTrustAlbum() {
  if (!trustAlbumEditor) return;
  trustAlbumEditor.innerHTML = `
    <div class="repeat-item">
      <div class="repeat-head">自動輪播背景相</div>
      <div class="image-tools">
        ${(cmsContent.trust.album || [])
          .map(
            (src, index) => `
              <div class="image-uploader" data-image-upload="trust.album.${index}">
                <img alt="信任區背景相 ${index + 1} 預覽" />
                <div>
                  <strong>背景相 ${index + 1}</strong>
                  <p>會按次序自動輪播。</p>
                  <input data-dynamic data-image-path name="trust.album.${index}" value="${escapeAttr(src)}" />
                  <input type="file" accept="image/*" />
                </div>
              </div>
            `
          )
          .join("")}
      </div>
    </div>
  `;
}

function renderTrustItems() {
  if (!trustEditor) return;
  trustEditor.innerHTML = cmsContent.trust.items
    .map((item, index) => `
      <div class="repeat-item">
        <div class="repeat-head">信任項目 ${index + 1}</div>
        <div class="grid-3">
          ${field(`trust.items.${index}.icon`, "Icon", item.icon)}
          ${field(`trust.items.${index}.title`, "標題", item.title)}
          ${field(`trust.items.${index}.body`, "內容", item.body, "textarea", 3)}
        </div>
      </div>
    `)
    .join("");
}

function renderProcess() {
  processEditor.innerHTML = cmsContent.process.items
    .map((item, index) => `
      <div class="repeat-item">
        <div class="repeat-head">步驟 ${index + 1}</div>
        <div class="grid-3">
          ${field(`process.items.${index}.number`, "編號", item.number)}
          ${field(`process.items.${index}.title`, "標題", item.title)}
          ${field(`process.items.${index}.body`, "內容", item.body, "textarea", 3)}
        </div>
      </div>
    `)
    .join("");
}

function renderProjectStyles() {
  if (!projectStylesEditor) return;
  projectStylesEditor.innerHTML = cmsContent.projects.styles
    .map((item, index) => `
      <div class="repeat-item">
        <div class="repeat-head">Portfolio 風格 ${index + 1}</div>
        <div class="grid-2">
          ${field(`projects.styles.${index}.title`, "風格名稱", item.title)}
          ${field(`projects.styles.${index}.thumbnail`, "Thumbnail 圖片", item.thumbnail)}
          ${field(`projects.styles.${index}.body`, "描述", item.body, "textarea", 3)}
        </div>
        <div class="grid-3">
          ${(item.images || [])
            .map((src, imageIndex) => field(`projects.styles.${index}.images.${imageIndex}`, `圖片 ${imageIndex + 1}`, src))
            .join("")}
        </div>
      </div>
    `)
    .join("");
}

function renderTestimonials() {
  testimonialsEditor.innerHTML = cmsContent.testimonials.items
    .map((item, index) => `
      <div class="repeat-item">
        <div class="repeat-head">
          <span>評價 ${index + 1}</span>
          <button class="remove-button" type="button" data-remove-testimonial="${index}">刪除</button>
        </div>
        <div class="grid-3">
          ${field(`testimonials.items.${index}.stars`, "星星", item.stars)}
          ${field(`testimonials.items.${index}.author`, "客戶", item.author)}
          ${field(`testimonials.items.${index}.quote`, "評語", item.quote, "textarea", 4)}
        </div>
      </div>
    `)
    .join("");
}

function renderAll() {
  fillStaticFields();
  renderTrustAlbum();
  renderTrustItems();
  renderServices();
  renderProcess();
  renderProjectStyles();
  renderTestimonials();
  refreshImagePreviews();
  applyEditState();
}

function toggleCredentialForm(isOpen) {
  credentialSummary.hidden = isOpen;
  credentialForm.hidden = !isOpen;
  if (isOpen) {
    settingsUsernameEl.value = credentials?.username || "";
    settingsPasswordEl.value = "";
    settingsConfirmPasswordEl.value = "";
    credentialStatusEl.textContent = "";
    settingsUsernameEl.focus();
  }
}

function showLogin() {
  credentials = null;
  try {
    sessionStorage.removeItem("cmsCredentials");
  } catch (error) {
    console.warn("Cannot clear CMS session.", error);
  }
  adminApp.hidden = true;
  loginScreen.hidden = false;
  document.body.classList.add("login-active");
  passwordEl.value = "";
  loginStatusEl.textContent = "";
  usernameEl.focus();
}

async function showAdmin(nextCredentials) {
  credentials = nextCredentials;
  try {
    sessionStorage.setItem("cmsCredentials", JSON.stringify(credentials));
  } catch (error) {
    console.warn("Cannot save CMS session.", error);
  }
  loginScreen.hidden = true;
  adminApp.hidden = false;
  document.body.classList.remove("login-active");
  currentUsernameEl.textContent = credentials.username;
  credentialStatusEl.textContent = "";
  toggleCredentialForm(false);
  try {
    await loadContent();
  } catch (error) {
    statusEl.textContent = "";
    console.error(error);
  }
}

async function verifyLogin(username, password) {
  try {
    const response = await fetchWithTimeout("/api/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password })
    });
    return response.ok;
  } catch (error) {
    console.warn("CMS login API unavailable, using local fallback.", error);
    return username === fallbackLogin.username && password === fallbackLogin.password;
  }
}

function collectContent() {
  const next = structuredClone(cmsContent);
  form.querySelectorAll("[name]").forEach((input) => {
    setPath(next, input.name, input.value);
  });
  return next;
}

async function loadContent() {
  statusEl.textContent = "載入中...";
  const response = await fetchWithTimeout("/api/content");
  cmsContent = await response.json();
  editSnapshot = structuredClone(cmsContent);
  isEditing = false;
  renderAll();
  statusEl.textContent = "已載入，按「更改」開始編輯";
}

async function saveContent() {
  if (!isEditing) return;
  const next = collectContent();
  statusEl.textContent = "儲存中...";

  const response = await fetch("/api/content", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-CMS-Password": credentials.password
    },
    body: JSON.stringify(next)
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: "Save failed" }));
    statusEl.textContent = error.error || "儲存失敗";
    return;
  }

  cmsContent = next;
  editSnapshot = structuredClone(cmsContent);
  isEditing = false;
  renderAll();
  statusEl.textContent = `已儲存 ${new Date().toLocaleTimeString()}`;
}

function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.addEventListener("load", () => resolve(reader.result));
    reader.addEventListener("error", reject);
    reader.readAsDataURL(file);
  });
}

async function uploadImage(file, pathName) {
  if (!file) return;
  if (!isEditing) {
    statusEl.textContent = "請先按「更改」才可上載圖片";
    return;
  }

  statusEl.textContent = "圖片上載中...";
  const dataUrl = await fileToDataUrl(file);
  const response = await fetch("/api/upload", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-CMS-Password": credentials.password
    },
    body: JSON.stringify({
      filename: file.name,
      mimeType: file.type,
      data: dataUrl
    })
  });

  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    statusEl.textContent = result.error || "圖片上載失敗";
    return;
  }

  setPath(cmsContent, pathName, result.path);
  const targetInput = form.querySelector(`[name="${CSS.escape(pathName)}"]`);
  if (targetInput) targetInput.value = result.path;
  refreshImagePreviews();
  statusEl.textContent = "圖片已上載，請按「儲存內容」更新網站";
}

form.addEventListener("input", (event) => {
  if (!isEditing) return;
  if (!event.target.name) return;
  setPath(cmsContent, event.target.name, event.target.value);
  if (event.target.matches("[data-image-path]")) refreshImagePreviews();
});

document.addEventListener("change", (event) => {
  if (!isEditing) return;
  const fileInput = event.target.closest("[data-image-upload] input[type='file']");
  if (!fileInput) return;
  const pathName = fileInput.closest("[data-image-upload]").dataset.imageUpload;
  uploadImage(fileInput.files[0], pathName).catch((error) => {
    statusEl.textContent = "圖片上載失敗";
    console.error(error);
  });
});

document.querySelector("#add-testimonial").addEventListener("click", () => {
  if (!isEditing) return;
  cmsContent.testimonials.items.push({
    stars: "★★★★★",
    quote: "請輸入客戶評語。",
    author: "— 客戶名稱，項目類型"
  });
  renderTestimonials();
  applyEditState();
});

testimonialsEditor.addEventListener("click", (event) => {
  if (!isEditing) return;
  const button = event.target.closest("[data-remove-testimonial]");
  if (!button) return;
  cmsContent.testimonials.items.splice(Number(button.dataset.removeTestimonial), 1);
  renderTestimonials();
  applyEditState();
});

editButton.addEventListener("click", () => {
  editSnapshot = structuredClone(cmsContent);
  isEditing = true;
  applyEditState();
  statusEl.textContent = "編輯模式中";
});

cancelButton.addEventListener("click", () => {
  cmsContent = structuredClone(editSnapshot);
  isEditing = false;
  renderAll();
  statusEl.textContent = "已取消更改";
});

saveButton.addEventListener("click", saveContent);

loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  loginStatusEl.textContent = "登入中...";
  const username = usernameEl.value.trim();
  const password = passwordEl.value;

  try {
    if (!(await verifyLogin(username, password))) {
      loginStatusEl.textContent = "登入資料不正確";
      return;
    }

    await showAdmin({ username, password });
  } catch (error) {
    loginStatusEl.textContent = "登入失敗，請確認 server.js 正在運行。";
    console.error(error);
  }
});

credentialEditButton.addEventListener("click", () => {
  toggleCredentialForm(true);
});

credentialForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const username = settingsUsernameEl.value.trim();
  const password = settingsPasswordEl.value;
  const confirmPassword = settingsConfirmPasswordEl.value;

  if (!username || !password || !confirmPassword) {
    credentialStatusEl.textContent = "請輸入 username、password 及 confirm password";
    return;
  }

  if (password !== confirmPassword) {
    credentialStatusEl.textContent = "兩次 password 不一致";
    return;
  }

  credentialStatusEl.textContent = "更新中...";
  try {
    const response = await fetchWithTimeout(
      "/api/credentials",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentUsername: credentials.username,
          currentPassword: credentials.password,
          username,
          password,
          confirmPassword
        })
      },
      5000
    );
    const result = await response.json().catch(() => ({}));

    if (!response.ok) {
      credentialStatusEl.textContent = result.error || "更新失敗";
      return;
    }

    credentials = { username, password };
    currentUsernameEl.textContent = username;
    toggleCredentialForm(false);
    statusEl.textContent = "登入資料已更新";
  } catch (error) {
    credentialStatusEl.textContent = "更新失敗，請確認使用 localhost 後台";
    console.error(error);
  }
});

logoutButton.addEventListener("click", showLogin);

showLogin();

document.querySelectorAll("[data-password-toggle]").forEach((button) => {
  button.addEventListener("click", () => {
    const input = document.querySelector(`#${CSS.escape(button.dataset.passwordToggle)}`);
    if (!input) return;
    const isPassword = input.type === "password";
    input.type = isPassword ? "text" : "password";
    button.textContent = isPassword ? "🙈" : "👁";
    button.setAttribute("aria-label", isPassword ? "隱藏密碼" : "顯示密碼");
    button.title = isPassword ? "隱藏密碼" : "顯示密碼";
  });
});
