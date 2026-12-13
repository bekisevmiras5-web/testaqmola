(() => {
  if (new URLSearchParams(window.location.search).has("fromMarket")) {
    try {
      const questsKey = "aqmola-market-quests";
      const pointsKey = "aqmola-market-points";
      const historyKey = "aqmola-market-history";
      const quests = JSON.parse(localStorage.getItem(questsKey) || "{}") || {};
      if (!quests.news) {
        quests.news = true;
        const points = (Number(localStorage.getItem(pointsKey)) || 180) + 30;
        const history = JSON.parse(localStorage.getItem(historyKey) || "[]") || [];
        history.unshift({ title:"Прочтение новости", amount:30, date:new Date().toLocaleDateString("ru-RU") });
        localStorage.setItem(questsKey, JSON.stringify(quests));
        localStorage.setItem(pointsKey, String(points));
        localStorage.setItem(historyKey, JSON.stringify(history.slice(0,30)));
      }
    } catch {}
  }
  const articles = [
    {
      id:"kazakhstan-ai-ecosystem",
      region:"kazakhstan",
      tags:["kazakhstan","ai"],
      category:"Казахстан · ИИ",
      date:"13 декабря 2026",
      readTime:"5 мин",
      title:"ИИ в Казахстане выходит за пределы экспериментов",
      deck:"Госуслуги, образование и промышленность начинают использовать искусственный интеллект для ускорения привычных процессов.",
      art:"kz",
      photo:"https://images.unsplash.com/photo-1677442136019-21780ecad995?auto=format&fit=crop&w=1400&q=88",
      symbol:"KZ",
      featured:true,
      body:[
        "Цифровая повестка Казахстана всё заметнее смещается от самих цифровых сервисов к качеству решений: как сократить время обработки заявки, как предсказать сбой оборудования и как сделать обучение персональным.",
        "Ключевая задача — не внедрить алгоритм ради тренда, а обеспечить данные, компетенции и ответственные процессы. Для этого важны стандарты по защита данных, объяснимость решений и человеческий контроль.",
        "Региональные проекты могут получить от ИИ наибольшую практическую пользу: автоматизация первичных обращений, анализ урожая, мониторинг объектов и помощь медицинским и образовательным учреждениям."
      ]
    },
    {
      id:"ai-agents",
      region:"world",
      tags:["world","ai"],
      category:"Мир · AI",
      date:"11 декабря 2026",
      readTime:"4 мин",
      title:"ИИ-помощники становятся цифровыми коллегами",
      deck:"Новые модели всё чаще планируют шаги и работают с инструментами, но человека всё ещё важнее оставлять рядом.",
      art:"ai",
      photo:"./teamwork.jpg",
      symbol:"AI",
      body:[
        "Индустриальный интерес смещается от чат-ботов к агентным системам: они могут разбивать задачу на этапы, работать с документами и запускать проверенные инструменты.",
        "Польза особенно заметна в рутинных цепочках — подготовке отчётов, первичной поддержке или анализе больших массивов данных.",
        "Для надёжности агентам необходимы ограничения доступа, журнал действий и обязательная проверка критичных операций. Чем больше самостоятельности получает система, тем важнее становится аудит."
      ]
    },
    {
      id:"astana-hub",
      region:"kazakhstan",
      tags:["kazakhstan","startup"],
      category:"Казахстан · Стартапы",
      date:"9 декабря 2026",
      readTime:"6 мин",
      title:"Локальные стартапы выходят на международный рынок",
      deck:"Экосистемы поддержки помогают казахстанским командам тестировать продукты в соседних странах и подключаться к инвесторам.",
      art:"startup",
      photo:"https://images.unsplash.com/photo-1556761175-b413da4baf72?auto=format&fit=crop&w=1400&q=88",
      symbol:"↗",
      body:[
        "Казахстанские технологические стартапы всё активнее говорят на языке рынка: единицах экономической эффективности, стоимости привлечения пользователя и международной масштабируемости.",
        "Стать сильнее помогает сочетание локального пилота и ранней проверки за пределами страны. Такой подход позволяет команде увидеть слабые места продукта раньше и не строить масштабирование на гипотезах.",
        "Сильным остаётся направление решений для реальных задач: финансовой доступности, логистики, сельского хозяйства и госуслуг."
      ]
    },
    {
      id:"small-models",
      region:"world",
      tags:["world","ai"],
      category:"Мир · Технологии",
      date:"6 декабря 2026",
      readTime:"5 мин",
      title:"Компактные ИИ-модели приближаются к пользователю",
      deck:"Меньшие модели работают на ноутбуках и телефонах: быстрее отвечают, дешевле обслуживаются и лучше защищают данные.",
      art:"world",
      photo:"https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1400&q=88",
      symbol:"01",
      body:[
        "Разработчики всё чаще оптимизируют ИИ не только по мощности, но и по стоимости запуска. Компактные модели позволяют выполнять многие задачи прямо на пользовательском устройстве.",
        "Это особенно важно для корпоративных и региональных систем, где данные нельзя отправлять во внешние облака.",
        "На практике гибридная схема выглядит перспективнее всего: лёгкая модель отвечает за быстрые действия, а сложные запросы передаются более мощному сервису."
      ]
    },
    {
      id:"cyber-resilience",
      region:"world",
      tags:["world","cyber"],
      category:"Мир · Кибербезопасность",
      date:"3 декабря 2026",
      readTime:"4 мин",
      title:"Киберустойчивость становится основой цифрового бизнеса",
      deck:"Вместо разовых проверок компании переходят к непрерывному тесту защиты и быстрому восстановлению.",
      art:"cyber",
      photo:"https://images.unsplash.com/photo-1563986768609-322da13575f3?auto=format&fit=crop&w=1400&q=88",
      symbol:"#",
      body:[
        "В современных цифровых сервисах инцидент нельзя рассматривать только как работу ИТ-службы. Время простоя влияет на клиентов, финансовые показатели и репутацию.",
        "Компании всё чаще проверяют сценарии восстановления, резервирование данных и работу команды во время реального сбоя.",
        "Простые меры остаются самыми надёжными: обновления, разделение прав доступа, многофакторная защита, резервные копии и регулярные учения."
      ]
    },
    {
      id:"quantum",
      region:"world",
      tags:["world","technology"],
      category:"Мир · Наука",
      date:"28 ноября 2026",
      readTime:"5 мин",
      title:"Квантовые вычисления движутся ближе к прикладным задачам",
      deck:"Исследователи концентрируются на устойчивых алгоритмах и сценариях, где квантовые методы смогут дать реальный результат.",
      art:"space",
      photo:"https://images.unsplash.com/photo-1635070041078-e363dbe005cb?auto=format&fit=crop&w=1400&q=88",
      symbol:"Q",
      body:[
        "Квантовые компьютеры остаются сложной инфраструктурой, но область прикладных экспериментов постепенно расширяется.",
        "Наибольший интерес вызывают оптимизация сложных систем, моделирование молекул и задачи в финансах.",
        "Для большинства организаций квантовые вычисления пока остаются стратегической технологией. При этом важно готовить данные и исследовательские команды уже сейчас."
      ]
    },
    {
      id:"digital-services",
      region:"kazakhstan",
      tags:["kazakhstan","technology"],
      category:"Казахстан · Цифровые сервисы",
      date:"25 ноября 2026",
      readTime:"4 мин",
      title:"Цифровые сервисы становятся проще и быстрее",
      deck:"Новые продукты делают электронные услуги понятнее для жителей и экономят время на рутинные операции.",
      art:"kz",
      photo:"./teamwork2.jpg",
      symbol:"01",
      body:[
        "Качество цифровых сервисов всё чаще определяется не количеством функций, а тем, насколько легко человек получает нужный результат.",
        "Команды в Казахстане уделяют больше внимания понятным формулировкам, доступности интерфейсов и сокращению лишних шагов.",
        "Переиспользуемые компоненты помогают ускорить развитие сервисов и сохранить единый уровень качества."
      ]
    },
    {
      id:"robotics-region",
      region:"kazakhstan",
      tags:["kazakhstan","technology"],
      category:"Казахстан · Робототехника",
      date:"22 ноября 2026",
      readTime:"5 мин",
      title:"Робототехника приходит на промышленные площадки",
      deck:"Локальные проекты помогают автоматизировать повторяющиеся операции и повышать безопасность труда.",
      art:"startup",
      photo:"./1.jpg",
      symbol:"R",
      body:[
        "Современная робототехника становится доступнее для небольших предприятий благодаря модульным решениям.",
        "Особую ценность получают системы, которые работают вместе с людьми и берут на себя монотонные или опасные задачи.",
        "Для внедрения важны подготовка персонала, надёжное техническое обслуживание и понятная экономическая модель."
      ]
    },
    {
      id:"data-centers",
      region:"world",
      tags:["world","technology"],
      category:"Мир · Инфраструктура",
      date:"18 ноября 2026",
      readTime:"4 мин",
      title:"Энергоэффективность меняет цифровую инфраструктуру",
      deck:"Облачные платформы используют новые способы охлаждения и перераспределяют нагрузки для экономии ресурсов.",
      art:"cyber",
      photo:"https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&w=1400&q=88",
      symbol:"DC",
      body:[
        "Рост вычислительных мощностей заставляет операторов искать более эффективные способы охлаждения и электроснабжения.",
        "Распространяются гибкие нагрузки, которые автоматически переводятся в регионы с доступной дешёвой или возобновляемой энергией.",
        "Энергоэффективность становится частью архитектуры продукта, а не только задачей инженерной команды."
      ]
    },
    {
      id:"developer-tools",
      region:"world",
      tags:["world","ai"],
      category:"Мир · Разработка",
      date:"15 ноября 2026",
      readTime:"5 мин",
      title:"ИИ-инструменты ускоряют разработку ПО",
      deck:"Программисты используют ИИ для анализа кода, тестирования и подготовки документации, сохраняя контроль над решениями.",
      art:"world",
      photo:"https://images.unsplash.com/photo-1461749280684-dccba630e2f6?auto=format&fit=crop&w=1400&q=88",
      symbol:"</>",
      body:[
        "ИИ-средства становятся регулярным элементом рабочего процесса разработчиков: от поиска ошибок до подготовки тестов.",
        "Наибольшую пользу они дают при повторяющихся задачах, но итоговый код должен проверяться людьми.",
        "Командам важны правила использования инструментов, защита исходного кода и прозрачная проверка сгенерированных изменений."
      ]
    }
  ];

  const grid = document.getElementById("newsGrid");
  const empty = document.getElementById("newsEmpty");
  const monthlyGrid = document.getElementById("monthlyGrid");
  const search = document.getElementById("newsSearch");

  const likesKey = "aqmola-news-likes";
  let likes = {};
  try { likes = JSON.parse(localStorage.getItem(likesKey) || "{}") || {}; } catch { likes = {}; }

  const escapeHtml = (value) => String(value ?? "").replace(/[&<>"']/g, (character) => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[character]));

  const renderMonthly = () => {
    if (!monthlyGrid) return;
    const monthlyIds = ["kazakhstan-ai-ecosystem","ai-agents","astana-hub","small-models","cyber-resilience","quantum"];
    const makeCard = (id) => {
      const article = articles.find((item) => item.id === id);
      if (!article) return "";
      return `<button class="monthly-card" type="button" data-open-news="${escapeHtml(article.id)}">
        <img src="${escapeHtml(article.photo)}" alt="" onerror="this.onerror=null;this.src='./2.jpg'">
        <span class="monthly-card-content"><span class="monthly-card-category">${escapeHtml(article.category)}</span><h3>${escapeHtml(article.title)}</h3></span>
      </button>`;
    };
    monthlyGrid.innerHTML = monthlyIds.map(makeCard).join("");
  };

  const render = () => {
    if (!grid) return;
    const query = (search?.value || "").trim().toLocaleLowerCase("ru-RU");
    const shown = articles.filter((article) => {
      const haystack = `${article.title} ${article.deck} ${article.category} ${article.body.join(" ")}`.toLocaleLowerCase("ru-RU");
      return !query || haystack.includes(query);
    });
    grid.innerHTML = shown.map((article) => {
      const count = likes[article.id]?.count || 0;
      const liked = Boolean(likes[article.id]?.liked);
      return `<article class="news-card ${article.featured ? "is-featured" : ""}" data-news-id="${escapeHtml(article.id)}">
        <div class="news-art ${escapeHtml(article.art)}" role="img" aria-label="Фотография к статье: ${escapeHtml(article.title)}"><img src="${escapeHtml(article.photo)}" alt="" onerror="this.onerror=null;this.src='./2.jpg'"><span class="news-art-tag">${escapeHtml(article.category)}</span></div>
        <div class="news-card-body"><span class="news-meta">${escapeHtml(article.date)} · ${escapeHtml(article.readTime)} чтения</span><h3>${escapeHtml(article.title)}</h3><p class="news-deck">${escapeHtml(article.deck)}</p>
          <div class="news-card-actions"><button class="news-read" type="button" data-open-news="${escapeHtml(article.id)}">Читать статью</button><button class="news-like ${liked ? "is-liked" : ""}" type="button" data-like-news="${escapeHtml(article.id)}" aria-pressed="${liked}" aria-label="${liked ? "Убрать лайк" : "Поставить лайк"}: ${escapeHtml(article.title)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78L12 21.23l8.84-8.84a5.5 5.5 0 0 0 0-7.78Z"></path></svg><span>${count}</span></button></div>
        </div>
      </article>`;
    }).join("");
    if (empty) empty.hidden = shown.length > 0;
  };

  search?.addEventListener("input", render);

  grid?.addEventListener("click", (event) => {
    const likeButton = event.target.closest("[data-like-news]");
    if (likeButton) {
      const id = likeButton.dataset.likeNews;
      const current = likes[id] || { count:0, liked:false };
      const liked = !current.liked;
      likes[id] = { liked, count: Math.max(0, (current.count || 0) + (liked ? 1 : -1)) };
      try { localStorage.setItem(likesKey, JSON.stringify(likes)); } catch {}
      likeButton.classList.toggle("is-liked", liked);
      likeButton.setAttribute("aria-pressed", String(liked));
      likeButton.setAttribute("aria-label", `${liked ? "Убрать лайк" : "Поставить лайк"} для статьи`);
      likeButton.querySelector("span").textContent = String(likes[id].count);
      return;
    }
    const readButton = event.target.closest("[data-open-news]");
    if (readButton) openArticle(readButton.dataset.openNews);
  });

  const dialog = document.getElementById("newsDialog");
  const dialogContent = document.getElementById("newsDialogContent");
  const closeDialog = document.getElementById("closeNewsDialog");

  const openArticle = (id) => {
    const article = articles.find((item) => item.id === id);
    if (!article || !dialog || !dialogContent) return;
    const count = likes[id]?.count || 0;
    const liked = Boolean(likes[id]?.liked);
    dialogContent.innerHTML = `<header class="news-dialog-head"><span class="news-meta">${escapeHtml(article.category)} · ${escapeHtml(article.date)} · ${escapeHtml(article.readTime)} чтения</span><h2 id="newsDialogTitle">${escapeHtml(article.title)}</h2><p class="news-deck">${escapeHtml(article.deck)}</p></header><div class="news-dialog-body">${article.body.map((paragraph) => `<p>${escapeHtml(paragraph)}</p>`).join("")}<footer class="news-dialog-footer"><span>Редакция Aqmola Hub</span><button class="news-like ${liked ? "is-liked" : ""}" type="button" data-dialog-like="${escapeHtml(article.id)}" aria-pressed="${liked}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78L12 21.23l8.84-8.84a5.5 5.5 0 0 0 0-7.78Z"></path></svg><span>${count}</span></button></footer></div>`;
    dialog.showModal();
  };

  closeDialog?.addEventListener("click", () => dialog?.close());
  monthlyGrid?.addEventListener("click", (event) => {
    const card = event.target.closest("[data-open-news]");
    if (card) openArticle(card.dataset.openNews);
  });
  const monthlyPrev = document.getElementById("monthlyPrev");
  const monthlyNext = document.getElementById("monthlyNext");
  let monthlyAnimating = false;
  const moveMonthly = (direction) => {
    if (!monthlyGrid || monthlyAnimating) return;
    monthlyAnimating = true;
    const card = monthlyGrid.querySelector(".monthly-card");
    const distance = card ? card.getBoundingClientRect().width + 12 : monthlyGrid.clientWidth * .7;
    if (direction > 0) {
      monthlyGrid.style.transform = `translateX(${-distance}px)`;
      monthlyGrid.addEventListener("transitionend", () => {
        monthlyGrid.append(monthlyGrid.firstElementChild);
        monthlyGrid.style.transition = "none";
        monthlyGrid.style.transform = "translateX(0)";
        monthlyGrid.offsetHeight;
        monthlyGrid.style.transition = "";
        monthlyAnimating = false;
      }, { once:true });
    } else {
      monthlyGrid.insertBefore(monthlyGrid.lastElementChild, monthlyGrid.firstElementChild);
      monthlyGrid.style.transition = "none";
      monthlyGrid.style.transform = `translateX(${-distance}px)`;
      monthlyGrid.offsetHeight;
      monthlyGrid.style.transition = "";
      monthlyGrid.style.transform = "translateX(0)";
      monthlyGrid.addEventListener("transitionend", () => { monthlyAnimating = false; }, { once:true });
    }
  };
  monthlyPrev?.addEventListener("click", () => moveMonthly(-1));
  monthlyNext?.addEventListener("click", () => moveMonthly(1));

  if (monthlyGrid && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    window.setInterval(() => moveMonthly(1), 3000);
  }
  dialog?.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
    const likeButton = event.target.closest("[data-dialog-like]");
    if (likeButton) {
      const id = likeButton.dataset.dialogLike;
      const current = likes[id] || { count:0, liked:false };
      const liked = !current.liked;
      likes[id] = { liked, count: Math.max(0, (current.count || 0) + (liked ? 1 : -1)) };
      try { localStorage.setItem(likesKey, JSON.stringify(likes)); } catch {}
      likeButton.classList.toggle("is-liked", liked);
      likeButton.setAttribute("aria-pressed", String(liked));
      likeButton.querySelector("span").textContent = String(likes[id].count);
      renderMonthly();
      render();
    }
  });

  renderMonthly();
  render();
})();
