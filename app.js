let currentUser = JSON.parse(localStorage.getItem("lumiere_clinic_user") || "null");
let currentCategory = "全部";
let isRegisterMode = false;
let doctorsCache = [];
let treatmentsCache = [];

const ROLE_LABELS = {
  vip: "VIP 貴賓",
  admin: "診所管理員",
};

document.addEventListener("DOMContentLoaded", async () => {
  updateAuthUI();
  await Promise.all([loadTreatments(), loadDoctors()]);
  document.getElementById("bookingDate").value = new Date().toISOString().split("T")[0];
});

function showToast(msg) {
  const el = document.getElementById("toast");
  el.textContent = msg;
  el.classList.add("show");
  setTimeout(() => el.classList.remove("show"), 2800);
}

function switchView(viewName) {
  document.querySelectorAll(".view").forEach((v) => v.classList.remove("active"));
  document.getElementById(`view-${viewName}`).classList.add("active");
  document.querySelectorAll(".nav-btn").forEach((b) => {
    b.classList.toggle("active", b.dataset.view === viewName);
  });

  if (viewName === "my-bookings") loadMyBookings();
  if (viewName === "admin") loadAdminDashboard();
}

function updateAuthUI() {
  const navAuth = document.getElementById("navAuth");
  const btnMyBookings = document.getElementById("btnMyBookings");
  const btnAdmin = document.getElementById("btnAdmin");

  if (!currentUser) {
    navAuth.innerHTML = `<button class="btn-outline" onclick="openAuthModal()">登入 / 註冊</button>`;
    btnMyBookings.style.display = "none";
    btnAdmin.style.display = "none";
    return;
  }

  navAuth.innerHTML = `
    <span class="user-badge">${currentUser.name} · ${ROLE_LABELS[currentUser.role]}</span>
    <button class="btn-sm" onclick="logout()">登出</button>
  `;
  btnMyBookings.style.display = "inline-block";
  btnAdmin.style.display = currentUser.role === "admin" ? "inline-block" : "none";
}

function logout() {
  currentUser = null;
  localStorage.removeItem("lumiere_clinic_user");
  updateAuthUI();
  switchView("front");
  showToast("已安全登出");
}

function openAuthModal() { document.getElementById("authModal").classList.add("open"); }
function closeModal(id) { document.getElementById(id).classList.remove("open"); }

function fillDemo(email, password) {
  isRegisterMode = false;
  syncAuthMode();
  document.getElementById("authEmail").value = email;
  document.getElementById("authPassword").value = password;
}

function toggleAuthMode(e) {
  e.preventDefault();
  isRegisterMode = !isRegisterMode;
  syncAuthMode();
}

function syncAuthMode() {
  document.getElementById("registerFields").style.display = isRegisterMode ? "block" : "none";
  document.getElementById("authModalTitle").textContent = isRegisterMode ? "註冊 VIP 貴賓帳號" : "貴賓與管理員登入";
  document.getElementById("authSubmitBtn").textContent = isRegisterMode ? "註冊並登入" : "登入系統";
  document.getElementById("authSwitchText").textContent = isRegisterMode ? "已有帳號？" : "還沒有貴賓帳號？";
  document.getElementById("authSwitchLink").textContent = isRegisterMode ? "返回登入" : "立即註冊";
}

async function handleAuthSubmit(e) {
  e.preventDefault();
  const email = document.getElementById("authEmail").value.trim();
  const password = document.getElementById("authPassword").value.trim();
  const url = isRegisterMode ? "/api/auth/register" : "/api/auth/login";
  const body = isRegisterMode
    ? { email, password, name: document.getElementById("authName").value.trim(), phone: document.getElementById("authPhone").value.trim() }
    : { email, password };

  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok) return showToast(data.error || "登入失敗");

  currentUser = data;
  localStorage.setItem("lumiere_clinic_user", JSON.stringify(currentUser));
  closeModal("authModal");
  updateAuthUI();
  showToast(`歡迎蒞臨，${currentUser.name}`);
}

async function loadTreatments() {
  const q = document.getElementById("frontSearchInput")?.value.trim() || "";
  const params = new URLSearchParams();
  if (currentCategory !== "全部") params.set("category", currentCategory);
  if (q) params.set("q", q);

  const res = await fetch(`/api/treatments?${params.toString()}`);
  treatmentsCache = await res.json();

  document.getElementById("treatmentGrid").innerHTML = treatmentsCache
    .map((t) => `
    <div class="treatment-card">
      <div>
        <div class="card-meta-top">
          <span class="card-cat">${t.category}</span>
          <span class="quota-tag">本月剩餘 ${t.remaining_quota} 名額</span>
        </div>
        <h3>${t.name}</h3>
        <p>${t.description || ""}</p>
      </div>
      <div class="card-footer">
        <div>
          <div class="price">NT$ ${Number(t.price).toLocaleString()}</div>
          <div class="duration">修復期 ${t.recovery_days} 天 · 約 ${t.duration_min} 分鐘</div>
        </div>
        <button class="btn-outline" onclick="openBookingModal(${t.id})">預約療程</button>
      </div>
    </div>
  `).join("");

  document.getElementById("bookingTreatment").innerHTML = treatmentsCache
    .map((t) => `<option value="${t.id}">${t.name} (NT$ ${Number(t.price).toLocaleString()})</option>`)
    .join("");
}

function filterCategory(cat, btn) {
  currentCategory = cat;
  document.querySelectorAll("#categoryFilters .pill").forEach((p) => p.classList.remove("active"));
  btn.classList.add("active");
  loadTreatments();
}

async function loadDoctors() {
  const res = await fetch("/api/doctors");
  doctorsCache = await res.json();

  document.getElementById("doctorGrid").innerHTML = doctorsCache
    .map((d) => `
    <div class="treatment-card">
      <div>
        <div class="card-meta-top">
          <span class="card-cat">${d.specialty}</span>
          <span class="quota-tag">資歷 ${d.experience_years} 年</span>
        </div>
        <h3>${d.name}</h3>
        <p>${d.bio || ""}</p>
      </div>
      <div class="card-footer">
        <span class="duration">光肌美學專科認證</span>
        <button class="btn-outline" onclick="openBookingModal(null, null, ${d.id})">指定醫師預約</button>
      </div>
    </div>
  `).join("");

  document.getElementById("bookingDoctor").innerHTML = doctorsCache
    .map((d) => `<option value="${d.id}">${d.name} (${d.specialty})</option>`)
    .join("");
}

function openBookingModal(treatmentId = null, existing = null, doctorId = null) {
  if (!currentUser) {
    showToast("請先登入貴賓帳號再進行預約");
    openAuthModal();
    return;
  }
  document.getElementById("bookingId").value = existing ? existing.id : "";
  document.getElementById("bookingModalTitle").textContent = existing ? "編輯預約單" : "線上預約療程";
  document.getElementById("bookingTreatmentGroup").style.display = existing ? "none" : "block";

  if (existing) {
    document.getElementById("bookingDoctor").value = existing.doctor_id;
    document.getElementById("bookingDate").value = existing.appointment_date_str;
    document.getElementById("bookingTime").value = existing.appointment_time;
    document.getElementById("bookingCustomerNotes").value = existing.customer_notes || "";
    document.getElementById("bookingStatus").value = existing.status;
    document.getElementById("bookingConsultantNotes").value = existing.consultant_notes || "";
  } else {
    if (treatmentId) document.getElementById("bookingTreatment").value = treatmentId;
    if (doctorId) document.getElementById("bookingDoctor").value = doctorId;
    document.getElementById("bookingCustomerNotes").value = "";
  }

  document.getElementById("adminBookingFields").style.display =
    existing && currentUser.role === "admin" ? "block" : "none";
  document.getElementById("bookingModal").classList.add("open");
}

async function handleBookingSubmit(e) {
  e.preventDefault();
  const id = document.getElementById("bookingId").value;
  const payload = {
    user_id: currentUser.id,
    treatment_id: document.getElementById("bookingTreatment").value,
    doctor_id: document.getElementById("bookingDoctor").value,
    appointment_date: document.getElementById("bookingDate").value,
    appointment_time: document.getElementById("bookingTime").value,
    customer_notes: document.getElementById("bookingCustomerNotes").value,
  };

  if (id && currentUser.role === "admin") {
    payload.status = document.getElementById("bookingStatus").value;
    payload.consultant_notes = document.getElementById("bookingConsultantNotes").value;
  }

  const res = await fetch(id ? `/api/appointments/${id}` : "/api/appointments", {
    method: id ? "PUT" : "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (res.ok) {
    closeModal("bookingModal");
    showToast(id ? "預約資料已更新" : "預約單已送出！請靜候諮詢師確認");
    if (document.getElementById("view-my-bookings").classList.contains("active")) loadMyBookings();
    if (document.getElementById("view-admin").classList.contains("active")) loadAdminDashboard();
  }
}

async function loadMyBookings() {
  if (!currentUser) return;
  const rows = await (await fetch(`/api/appointments?user_id=${currentUser.id}`)).json();
  const tbody = document.getElementById("myBookingsBody");
  if (rows.length === 0) {
    tbody.innerHTML = `<tr><td colspan="8" style="text-align:center;color:var(--ink-muted);">尚無預約紀錄</td></tr>`;
    return;
  }
  tbody.innerHTML = rows.map((a) => `
    <tr>
      <td><strong>${a.treatment_name}</strong></td>
      <td>${a.doctor_name}</td>
      <td>${a.appointment_date_str} ${a.appointment_time}</td>
      <td>NT$ ${Number(a.treatment_price).toLocaleString()}</td>
      <td><span class="status-badge status-${a.status}">${a.status}</span></td>
      <td>${a.customer_notes || "-"}</td>
      <td>${a.consultant_notes || "-"}</td>
      <td>
        ${a.status === "待確認"
          ? `<button class="btn-sm" onclick='openBookingModal(null, ${JSON.stringify(a)})'>修改備註</button>
             <button class="btn-sm btn-danger" onclick="cancelBooking(${a.id})">取消預約</button>`
          : "-"}
      </td>
    </tr>
  `).join("");
}

async function cancelBooking(id) {
  if (!confirm("確定要取消此筆「待確認」預約嗎？")) return;
  await fetch(`/api/appointments/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status: "已取消" }),
  });
  showToast("預約已取消");
  loadMyBookings();
}

async function loadAdminDashboard() {
  const stats = await (await fetch("/api/stats")).json();
  document.getElementById("kpiTotal").textContent = stats.total_appointments;
  document.getElementById("kpiPending").textContent = stats.pending_appointments;
  document.getElementById("kpiRevenue").textContent = `NT$ ${Number(stats.estimated_revenue).toLocaleString()}`;
  document.getElementById("kpiTreatments").textContent = stats.active_treatments;

  document.getElementById("popularBar").innerHTML =
    `<strong>熱門療程排行：</strong>` +
    stats.popular_treatments.map((p, idx) => `<span>${idx + 1}. ${p.name} (${p.booking_count} 次)</span>`).join(" · ");

  const appts = await (await fetch("/api/appointments")).json();
  document.getElementById("adminAppointmentsBody").innerHTML = appts.map((a) => `
    <tr>
      <td>#${a.id}</td>
      <td>${a.user_name}<br><small style="color:var(--ink-muted)">${a.user_phone}</small></td>
      <td>${a.treatment_name}</td>
      <td>${a.doctor_name}</td>
      <td>${a.appointment_date_str} ${a.appointment_time}</td>
      <td><span class="status-badge status-${a.status}">${a.status}</span></td>
      <td><small>客：${a.customer_notes || "-"}<br>診：${a.consultant_notes || "-"}</small></td>
      <td>
        <button class="btn-sm" onclick='openBookingModal(null, ${JSON.stringify(a)})'>審核/編輯</button>
        <button class="btn-sm btn-danger" onclick="deleteAppointment(${a.id})">刪除</button>
      </td>
    </tr>
  `).join("");

  loadAdminTreatments();
  loadAdminDoctors();
}

function switchAdminTab(tab, btn) {
  document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
  btn.classList.add("active");
  document.querySelectorAll(".admin-panel").forEach((p) => p.classList.remove("active"));
  document.getElementById(`admin-tab-${tab}`).classList.add("active");
}

async function deleteAppointment(id) {
  if (!confirm("確定要永久刪除此筆預約單？")) return;
  await fetch(`/api/appointments/${id}`, { method: "DELETE" });
  showToast("已刪除預約單");
  loadAdminDashboard();
}

async function loadAdminTreatments() {
  const q = document.getElementById("adminTreatSearch")?.value.trim() || "";
  const cat = document.getElementById("adminTreatCategory")?.value || "全部";
  const params = new URLSearchParams({ all: "1" });
  if (cat !== "全部") params.set("category", cat);
  if (q) params.set("q", q);

  const rows = await (await fetch(`/api/treatments?${params.toString()}`)).json();
  document.getElementById("adminTreatmentsBody").innerHTML = rows.map((t) => `
    <tr>
      <td>#${t.id}</td>
      <td><strong>${t.name}</strong></td>
      <td>${t.category}</td>
      <td>${t.recovery_days} 天</td>
      <td>NT$ ${Number(t.price).toLocaleString()}</td>
      <td>${t.remaining_quota} 名額</td>
      <td>${t.is_active ? "上架中" : "已下架"}</td>
      <td>
        <button class="btn-sm" onclick='openTreatmentModal(${JSON.stringify(t)})'>編輯</button>
        <button class="btn-sm btn-danger" onclick="deleteTreatment(${t.id})">刪除</button>
      </td>
    </tr>
  `).join("");
}

function openTreatmentModal(existing = null) {
  document.getElementById("treatmentId").value = existing ? existing.id : "";
  document.getElementById("treatmentModalTitle").textContent = existing ? "編輯醫美療程" : "新增醫美療程";
  document.getElementById("treatmentName").value = existing ? existing.name : "";
  document.getElementById("treatmentCategory").value = existing ? existing.category : "光電雷射";
  document.getElementById("treatmentRecovery").value = existing ? existing.recovery_days : 0;
  document.getElementById("treatmentPrice").value = existing ? existing.price : 6800;
  document.getElementById("treatmentQuota").value = existing ? existing.remaining_quota : 10;
  document.getElementById("treatmentDuration").value = existing ? existing.duration_min : 45;
  document.getElementById("treatmentActive").value = existing ? String(existing.is_active) : "true";
  document.getElementById("treatmentDesc").value = existing ? existing.description : "";
  document.getElementById("treatmentModal").classList.add("open");
}

async function handleTreatmentSubmit(e) {
  e.preventDefault();
  const id = document.getElementById("treatmentId").value;
  const payload = {
    name: document.getElementById("treatmentName").value,
    category: document.getElementById("treatmentCategory").value,
    recovery_days: document.getElementById("treatmentRecovery").value,
    price: document.getElementById("treatmentPrice").value,
    remaining_quota: document.getElementById("treatmentQuota").value,
    duration_min: document.getElementById("treatmentDuration").value,
    is_active: document.getElementById("treatmentActive").value === "true",
    description: document.getElementById("treatmentDesc").value,
  };
  await fetch(id ? `/api/treatments/${id}` : "/api/treatments", {
    method: id ? "PUT" : "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  closeModal("treatmentModal");
  showToast(id ? "療程已更新" : "療程已新增");
  loadTreatments();
  loadAdminDashboard();
}

async function deleteTreatment(id) {
  if (!confirm("確定要刪除此療程項目？")) return;
  await fetch(`/api/treatments/${id}`, { method: "DELETE" });
  showToast("療程已刪除");
  loadTreatments();
  loadAdminDashboard();
}

async function loadAdminDoctors() {
  const rows = await (await fetch("/api/doctors?all=1")).json();
  document.getElementById("adminDoctorsBody").innerHTML = rows.map((d) => `
    <tr>
      <td>#${d.id}</td>
      <td><strong>${d.name}</strong></td>
      <td>${d.specialty}</td>
      <td>${d.experience_years} 年</td>
      <td>${d.is_active ? "駐診中" : "休診"}</td>
      <td>
        <button class="btn-sm" onclick='openDoctorModal(${JSON.stringify(d)})'>編輯</button>
        <button class="btn-sm btn-danger" onclick="deleteDoctor(${d.id})">刪除</button>
      </td>
    </tr>
  `).join("");
}

function openDoctorModal(existing = null) {
  document.getElementById("doctorId").value = existing ? existing.id : "";
  document.getElementById("doctorModalTitle").textContent = existing ? "編輯駐診醫師" : "新增駐診醫師";
  document.getElementById("doctorName").value = existing ? existing.name : "";
  document.getElementById("doctorSpecialty").value = existing ? existing.specialty : "";
  document.getElementById("doctorExp").value = existing ? existing.experience_years : 8;
  document.getElementById("doctorActive").value = existing ? String(existing.is_active) : "true";
  document.getElementById("doctorBio").value = existing ? existing.bio : "";
  document.getElementById("doctorModal").classList.add("open");
}

async function handleDoctorSubmit(e) {
  e.preventDefault();
  const id = document.getElementById("doctorId").value;
  const payload = {
    name: document.getElementById("doctorName").value,
    specialty: document.getElementById("doctorSpecialty").value,
    experience_years: document.getElementById("doctorExp").value,
    is_active: document.getElementById("doctorActive").value === "true",
    bio: document.getElementById("doctorBio").value,
  };
  await fetch(id ? `/api/doctors/${id}` : "/api/doctors", {
    method: id ? "PUT" : "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  closeModal("doctorModal");
  showToast(id ? "醫師資料已更新" : "醫師已新增");
  loadDoctors();
  loadAdminDoctors();
}

async function deleteDoctor(id) {
  if (!confirm("確定要刪除此駐診醫師？")) return;
  await fetch(`/api/doctors/${id}`, { method: "DELETE" });
  showToast("醫師資料已刪除");
  loadDoctors();
  loadAdminDoctors();
}
