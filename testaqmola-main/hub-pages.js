(() => {
  const themeToggle = document.getElementById("themeToggle");
  const themeKey = "aqmola-theme";
  const setTheme = (theme, save) => {
    const value = theme === "dark" ? "dark" : "light";
    document.documentElement.dataset.theme = value;
    if (themeToggle) {
      themeToggle.setAttribute("aria-label", value === "dark" ? "Включить светлую тему" : "Включить тёмную тему");
      themeToggle.setAttribute("title", value === "dark" ? "Светлая тема" : "Тёмная тема");
      themeToggle.setAttribute("aria-pressed", String(value === "dark"));
    }
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = value === "dark" ? "#111513" : "#f5f7f5";
    if (save) { try { localStorage.setItem(themeKey, value); } catch { /* Keep the selected theme for this page. */ } }
  };
  let savedTheme = null;
  try { savedTheme = localStorage.getItem(themeKey); } catch { /* Use the system preference. */ }
  setTheme(savedTheme === "dark" || (savedTheme !== "light" && window.matchMedia("(prefers-color-scheme: dark)").matches) ? "dark" : "light", false);
  if (themeToggle) themeToggle.addEventListener("click", () => setTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark", true));

  const events = Array.isArray(window.aqmolaEvents) ? window.aqmolaEvents : [];
  const escapeHtml = (value) => String(value ?? "").replace(/[&<>"']/g, (character) => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[character]));
  const formatLabels = { online:"Онлайн", offline:"Офлайн", hybrid:"Гибридный" };
  const eventStatus = (item, now = Date.now()) => {
    const start = Date.parse(item.start);
    const end = Date.parse(item.end);
    if (now < start) return { key:"upcoming", label:"Скоро", className:"" };
    if (now < end) return { key:"upcoming", label:"Идёт сейчас", className:"is-live" };
    return { key:"past", label:"Завершено", className:"is-past" };
  };
  const monthLabel = (item) => new Intl.DateTimeFormat("ru-RU", { month:"long", year:"numeric" }).format(new Date(item.start));

  const eventCards = document.getElementById("eventCards");
  if (eventCards) {
    const search = document.getElementById("eventSearch");
    const region = document.getElementById("filterRegion");
    const category = document.getElementById("filterCategory");
    const dateFrom = document.getElementById("filterDateFrom");
    const dateTo = document.getElementById("filterDateTo");
    const aiMonth = document.getElementById("filterAiMonth");
    const atHub = document.getElementById("filterAtHub");
    const hasPrize = document.getElementById("filterHasPrize");
    const eventCount = document.getElementById("eventCount");
    const empty = document.getElementById("eventEmpty");
    const statusButtons = [...document.querySelectorAll("[data-status-filter]")];
    const formatButtons = [...document.querySelectorAll("[data-format-filter]")];
    let activeStatus = "all";
    let activeFormat = "all";

    const addOptions = (select, values, firstLabel) => {
      if (!select) return;
      select.replaceChildren(new Option(firstLabel, "all"), ...values.map((value) => new Option(value, value)));
    };
    addOptions(region, [...new Set(events.map((item) => item.region))].sort((a,b) => a.localeCompare(b,"ru")), "Все регионы");
    addOptions(category, [...new Set(events.map((item) => item.category))].sort((a,b) => a.localeCompare(b,"ru")), "Все направления");

    const makeCard = (item) => {
      const status = eventStatus(item);
      const format = formatLabels[item.format] || "Формат уточняется";
      return `<a class="card event-card" href="./event.html?id=${encodeURIComponent(item.id)}" aria-label="Открыть подробности: ${escapeHtml(item.title)}">
        <div class="event-art ${escapeHtml(item.art)}" aria-hidden="true"><span>${escapeHtml(item.icon)}</span><span class="art-label">${escapeHtml(item.category)}</span>${item.isDemo ? '<span class="event-demo-badge">Демо-анонс</span>' : ""}</div>
        <div class="event-card-body"><div class="event-topline"><span class="event-date">${escapeHtml(item.dateLabel)} · ${escapeHtml(item.timeLabel)}</span><span class="event-status ${status.className}">${status.label}</span></div>
          <h3>${escapeHtml(item.title)}</h3><p>${escapeHtml(item.description)}</p>
          <div class="event-card-meta"><span>⌖ ${escapeHtml(item.region)}</span><span>◷ ${format}</span></div>
          <span class="event-card-open">Подробнее о событии</span></div>
      </a>`;
    };

    const renderEvents = () => {
      const now = Date.now();
      const query = (search?.value || "").trim().toLocaleLowerCase("ru-RU");
      const from = dateFrom?.value ? new Date(`${dateFrom.value}T00:00:00`).getTime() : -Infinity;
      const to = dateTo?.value ? new Date(`${dateTo.value}T23:59:59.999`).getTime() : Infinity;
      const matches = events.filter((item) => {
        const status = eventStatus(item, now);
        const haystack = `${item.title} ${item.description} ${item.details} ${item.category} ${item.region} ${item.venue} ${item.organizer}`.toLocaleLowerCase("ru-RU");
        return (activeStatus === "all" || status.key === activeStatus) &&
          (activeFormat === "all" || item.format === activeFormat) &&
          (!region || region.value === "all" || item.region === region.value) &&
          (!category || category.value === "all" || item.category === category.value) &&
          (!query || haystack.includes(query)) &&
          Date.parse(item.end) >= from && Date.parse(item.start) <= to &&
          (!aiMonth?.checked || item.aiMonth) && (!atHub?.checked || item.atHub) && (!hasPrize?.checked || item.hasPrize);
      }).sort((a,b) => Date.parse(b.start) - Date.parse(a.start));
      const groups = new Map();
      for (const item of matches) {
        const month = monthLabel(item);
        if (!groups.has(month)) groups.set(month, []);
        groups.get(month).push(item);
      }
      eventCards.innerHTML = [...groups].map(([month, items]) => `<section class="event-month"><div class="event-month-heading"><h3>${escapeHtml(month.charAt(0).toLocaleUpperCase("ru-RU") + month.slice(1))}</h3><span>${items.length} ${items.length === 1 ? "мероприятие" : "мероприятий"}</span></div><div class="event-month-grid">${items.map(makeCard).join("")}</div></section>`).join("");
      if (eventCount) eventCount.textContent = `Показано ${matches.length} из ${events.length} мероприятий`;
      if (empty) empty.hidden = matches.length !== 0;
    };

    statusButtons.forEach((button) => button.addEventListener("click", () => {
      activeStatus = button.dataset.statusFilter;
      statusButtons.forEach((entry) => entry.setAttribute("aria-pressed", String(entry === button)));
      renderEvents();
    }));
    formatButtons.forEach((button) => button.addEventListener("click", () => {
      activeFormat = button.dataset.formatFilter;
      formatButtons.forEach((entry) => { const active = entry === button; entry.classList.toggle("is-active", active); entry.setAttribute("aria-pressed", String(active)); });
      renderEvents();
    }));
    search?.addEventListener("input", renderEvents);
    [region, category].forEach((input) => input?.addEventListener("change", renderEvents));
    document.getElementById("applyEventFilters")?.addEventListener("click", renderEvents);
    const resetFilters = () => {
      if (search) search.value = "";
      if (region) region.value = "all";
      if (category) category.value = "all";
      if (dateFrom) dateFrom.value = "";
      if (dateTo) dateTo.value = "";
      if (aiMonth) aiMonth.checked = false;
      if (atHub) atHub.checked = false;
      if (hasPrize) hasPrize.checked = false;
      activeStatus = "all";
      activeFormat = "all";
      statusButtons.forEach((entry) => entry.setAttribute("aria-pressed", String(entry.dataset.statusFilter === "all")));
      formatButtons.forEach((entry) => { const active = entry.dataset.formatFilter === "all"; entry.classList.toggle("is-active", active); entry.setAttribute("aria-pressed", String(active)); });
      renderEvents();
    };
    document.getElementById("resetEventFilters")?.addEventListener("click", resetFilters);
    document.getElementById("resetEventFiltersTop")?.addEventListener("click", resetFilters);
    renderEvents();
  }

  const detailHost = document.getElementById("eventDetail");
  if (!detailHost) return;
  const eventId = new URLSearchParams(window.location.search).get("id");
  const currentEvent = events.find((item) => item.id === eventId);
  if (!currentEvent) {
    detailHost.innerHTML = '<div class="event-not-found"><h1>Мероприятие не найдено</h1><p>Возможно, ссылка устарела или событие было удалено.</p><a class="button" href="./events.html">Вернуться к афише</a></div>';
    return;
  }

  const status = eventStatus(currentEvent);
  const isClosed = status.key === "past";
  const format = formatLabels[currentEvent.format] || "Не указан";
  const address = currentEvent.address || "Адрес уточняется организатором";
  detailHost.innerHTML = `<section class="event-detail-hero ${escapeHtml(currentEvent.art)}">
      <div class="event-detail-hero-copy"><div class="event-detail-kicker"><span>${escapeHtml(currentEvent.category)}</span><span class="event-status ${status.className}">${status.label}</span></div>
        <h1>${escapeHtml(currentEvent.title)}</h1><p class="event-detail-date">${escapeHtml(currentEvent.dateLabel)} · ${escapeHtml(currentEvent.timeLabel)}</p></div></section>
    <div class="event-detail-layout"><article class="event-detail-story"><h2>О мероприятии</h2><p>${escapeHtml(currentEvent.details)}</p>
      <h3>Программа</h3><ul class="event-program">${currentEvent.program.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>
      <h3>Кому будет полезно</h3><p class="event-for-whom">${escapeHtml(currentEvent.forWhom)}</p>
      ${currentEvent.isDemo ? '<p class="event-demo-note"><strong>Демонстрационные данные.</strong> Дата, призовой фонд и вместимость приведены как пример макета. Перед публикацией укажите подтверждённые сведения организатора.</p>' : ""}
    </article><aside class="event-info-card" aria-label="Данные мероприятия"><h2>Детали</h2>
      <dl class="event-info-grid">
        <div class="event-info-item"><dt>Организатор</dt><dd>${escapeHtml(currentEvent.organizer)}</dd></div>
        <div class="event-info-item"><dt>Место встречи</dt><dd>${escapeHtml(currentEvent.venue)}<br>${escapeHtml(address)}</dd></div>
        <div class="event-info-item"><dt>Дата и время</dt><dd>${escapeHtml(currentEvent.dateLabel)}<br>${escapeHtml(currentEvent.timeLabel)}</dd></div>
        <div class="event-info-item"><dt>Регион · формат</dt><dd>${escapeHtml(currentEvent.region)} · ${format}</dd></div>
        <div class="event-info-item"><dt>Участники, записавшиеся через сайт</dt><dd class="event-participant-count" id="eventParticipantCount">Загружаем…</dd></div>
        <div class="event-info-item"><dt>Вместимость</dt><dd>${escapeHtml(currentEvent.capacity || "Не указана организатором")}</dd></div>
        <div class="event-info-item"><dt>Призовой фонд</dt><dd>${escapeHtml(currentEvent.prizeFund || "Не указан организатором")}</dd></div>
      </dl>
      <button class="button" id="eventRegisterButton" type="button" ${isClosed ? "disabled" : ""}>${isClosed ? "Регистрация завершена" : "Записаться на мероприятие"}</button>
      <p class="event-registration-message" id="eventRegistrationMessage" role="status" aria-live="polite">${isClosed ? "Мероприятие уже завершилось. Следите за новыми событиями в афише." : "Для записи потребуется аккаунт Aqmola Hub."}</p>
    </aside></div>`;

  const client = window.aqmolaSupabase || null;
  const registerButton = document.getElementById("eventRegisterButton");
  const registerMessage = document.getElementById("eventRegistrationMessage");
  const participantCount = document.getElementById("eventParticipantCount");
  const authDialog = document.getElementById("eventAuthDialog");
  const authMessage = document.getElementById("eventAuthMessage");
  const accountButton = document.getElementById("eventAccountButton");
  const signupForm = document.getElementById("eventSignupForm");
  const loginForm = document.getElementById("eventLoginForm");
  let signedInUser = null;
  let alreadyRegistered = false;

  const say = (element, message, isError = false) => { if (element) { element.textContent = message; element.classList.toggle("is-error", isError); } };
  const setAuthTab = (tab) => {
    document.querySelectorAll("[data-auth-tab]").forEach((button) => button.setAttribute("aria-selected", String(button.dataset.authTab === tab)));
    if (signupForm) signupForm.hidden = tab !== "register";
    if (loginForm) loginForm.hidden = tab !== "login";
    say(authMessage, "");
  };
  const showAuth = (tab = "register") => {
    setAuthTab(tab);
    if (typeof authDialog?.showModal === "function") authDialog.showModal();
    else say(registerMessage, "Окно аккаунта не поддерживается этим браузером.", true);
  };
  const updateAccount = (user) => {
    signedInUser = user || null;
    if (accountButton) accountButton.textContent = user ? (user.user_metadata?.full_name || user.email?.split("@")[0] || "Аккаунт") : "Войти";
  };
  const showSetupError = (error) => {
    const text = `${error?.message || ""} ${error?.code || ""}`.toLowerCase();
    if (text.includes("event_registrations") || text.includes("get_event_participant_count") || text.includes("schema cache") || error?.code === "42P01" || error?.code === "PGRST202") return "Не настроена таблица регистраций. Выполните раздел регистрации мероприятий из supabase_schema.sql в Supabase → SQL Editor.";
    if (error?.code === "23505") return "Вы уже записаны на это мероприятие.";
    if (text.includes("invalid login credentials")) return "Неверный email или пароль.";
    if (text.includes("user already registered")) return "Этот email уже зарегистрирован. Переключитесь на вход.";
    return error?.message || "Не удалось выполнить действие. Попробуйте ещё раз.";
  };
  const refreshEventRegistration = async () => {
    if (!client) { participantCount.textContent = "—"; return; }
    const [{ data: countData, error: countError }, sessionResult] = await Promise.all([
      client.rpc("get_event_participant_count", { p_event_slug: currentEvent.id }),
      client.auth.getSession()
    ]);
    if (countError) participantCount.textContent = "—";
    else participantCount.textContent = `${Number(countData) || 0} ${Number(countData) === 1 ? "участник" : "участников"}`;
    const user = sessionResult.data?.session?.user || null;
    updateAccount(user);
    if (user) {
      const { data, error } = await client.from("event_registrations").select("id").eq("event_slug", currentEvent.id).eq("user_id", user.id).maybeSingle();
      alreadyRegistered = !error && !!data;
      if (alreadyRegistered && registerButton) {
        registerButton.textContent = "Вы записаны ✓";
        registerButton.disabled = true;
        say(registerMessage, "Ваша запись сохранена в аккаунте Aqmola Hub.");
      }
    }
  };
  const registerForEvent = async (user, inAuthDialog = false) => {
    const feedback = inAuthDialog ? authMessage : registerMessage;
    if (!client) { say(feedback, "Не удалось подключиться к сервису аккаунтов. Проверьте интернет и обновите страницу.", true); return false; }
    if (isClosed) return false;
    registerButton.disabled = true;
    registerButton.textContent = "Сохраняем запись…";
    say(feedback, "");
    const { error } = await client.from("event_registrations").insert({ event_slug: currentEvent.id, user_id: user.id });
    if (error?.code === "23505") {
      alreadyRegistered = true;
      registerButton.textContent = "Вы записаны ✓";
      say(feedback, "Вы уже записаны на это мероприятие.");
      await refreshEventRegistration();
      return true;
    }
    if (error) {
      registerButton.disabled = false;
      registerButton.textContent = "Записаться на мероприятие";
      say(feedback, showSetupError(error), true);
      return false;
    }
    alreadyRegistered = true;
    registerButton.textContent = "Вы записаны ✓";
    say(feedback, "Готово! Регистрация сохранена в вашем аккаунте.");
    try {
      const questsKey = "aqmola-market-quests";
      const pointsKey = "aqmola-market-points";
      const historyKey = "aqmola-market-history";
      const quests = JSON.parse(localStorage.getItem(questsKey) || "{}") || {};
      if (!quests.event) {
        quests.event = true;
        const points = (Number(localStorage.getItem(pointsKey)) || 180) + 150;
        const history = JSON.parse(localStorage.getItem(historyKey) || "[]") || [];
        history.unshift({ title:"Посещение мероприятия", amount:150, date:new Date().toLocaleDateString("ru-RU") });
        localStorage.setItem(questsKey, JSON.stringify(quests));
        localStorage.setItem(pointsKey, String(points));
        localStorage.setItem(historyKey, JSON.stringify(history.slice(0,30)));
      }
    } catch {}
    await refreshEventRegistration();
    return true;
  };

  registerButton?.addEventListener("click", async () => {
    if (alreadyRegistered) return;
    if (!client) { say(registerMessage, "Не удалось подключиться к сервису аккаунтов. Проверьте интернет и обновите страницу.", true); return; }
    registerButton.disabled = true;
    try {
      const { data, error } = await client.auth.getSession();
      if (error) throw error;
      const user = data.session?.user;
      if (user) await registerForEvent(user);
      else { registerButton.disabled = false; showAuth("register"); }
    } catch (error) { registerButton.disabled = false; say(registerMessage, showSetupError(error), true); }
  });
  accountButton?.addEventListener("click", () => {
    if (signedInUser) say(registerMessage, `Вы вошли как ${signedInUser.email || signedInUser.user_metadata?.full_name || "участник Aqmola Hub"}.`);
    else showAuth("login");
  });
  document.getElementById("closeEventAuth")?.addEventListener("click", () => authDialog.close());
  document.querySelectorAll("[data-auth-tab]").forEach((button) => button.addEventListener("click", () => setAuthTab(button.dataset.authTab)));
  authDialog?.addEventListener("click", (event) => { if (event.target === authDialog) authDialog.close(); });

  signupForm?.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!client) { say(authMessage, "Не удалось подключиться к сервису аккаунтов. Проверьте подключение к интернету.", true); return; }
    const submit = signupForm.querySelector('[type="submit"]');
    submit.disabled = true;
    say(authMessage, "Создаём аккаунт…");
    try {
      const fullName = document.getElementById("eventSignupName").value.trim();
      const email = document.getElementById("eventSignupEmail").value.trim();
      const password = document.getElementById("eventSignupPassword").value;
      const { data, error } = await client.auth.signUp({ email, password, options: { data: { full_name: fullName } } });
      if (error) throw error;
      if (data.session && data.user) {
        updateAccount(data.user);
        const saved = await registerForEvent(data.user, true);
        if (saved) { authDialog.close(); signupForm.reset(); }
      } else {
        setAuthTab("login");
        document.querySelector('#eventLoginForm input[type="email"]').value = email;
        say(authMessage, "Аккаунт создан. Подтвердите email из письма, затем войдите и завершите запись на событие.");
      }
    } catch (error) { say(authMessage, showSetupError(error), true); }
    finally { submit.disabled = false; }
  });
  loginForm?.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!client) { say(authMessage, "Не удалось подключиться к сервису аккаунтов. Проверьте подключение к интернету.", true); return; }
    const submit = loginForm.querySelector('[type="submit"]');
    submit.disabled = true;
    say(authMessage, "Выполняется вход…");
    try {
      const formData = new FormData(loginForm);
      const { data, error } = await client.auth.signInWithPassword({ email: String(formData.get("email")).trim(), password: String(formData.get("password")) });
      if (error) throw error;
      updateAccount(data.user);
      const saved = await registerForEvent(data.user, true);
      if (saved) { authDialog.close(); loginForm.reset(); }
    } catch (error) { say(authMessage, showSetupError(error), true); }
    finally { submit.disabled = false; }
  });

  if (client) refreshEventRegistration().catch((error) => { participantCount.textContent = "—"; console.error("Не удалось загрузить число участников:", error); });
  else participantCount.textContent = "—";
})();
