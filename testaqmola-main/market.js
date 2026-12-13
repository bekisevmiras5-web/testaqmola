(() => {
  const pointsKey = "aqmola-market-points";
  const questsKey = "aqmola-market-quests";
  const historyKey = "aqmola-market-history";

  let points = 180;
  let quests = {};
  let history = [];
  let savedPointsRaw = null;
  try {
    savedPointsRaw = localStorage.getItem(pointsKey);
    if (savedPointsRaw !== null) {
      const savedPoints = Number(savedPointsRaw);
      if (Number.isFinite(savedPoints) && savedPoints >= 0) points = savedPoints;
    }
    quests = JSON.parse(localStorage.getItem(questsKey) || "{}") || {};
    history = JSON.parse(localStorage.getItem(historyKey) || "[]") || [];
  } catch {}

  if (savedPointsRaw === "0" && history.length === 0) {
    points = 180;
  }

  const save = () => {
    try {
      localStorage.setItem(pointsKey, String(points));
      localStorage.setItem(questsKey, JSON.stringify(quests));
      localStorage.setItem(historyKey, JSON.stringify(history));
    } catch {}
  };
  const pointsElement = document.getElementById("marketPoints");
  const progressElement = document.getElementById("questProgress");
  const messageElement = document.getElementById("marketMessage");

  const addHistory = (title, amount) => {
    history.unshift({ title, amount, date:new Date().toLocaleDateString("ru-RU") });
    history = history.slice(0,30);
  };

  const renderPoints = () => {
    if (pointsElement) pointsElement.textContent = String(points);
    const done = Object.keys(quests).filter((key) => quests[key]).length;
    if (progressElement) progressElement.textContent = `${done} из 4 выполнено`;
    document.querySelectorAll("[data-task]").forEach((card) => {
      const doneTask = Boolean(quests[card.dataset.task]);
      card.classList.toggle("is-done", doneTask);
      const action = card.querySelector("[data-quest]");
      if (action) {
        action.disabled = doneTask;
        action.textContent = doneTask ? "Выполнено ✓" : `Получить +${action.dataset.reward}`;
      }
    });
  };

  const completeQuest = (task, reward, title) => {
    if (quests[task]) return;
    quests[task] = true;
    points += reward;
    addHistory(title, reward);
    save();
    renderPoints();
  };

  document.querySelectorAll("[data-quest]").forEach((button) => {
    button.addEventListener("click", () => {
      if (button.disabled) return;
      const task = button.dataset.quest;
      const reward = Number(button.dataset.reward) || 0;
      const title = task === "login" ? "Ежедневный вход" : "Заполнение мини-профиля";
      if (task === "profile") {
        document.getElementById("profileQuestDialog")?.showModal();
        return;
      }
      completeQuest(task, reward, title);
    });
  });

  const today = new Date().toISOString().slice(0,10);
  if (!quests.loginToday || quests.loginToday !== today) {
    // Keep the login task uncompleted until the user confirms it.
  } else {
    quests.login = true;
  }

  const newsParams = new URLSearchParams(window.location.search);
  if (newsParams.has("fromNews") && !quests.news) completeQuest("news",30,"Прочтение новости");

  document.querySelectorAll("[data-quest-link]").forEach((link) => {
    link.addEventListener("click", () => {
      try { sessionStorage.setItem("aqmola-pending-event-quest","1"); } catch {}
    });
  });

  const profileDialog = document.getElementById("profileQuestDialog");
  const profileForm = document.getElementById("profileQuestForm");
  document.getElementById("closeProfileQuest")?.addEventListener("click", () => profileDialog?.close());
  profileForm?.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!profileForm.reportValidity()) return;
    completeQuest("profile",50,"Заполнение мини-профиля");
    profileDialog?.close();
  });

  document.querySelectorAll("[data-buy]").forEach((button) => {
    button.addEventListener("click", () => {
      const price = Number(button.dataset.price);
      if (points < price) {
        if (messageElement) messageElement.textContent = `Недостаточно баллов: нужно ещё ${price - points} баллов.`;
        return;
      }
      points -= price;
      addHistory(`Обмен: ${button.dataset.buy}`, -price);
      save();
      renderPoints();
      if (messageElement) messageElement.textContent = `Награда «${button.dataset.buy}» успешно активирована.`;
    });
  });

  const historyDialog = document.getElementById("historyDialog");
  const historyHost = document.getElementById("pointsHistory");
  document.getElementById("openHistory")?.addEventListener("click", () => {
    if (!historyHost) return;
    historyHost.innerHTML = history.length
      ? history.map((item) => `<div><span>${item.date}</span><strong>${item.title}</strong><b class="${item.amount < 0 ? "minus" : ""}">${item.amount > 0 ? "+" : ""}${item.amount}</b></div>`).join("")
      : '<p>История пока пустая. Выполните первое задание.</p>';
    historyDialog?.showModal();
  });
  document.getElementById("closeHistory")?.addEventListener("click", () => historyDialog?.close());

  [profileDialog, historyDialog].forEach((dialog) => dialog?.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  }));

  renderPoints();
})();
