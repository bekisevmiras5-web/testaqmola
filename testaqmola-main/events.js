(() => {
  const supabaseClient = window.aqmolaSupabase;
  const staticEvents = [
    {
      id: "meetup",
      title: "Aqmola Tech Meetup",
      summary: "Вечер коротких выступлений, общения и новых знакомств для IT-сообщества.",
      category: "IT и технологии",
      region: "Акмолинская область",
      area: "Кокшетау",
      format: "offline",
      startsAt: "2027-01-16T18:00:00+05:00",
      endsAt: "2027-01-16T21:00:00+05:00",
      venue: "Площадка Aqmola Hub, точный адрес уточняется",
      capacity: 80,
      prizeFund: "Не предусмотрен",
      organizerName: "Aqmola Hub",
      contactEmail: "hello@aqmola-hub.kz",
      coverUrl: "./2.jpg",
      aiMonth: false,
      venueType: "aqmola_hub"
    },
    {
      id: "workshop",
      title: "Startup Workshop",
      summary: "Практический воркшоп о проверке идеи, создании прототипа и презентации проекта.",
      category: "Стартапы и предпринимательство",
      region: "Акмолинская область",
      area: "Кокшетау",
      format: "offline",
      startsAt: "2027-01-23T11:00:00+05:00",
      endsAt: "2027-01-23T15:00:00+05:00",
      venue: "Площадка Aqmola Hub, точный адрес уточняется",
      capacity: 30,
      prizeFund: "Не предусмотрен",
      organizerName: "Aqmola Hub",
      contactEmail: "hello@aqmola-hub.kz",
      coverUrl: "./teamwork2.jpg",
      aiMonth: false,
      venueType: "aqmola_hub"
    },
    {
      id: "innovation",
      title: "Innovation Day",
      summary: "Встреча о технологиях, региональных проектах и возможностях для команд.",
      category: "Инновации и развитие региона",
      region: "Акмолинская область",
      area: "Кокшетау",
      format: "offline",
      startsAt: "2027-01-30T10:00:00+05:00",
      endsAt: "2027-01-30T17:00:00+05:00",
      venue: "Площадка Aqmola Hub, точный адрес уточняется",
      capacity: 150,
      prizeFund: "До 500 000 ₸ (демо)",
      organizerName: "Aqmola Hub",
      contactEmail: "hello@aqmola-hub.kz",
      coverUrl: "./1.jpg",
      aiMonth: false,
      venueType: "aqmola_hub"
    }
  ];
  const eventsById = new Map(staticEvents.map(event => [event.id, event]));
  const registrationsByEvent = new Map();
  let currentUser = null;
  let hubEventsReady = false;
  let registrationsReady = false;
  let pendingAction = null;
  let activeStatus = "upcoming";
  let activeFormat = "all";

  const eventGrid = document.getElementById("eventGrid");
  const filterForm = document.querySelector("[data-event-filter-form]");
  const pageStatus = document.querySelector("[data-event-page-status]");
  const authDialog = document.getElementById("authDialog");
  const createEventDialog = document.getElementById("createEventDialog");

  function setPageStatus(message) {
    pageStatus.textContent = message;
    pageStatus.hidden = !message;
  }

  function setFormMessage(element, message, isError = false) {
    element.textContent = message;
    element.classList.toggle("error", isError);
  }

  function eventDialogId(eventId) {
    return `event-${eventId}`;
  }

  function formatDate(dateValue, options = { dateStyle: "medium" }) {
    const date = new Date(dateValue);
    return Number.isNaN(date.valueOf()) ? "Дата уточняется" : date.toLocaleDateString("ru-RU", options);
  }

  function formatDateTime(dateValue) {
    const date = new Date(dateValue);
    return Number.isNaN(date.valueOf())
      ? "Дата уточняется"
      : date.toLocaleString("ru-RU", { dateStyle: "medium", timeStyle: "short" });
  }

  function localDateValue(dateValue) {
    const date = new Date(dateValue);
    if (Number.isNaN(date.valueOf())) return "";
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  function formatLabel(format) {
    return ({ online: "Онлайн", offline: "Офлайн", hybrid: "Гибрид" })[format] || "Формат уточняется";
  }

  function eventIsCompleted(event) {
    const end = event.endsAt || event.startsAt;
    return Boolean(end) && new Date(end).getTime() < Date.now();
  }

  function safeHttpUrl(value) {
    if (!value) return "";
    try {
      const url = new URL(value);
      return url.protocol === "https:" || url.protocol === "http:" ? url.href : "";
    } catch {
      return "";
    }
  }

  function createElement(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
  }

  function addInfoRow(list, label, value) {
    const row = document.createElement("div");
    const term = createElement("dt", "", label);
    const description = createElement("dd", "", value || "Не указано");
    row.append(term, description);
    list.append(row);
  }

  function createAttendeePanel(event) {
    const panel = createElement("section", "event-attendees");
    panel.dataset.eventAttendees = event.id;
    const heading = createElement("h4", "event-attendees-heading", "Участники");
    const total = createElement("span", "event-attendees-total");
    const count = createElement("strong", "", "—");
    count.dataset.eventCount = event.id;
    total.append(count, createElement("span", "", event.capacity ? `/ ${event.capacity}` : ""));
    heading.append(total);
    const note = createElement("p", "event-attendees-note", "Имя и фото профиля появятся в публичном списке. Организатор и ассистенты отмечены отдельно.");
    const registerButton = createElement("button", "button", "Зарегистрироваться");
    registerButton.type = "button";
    registerButton.dataset.registerEvent = event.id;
    const list = createElement("ul", "event-attendee-list");
    list.dataset.attendeeList = event.id;
    list.setAttribute("aria-live", "polite");
    list.append(createElement("li", "event-attendees-status", "Загружаем список участников…"));
    const status = createElement("p", "event-attendees-status");
    status.dataset.attendeeStatus = event.id;
    status.setAttribute("role", "status");
    panel.append(heading, note, registerButton, list, status);
    return panel;
  }

  function wireEventDialog(dialog) {
    dialog.querySelectorAll("[data-dialog-close]").forEach(button => {
      button.addEventListener("click", () => dialog.close());
    });
    dialog.addEventListener("cancel", () => dialog.close());
    dialog.addEventListener("click", event => {
      if (event.target === dialog) dialog.close();
    });
  }

  function renderCustomDialog(event) {
    const dialog = createElement("dialog", "event-dialog");
    dialog.id = eventDialogId(event.id);
    dialog.dataset.generatedEvent = "true";
    dialog.setAttribute("aria-labelledby", `${dialog.id}-title`);

    const content = createElement("div", "event-dialog-content");
    const closeButton = createElement("button", "dialog-close", "×");
    closeButton.type = "button";
    closeButton.dataset.dialogClose = "";
    closeButton.setAttribute("aria-label", "Закрыть окно");

    const layout = createElement("div", "event-dialog-layout");
    const main = createElement("div", "event-dialog-main");
    main.append(
      createElement("div", "eyebrow", `${formatDate(event.startsAt)} · Aqmola Hub`),
      createElement("h2", "", event.title),
      createElement("p", "event-dialog-intro", event.summary)
    );
    main.querySelector("h2").id = `${dialog.id}-title`;
    const descriptionSection = createElement("section", "event-description-section");
    descriptionSection.append(
      createElement("h3", "", "О мероприятии"),
      createElement("p", "", event.description || event.summary)
    );
    main.append(descriptionSection);

    const infoPanel = createElement("aside", "event-info-panel");
    infoPanel.append(createElement("h3", "", "Информация"));
    const infoList = createElement("dl", "event-info-list");
    addInfoRow(infoList, "Направление", event.category);
    addInfoRow(infoList, "Формат", formatLabel(event.format));
    addInfoRow(infoList, "Регион", event.region);
    addInfoRow(infoList, "Город / площадка", event.area);
    addInfoRow(infoList, "Место", event.venue);
    addInfoRow(infoList, "Начало", formatDateTime(event.startsAt));
    addInfoRow(infoList, "Окончание", event.endsAt ? formatDateTime(event.endsAt) : "Не указано");
    addInfoRow(infoList, "Участники", event.capacity ? `До ${event.capacity} человек` : "Без ограничения");
    addInfoRow(infoList, "Призовой фонд", event.prizeFund || "Не предусмотрен");
    addInfoRow(infoList, "Организатор", event.organizerName);
    if (event.contactEmail) {
      const row = document.createElement("div");
      row.append(createElement("dt", "", "Контакт"));
      const value = createElement("dd");
      const link = createElement("a", "", event.contactEmail);
      link.href = `mailto:${event.contactEmail}`;
      value.append(link);
      row.append(value);
      infoList.append(row);
    }
    infoPanel.append(infoList, createAttendeePanel(event));
    layout.append(main, infoPanel);
    content.append(closeButton, layout);
    dialog.append(content);
    document.body.append(dialog);
    wireEventDialog(dialog);
  }

  function renderCustomCard(event) {
    const card = createElement("article", "card event-card");
    card.dataset.eventId = event.id;
    card.dataset.dialogTarget = eventDialogId(event.id);
    card.dataset.generatedEvent = "true";
    card.setAttribute("role", "button");
    card.setAttribute("tabindex", "0");
    card.setAttribute("aria-haspopup", "dialog");
    card.setAttribute("aria-controls", card.dataset.dialogTarget);

    const cover = createElement("div", "event-card-cover");
    const coverUrl = safeHttpUrl(event.coverUrl);
    if (coverUrl) {
      const image = createElement("img");
      image.src = coverUrl;
      image.alt = "";
      image.loading = "lazy";
      cover.append(image);
    }
    const content = createElement("div", "event-card-content");
    content.append(
      createElement("span", "number", `${formatDate(event.startsAt)} · ${event.category}`),
      createElement("h3", "", event.title),
      createElement("p", "", event.summary)
    );
    const footer = createElement("div", "event-card-footer");
    const count = createElement("span", "event-count");
    count.append(createElement("span", "", "●"));
    const total = createElement("strong", "", "—");
    total.dataset.eventCount = event.id;
    count.append(total, document.createTextNode(" участников"));
    footer.append(count, createElement("span", "event-open-hint", "Подробнее →"));
    content.append(footer);
    card.append(cover, content);
    eventGrid.append(card);
    renderCustomDialog(event);
  }

  function renderCatalog() {
    document.querySelectorAll('[data-generated-event="true"]').forEach(element => element.remove());
    eventsById.forEach((event, eventId) => {
      const card = eventGrid.querySelector(`[data-event-id="${eventId}"]`);
      if (card) {
        card.dataset.category = event.category || "";
        card.dataset.region = event.region || "";
        card.dataset.area = event.area || "";
        card.dataset.format = event.format || "";
        card.dataset.startsAt = event.startsAt || "";
        card.dataset.venueType = event.venueType || "";
        card.dataset.aiMonth = String(Boolean(event.aiMonth));
        const dateLabel = card.querySelector(".number");
        if (dateLabel) dateLabel.textContent = `${formatDate(event.startsAt).toLocaleUpperCase("ru-RU")} · ${event.category}`;
      } else {
        renderCustomCard(event);
      }
    });
    populateFilterOptions();
    applyFilters();
  }

  function eventFromRow(row) {
    const existing = eventsById.get(row.id) || {};
    return {
      ...existing,
      id: row.id,
      title: row.title,
      summary: row.summary,
      description: row.description,
      category: row.category,
      region: row.region,
      area: row.area,
      format: row.format,
      startsAt: row.starts_at,
      endsAt: row.ends_at,
      venue: row.venue,
      capacity: row.capacity,
      prizeFund: row.prize_fund,
      organizerName: row.organizer_name,
      contactEmail: row.contact_email,
      coverUrl: row.cover_url,
      aiMonth: row.ai_month,
      venueType: row.venue_type,
      ownerId: row.owner_id
    };
  }

  async function loadCatalog() {
    if (!supabaseClient) {
      hubEventsReady = false;
      setPageStatus("Не удалось подключиться к Supabase. Демо-мероприятия доступны, создание и сохранение событий требует подключения.");
      renderCatalog();
      return;
    }

    const { data, error } = await supabaseClient
      .from("hub_events")
      .select("*")
      .order("starts_at", { ascending: true });

    if (error) {
      hubEventsReady = false;
      setPageStatus(/hub_events|schema cache|PGRST205/i.test(`${error.code || ""} ${error.message || ""}`)
        ? "Таблица мероприятий ещё не настроена. Выполните обновлённый supabase_schema.sql в Supabase, чтобы включить создание событий."
        : `Не удалось загрузить созданные мероприятия: ${error.message || "проверьте подключение к Supabase."}`);
      renderCatalog();
      return;
    }

    hubEventsReady = true;
    eventsById.clear();
    staticEvents.forEach(event => eventsById.set(event.id, event));
    (data || []).forEach(row => eventsById.set(row.id, eventFromRow(row)));
    renderCatalog();
  }

  function renderAttendee(eventId) {
    const attendees = registrationsByEvent.get(eventId) || [];
    const event = eventsById.get(eventId);
    const ordered = [...attendees].sort((left, right) => {
      const roleOrder = { organizer: 0, assistant: 1, participant: 2 };
      return (roleOrder[left.role] ?? 2) - (roleOrder[right.role] ?? 2)
        || new Date(left.created_at) - new Date(right.created_at);
    });
    document.querySelectorAll("[data-event-count]").forEach(counter => {
      if (counter.dataset.eventCount === eventId) counter.textContent = String(ordered.length);
    });
    const list = document.querySelector(`[data-attendee-list="${eventId}"]`);
    const button = document.querySelector(`[data-register-event="${eventId}"]`);
    if (!list || !button) return;

    list.replaceChildren();
    if (!ordered.length) {
      list.append(createElement("li", "event-attendees-status", "Пока никто не записался. Будьте первым!"));
    } else {
      ordered.forEach(person => list.append(renderPerson(person)));
    }

    const alreadyRegistered = ordered.some(person => currentUser && person.user_id === currentUser.id);
    const isFull = event && event.capacity && ordered.length >= event.capacity && !alreadyRegistered;
    button.disabled = Boolean(alreadyRegistered || isFull);
    button.textContent = alreadyRegistered ? "Вы уже в списке" : isFull ? "Мест нет" : "Зарегистрироваться";
  }

  function renderPerson(person) {
    const roleLabels = { organizer: "Организатор", assistant: "Ассистент", participant: "Участник" };
    const role = roleLabels[person.role] ? person.role : "participant";
    const name = person.display_name || "Участник Aqmola Hub";
    const item = createElement("li", `event-person event-person--${role}`);
    const avatar = createElement("span", "event-person-avatar");
    const initials = name.trim().split(/\s+/).slice(0, 2).map(part => part[0] || "").join("").toLocaleUpperCase("ru");
    avatar.textContent = initials || "A";
    const avatarUrl = safeHttpUrl(person.avatar_url);
    if (avatarUrl) {
      const image = createElement("img");
      image.src = avatarUrl;
      image.alt = "";
      image.addEventListener("error", () => {
        image.remove();
        avatar.textContent = initials || "A";
      }, { once: true });
      avatar.textContent = "";
      avatar.append(image);
    }

    const copy = createElement("span", "event-person-copy");
    copy.append(
      createElement("strong", "", name),
      createElement("span", "", `${roleLabels[role]}${currentUser && person.user_id === currentUser.id ? " · Вы" : ""}`)
    );
    const badge = createElement("span", "event-person-badge", roleLabels[role]);
    item.append(avatar, copy, badge);
    return item;
  }

  async function loadRegistrations() {
    if (!supabaseClient) {
      registrationsReady = false;
      return false;
    }
    const ids = [...eventsById.keys()];
    if (!ids.length) return true;
    const { data, error } = await supabaseClient
      .from("event_registrations")
      .select("event_id,user_id,display_name,avatar_url,role,created_at")
      .in("event_id", ids)
      .order("created_at", { ascending: true });

    if (error) {
      registrationsReady = false;
      const message = /event_registrations|schema cache|PGRST205/i.test(`${error.code || ""} ${error.message || ""}`)
        ? "Список записавшихся требует таблицу event_registrations. Выполните обновлённый supabase_schema.sql в Supabase."
        : `Не удалось загрузить список участников: ${error.message || "проверьте подключение."}`;
      setPageStatus(pageStatus.textContent ? `${pageStatus.textContent} ${message}` : message);
      eventsById.forEach((event, eventId) => setAttendeeStatus(eventId, message));
      return false;
    }

    registrationsReady = true;
    registrationsByEvent.clear();
    eventsById.forEach((_event, eventId) => registrationsByEvent.set(eventId, []));
    (data || []).forEach(person => {
      if (!registrationsByEvent.has(person.event_id)) registrationsByEvent.set(person.event_id, []);
      registrationsByEvent.get(person.event_id).push(person);
    });
    eventsById.forEach((_event, eventId) => renderAttendee(eventId));
    renderMyEvents();
    return true;
  }

  function setAttendeeStatus(eventId, message, error = false) {
    const status = document.querySelector(`[data-attendee-status="${eventId}"]`);
    if (!status) return;
    status.textContent = message;
    status.classList.toggle("error", error);
  }

  function populateFilterOptions() {
    const regionSelect = filterForm.elements.region;
    const areaSelect = filterForm.elements.area;
    const currentRegion = regionSelect.value;
    const currentArea = areaSelect.value;
    const regions = [...new Set([...eventsById.values()].map(event => event.region).filter(Boolean))].sort((a, b) => a.localeCompare(b, "ru"));
    const areas = [...new Set([...eventsById.values()].map(event => event.area).filter(Boolean))].sort((a, b) => a.localeCompare(b, "ru"));
    setSelectOptions(regionSelect, "Все регионы", regions, currentRegion);
    setSelectOptions(areaSelect, "Все города и площадки", areas, currentArea);
  }

  function setSelectOptions(select, placeholder, values, selected) {
    select.replaceChildren(new Option(placeholder, ""));
    values.forEach(value => select.add(new Option(value, value)));
    if (values.includes(selected)) select.value = selected;
  }

  function applyFilters() {
    const formData = new FormData(filterForm);
    const search = String(formData.get("search") || "").trim().toLocaleLowerCase("ru");
    const region = String(formData.get("region") || "");
    const area = String(formData.get("area") || "");
    const dateFrom = String(formData.get("dateFrom") || "");
    const dateTo = String(formData.get("dateTo") || "");
    const aiMonthOnly = formData.has("aiMonth");
    const venueTypes = formData.getAll("venueType");
    let visibleCount = 0;

    eventsById.forEach(event => {
      const card = eventGrid.querySelector(`[data-event-id="${event.id}"]`);
      if (!card) return;
      const text = `${event.title} ${event.summary} ${event.description || ""} ${event.category}`.toLocaleLowerCase("ru");
      const startsDate = event.startsAt ? localDateValue(event.startsAt) : "";
      const statusMatches = activeStatus === "all"
        || (activeStatus === "completed" ? eventIsCompleted(event) : !eventIsCompleted(event));
      const matches = (!search || text.includes(search))
        && (!region || event.region === region)
        && (!area || event.area === area)
        && (activeFormat === "all" || event.format === activeFormat)
        && statusMatches
        && (!dateFrom || startsDate >= dateFrom)
        && (!dateTo || startsDate <= dateTo)
        && (!aiMonthOnly || Boolean(event.aiMonth))
        && (!venueTypes.length || venueTypes.includes(event.venueType));
      card.hidden = !matches;
      if (matches) visibleCount++;
    });

    document.querySelector("[data-event-results-count]").textContent = `${visibleCount} ${pluralEvents(visibleCount)}`;
    document.querySelector("[data-no-events]").hidden = visibleCount > 0;
  }

  function pluralEvents(count) {
    const tail = Math.abs(count) % 100;
    const last = tail % 10;
    if (tail > 10 && tail < 20) return "мероприятий";
    if (last === 1) return "мероприятие";
    if (last >= 2 && last <= 4) return "мероприятия";
    return "мероприятий";
  }

  function setActiveFilterButtons(container, attribute, value) {
    container.querySelectorAll("button").forEach(button => {
      const active = button.dataset[attribute] === value;
      button.classList.toggle("active", active);
      button.setAttribute("aria-pressed", String(active));
    });
  }

  function showEventDialog(eventId) {
    const card = eventGrid.querySelector(`[data-event-id="${eventId}"]`);
    const dialog = card && document.getElementById(card.dataset.dialogTarget);
    if (dialog && !dialog.open) dialog.showModal();
  }

  function renderMyEvent(event, label) {
    const item = createElement("div", "my-event-item");
    const copy = createElement("span", "my-event-copy");
    copy.append(
      createElement("strong", "", event.title),
      createElement("span", "", `${label} · ${formatDateTime(event.startsAt)}`)
    );
    const button = createElement("button", "", "Подробнее");
    button.type = "button";
    button.addEventListener("click", () => showEventDialog(event.id));
    item.append(copy, button);
    return item;
  }

  function renderMyEvents() {
    const createdList = document.querySelector("[data-my-created]");
    const registeredList = document.querySelector("[data-my-registered]");
    if (!createdList || !registeredList) return;
    createdList.replaceChildren();
    registeredList.replaceChildren();
    if (!currentUser) {
      createdList.append(createElement("p", "my-event-empty", "Войдите, чтобы увидеть свои мероприятия."));
      registeredList.append(createElement("p", "my-event-empty", "Зарегистрируйтесь или войдите в аккаунт."));
      return;
    }

    const createdIds = new Set();
    const registeredIds = new Map();
    eventsById.forEach(event => {
      const registrations = registrationsByEvent.get(event.id) || [];
      const ownRole = registrations.find(person => person.user_id === currentUser.id)?.role;
      if (event.ownerId === currentUser.id || ownRole === "organizer") createdIds.add(event.id);
      if (ownRole === "participant" || ownRole === "assistant") registeredIds.set(event.id, ownRole);
    });

    createdIds.forEach(id => createdList.append(renderMyEvent(eventsById.get(id), "Организатор")));
    registeredIds.forEach((role, id) => registeredList.append(renderMyEvent(eventsById.get(id), role === "assistant" ? "Ассистент" : "Участник")));
    if (!createdIds.size) createdList.append(createElement("p", "my-event-empty", "Вы ещё не создавали мероприятий."));
    if (!registeredIds.size) registeredList.append(createElement("p", "my-event-empty", "Вы ещё не записывались на мероприятия."));
  }

  function showAuthDialog(view = "register") {
    document.querySelector("[data-auth-register-view]").hidden = view !== "register";
    document.querySelector("[data-auth-login-view]").hidden = view !== "login";
    authDialog.setAttribute("aria-labelledby", view === "login" ? "authLoginTitle" : "authDialogTitle");
    setFormMessage(document.querySelector("[data-auth-register-message]"), "");
    setFormMessage(document.querySelector("[data-auth-login-message]"), "");
    if (!authDialog.open) authDialog.showModal();
  }

  function closeAuthDialog(clearPending = true) {
    if (clearPending) pendingAction = null;
    if (authDialog.open) authDialog.close();
  }

  async function continueAfterAuthentication(user) {
    const action = pendingAction;
    pendingAction = null;
    currentUser = user;
    await refreshPageData();
    closeAuthDialog(false);
    if (!action) return;
    if (action.type === "register") {
      const button = document.querySelector(`[data-register-event="${action.eventId}"]`);
      if (button) await registerForEvent(action.eventId, button);
    } else if (action.type === "create") {
      openCreateEventDialog();
    } else if (action.type === "my-events") {
      showMyEvents();
    }
  }

  async function refreshPageData() {
    if (!supabaseClient) return;
    setPageStatus("");
    const { data: sessionData, error: sessionError } = await supabaseClient.auth.getSession();
    if (sessionError) {
      setPageStatus(`Не удалось проверить аккаунт: ${sessionError.message}`);
      return;
    }
    currentUser = sessionData.session?.user || null;
    await loadCatalog();
    await loadRegistrations();
    renderMyEvents();
  }

  async function syncCurrentUser() {
    if (!supabaseClient) return null;
    const { data, error } = await supabaseClient.auth.getSession();
    if (error) throw error;
    currentUser = data.session?.user || null;
    return currentUser;
  }

  async function registerForEvent(eventId, button) {
    if (!supabaseClient) {
      setAttendeeStatus(eventId, "Сервис регистрации не подключён. Проверьте конфигурацию Supabase.", true);
      return;
    }

    const { data: sessionData, error: sessionError } = await supabaseClient.auth.getSession();
    if (sessionError) {
      setAttendeeStatus(eventId, `Не удалось проверить аккаунт: ${sessionError.message}`, true);
      return;
    }
    currentUser = sessionData.session?.user || null;
    if (!currentUser) {
      pendingAction = { type: "register", eventId };
      showAuthDialog("register");
      return;
    }
    if (!registrationsReady) {
      setAttendeeStatus(eventId, "Регистрация пока недоступна. Настройте таблицу event_registrations в Supabase.", true);
      return;
    }

    button.disabled = true;
    button.textContent = "Записываем…";
    setAttendeeStatus(eventId, "");
    try {
      const event = eventsById.get(eventId);
      const registrations = registrationsByEvent.get(eventId) || [];
      if (event && event.capacity && registrations.length >= event.capacity) {
        throw new Error("Свободных мест больше нет.");
      }
      const { error } = await supabaseClient
        .from("event_registrations")
        .insert({ event_id: eventId, user_id: currentUser.id });
      if (error && error.code !== "23505") throw error;

      const refreshed = await loadRegistrations();
      if (!refreshed) {
        button.disabled = false;
        button.textContent = "Зарегистрироваться";
        setAttendeeStatus(eventId, "Регистрация отправлена, но список не удалось обновить. Обновите страницу, чтобы проверить запись.", true);
        return;
      }
      setAttendeeStatus(eventId, error
        ? "Ваш аккаунт уже есть в списке участников."
        : "Готово — ваш аккаунт добавлен в список участников.");
    } catch (error) {
      console.error("Не удалось зарегистрировать участника:", error);
      setAttendeeStatus(eventId, `Не удалось зарегистрироваться: ${error.message || "проверьте подключение и повторите попытку."}`, true);
      button.disabled = false;
      button.textContent = "Зарегистрироваться";
    }
  }

  function showMyEvents() {
    document.querySelector("[data-my-events-panel]").hidden = false;
    document.querySelector("[data-my-events-panel]").scrollIntoView({ behavior: "smooth", block: "start" });
    renderMyEvents();
  }

  async function openCreateEventDialog() {
    try {
      await syncCurrentUser();
    } catch (error) {
      setPageStatus(`Не удалось проверить аккаунт: ${error.message || "проверьте подключение."}`);
      return;
    }
    if (!currentUser) {
      pendingAction = { type: "create" };
      showAuthDialog("register");
      return;
    }
    if (!hubEventsReady) {
      setPageStatus("Создание мероприятий станет доступно после настройки таблицы hub_events. Выполните supabase_schema.sql в Supabase.");
      return;
    }
    const form = document.querySelector("[data-create-event-form]");
    const email = form.elements.contactEmail;
    if (currentUser.email && !email.value) email.value = currentUser.email;
    const fullName = currentUser.user_metadata?.full_name || "";
    if (!form.elements.organizerName) {
      const organizerName = document.createElement("input");
      organizerName.type = "hidden";
      organizerName.name = "organizerName";
      organizerName.value = fullName;
      form.append(organizerName);
    } else {
      form.elements.organizerName.value = fullName;
    }
    if (!createEventDialog.open) createEventDialog.showModal();
  }

  async function submitNewEvent(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const submit = form.querySelector('button[type="submit"]');
    const message = document.querySelector("[data-create-event-message]");
    setFormMessage(message, "");
    if (!currentUser || !hubEventsReady) {
      setFormMessage(message, "Войдите в аккаунт и проверьте настройку базы мероприятий.", true);
      return;
    }

    const values = new FormData(form);
    const startValue = String(values.get("startsAt") || "");
    const endValue = String(values.get("endsAt") || "");
    const startsAt = new Date(startValue);
    const endsAt = endValue ? new Date(endValue) : null;
    if (Number.isNaN(startsAt.valueOf()) || (endsAt && (Number.isNaN(endsAt.valueOf()) || endsAt <= startsAt))) {
      setFormMessage(message, "Проверьте дату начала и окончания мероприятия.", true);
      return;
    }
    const coverUrl = String(values.get("coverUrl") || "").trim();
    if (coverUrl && !safeHttpUrl(coverUrl)) {
      setFormMessage(message, "Для обложки укажите корректную ссылку, начинающуюся с http:// или https://.", true);
      return;
    }

    submit.disabled = true;
    submit.textContent = "Публикуем…";
    let saved = false;
    try {
      const { error } = await supabaseClient
        .from("hub_events")
        .insert({
          title: String(values.get("title")).trim(),
          summary: String(values.get("summary")).trim(),
          description: String(values.get("description")).trim(),
          category: String(values.get("category")).trim(),
          region: String(values.get("region")).trim(),
          area: String(values.get("area")).trim(),
          format: String(values.get("format")),
          starts_at: startsAt.toISOString(),
          ends_at: endsAt ? endsAt.toISOString() : null,
          venue: String(values.get("venue")).trim(),
          capacity: Number(values.get("capacity")),
          prize_fund: String(values.get("prizeFund") || "").trim(),
          organizer_name: String(values.get("organizerName") || currentUser.user_metadata?.full_name || "Организатор Aqmola Hub").trim(),
          contact_email: String(values.get("contactEmail") || currentUser.email || "").trim(),
          cover_url: coverUrl || null,
          ai_month: values.has("aiMonth"),
          venue_type: String(values.get("venueType"))
        });
      if (error) throw error;

        saved = true;
      form.reset();
      createEventDialog.close();
        try {
          await refreshPageData();
        } catch (refreshError) {
          console.error("Мероприятие сохранено, но каталог не обновился:", refreshError);
          setPageStatus(`Мероприятие опубликовано, но список не обновился. Обновите страницу. ${refreshError.message || ""}`);
        }
        if (hubEventsReady && registrationsReady) {
          setPageStatus("Мероприятие опубликовано и добавлено в список.");
        } else if (hubEventsReady) {
          setPageStatus(`Мероприятие опубликовано. ${pageStatus.textContent}`);
        } else {
          setPageStatus(`Мероприятие опубликовано, но список не обновился. ${pageStatus.textContent || "Обновите страницу."}`);
        }
      document.querySelector("[data-my-events-panel]").hidden = false;
      renderMyEvents();
    } catch (error) {
      console.error("Не удалось создать мероприятие:", error);
        if (saved) {
          setPageStatus(`Мероприятие опубликовано, но список не обновился. Обновите страницу. ${error.message || ""}`);
        } else {
          setFormMessage(message, `Не удалось создать мероприятие: ${error.message || "проверьте подключение и повторите попытку."}`, true);
        }
    } finally {
      submit.disabled = false;
      submit.textContent = "Опубликовать мероприятие";
    }
  }

  eventGrid.addEventListener("click", event => {
    const registerButton = event.target.closest("[data-register-event]");
    if (registerButton) return;
    const card = event.target.closest(".event-card");
    if (card) showEventDialog(card.dataset.eventId);
  });
  eventGrid.addEventListener("keydown", event => {
    const card = event.target.closest(".event-card");
    if (card && (event.key === "Enter" || event.key === " ")) {
      event.preventDefault();
      showEventDialog(card.dataset.eventId);
    }
  });

  document.addEventListener("click", event => {
    const registerButton = event.target.closest("[data-register-event]");
    if (registerButton) registerForEvent(registerButton.dataset.registerEvent, registerButton);
  });
  document.querySelectorAll(".event-dialog").forEach(wireEventDialog);
  document.querySelector("[data-create-event]").addEventListener("click", () => openCreateEventDialog());
  document.querySelector("[data-my-events]").addEventListener("click", async () => {
    try {
      await syncCurrentUser();
    } catch (error) {
      setPageStatus(`Не удалось проверить аккаунт: ${error.message || "проверьте подключение."}`);
      return;
    }
    if (!currentUser && supabaseClient) {
      pendingAction = { type: "my-events" };
      showAuthDialog("login");
      return;
    }
    if (!currentUser) {
      setPageStatus("Войдите в аккаунт, чтобы открыть личный список мероприятий.");
      return;
    }
    await loadRegistrations();
    showMyEvents();
  });
  document.querySelector("[data-show-all-events]").addEventListener("click", () => {
    document.querySelector("[data-my-events-panel]").hidden = true;
    document.querySelector("[data-event-filter-form]").scrollIntoView({ behavior: "smooth", block: "start" });
  });

  filterForm.addEventListener("submit", event => {
    event.preventDefault();
    applyFilters();
  });
  filterForm.addEventListener("reset", () => {
    window.setTimeout(() => {
      activeStatus = "upcoming";
      activeFormat = "all";
      setActiveFilterButtons(document.querySelector("[data-status-filters]"), "status", activeStatus);
      setActiveFilterButtons(document.querySelector("[data-format-filters]"), "format", activeFormat);
      applyFilters();
    });
  });
  document.querySelector("[data-status-filters]").addEventListener("click", event => {
    const button = event.target.closest("[data-status]");
    if (!button) return;
    activeStatus = button.dataset.status;
    setActiveFilterButtons(event.currentTarget, "status", activeStatus);
    applyFilters();
  });
  document.querySelector("[data-format-filters]").addEventListener("click", event => {
    const button = event.target.closest("[data-format]");
    if (!button) return;
    activeFormat = button.dataset.format;
    setActiveFilterButtons(event.currentTarget, "format", activeFormat);
    applyFilters();
  });
  document.querySelector("[data-reset-filters]").addEventListener("click", () => filterForm.reset());

  document.querySelectorAll("[data-auth-close]").forEach(button => button.addEventListener("click", () => closeAuthDialog()));
  authDialog.addEventListener("cancel", () => { pendingAction = null; });
  authDialog.addEventListener("click", event => {
    if (event.target === authDialog) closeAuthDialog();
  });
  document.addEventListener("keydown", event => {
    if (event.key !== "Escape") return;
    const openDialogs = [...document.querySelectorAll("dialog[open]")];
    const topDialog = openDialogs[openDialogs.length - 1];
    if (!topDialog) return;
    event.preventDefault();
    if (topDialog === authDialog) closeAuthDialog();
    else topDialog.close();
  });
  document.querySelector("[data-show-login]").addEventListener("click", () => showAuthDialog("login"));
  document.querySelector("[data-show-register]").addEventListener("click", () => showAuthDialog("register"));
  document.querySelector("[data-auth-register-form]").addEventListener("submit", async event => {
    event.preventDefault();
    const form = event.currentTarget;
    const submit = form.querySelector('button[type="submit"]');
    const message = document.querySelector("[data-auth-register-message]");
    if (!supabaseClient) {
      setFormMessage(message, "Сервис аккаунтов не подключён. Обновите страницу и проверьте Supabase.", true);
      return;
    }
    submit.disabled = true;
    setFormMessage(message, "Создаём аккаунт…");
    try {
      const values = new FormData(form);
      const fullName = String(values.get("fullName")).trim();
      const { data, error } = await supabaseClient.auth.signUp({
        email: String(values.get("email")).trim(),
        password: String(values.get("password")),
        options: { data: { full_name: fullName } }
      });
      if (error) throw error;
      if (!data.session || !data.user) {
        setFormMessage(message, "Аккаунт создан. Подтвердите email, затем войдите через эту форму.");
        return;
      }
      const { error: profileError } = await supabaseClient.from("profiles").upsert({
        id: data.user.id,
        full_name: fullName
      });
      if (profileError) throw profileError;
      form.reset();
      await continueAfterAuthentication(data.user);
    } catch (error) {
      console.error("Не удалось создать аккаунт:", error);
      setFormMessage(message, error.message || "Не удалось создать аккаунт. Проверьте данные и повторите попытку.", true);
    } finally {
      submit.disabled = false;
    }
  });
  document.querySelector("[data-auth-login-form]").addEventListener("submit", async event => {
    event.preventDefault();
    const form = event.currentTarget;
    const submit = form.querySelector('button[type="submit"]');
    const message = document.querySelector("[data-auth-login-message]");
    if (!supabaseClient) {
      setFormMessage(message, "Сервис аккаунтов не подключён. Обновите страницу и проверьте Supabase.", true);
      return;
    }
    submit.disabled = true;
    setFormMessage(message, "Входим в аккаунт…");
    try {
      const values = new FormData(form);
      const { data, error } = await supabaseClient.auth.signInWithPassword({
        email: String(values.get("email")).trim(),
        password: String(values.get("password"))
      });
      if (error) throw error;
      form.reset();
      await continueAfterAuthentication(data.user);
    } catch (error) {
      console.error("Не удалось войти:", error);
      setFormMessage(message, error.message || "Не удалось войти. Проверьте email и пароль.", true);
    } finally {
      submit.disabled = false;
    }
  });
  createEventDialog.querySelector("[data-create-close]").addEventListener("click", () => createEventDialog.close());
  createEventDialog.addEventListener("click", event => {
    if (event.target === createEventDialog) createEventDialog.close();
  });
  document.querySelector("[data-create-event-form]").addEventListener("submit", submitNewEvent);

  renderCatalog();
  renderMyEvents();
  if (!supabaseClient) {
    setPageStatus("Не удалось подключиться к Supabase. Демо-мероприятия доступны, создание и регистрация требуют подключения.");
  } else {
    refreshPageData().catch(error => {
      console.error("Не удалось загрузить мероприятия:", error);
      setPageStatus(`Не удалось загрузить данные: ${error.message || "проверьте подключение к Supabase."}`);
    });
  }
})();
