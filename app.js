let currentUser = JSON.parse(localStorage.getItem("lumiere_clinic_user") || "null");
let currentCategory = "全部";
let isRegisterMode = false;
let doctorsCache = [];
let treatmentsCache = [];

const ROLE_LABELS = {
  vip: "VIP 貴賓",
  admin: "診所管理員",
};

/* =========================================================
   離線演示備援 (LocalStorage) — 支援 GitHub Pages 靜態環境
   ========================================================= */
const LS_KEYS = {
  users: "lumiere_demo_users",
  treatments: "lumiere_demo_treatments",
  doctors: "lumiere_demo_doctors",
  appointments: "lumiere_demo_appointments",
};

function initDemoStore() {
  if (!localStorage.getItem(LS_KEYS.users)) {
    localStorage.setItem(LS_KEYS.users, JSON.stringify([
      { id: 1, email: "vip@demo.com", password: "1234", name: "林沐晴 (VIP貴賓)", role: "vip", phone: "0912-345-678" },
      { id: 2, email: "admin@demo.com", password: "admin123", name: "蘇菲亞 營運總監", role: "admin", phone: "0988-666-888" },
    ]));
  }
  if (!localStorage.getItem(LS_KEYS.doctors)) {
    localStorage.setItem(LS_KEYS.doctors, JSON.stringify([
      { id: 1, name: "陳柏翰 院長", specialty: "皮秒雷射與光電抗衰", experience_years: 14, bio: "台大醫學系畢業，專精複合式光電能量治療與色素斑點精準改善。", is_active: true },
      { id: 2, name: "林語彤 醫師", specialty: "微整注射與輪廓美學", experience_years: 10, bio: "法式自然美學推崇者，擅長玻尿酸精雕、肉毒桿菌素與膠原蛋白增生劑。", is_active: true },
      { id: 3, name: "張宇軒 醫師", specialty: "非侵入式拉提與肌膚管理", experience_years: 8, bio: "海芙音波與鳳凰電波原廠認證醫師，注重無痛舒適與客製化修復期規劃。", is_active: true },
    ]));
  }
  if (!localStorage.getItem(LS_KEYS.treatments)) {
    localStorage.setItem(LS_KEYS.treatments, JSON.stringify([
      { id: 1, name: "皮秒蜂巢雷射淨膚", category: "光電雷射", recovery_days: 3, duration_min: 45, price: 6800, remaining_quota: 12, description: "755nm 波長搭配蜂巢透鏡，針對肝斑、雀斑、毛孔粗大與痘疤精準擊碎黑色素。", is_active: true },
      { id: 2, name: "海芙音波拉提 (600條)", category: "緊緻拉提", recovery_days: 0, duration_min: 60, price: 28000, remaining_quota: 6, description: "第三代海芙音波非侵入式拉提，改善雙下巴與下顎線輪廓，零修復期。", is_active: true },
      { id: 3, name: "水光針保濕亮白導入", category: "肌膚管理", recovery_days: 2, duration_min: 50, price: 8800, remaining_quota: 15, description: "微針負壓精準將小分子玻尿酸與傳明酸注入真皮層，打造法式透亮水光肌。", is_active: true },
      { id: 4, name: "肉毒桿菌素微調 (單部位)", category: "微整注射", recovery_days: 0, duration_min: 30, price: 5500, remaining_quota: 20, description: "精準放鬆抬頭紋、魚尾紋與皺眉紋，保留自然表情不僵硬。", is_active: true },
      { id: 5, name: "鳳凰電波全臉緊緻 (900發)", category: "緊緻拉提", recovery_days: 0, duration_min: 90, price: 88000, remaining_quota: 4, description: "單極電波深層加熱刺激膠原蛋白重組新生，恢復肌膚彈潤緊實。", is_active: true },
      { id: 6, name: "海菲秀水飛梭三步驟", category: "肌膚管理", recovery_days: 0, duration_min: 45, price: 4200, remaining_quota: 18, description: "美國原廠專利渦流技術，溫和清除粉刺老廢角質並同步導入精華液。", is_active: true },
      { id: 7, name: "玻尿酸法式淚溝/蘋果肌精雕", category: "微整注射", recovery_days: 2, duration_min: 45, price: 16800, remaining_quota: 9, description: "採用高交聯柔順劑型，自然填補凹陷並支撐中臉輪廓，重現柔和神采。", is_active: true },
      { id: 8, name: "外泌體修護再生療程", category: "肌膚管理", recovery_days: 1, duration_min: 60, price: 15000, remaining_quota: 10, description: "高濃度純化外泌體搭配微針導入，加速術後修復並提升肌膚屏障防禦力。", is_active: true },
    ]));
  }
  if (!localStorage.getItem(LS_KEYS.appointments)) {
    localStorage.setItem(LS_KEYS.appointments, JSON.stringify([
      { id: 1, user_id: 1, treatment_id: 1, doctor_id: 1, appointment_date_str: "2026-12-28", appointment_time: "14:00", status: "待確認", customer_notes: "第一次施作蜂巢雷射，希望加強防曬說明", consultant_notes: "" },
      { id: 2, user_id: 1, treatment_id: 3, doctor_id: 2, appointment_date_str: "2026-12-30", appointment_time: "11:00", status: "已確認", customer_notes: "對麻藥較敏感，請協助延長敷麻時間", consultant_notes: "已安排獨立 VIP 診間" },
      { id: 3, user_id: 1, treatment_id: 6, doctor_id: 3, appointment_date_str: "2026-12-15", appointment_time: "15:30", status: "已完成施作", customer_notes: "定期深層清潔保養", consultant_notes: "術後膚況穩定，建議兩週後回診" },
      { id: 4, user_id: 1, treatment_id: 2, doctor_id: 3, appointment_date_str: "2026-12-10", appointment_time: "17:00", status: "已完成施作", customer_notes: "想改善下顎線鬆弛", consultant_notes: "施作 600 條能量適中" },
      { id: 5, user_id: 1, treatment_id: 4, doctor_id: 2, appointment_date_str: "2027-01-06", appointment_time: "10:30", status: "待確認", customer_notes: "希望改善抬頭紋", consultant_notes: "" },
      { id: 6, user_id: 1, treatment_id: 7, doctor_id: 2, appointment_date_str: "2026-12-05", appointment_time: "19:00", status: "已取消", customer_notes: "臨時出差改期", consultant_notes: "顧客來電取消，已釋出名額" },
    ]));
  }
}

function getStore(key) {
  initDemoStore();
  return JSON.parse(localStorage.getItem(key) || "[]");
}

function setStore(key, val) {
  localStorage.setItem(key, JSON.stringify(val));
}

async function localApi(url, options = {}) {
  const method = (options.method || "GET").toUpperCase();
  const body = options.body ? JSON.parse(options.body) : {};
  const parsed = new URL(url, window.location.origin);
  const path = parsed.pathname;
  const params = parsed.searchParams;

  if (path === "/api/auth/login" && method === "POST") {
    const users = getStore(LS_KEYS.users);
    const u = users.find((x) => x.email === (body.email || "").trim() && x.password === (body.password || "").trim());
    if (!u) return { ok: false, status: 401, data: { error: "帳號或密碼錯誤，請重新確認" } };
    return { ok: true, status: 200, data: { id: u.id, email: u.email, name: u.name, role: u.role, phone: u.phone } };
  }

  if (path === "/api/auth/register" && method === "POST") {
    const users = getStore(LS_KEYS.users);
    if (users.some((x) => x.email === (body.email || "").trim())) {
      return { ok: false, status: 409, data: { error: "此 Email 已被註冊" } };
    }
    const newUser = { id: Date.now(), email: body.email.trim(), password: body.password.trim(), name: body.name.trim(), role: "vip", phone: (body.phone || "").trim() };
    users.push(newUser);
    setStore(LS_KEYS.users, users);
    return { ok: true, status: 201, data: { id: newUser.id, email: newUser.email, name: newUser.name, role: newUser.role, phone: newUser.phone } };
  }

  if (path === "/api/treatments") {
    let list = getStore(LS_KEYS.treatments);
    if (method === "GET") {
      if (params.get("all") !== "1") list = list.filter((t) => t.is_active);
      const cat = params.get("category");
      if (cat && cat !== "全部") list = list.filter((t) => t.category === cat);
      const q = (params.get("q") || "").trim().toLowerCase();
      if (q) list = list.filter((t) => t.name.toLowerCase().includes(q) || (t.description || "").toLowerCase().includes(q));
      return { ok: true, status: 200, data: list };
    }
    if (method === "POST") {
      const item = { id: Date.now(), ...body, recovery_days: Number(body.recovery_days || 0), duration_min: Number(body.duration_min || 45), price: Number(body.price), remaining_quota: Number(body.remaining_quota ?? 10), is_active: body.is_active !== false };
      list.push(item);
      setStore(LS_KEYS.treatments, list);
      return { ok: true, status: 201, data: item };
    }
  }

  if (path.startsWith("/api/treatments/")) {
    const id = Number(path.split("/").pop());
    let list = getStore(LS_KEYS.treatments);
    if (method === "PUT") {
      list = list.map((t) => (t.id === id ? { ...t, ...body, recovery_days: Number(body.recovery_days || 0), duration_min: Number(body.duration_min || 45), price: Number(body.price), remaining_quota: Number(body.remaining_quota ?? 10), is_active: Boolean(body.is_active) } : t));
      setStore(LS_KEYS.treatments, list);
      return { ok: true, status: 200, data: list.find((t) => t.id === id) };
    }
    if (method === "DELETE") {
      setStore(LS_KEYS.treatments, list.filter((t) => t.id !== id));
      return { ok: true, status: 200, data: { deleted: true } };
    }
  }

  if (path === "/api/doctors") {
    let list = getStore(LS_KEYS.doctors);
    if (method === "GET") {
      if (params.get("all") !== "1") list = list.filter((d) => d.is_active);
      return { ok: true, status: 200, data: list };
    }
    if (method === "POST") {
      const item = { id: Date.now(), ...body, experience_years: Number(body.experience_years || 5), is_active: body.is_active !== false };
      list.push(item);
      setStore(LS_KEYS.doctors, list);
      return { ok: true, status: 201, data: item };
    }
  }

  if (path.startsWith("/api/doctors/")) {
    const id = Number(path.split("/").pop());
    let list = getStore(LS_KEYS.doctors);
    if (method === "PUT") {
      list = list.map((d) => (d.id === id ? { ...d, ...body, experience_years: Number(body.experience_years || 5), is_active: Boolean(body.is_active) } : d));
      setStore(LS_KEYS.doctors, list);
      return { ok: true, status: 200, data: list.find((d) => d.id === id) };
    }
    if (method === "DELETE") {
      setStore(LS_KEYS.doctors, list.filter((d) => d.id !== id));
      return { ok: true, status: 200, data: { deleted: true } };
    }
  }

  if (path === "/api/appointments") {
    let list = getStore(LS_KEYS.appointments);
    if (method === "GET") {
      const users = getStore(LS_KEYS.users);
      const treats = getStore(LS_KEYS.treatments);
      const docs = getStore(LS_KEYS.doctors);
      const uid = params.get("user_id");
      if (uid) list = list.filter((a) => String(a.user_id) === String(uid));
      const enriched = list.map((a) => {
        const u = users.find((x) => x.id === a.user_id) || {};
        const t = treats.find((x) => x.id === a.treatment_id) || {};
        const d = docs.find((x) => x.id === a.doctor_id) || {};
        return { ...a, user_name: u.name || "VIP 貴賓", user_phone: u.phone || "", treatment_name: t.name || "精選療程", treatment_price: t.price || 0, doctor_name: d.name || "駐診醫師" };
      }).reverse();
      return { ok: true, status: 200, data: enriched };
    }
    if (method === "POST") {
      const item = { id: Date.now(), user_id: Number(body.user_id), treatment_id: Number(body.treatment_id), doctor_id: Number(body.doctor_id), appointment_date_str: body.appointment_date, appointment_time: body.appointment_time, status: "待確認", customer_notes: body.customer_notes || "", consultant_notes: "" };
      list.push(item);
      setStore(LS_KEYS.appointments, list);
      return { ok: true, status: 201, data: item };
    }
  }

  if (path.startsWith("/api/appointments/")) {
    const id = Number(path.split("/").pop());
    let list = getStore(LS_KEYS.appointments);
    if (method === "PUT") {
      list = list.map((a) => (a.id === id ? { ...a, ...body, doctor_id: body.doctor_id ? Number(body.doctor_id) : a.doctor_id, appointment_date_str: body.appointment_date || a.appointment_date_str } : a));
      setStore(LS_KEYS.appointments, list);
      return { ok: true, status: 200, data: list.find((a) => a.id === id) };
    }
    if (method === "DELETE") {
      setStore(LS_KEYS.appointments, list.filter((a) => a.id !== id));
      return { ok: true, status: 200, data: { deleted: true } };
    }
  }

  if (path === "/api/stats") {
    const appts = getStore(LS_KEYS.appointments);
    const treats = getStore(LS_KEYS.treatments);
    const revenue = appts
      .filter((a) => a.status === "已確認" || a.status === "已完成施作")
      .reduce((sum, a) => sum + Number((treats.find((t) => t.id === a.treatment_id) || {}).price || 0), 0);
    const popular = treats.map((t) => ({
      name: t.name,
      category: t.category,
      booking_count: appts.filter((a) => a.treatment_id === t.id).length,
    })).sort((a, b) => b.booking_count - a.booking_count).slice(0, 4);

    return {
      ok: true,
      status: 200,
      data: {
        total_appointments: appts.length,
        pending_appointments: appts.filter((a) => a.status === "待確認").length,
        estimated_revenue: revenue,
        active_treatments: treats.filter((t) => t.is_active).length,
        popular_treatments: popular,
      },
    };
  }

  return { ok: false, status: 404, data: { error: "Not Found" } };
}

async function apiFetch(url, options = {}) {
  try {
    const res = await fetch(url, options);
    if (res.status === 404 || res.status === 405) {
      return await localApi(url, options);
    }
    const data = await res.json();
    return { ok: res.ok, status: res.status, data };
  } catch {
    return await localApi(url, options);
  }
}

/* =========================================================
   頁面初始化與主要邏輯
   ========================================================= */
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

  const { ok, data } = await apiFetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!ok) return showToast(data.error || "登入失敗");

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

  const { data } = await apiFetch(`/api/treatments?${params.toString()}`);
  treatmentsCache = data;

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
  const { data } = await apiFetch("/api/doctors");
  doctorsCache = data;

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

  const { ok } = await apiFetch(id ? `/api/appointments/${id}` : "/api/appointments", {
    method: id ? "PUT" : "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (ok) {
    closeModal("bookingModal");
    showToast(id ? "預約資料已更新" : "預約單已送出！請靜候諮詢師確認");
    if (document.getElementById("view-my-bookings").classList.contains("active")) loadMyBookings();
    if (document.getElementById("view-admin").classList.contains("active")) loadAdminDashboard();
  }
}

async function loadMyBookings() {
  if (!currentUser) return;
  const { data: rows } = await apiFetch(`/api/appointments?user_id=${currentUser.id}`);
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
  await apiFetch(`/api/appointments/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status: "已取消" }),
  });
  showToast("預約已取消");
  loadMyBookings();
}

async function loadAdminDashboard() {
  const { data: stats } = await apiFetch("/api/stats");
  document.getElementById("kpiTotal").textContent = stats.total_appointments;
  document.getElementById("kpiPending").textContent = stats.pending_appointments;
  document.getElementById("kpiRevenue").textContent = `NT$ ${Number(stats.estimated_revenue).toLocaleString()}`;
  document.getElementById("kpiTreatments").textContent = stats.active_treatments;

  document.getElementById("popularBar").innerHTML =
    `<strong>熱門療程排行：</strong>` +
    stats.popular_treatments.map((p, idx) => `<span>${idx + 1}. ${p.name} (${p.booking_count} 次)</span>`).join(" · ");

  const { data: appts } = await apiFetch("/api/appointments");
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
  await apiFetch(`/api/appointments/${id}`, { method: "DELETE" });
  showToast("已刪除預約單");
  loadAdminDashboard();
}

async function loadAdminTreatments() {
  const q = document.getElementById("adminTreatSearch")?.value.trim() || "";
  const cat = document.getElementById("adminTreatCategory")?.value || "全部";
  const params = new URLSearchParams({ all: "1" });
  if (cat !== "全部") params.set("category", cat);
  if (q) params.set("q", q);

  const { data: rows } = await apiFetch(`/api/treatments?${params.toString()}`);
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
  await apiFetch(id ? `/api/treatments/${id}` : "/api/treatments", {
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
  await apiFetch(`/api/treatments/${id}`, { method: "DELETE" });
  showToast("療程已刪除");
  loadTreatments();
  loadAdminDashboard();
}

async function loadAdminDoctors() {
  const { data: rows } = await apiFetch("/api/doctors?all=1");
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
  await apiFetch(id ? `/api/doctors/${id}` : "/api/doctors", {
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
  await apiFetch(`/api/doctors/${id}`, { method: "DELETE" });
  showToast("醫師資料已刪除");
  loadDoctors();
  loadAdminDoctors();
}
