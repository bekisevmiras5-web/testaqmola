(() => {
  const root = document.documentElement;
  const client = window.aqmolaSupabase || null;
  const themeToggle = document.getElementById("themeToggle");
  const themeKey = "aqmola-theme";
  let savedTheme = null;
  try { savedTheme = localStorage.getItem(themeKey); } catch { /* Use system theme. */ }
  const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  const setTheme = (theme, save = false) => {
    const value = theme === "dark" ? "dark" : "light";
    root.dataset.theme = value;
    if (themeToggle) {
      themeToggle.setAttribute("aria-pressed", String(value === "dark"));
      themeToggle.setAttribute("aria-label", value === "dark" ? "Включить светлую тему" : "Включить тёмную тему");
      themeToggle.title = value === "dark" ? "Светлая тема" : "Тёмная тема";
    }
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = value === "dark" ? "#111513" : "#f5f7f5";
    if (save) { try { localStorage.setItem(themeKey, value); } catch { /* The visible theme still changes. */ } }
  };
  setTheme(savedTheme === "dark" || (savedTheme !== "light" && prefersDark) ? "dark" : "light");
  themeToggle?.addEventListener("click", () => setTheme(root.dataset.theme === "dark" ? "light" : "dark", true));

  const escapeHtml = (value) => String(value ?? "").replace(/[&<>"']/g, (character) => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[character]));
  const formatLabels = { online:"Онлайн", offline:"Офлайн", hybrid:"Гибридный" };
  const defaultEvents = Array.isArray(window.aqmolaEvents) ? [...window.aqmolaEvents] : [];
  let allEvents = [...defaultEvents];
  let currentUser = null;
  let currentDetailEvent = null;
  let currentFilter = "all";
  let activeFormat = "all";
  let myRegistrationIds = new Set();
  let previewUrl = null;

  const formatDate = (iso) => new Intl.DateTimeFormat("ru-RU", { day:"numeric", month:"long", year:"numeric" }).format(new Date(iso));
  const formatTime = (iso) => new Intl.DateTimeFormat("ru-RU", { hour:"2-digit", minute:"2-digit" }).format(new Date(iso));
  const normaliseCommunityEvent = (row) => {
    const start = row.starts_at;
    const end = row.ends_at;
    return {
      id: row.id, icon: "✦", art: formatArt(row.category), imageUrl: row.image_url, imagePath: row.image_path,
      title: row.title, category: row.category, description: row.short_description, details: row.details,
      start, end, dateLabel: formatDate(start), timeLabel: `${formatTime(start)}–${formatTime(end)}`,
      region: row.region, format: row.format, venue: row.venue, address: row.address,
      organizer: row.organizer_name, organizerId: row.organizer_id,
      prizeFund: row.prize_fund, capacity: row.capacity,
      program: Array.isArray(row.program) ? row.program : [], forWhom: row.for_whom || "",
      aiMonth: false, atHub: /aqmola hub/i.test(row.venue || ""), hasPrize: Boolean(row.prize_fund && !/не указан|не предусмотрен|уточняется/i.test(row.prize_fund)),
      isCommunity: true
    };
  };
  const eventStatus = (item, now = Date.now()) => {
    const start = Date.parse(item.start);
    const end = Date.parse(item.end);
    if (now < start) return { key:"upcoming", label:"Скоро", className:"" };
    if (now < end) return { key:"upcoming", label:"Идёт сейчас", className:"is-live" };
    return { key:"past", label:"Завершено", className:"is-past" };
  };
  const monthLabel = (item) => new Intl.DateTimeFormat("ru-RU", { month:"long", year:"numeric" }).format(new Date(item.start));
  const imageFor = (item) => {
    if (item.imageUrl) return item.imageUrl;
    const localCovers = {
      "agritech-ai-hackathon":"./photo/news/1.jpg"
    };
    if (localCovers[item.id]) return localCovers[item.id];
    const meeting = "https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&w=1200&q=85";
    const workshop = "https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?auto=format&fit=crop&w=1200&q=85";
    const gathering = "https://images.unsplash.com/photo-1475721027785-f74eccf877e2?auto=format&fit=crop&w=1200&q=85";
    if (["kokshetau-first-scrimmage","cyber-month-forum"].includes(item.id)) return gathering;
    if (["ai-coding-copilot","no-code-web-apps-studio","step-by-step-ai-logic","ai-fast-track"].includes(item.id)) return workshop;
    if (["damu-meetup","ai-pizza-pitch","smart-city-accelerator"].includes(item.id)) return meeting;
    return item.art === "art-code" || item.art === "art-ai" || item.art === "art-safety" ? workshop : "./photo/teamwork.jpg";
  };

  const eventCards = document.getElementById("eventCards");
  const eventDetail = document.getElementById("eventDetail");
  const eventListNotice = document.getElementById("eventListNotice");
  const eventCount = document.getElementById("eventCount");
  const eventEmpty = document.getElementById("eventEmpty");
  const authDialog = document.getElementById("eventAuthDialog");
  const authMessage = document.getElementById("eventAuthMessage");
  const signupForm = document.getElementById("eventSignupForm");
  const loginForm = document.getElementById("eventLoginForm");
  const accountButton = document.getElementById("eventAccountButton");
  let authIntent = null;

  const setMessage = (element, text, isError = false) => {
    if (!element) return;
    element.textContent = text;
    element.classList.toggle("is-error", isError);
  };
  const updateAccountButton = () => {
    if (accountButton) accountButton.textContent = currentUser ? (currentUser.user_metadata?.full_name || currentUser.email?.split("@")[0] || "Аккаунт") : "Войти";
  };
  const setAuthTab = (tab) => {
    document.querySelectorAll("[data-auth-tab]").forEach((button) => button.setAttribute("aria-selected", String(button.dataset.authTab === tab)));
    if (signupForm) signupForm.hidden = tab !== "register";
    if (loginForm) loginForm.hidden = tab !== "login";
    setMessage(authMessage, "");
  };
  const showAuth = (intent = null, tab = "register") => {
    authIntent = intent;
    setAuthTab(tab);
    if (authDialog?.showModal) authDialog.showModal();
    else setMessage(eventListNotice, "Окно входа не поддерживается этим браузером.", true);
  };
  const closeAuth = () => { if (authDialog?.open) authDialog.close(); };

  const dbSetupMessage = "Для этой функции нужно применить обновлённый supabase_schema.sql в Supabase → SQL Editor.";
  const readableError = (error) => {
    const text = `${error?.message || ""} ${error?.code || ""}`.toLowerCase();
    if (text.includes("community_events") || text.includes("event_registrations") || text.includes("event-covers") || text.includes("bucket") || text.includes("row-level security") || text.includes("schema cache") || ["42p01","pgrst202","pgrst205"].includes(String(error?.code || "").toLowerCase())) return dbSetupMessage;
    if (text.includes("invalid login credentials")) return "Неверный email или пароль.";
    if (text.includes("user already registered")) return "Этот email уже зарегистрирован. Переключитесь на вход.";
    if (text.includes("password")) return "Проверьте пароль: требуется не менее 8 символов.";
    return error?.message || "Не удалось выполнить действие. Попробуйте ещё раз.";
  };

  const listingTools = (() => {
    if (!eventCards) return null;
    const search = document.getElementById("eventSearch");
    const region = document.getElementById("filterRegion");
    const category = document.getElementById("filterCategory");
    const dateFrom = document.getElementById("filterDateFrom");
    const dateTo = document.getElementById("filterDateTo");
    const aiMonth = document.getElementById("filterAiMonth");
    const atHub = document.getElementById("filterAtHub");
    const hasPrize = document.getElementById("filterHasPrize");
    const statusButtons = [...document.querySelectorAll("[data-status-filter]")];
    const formatButtons = [...document.querySelectorAll("[data-format-filter]")];
    const updateOptions = (select, values, title) => {
      if (!select) return;
      const previous = select.value;
      select.replaceChildren(new Option(title, "all"), ...values.map((value) => new Option(value, value)));
      if (values.includes(previous)) select.value = previous;
    };
    const refreshOptions = () => {
      updateOptions(region, [...new Set(allEvents.map((item) => item.region).filter(Boolean))].sort((a,b) => a.localeCompare(b,"ru")), "Все регионы");
      updateOptions(category, [...new Set(allEvents.map((item) => item.category).filter(Boolean))].sort((a,b) => a.localeCompare(b,"ru")), "Все направления");
    };
    const cardMarkup = (item) => {
      const status = eventStatus(item);
      const cover = imageFor(item);
      return `<a class="card event-card" href="./event.html?id=${encodeURIComponent(item.id)}" aria-label="Открыть мероприятие: ${escapeHtml(item.title)}">
        <div class="event-art ${escapeHtml(item.art || "art-startup")}"><img class="event-cover-image" src="${escapeHtml(cover)}" alt="Фото: ${escapeHtml(item.title)}" loading="lazy"><span class="art-label">${escapeHtml(item.category)}</span>${item.isDemo ? '<span class="event-demo-badge">Демо-анонс</span>' : ""}</div>
        <div class="event-card-body"><div class="event-topline"><span class="event-date">${escapeHtml(item.dateLabel)} · ${escapeHtml(item.timeLabel)}</span><span class="event-status ${status.className}">${status.label}</span></div><h3>${escapeHtml(item.title)}</h3><p>${escapeHtml(item.description)}</p><div class="event-card-meta"><span>⌖ ${escapeHtml(item.region)}</span><span>◷ ${escapeHtml(formatLabels[item.format] || "Формат уточняется")}</span></div><span class="event-card-open">Подробнее о событии</span></div>
      </a>`;
    };
    const render = () => {
      const now = Date.now();
      const query = (search?.value || "").trim().toLocaleLowerCase("ru-RU");
      const from = dateFrom?.value ? new Date(`${dateFrom.value}T00:00:00`).getTime() : -Infinity;
      const to = dateTo?.value ? new Date(`${dateTo.value}T23:59:59.999`).getTime() : Infinity;
      const matches = allEvents.filter((item) => {
        const status = eventStatus(item, now);
        const haystack = `${item.title} ${item.description} ${item.details} ${item.category} ${item.region} ${item.venue} ${item.organizer}`.toLocaleLowerCase("ru-RU");
        const inCollection = currentFilter === "all" || (currentFilter === "upcoming" && status.key === "upcoming") || (currentFilter === "mine" && myRegistrationIds.has(item.id)) || (currentFilter === "created" && item.organizerId === currentUser?.id);
        return inCollection && (activeFormat === "all" || item.format === activeFormat) && (!region || region.value === "all" || item.region === region.value) && (!category || category.value === "all" || item.category === category.value) && (!query || haystack.includes(query)) && Date.parse(item.end) >= from && Date.parse(item.start) <= to && (!aiMonth?.checked || item.aiMonth) && (!atHub?.checked || item.atHub) && (!hasPrize?.checked || item.hasPrize);
      }).sort((a,b) => Date.parse(b.start) - Date.parse(a.start));
      const groups = new Map();
      matches.forEach((item) => { const month = monthLabel(item); if (!groups.has(month)) groups.set(month, []); groups.get(month).push(item); });
      eventCards.innerHTML = [...groups].map(([month, items]) => `<section class="event-month"><div class="event-month-heading"><h3>${escapeHtml(month.charAt(0).toLocaleUpperCase("ru-RU") + month.slice(1))}</h3><span>${items.length} ${items.length === 1 ? "мероприятие" : "мероприятий"}</span></div><div class="event-month-grid">${items.map(cardMarkup).join("")}</div></section>`).join("");
      eventCards.querySelectorAll(".event-cover-image").forEach((image) => image.addEventListener("error", () => { image.hidden = true; }, { once:true }));
      if (eventCount) eventCount.textContent = `Показано ${matches.length} из ${allEvents.length} мероприятий`;
      if (eventEmpty) eventEmpty.hidden = matches.length > 0;
      if (eventEmpty && !matches.length && currentFilter === "mine" && currentUser) eventEmpty.textContent = "Вы ещё не записывались на мероприятия. Откройте событие и нажмите «Записаться».";
      else if (eventEmpty && !matches.length && currentFilter === "created" && currentUser) eventEmpty.textContent = "Вы ещё не создавали мероприятия. Добавьте первое событие сообщества.";
      else if (eventEmpty) eventEmpty.textContent = "По выбранным параметрам мероприятий нет. Измените фильтры и попробуйте ещё раз.";
    };
    const syncStatusButtons = () => statusButtons.forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.statusFilter === currentFilter)));
    const setFilter = async (filter) => {
      if (filter === "mine" || filter === "created") {
        if (!client) { setMessage(eventListNotice, "Не удалось подключиться к аккаунтам. Проверьте интернет и обновите страницу.", true); return; }
        const { data, error } = await client.auth.getSession();
        if (error) { setMessage(eventListNotice, readableError(error), true); return; }
        currentUser = data.session?.user || null;
        updateAccountButton();
        if (!currentUser) { showAuth(filter, "login"); return; }
        if (filter === "mine") await loadMyRegistrations();
      }
      currentFilter = filter;
      syncStatusButtons();
      render();
    };
    statusButtons.forEach((button) => button.addEventListener("click", () => { setMessage(eventListNotice, ""); setFilter(button.dataset.statusFilter); }));
    formatButtons.forEach((button) => button.addEventListener("click", () => {
      activeFormat = button.dataset.formatFilter;
      formatButtons.forEach((entry) => { const active = entry === button; entry.classList.toggle("is-active", active); entry.setAttribute("aria-pressed", String(active)); });
      render();
    }));
    search?.addEventListener("input", render);
    [region,category].forEach((field) => field?.addEventListener("change", render));
    document.getElementById("applyEventFilters")?.addEventListener("click", render);
    const reset = () => {
      if (search) search.value = "";
      if (region) region.value = "all";
      if (category) category.value = "all";
      if (dateFrom) dateFrom.value = "";
      if (dateTo) dateTo.value = "";
      if (aiMonth) aiMonth.checked = false;
      if (atHub) atHub.checked = false;
      if (hasPrize) hasPrize.checked = false;
      activeFormat = "all";
      formatButtons.forEach((button) => { const active = button.dataset.formatFilter === "all"; button.classList.toggle("is-active", active); button.setAttribute("aria-pressed", String(active)); });
      setMessage(eventListNotice, "");
      render();
    };
    document.getElementById("resetEventFilters")?.addEventListener("click", reset);
    document.getElementById("resetEventFiltersTop")?.addEventListener("click", reset);
    refreshOptions();
    render();
    return { render, refreshOptions, setFilter, syncStatusButtons, get dateFrom() { return dateFrom; }, get dateTo() { return dateTo; } };
  })();

  async function loadCommunityEvents() {
    if (!client) return;
    const { data, error } = await client.from("community_events").select("*").order("starts_at", { ascending:false });
    if (error) { console.info("Aqmola Hub: пользовательские события пока недоступны.", error.message); return; }
    const created = (data || []).map(normaliseCommunityEvent);
    allEvents = [...defaultEvents, ...created];
    listingTools?.refreshOptions();
    listingTools?.render();
  }

  async function loadMyRegistrations() {
    if (!client || !currentUser) return;
    const { data, error } = await client.from("event_registrations").select("event_slug").eq("user_id", currentUser.id);
    if (error) { setMessage(eventListNotice, readableError(error), true); myRegistrationIds = new Set(); }
    else { myRegistrationIds = new Set((data || []).map((row) => row.event_slug)); setMessage(eventListNotice, ""); }
    listingTools?.render();
  }

  async function registerOnEvent(item, feedback = null) {
    const registerButton = document.getElementById("eventRegisterButton");
    const registrationMessage = document.getElementById("eventRegistrationMessage");
    const output = feedback || registrationMessage;
    if (!client || !currentUser) { setMessage(output, "Войдите или создайте аккаунт, чтобы записаться.", true); return false; }
    if (Date.parse(item.end) <= Date.now()) return false;
    if (registerButton) { registerButton.disabled = true; registerButton.textContent = "Сохраняем запись…"; }
    const { error } = await client.from("event_registrations").insert({ event_slug:item.id, user_id:currentUser.id });
    if (error && error.code !== "23505") {
      if (registerButton) { registerButton.disabled = false; registerButton.textContent = "Записаться на мероприятие"; }
      setMessage(output, readableError(error), true);
      return false;
    }
    if (registerButton) { registerButton.disabled = true; registerButton.textContent = "Вы записаны ✓"; }
    setMessage(output, error ? "Вы уже записаны на это мероприятие." : "Готово! Запись сохранена в аккаунте Aqmola Hub.");
    if (!error) myRegistrationIds.add(item.id);
    const countEl = document.getElementById("eventParticipantCount");
    const { data:count, error:countError } = await client.rpc("get_event_participant_count", { p_event_slug:item.id });
    if (countEl) countEl.textContent = countError ? "—" : `${Number(count) || 0} ${(Number(count) || 0) === 1 ? "участник" : "участников"}`;
    return true;
  }

  async function finishAuth(user) {
    currentUser = user;
    updateAccountButton();
    const intent = authIntent;
    if (intent === "register" && currentDetailEvent) {
      const done = await registerOnEvent(currentDetailEvent, authMessage);
      if (done) { closeAuth(); signupForm?.reset(); loginForm?.reset(); }
      return;
    }
    closeAuth();
    signupForm?.reset();
    loginForm?.reset();
    authIntent = null;
    if (intent === "create") { openCreateEventDialog(); return; }
    if (intent === "mine" || intent === "created") {
      if (intent === "mine") await loadMyRegistrations();
      currentFilter = intent;
      listingTools?.syncStatusButtons();
      listingTools?.render();
    }
  }

  signupForm?.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!client) { setMessage(authMessage, "Не удалось подключиться к сервису аккаунтов. Проверьте интернет.", true); return; }
    const submit = signupForm.querySelector('[type="submit"]');
    submit.disabled = true;
    setMessage(authMessage, "Создаём аккаунт…");
    try {
      const values = new FormData(signupForm);
      const fullName = String(values.get("fullName") || "").trim();
      const { data, error } = await client.auth.signUp({ email:String(values.get("email")).trim(), password:String(values.get("password")), options:{ data:{ full_name:fullName } } });
      if (error) throw error;
      if (data.session && data.user) await finishAuth(data.user);
      else {
        setAuthTab("login");
        const emailInput = loginForm?.querySelector('input[type="email"]');
        if (emailInput) emailInput.value = String(values.get("email")).trim();
        setMessage(authMessage, "Аккаунт создан. Подтвердите email из письма, затем войдите, чтобы продолжить.");
      }
    } catch (error) { setMessage(authMessage, readableError(error), true); }
    finally { submit.disabled = false; }
  });
  loginForm?.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!client) { setMessage(authMessage, "Не удалось подключиться к сервису аккаунтов. Проверьте интернет.", true); return; }
    const submit = loginForm.querySelector('[type="submit"]');
    submit.disabled = true;
    setMessage(authMessage, "Выполняется вход…");
    try {
      const values = new FormData(loginForm);
      const { data, error } = await client.auth.signInWithPassword({ email:String(values.get("email")).trim(), password:String(values.get("password")) });
      if (error) throw error;
      await finishAuth(data.user);
    } catch (error) { setMessage(authMessage, readableError(error), true); }
    finally { submit.disabled = false; }
  });
  document.querySelectorAll("[data-auth-tab]").forEach((button) => button.addEventListener("click", () => setAuthTab(button.dataset.authTab)));
  document.getElementById("closeEventAuth")?.addEventListener("click", closeAuth);
  authDialog?.addEventListener("click", (event) => { if (event.target === authDialog) closeAuth(); });
  accountButton?.addEventListener("click", () => {
    if (currentUser) setMessage(eventListNotice || document.getElementById("eventRegistrationMessage"), `Вы вошли как ${currentUser.email || currentUser.user_metadata?.full_name || "участник Aqmola Hub"}.`);
    else showAuth(null, "login");
  });

  const createDialog = document.getElementById("createEventDialog");
  const createForm = document.getElementById("createEventForm");
  const createMessage = document.getElementById("createEventMessage");
  function openCreateEventDialog() {
    if (createDialog?.showModal) { setMessage(createMessage, ""); createDialog.showModal(); }
  }
  document.getElementById("openCreateEvent")?.addEventListener("click", async () => {
    if (!client) { setMessage(eventListNotice, "Не удалось подключиться к сервису аккаунтов. Проверьте интернет.", true); return; }
    const { data, error } = await client.auth.getSession();
    if (error) { setMessage(eventListNotice, readableError(error), true); return; }
    currentUser = data.session?.user || null;
    updateAccountButton();
    if (currentUser) openCreateEventDialog();
    else showAuth("create", "register");
  });
  document.getElementById("closeCreateEvent")?.addEventListener("click", () => createDialog?.close());
  document.getElementById("cancelCreateEvent")?.addEventListener("click", () => createDialog?.close());
  createDialog?.addEventListener("click", (event) => { if (event.target === createDialog) createDialog.close(); });

  const coverInput = document.getElementById("createEventCover");
  const preview = document.getElementById("createEventPreview");
  const previewImage = document.getElementById("createEventPreviewImage");
  coverInput?.addEventListener("change", () => {
    const file = coverInput.files?.[0];
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    previewUrl = null;
    if (!file) { if (preview) preview.hidden = true; return; }
    if (!file.type.startsWith("image/") || file.size > 10 * 1024 * 1024) {
      coverInput.value = "";
      if (preview) preview.hidden = true;
      setMessage(createMessage, "Выберите изображение до 10 МБ.", true);
      return;
    }
    previewUrl = URL.createObjectURL(file);
    if (previewImage) previewImage.src = previewUrl;
    if (preview) preview.hidden = false;
    setMessage(createMessage, "");
  });

  function formatArt(category) {
    if (/разработ|робот/i.test(category)) return "art-code";
    if (/искусствен|ai|ии/i.test(category)) return "art-ai";
    if (/безопас/i.test(category)) return "art-safety";
    if (/хакатон/i.test(category)) return "art-agri";
    if (/образован/i.test(category)) return "art-robotics";
    return "art-startup";
  }
  createForm?.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!client || !currentUser) { setMessage(createMessage, "Войдите в аккаунт, чтобы опубликовать мероприятие.", true); return; }
    const submit = createForm.querySelector('[type="submit"]');
    const values = new FormData(createForm);
    const image = coverInput?.files?.[0];
    const mimeExt = { "image/jpeg":"jpg", "image/png":"png", "image/webp":"webp", "image/avif":"avif" };
    const start = new Date(String(values.get("startsAt") || ""));
    const end = new Date(String(values.get("endsAt") || ""));
    if (!image) { setMessage(createMessage, "Загрузите фотографию мероприятия — без обложки публикация невозможна.", true); return; }
    if (!mimeExt[image.type] || image.size > 10 * 1024 * 1024) { setMessage(createMessage, "Подойдут JPEG, PNG, WebP или AVIF до 10 МБ.", true); return; }
    if (!(start.getTime() > Date.now()) || !(end > start)) { setMessage(createMessage, "Укажите будущее время начала и окончание после начала.", true); return; }
    submit.disabled = true;
    setMessage(createMessage, "Загружаем фото и публикуем событие…");
    let imagePath = null;
    try {
      const randomId = window.crypto?.randomUUID ? window.crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
      imagePath = `${currentUser.id}/${randomId}.${mimeExt[image.type]}`;
      const { error:uploadError } = await client.storage.from("event-covers").upload(imagePath, image, { contentType:image.type, upsert:false });
      if (uploadError) throw uploadError;
      const { data:publicImage } = client.storage.from("event-covers").getPublicUrl(imagePath);
      const title = String(values.get("title")).trim();
      const categoryValue = String(values.get("category")).trim();
      const program = String(values.get("program") || "").split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
      const row = {
        title, category:categoryValue,
        short_description:String(values.get("summary")).trim(), details:String(values.get("details")).trim(),
        starts_at:start.toISOString(), ends_at:end.toISOString(), region:String(values.get("region")).trim(),
        format:String(values.get("format")), venue:String(values.get("venue")).trim(), address:String(values.get("address")).trim(),
        organizer_id:currentUser.id,
        organizer_name:String(values.get("organizerName") || "").trim() || currentUser.user_metadata?.full_name || currentUser.email,
        prize_fund:String(values.get("prizeFund") || "").trim() || "Не указан",
        capacity:String(values.get("capacity") || "").trim() || "Не указана",
        image_url:publicImage.publicUrl, image_path:imagePath, program, for_whom:String(values.get("forWhom") || "").trim()
      };
      const { data, error } = await client.from("community_events").insert(row).select("*").single();
      if (error) throw error;
      const created = normaliseCommunityEvent(data);
      allEvents = [created, ...allEvents.filter((item) => item.id !== created.id)];
      listingTools?.refreshOptions();
      currentFilter = "created";
      listingTools?.syncStatusButtons();
      listingTools?.render();
      setMessage(eventListNotice, "Мероприятие опубликовано. Его карточка уже появилась в списке.");
      createDialog.close();
      createForm.reset();
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      previewUrl = null;
      if (preview) preview.hidden = true;
      setMessage(createMessage, "");
    } catch (error) {
      if (imagePath) { try { await client.storage.from("event-covers").remove([imagePath]); } catch { /* Keep the original save error. */ } }
      setMessage(createMessage, readableError(error), true);
    } finally { submit.disabled = false; }
  });

  async function openEventDetail() {
    if (!eventDetail) return;
    const id = new URLSearchParams(window.location.search).get("id");
    let item = allEvents.find((event) => event.id === id) || null;
    if (!item && client && id) {
      const { data, error } = await client.from("community_events").select("*").eq("id", id).maybeSingle();
      if (!error && data) item = normaliseCommunityEvent(data);
    }
    if (!item) {
      eventDetail.innerHTML = '<div class="event-not-found"><h1>Мероприятие не найдено</h1><p>Возможно, ссылка устарела или событие было удалено.</p><a class="button" href="./events.html">Вернуться к афише</a></div>';
      return;
    }
    currentDetailEvent = item;
    document.title = `${item.title} — Aqmola Hub`;
    const state = eventStatus(item);
    const closed = Date.parse(item.end) <= Date.now();
    const cover = imageFor(item);
    eventDetail.innerHTML = `<section class="event-detail-hero ${escapeHtml(item.art || "art-startup")}"><img class="event-detail-photo" src="${escapeHtml(cover)}" alt=""><div class="event-detail-hero-copy"><div class="event-detail-kicker"><span>${escapeHtml(item.category)}</span><span class="event-status ${state.className}">${state.label}</span></div><h1>${escapeHtml(item.title)}</h1><p class="event-detail-date">${escapeHtml(item.dateLabel)} · ${escapeHtml(item.timeLabel)}</p></div></section>
      <div class="event-detail-layout"><article class="event-detail-story"><h2>О мероприятии</h2><p>${escapeHtml(item.details)}</p><h3>Программа</h3><ul class="event-program">${(item.program || []).map((part) => `<li>${escapeHtml(part)}</li>`).join("")}</ul><h3>Кому будет полезно</h3><p class="event-for-whom">${escapeHtml(item.forWhom || "Информация уточняется организатором.")}</p>${item.isDemo ? '<p class="event-demo-note"><strong>Демонстрационные данные.</strong> Замените дату, призовой фонд и вместимость на подтверждённую информацию организатора перед публикацией.</p>' : ""}</article>
      <aside class="event-info-card" aria-label="Данные мероприятия"><h2>Детали</h2><dl class="event-info-grid"><div class="event-info-item"><dt>Организатор</dt><dd>${escapeHtml(item.organizer)}</dd></div><div class="event-info-item"><dt>Место встречи</dt><dd>${escapeHtml(item.venue)}<br>${escapeHtml(item.address || "Адрес уточняется")}</dd></div><div class="event-info-item"><dt>Дата и время</dt><dd>${escapeHtml(item.dateLabel)}<br>${escapeHtml(item.timeLabel)}</dd></div><div class="event-info-item"><dt>Регион · формат</dt><dd>${escapeHtml(item.region)} · ${escapeHtml(formatLabels[item.format] || "Не указан")}</dd></div><div class="event-info-item"><dt>Участники, записавшиеся через сайт</dt><dd class="event-participant-count" id="eventParticipantCount">Загружаем…</dd></div><div class="event-info-item"><dt>Вместимость</dt><dd>${escapeHtml(item.capacity || "Не указана")}</dd></div><div class="event-info-item"><dt>Призовой фонд</dt><dd>${escapeHtml(item.prizeFund || "Не указан")}</dd></div></dl><button class="button" id="eventRegisterButton" type="button" ${closed ? "disabled" : ""}>${closed ? "Регистрация завершена" : "Записаться на мероприятие"}</button><p class="event-registration-message" id="eventRegistrationMessage" role="status" aria-live="polite">${closed ? "Событие завершилось. Следите за новыми мероприятиями в афише." : "Для записи потребуется аккаунт Aqmola Hub."}</p></aside></div>`;
    const image = eventDetail.querySelector(".event-detail-photo");
    image?.addEventListener("error", () => { image.hidden = true; }, { once:true });
    const countEl = document.getElementById("eventParticipantCount");
    const registrationMessage = document.getElementById("eventRegistrationMessage");
    const button = document.getElementById("eventRegisterButton");
    if (!client) { countEl.textContent = "—"; }
    else {
      const [{ data:count, error:countError }, { data:sessionData }] = await Promise.all([client.rpc("get_event_participant_count", { p_event_slug:item.id }), client.auth.getSession()]);
      countEl.textContent = countError ? "—" : `${Number(count) || 0} ${(Number(count) || 0) === 1 ? "участник" : "участников"}`;
      if (countError) setMessage(registrationMessage, readableError(countError), true);
      currentUser = sessionData.session?.user || null;
      updateAccountButton();
      if (currentUser) {
        const { data:existing } = await client.from("event_registrations").select("id").eq("event_slug", item.id).eq("user_id", currentUser.id).maybeSingle();
        if (existing) { button.textContent = "Вы записаны ✓"; button.disabled = true; setMessage(registrationMessage, "Ваша запись сохранена в аккаунте Aqmola Hub."); }
      }
    }
    button?.addEventListener("click", async () => {
      if (!client) { setMessage(registrationMessage, "Не удалось подключиться к аккаунтам. Проверьте интернет.", true); return; }
      const { data, error } = await client.auth.getSession();
      if (error) { setMessage(registrationMessage, readableError(error), true); return; }
      currentUser = data.session?.user || null;
      updateAccountButton();
      if (currentUser) await registerOnEvent(item);
      else showAuth("register", "register");
    });
  }

  accountButton?.addEventListener("click", () => { if (currentUser) setMessage(eventListNotice || document.getElementById("eventRegistrationMessage"), `Вы вошли как ${currentUser.email || currentUser.user_metadata?.full_name || "участник Aqmola Hub"}.`); else showAuth(null, "login"); });
  if (client) {
    client.auth.getSession().then(({ data, error }) => { if (!error) { currentUser = data.session?.user || null; updateAccountButton(); } });
    client.auth.onAuthStateChange((_event, session) => { window.setTimeout(() => { currentUser = session?.user || null; updateAccountButton(); }, 0); });
  }
  if (eventCards && client) loadCommunityEvents().catch((error) => console.info("Пока показываются встроенные события.", error));
  if (eventDetail) openEventDetail().catch((error) => { console.error("Не удалось открыть мероприятие:", error); eventDetail.innerHTML = '<div class="event-not-found">Не удалось загрузить мероприятие. Проверьте подключение и попробуйте обновить страницу.</div>'; });
})();
