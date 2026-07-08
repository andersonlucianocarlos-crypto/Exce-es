const STORAGE_KEY = "central_excecoes_v11";

const initialCards = [
  {
    id: "ex-1",
    category: "Análise Documental",
    title: "SEFAZ",
    proposal: "339481",
    channel: "Agência",
    status: "Ativa",
    requester: "Banco",
    guidance: "Seguir conforme orientação recebida. Registrar a tratativa no histórico da proposta e manter acompanhamento até nova atualização."
  },
  {
    id: "ex-2",
    category: "Análise Documental",
    title: "Documento corrompido",
    proposal: "339562",
    channel: "Corban",
    status: "Pendente",
    requester: "Tech",
    guidance: "Aguardar retorno do time técnico antes de seguir com a finalização da proposta."
  },
  {
    id: "ex-3",
    category: "Análise de Garantia",
    title: "Dados da garantia",
    proposal: "339811",
    channel: "Agência",
    status: "Ativa",
    requester: "Operação",
    guidance: "Validar os dados obrigatórios da garantia antes de prosseguir com a reanálise."
  }
];

let cards = loadCards();
let currentCategory = "Análise Documental";
let currentStatus = "Todos";

const cardsArea = document.getElementById("cardsArea");
const panel = document.getElementById("panel");
const categoryTitle = document.getElementById("categoryTitle");
const searchInput = document.getElementById("searchInput");
const modal = document.getElementById("modal");
const toast = document.getElementById("toast");

const editingId = document.getElementById("editingId");
const categoryInput = document.getElementById("categoryInput");
const titleInput = document.getElementById("titleInput");
const proposalInput = document.getElementById("proposalInput");
const channelInput = document.getElementById("channelInput");
const statusInput = document.getElementById("statusInput");
const requesterInput = document.getElementById("requesterInput");
const guidanceInput = document.getElementById("guidanceInput");

function loadCards() {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (!stored) return initialCards;
  try { return JSON.parse(stored); } catch { return initialCards; }
}

function saveCards() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(cards));
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 1500);
}

function escapeHtml(text) {
  return String(text || "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function statusIcon(status) {
  if (status === "Ativa") return "🟢";
  if (status === "Pendente") return "🟡";
  return "⚫";
}

function getFilteredCards() {
  const term = searchInput.value.trim().toLowerCase();
  return cards.filter(card => {
    const sameCategory = card.category === currentCategory;
    const sameStatus = currentStatus === "Todos" || card.status === currentStatus;
    const content = `${card.title} ${card.proposal} ${card.channel} ${card.status} ${card.requester} ${card.guidance}`.toLowerCase();
    return sameCategory && sameStatus && content.includes(term);
  });
}

function updateSummary() {
  const byCategory = cards.filter(card => card.category === currentCategory);
  document.getElementById("activeTotal").textContent = byCategory.filter(card => card.status === "Ativa").length;
  document.getElementById("pendingTotal").textContent = byCategory.filter(card => card.status === "Pendente").length;
  document.getElementById("finishedTotal").textContent = byCategory.filter(card => card.status === "Finalizada").length;
  document.getElementById("docCount").textContent = `${cards.filter(card => card.category === "Análise Documental" && card.status !== "Finalizada").length} cards ativos`;
  document.getElementById("garCount").textContent = `${cards.filter(card => card.category === "Análise de Garantia" && card.status !== "Finalizada").length} cards ativos`;
}

function renderCards() {
  updateSummary();
  const list = getFilteredCards();
  cardsArea.innerHTML = "";
  if (!list.length) {
    cardsArea.innerHTML = `<div class="empty-list">Nenhuma exceção encontrada.</div>`;
    return;
  }
  list.forEach(card => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = `card status-${card.status}`;
    button.innerHTML = `
      <div class="card-title">${escapeHtml(card.title)}</div>
      <div class="card-proposal">${escapeHtml(card.proposal)}</div>
      <div class="card-meta"><span>${escapeHtml(card.channel)}</span></div>
      <span class="status-pill pill-${card.status}">${statusIcon(card.status)} ${card.status}</span>
    `;
    button.addEventListener("click", () => openPanel(card.id));
    cardsArea.appendChild(button);
  });
}

function closePanel() {
  panel.classList.remove("open");
  panel.innerHTML = `
    <div class="panel-empty">
      <div>📌</div>
      <h3>Selecione um card</h3>
      <p>Os detalhes da exceção aparecem aqui.</p>
    </div>
  `;
}

function openPanel(id) {
  const card = cards.find(item => item.id === id);
  if (!card) return;
  panel.classList.add("open");
  panel.innerHTML = `
    <article class="panel-card">
      <div class="panel-top">
        <div class="panel-header">
          <strong>${escapeHtml(card.title)}</strong>
          <h3>${escapeHtml(card.proposal)}</h3>
          <span class="status-pill pill-${card.status}">${statusIcon(card.status)} ${card.status}</span>
        </div>
        <button class="close-panel" type="button" id="closePanelBtn">×</button>
      </div>
      <div class="field"><span>Categoria</span><strong>${escapeHtml(card.category)}</strong></div>
      <div class="field"><span>Canal</span><strong>${escapeHtml(card.channel)}</strong></div>
      <div class="field"><span>Solicitante</span><strong>${escapeHtml(card.requester || "Não informado")}</strong></div>
      <div class="field"><span>Orientação</span><div class="guidance">${escapeHtml(card.guidance)}</div></div>
      <div class="panel-actions">
        <button class="copy-btn" type="button" id="copyBtn">Copiar para Teams</button>
        <button class="edit-btn" type="button" id="editBtn">Editar</button>
        ${card.status !== "Finalizada" ? '<button class="finish-btn" type="button" id="finishBtn">Finalizar</button>' : ""}
        <button class="delete-btn" type="button" id="deleteBtn">Excluir</button>
      </div>
    </article>
  `;
  document.getElementById("closePanelBtn").addEventListener("click", closePanel);
  document.getElementById("copyBtn").addEventListener("click", () => copyForTeams(card));
  document.getElementById("editBtn").addEventListener("click", () => openEditModal(card.id));
  const finishBtn = document.getElementById("finishBtn");
  if (finishBtn) finishBtn.addEventListener("click", () => finishCard(card.id));
  document.getElementById("deleteBtn").addEventListener("click", () => deleteCard(card.id));
}

function copyForTeams(card) {
  const text = `📌 ${card.title}\n\nProposta: ${card.proposal}\nCategoria: ${card.category}\nCanal: ${card.channel}\nStatus: ${card.status}\nSolicitante: ${card.requester || "Não informado"}\n\nOrientação:\n${card.guidance}`;
  if (navigator.clipboard) {
    navigator.clipboard.writeText(text);
    showToast("Copiado para o Teams");
  } else {
    alert(text);
  }
}

function openNewModal() {
  document.getElementById("modalTitle").textContent = "Nova exceção";
  editingId.value = "";
  categoryInput.value = currentCategory;
  titleInput.value = "";
  proposalInput.value = "";
  channelInput.value = "Agência";
  statusInput.value = "Ativa";
  requesterInput.value = "";
  guidanceInput.value = "";
  modal.showModal();
}

function openEditModal(id) {
  const card = cards.find(item => item.id === id);
  if (!card) return;
  document.getElementById("modalTitle").textContent = "Editar exceção";
  editingId.value = card.id;
  categoryInput.value = card.category;
  titleInput.value = card.title;
  proposalInput.value = card.proposal;
  channelInput.value = card.channel;
  statusInput.value = card.status;
  requesterInput.value = card.requester || "";
  guidanceInput.value = card.guidance || "";
  modal.showModal();
}

function saveModal() {
  const title = titleInput.value.trim();
  const proposal = proposalInput.value.trim();
  const guidance = guidanceInput.value.trim();
  if (!title || !proposal || !guidance) {
    alert("Preencha pelo menos Título, Proposta e Orientação.");
    return;
  }
  const payload = {
    id: editingId.value || crypto.randomUUID(),
    category: categoryInput.value,
    title,
    proposal,
    channel: channelInput.value,
    status: statusInput.value,
    requester: requesterInput.value.trim() || "Não informado",
    guidance
  };
  if (editingId.value) {
    cards = cards.map(card => card.id === editingId.value ? payload : card);
    showToast("Exceção atualizada");
  } else {
    cards.unshift(payload);
    showToast("Exceção criada");
  }
  saveCards();
  modal.close();
  renderCards();
  openPanel(payload.id);
}

function finishCard(id) {
  cards = cards.map(card => card.id === id ? { ...card, status: "Finalizada" } : card);
  saveCards();
  renderCards();
  openPanel(id);
  showToast("Exceção finalizada");
}

function deleteCard(id) {
  if (!confirm("Deseja excluir este card?")) return;
  cards = cards.filter(card => card.id !== id);
  saveCards();
  closePanel();
  renderCards();
  showToast("Card excluído");
}

document.querySelectorAll(".menu-btn").forEach(button => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".menu-btn").forEach(item => item.classList.remove("active"));
    button.classList.add("active");
    currentCategory = button.dataset.category;
    categoryTitle.textContent = currentCategory;
    renderCards();
  });
});

document.querySelectorAll(".filter").forEach(button => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".filter").forEach(item => item.classList.remove("active"));
    button.classList.add("active");
    currentStatus = button.dataset.status;
    renderCards();
  });
});

searchInput.addEventListener("input", renderCards);
document.getElementById("newBtn").addEventListener("click", openNewModal);
document.getElementById("saveBtn").addEventListener("click", saveModal);
document.getElementById("cancelBtn").addEventListener("click", () => modal.close());
document.getElementById("closeModal").addEventListener("click", () => modal.close());

document.addEventListener("keydown", event => {
  if (event.key === "Escape") closePanel();
});

renderCards();
