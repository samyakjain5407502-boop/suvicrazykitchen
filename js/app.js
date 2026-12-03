const STORAGE_KEY = "sck_store_v2";
    const CART_STORAGE_KEY = "sck_cart_v1";
    const RECENT_TRACK_KEY = "sck_recent_track_v1";
    const VALID_PAGES = ["home", "menu", "specialty", "party-orders", "contact", "track-order", "admin"];

    const DEFAULT_PICKUP_CONFIG = {
      timeZone: "Asia/Kolkata",
      openMins: 10 * 60,
      closeMins: 20 * 60,
      openLabel: "10:00 AM",
      closeLabel: "8:00 PM",
      hoursLabel: "10:00 AM – 8:00 PM",
      leadHours: 4,
      slots: [
        { id: "11:00-13:00", label: "11:00 AM – 1:00 PM (Lunch)", startMins: 11 * 60, endMins: 13 * 60 },
        { id: "13:00-15:00", label: "1:00 PM – 3:00 PM (Afternoon)", startMins: 13 * 60, endMins: 15 * 60 },
        { id: "16:30-18:30", label: "4:30 PM – 6:30 PM (Evening Snacks)", startMins: 16 * 60 + 30, endMins: 18 * 60 + 30 },
        { id: "18:00-20:00", label: "6:00 PM – 8:00 PM (Dinner)", startMins: 18 * 60, endMins: 20 * 60 }
      ]
    };

    const DEFAULT_SETTINGS = {
      upiId: "9075312314@upi",
      payeeName: "Suvis Crazy Kitchen",
      whatsappPhone: "919075312314",
      isOpen: true,
      businessHours: "10:00 AM – 8:00 PM (Pre-Orders Only)",
      holidayNotice: "",
      preOrderLeadHours: 4,
      pickupConfig: DEFAULT_PICKUP_CONFIG,
      notice: "★ Customisation Available on All Orders • Pristine Prolife Phase 1, Wakad, Pune ★"
    };

    const DEFAULT_MENU = [
      {
        id: "main-course",
        name: "Indian Main Course (Sabji & Dal)",
        short: "Main Course",
        badge: "By Weight",
        blurb: "Shahi Paneer, Kadai Paneer, Malai Kofta, Dal Makhani & more",
        items: [
          { id: "shahi-paneer", name: "Shahi Paneer", note: "Rich creamy restaurant-style gravy", available: true, variants: [{ label: "250 gm", price: 300 }, { label: "500 gm", price: 500 }, { label: "1 kg", price: 900 }] },
          { id: "kadai-paneer", name: "Kadai Paneer", note: "Spiced paneer tossed with bell peppers", available: true, variants: [{ label: "250 gm", price: 250 }, { label: "500 gm", price: 450 }, { label: "1 kg", price: 800 }] },
          { id: "paneer-tikka-masala", name: "Paneer Tikka Masala", note: "Chargrilled paneer in velvety spiced gravy", available: true, variants: [{ label: "250 gm", price: 320 }, { label: "500 gm", price: 550 }, { label: "1 kg", price: 1000 }] },
          { id: "dum-aloo", name: "Dum Aloo", note: "Slow-cooked baby potatoes in aromatic gravy", available: true, variants: [{ label: "250 gm", price: 240 }, { label: "500 gm", price: 420 }, { label: "1 kg", price: 750 }] },
          { id: "kaju-masala", name: "Kaju Masala", note: "Roasted cashews simmered in royal masala", available: true, variants: [{ label: "250 gm", price: 300 }, { label: "500 gm", price: 500 }, { label: "1 kg", price: 900 }] },
          { id: "veg-kofta", name: "Veg Kofta", note: "Soft vegetable koftas in rich homemade gravy", available: true, variants: [{ label: "250 gm", price: 300 }, { label: "500 gm", price: 500 }, { label: "1 kg", price: 900 }] },
          { id: "malai-kofta", name: "Malai Kofta", note: "Creamy melt-in-mouth paneer kofta curry", available: true, variants: [{ label: "250 gm", price: 300 }, { label: "500 gm", price: 500 }, { label: "1 kg", price: 900 }] },
          { id: "dal-tadka", name: "Dal Tadka", note: "Yellow lentils finished with desi ghee tadka", available: true, variants: [{ label: "250 gm", price: 220 }, { label: "500 gm", price: 400 }, { label: "1 kg", price: 700 }] },
          { id: "dal-makhani", name: "Dal Makhani", note: "Slow-simmered creamy black lentils with butter", available: true, variants: [{ label: "250 gm", price: 300 }, { label: "500 gm", price: 500 }, { label: "1 kg", price: 900 }] }
        ]
      },
      {
        id: "breads",
        name: "Breads & Parathas",
        short: "Breads",
        badge: "Per Piece",
        blurb: "Soft Chapatis, Lachcha Paratha, Aloo & Paneer Parathas",
        items: [
          { id: "chapati-plain", name: "Chapati (Without Ghee)", note: "Soft whole-wheat phulka", available: true, variants: [{ label: "1 pc", price: 20 }] },
          { id: "chapati-ghee", name: "Chapati (With Ghee)", note: "Brushed with pure desi ghee", available: true, variants: [{ label: "1 pc", price: 25 }] },
          { id: "triangle-paratha", name: "Triangle Paratha", note: "Flaky homestyle tawa paratha", available: true, variants: [{ label: "1 pc", price: 35 }] },
          { id: "lachcha-paratha", name: "Lachcha Paratha", note: "Crispy multi-layered paratha", available: true, variants: [{ label: "1 pc", price: 50 }] },
          { id: "aloo-paratha", name: "Aloo Paratha", note: "Minimum order quantity: 2 pcs (₹100/pc)", moq: 2, available: true, variants: [{ label: "Per pc (MOQ 2)", price: 100 }] },
          { id: "paneer-paratha", name: "Paneer Paratha", note: "Minimum order quantity: 2 pcs (₹120/pc)", moq: 2, available: true, variants: [{ label: "Per pc (MOQ 2)", price: 120 }] }
        ]
      },
      {
        id: "biryani",
        name: "Biryani & Rice Specials",
        short: "Biryani & Rice",
        badge: "By Weight",
        blurb: "Aromatic Veg Biryani, Paneer Biryani & Italian Herb Rice",
        items: [
          { id: "veg-biryani", name: "Veg Biryani", note: "1 kg • Serves 2–3 people", available: true, variants: [{ label: "1 kg", price: 600 }] },
          { id: "paneer-biryani", name: "Paneer Biryani", note: "1 kg • Serves 2–3 people", available: true, variants: [{ label: "1 kg", price: 700 }] },
          { id: "herb-rice", name: "Italian Herb Rice with Paneer", note: "400 gm • Fragrant herbed rice & paneer", available: true, variants: [{ label: "400 gm", price: 250 }] }
        ]
      },
      {
        id: "street-food",
        name: "Street Food & Chaat Classics",
        short: "Street Food",
        badge: "Plate & By Weight",
        blurb: "Buttery Pav Bhaji, Chole Rice & Dahi Bhalla",
        items: [
          { id: "pav-bhaji", name: "Pav Bhaji", note: "Plate includes 1 Jodi Pav • Extra Pav ₹20/jodi", available: true, variants: [{ label: "Plate (1 Jodi Pav)", price: 150 }, { label: "1 kg Bhaji", price: 450 }, { label: "Extra Pav (1 Jodi)", price: 20 }] },
          { id: "chole-rice", name: "Chole Rice", note: "400 gm hearty combo plate", available: true, variants: [{ label: "400 gm Plate", price: 200 }] },
          { id: "dahi-bhalla", name: "Dahi Bhalla", note: "2 pcs per plate with sweet & tangy chutneys", available: true, variants: [{ label: "Plate (2 pcs)", price: 100 }] }
        ]
      },
      {
        id: "chinese",
        name: "Indo-Chinese Corner",
        short: "Indo-Chinese",
        badge: "Plate & By Weight",
        blurb: "Veg Hakka Noodles, Fried Rice, Manchurian & Chilli Paneer",
        items: [
          { id: "hakka-noodles", name: "Veg Hakka Noodles", note: "Available per plate (250 gm) & by weight", available: true, variants: [{ label: "250 gm Plate", price: 120 }, { label: "1 kg", price: 450 }] },
          { id: "fried-rice", name: "Veg Fried Rice", note: "Available per plate & by weight", available: true, variants: [{ label: "Per Plate", price: 140 }, { label: "1 kg", price: 450 }] },
          { id: "manchurian", name: "Veg Manchurian", note: "5 pcs per plate", available: true, variants: [{ label: "Plate (5 pcs)", price: 120 }] },
          { id: "chilli-paneer", name: "Chilli Paneer", note: "5 pcs per plate", available: true, variants: [{ label: "Plate (5 pcs)", price: 150 }] }
        ]
      },
      {
        id: "pasta-snacks",
        name: "Pasta & Cafe Snacks",
        short: "Pasta & Snacks",
        badge: "Per Plate / Piece",
        blurb: "Red/White/Pink Pasta, Korean Bun, Burgers & Cheese Balls",
        items: [
          { id: "red-pasta", name: "Red Sauce Pasta", note: "300 gm tangy arrabbiata pasta", available: true, variants: [{ label: "300 gm", price: 150 }] },
          { id: "white-pasta", name: "White Sauce Pasta", note: "300 gm rich creamy alfredo pasta", available: true, variants: [{ label: "300 gm", price: 170 }] },
          { id: "pink-pasta", name: "Pink Sauce Pasta", note: "300 gm creamy tomato-cheese blend", available: true, variants: [{ label: "300 gm", price: 180 }] },
          { id: "korean-bun", name: "Korean Bun", note: "1 pc soft garlic-cream cheese bun", available: true, variants: [{ label: "1 pc", price: 120 }] },
          { id: "garlic-bread", name: "Garlic Bread", note: "2 pcs crisp buttery garlic toast", available: true, variants: [{ label: "2 pcs", price: 100 }] },
          { id: "cheese-balls", name: "Cheese Balls", note: "5 pcs golden melted-cheese bites", available: true, variants: [{ label: "5 pcs", price: 100 }] },
          { id: "veg-burger", name: "Veg Tikki Burger", note: "1 pc loaded homemade veg tikki burger", available: true, variants: [{ label: "1 pc", price: 120 }] },
          { id: "aloo-burger", name: "Aloo Tikki Burger", note: "1 pc crispy spiced aloo tikki burger", available: true, variants: [{ label: "1 pc", price: 90 }] }
        ]
      },
      {
        id: "desserts",
        name: "Desserts — ★ Our Specialty",
        short: "★ Desserts",
        badge: "★ OUR SPECIALTY",
        specialty: true,
        blurb: "Signature Gulab Jamun Pudding & Fresh Fruit Custard",
        items: [
          { id: "gulab-jamun-pudding", name: "Gulab Jamun Pudding", note: "500 gm serves 4–6 • 1 kg serves 8–10", available: true, variants: [{ label: "Per Cup", price: 100 }, { label: "500 gm", price: 450 }, { label: "1 kg", price: 800 }] },
          { id: "fruit-custard", name: "Fruit Custard", note: "Chilled creamy custard with fresh seasonal fruits", available: true, variants: [{ label: "Per Cup", price: 80 }, { label: "250 gm", price: 150 }, { label: "500 gm", price: 300 }, { label: "1 kg", price: 500 }] }
        ]
      },
      {
        id: "shakes",
        name: "Chilled Shakes & Beverages",
        short: "Shakes",
        badge: "200 ml",
        blurb: "Chilled Choco Shake, Paan Shake & Cold Coffee",
        items: [
          { id: "choco-shake", name: "Chilled Choco Shake", note: "200 ml rich chocolate shake", available: true, variants: [{ label: "200 ml", price: 100 }] },
          { id: "paan-shake", name: "Paan Shake", note: "200 ml refreshing Kolkata paan blend", available: true, variants: [{ label: "200 ml", price: 100 }] },
          { id: "cold-coffee", name: "Cold Coffee", note: "200 ml thick café-style cold coffee", available: true, variants: [{ label: "200 ml", price: 130 }] }
        ]
      }
    ];

    function loadPersisted() {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          return {
            settings: { ...DEFAULT_SETTINGS, ...(parsed.settings || {}) },
            menu: Array.isArray(parsed.menu) && parsed.menu.length ? parsed.menu : JSON.parse(JSON.stringify(DEFAULT_MENU))
          };
        }
      } catch (_) {}
      return {
        settings: { ...DEFAULT_SETTINGS },
        menu: JSON.parse(JSON.stringify(DEFAULT_MENU))
      };
    }

    function loadCartState() {
      try {
        const raw = localStorage.getItem(CART_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          const cleanItems = {};
          if (parsed && parsed.items && typeof parsed.items === "object") {
            for (const [k, v] of Object.entries(parsed.items)) {
              if (v && v.itemId && v.label && Number(v.qty) > 0) {
                cleanItems[k] = { itemId: String(v.itemId), label: String(v.label), qty: Math.max(1, Math.min(50, Math.floor(Number(v.qty)))) };
              }
            }
          }
          return {
            items: cleanItems,
            isJain: Boolean(parsed && parsed.isJain),
            note: String((parsed && parsed.note) || "").slice(0, 300),
            pendingSubmissionKey: String((parsed && parsed.pendingSubmissionKey) || "").slice(0, 80)
          };
        }
      } catch (_) {}
      return { items: {}, isJain: false, note: "", pendingSubmissionKey: "" };
    }

    function getRecentTrackingToken() {
      try {
        const raw = localStorage.getItem(RECENT_TRACK_KEY);
        if (!raw) return "";
        const parsed = JSON.parse(raw);
        return (parsed && typeof parsed.token === "string" && parsed.token.length >= 16) ? parsed.token : "";
      } catch (_) { return ""; }
    }

    function saveRecentTrackingToken(token) {
      try {
        if (token && token.length >= 16) {
          localStorage.setItem(RECENT_TRACK_KEY, JSON.stringify({ token: String(token) }));
        }
      } catch (_) {}
    }

    const persisted = loadPersisted();
    const restoredCart = loadCartState();

    const state = {
      currentPage: "home",
      activeCat: "all",
      search: "",
      showPrices: true,
      selectedVariant: {},
      cart: restoredCart.items,
      cartIsJain: restoredCart.isJain,
      cartNote: restoredCart.note,
      paymentMethod: "upi",
      fulfilmentType: "delivery",
      adminUnlocked: false,
      setupRequired: false,
      cloudConnected: false,
      submittingOrder: false,
      idempotencyKey: restoredCart.pendingSubmissionKey,
      orderFilter: "all",
      orderSearch: "",
      adminTab: "orders",
      settings: persisted.settings,
      menu: persisted.menu,
      orders: [],
      enquiries: []
    };

    function savePersisted() {
      // Never persist customer PII (orders, phone, address, UTR) in localStorage
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({
          settings: state.settings,
          menu: state.menu
        }));
      } catch (_) {}
    }

    function saveCartState() {
      // Zero-PII cart persistence: only dish ID, portion label, qty, Jain preference, customisation note & submission key
      try {
        const slim = {};
        for (const [k, v] of Object.entries(state.cart || {})) {
          if (v && v.itemId && v.label && Number(v.qty) > 0) {
            slim[k] = { itemId: v.itemId, label: v.label, qty: v.qty };
          }
        }
        localStorage.setItem(CART_STORAGE_KEY, JSON.stringify({
          items: slim,
          isJain: Boolean(state.cartIsJain),
          note: String(state.cartNote || "").slice(0, 300),
          pendingSubmissionKey: String(state.idempotencyKey || "")
        }));
      } catch (_) {}
    }

    function clearCartState() {
      state.cart = {};
      state.cartIsJain = false;
      state.cartNote = "";
      state.idempotencyKey = "";
      if ($("jainOrderCheckbox")) $("jainOrderCheckbox").checked = false;
      if ($("customNoteInput")) $("customNoteInput").value = "";
      try { localStorage.removeItem(CART_STORAGE_KEY); } catch (_) {}
    }

    async function apiRequest(method, payload, query = "") {
      try {
        const opts = {
          method,
          credentials: "same-origin",
          headers: { "Content-Type": "application/json" }
        };
        if (payload) opts.body = JSON.stringify(payload);
        const resp = await fetch("/api/store" + (query ? "?" + query : ""), opts);
        const data = await resp.json().catch(() => ({ ok: false }));
        return { status: resp.status, ...data };
      } catch (_) {
        return { ok: false, connected: false, offline: true };
      }
    }

    function escapeHtml(str) {
      return String(str || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
    }

    function paymentBadgeHtml(payStatus) {
      const s = payStatus || "Awaiting Payment";
      const cls = s === "Verified" ? "pay-verified"
        : s === "Pending Verification" ? "pay-pending"
        : s === "Failed" ? "pay-failed"
        : s === "Pay on Confirmation" ? "pay-cod" : "pay-awaiting";
      return `<span class="pay-badge ${cls}">${escapeHtml(s)}</span>`;
    }

    function genIdempotencyKey() {
      return "idem-" + Date.now() + "-" + Math.random().toString(36).slice(2, 10);
    }

    function updateDbBadge() {
      const badge = $("dbStatusBadge");
      const refBtn = $("adminRefreshBtn");
      if (!badge || !refBtn) return;
      if (!state.adminUnlocked) {
        badge.style.display = "none";
        refBtn.style.display = "none";
        return;
      }
      badge.style.display = "inline-flex";
      refBtn.style.display = state.cloudConnected ? "inline-flex" : "none";
      if (state.cloudConnected) {
        badge.textContent = "● Cloud DB Connected";
        badge.style.color = "#1f6a3a";
        badge.style.background = "#e7f6ec";
        badge.style.borderColor = "#b5e0c3";
      } else {
        badge.textContent = "● Local Mode (Add Upstash Redis in Vercel)";
        badge.style.color = "#8a5300";
        badge.style.background = "#fff5e1";
        badge.style.borderColor = "#edd096";
      }
    }

    function applyBusinessSettingsUi() {
      const hb = $("holidayBanner");
      if (hb) {
        if (state.settings.holidayNotice) {
          hb.textContent = state.settings.holidayNotice;
          hb.style.display = "block";
        } else if (state.settings.isOpen === false) {
          hb.textContent = "Kitchen is currently paused for new pre-orders. Please WhatsApp +91 9075312314 for enquiries.";
          hb.style.display = "block";
        } else {
          hb.style.display = "none";
        }
      }
      const pCfg = getPickupConfig();
      if ($("policyHours")) $("policyHours").textContent = pCfg.hoursLabel || "10:00 AM – 8:00 PM";
      if ($("policyLeadHours")) $("policyLeadHours").textContent = pCfg.leadHours || 4;
      refreshPickupSlotOptions();
      updateRecentOrderButtons();
    }

    function getPickupConfig() {
      const cfg = (state.settings && state.settings.pickupConfig) || DEFAULT_PICKUP_CONFIG;
      const leadHours = Number((state.settings && state.settings.preOrderLeadHours) || cfg.leadHours || 4);
      return { ...DEFAULT_PICKUP_CONFIG, ...cfg, leadHours };
    }

    function getIstNowParts(nowDate) {
      const d = nowDate instanceof Date ? nowDate : new Date();
      const fmt = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Kolkata",
        year: "numeric", month: "2-digit", day: "2-digit",
        hour: "2-digit", minute: "2-digit", hour12: false
      });
      const parts = {};
      for (const p of fmt.formatToParts(d)) parts[p.type] = p.value;
      const h = Number(parts.hour) % 24;
      const m = Number(parts.minute);
      return {
        dateStr: `${parts.year}-${parts.month}-${parts.day}`,
        mins: h * 60 + m,
        istEpochMs: Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day), h, m, 0)
      };
    }

    function addDaysToDateStr(dateStr, days) {
      const [y, mo, da] = dateStr.split("-").map(Number);
      const dt = new Date(Date.UTC(y, mo - 1, da + days));
      return dt.toISOString().slice(0, 10);
    }

    function getValidSlotsForDate(dateStr, nowDate) {
      const cfg = getPickupConfig();
      if (!/^\d{4}-\d{2}-\d{2}$/.test(String(dateStr || ""))) return [];
      const [y, mo, da] = dateStr.split("-").map(Number);
      const nowIst = getIstNowParts(nowDate);
      const minStartMs = nowIst.istEpochMs + cfg.leadHours * 60 * 60 * 1000;
      return (cfg.slots || []).filter(slot => {
        if (slot.endMins > cfg.closeMins) return false;
        const slotStartMs = Date.UTC(y, mo - 1, da, Math.floor(slot.startMins / 60), slot.startMins % 60, 0);
        return slotStartMs >= minStartMs;
      });
    }

    function getNextAvailablePickupDate(nowDate) {
      const todayStr = getIstNowParts(nowDate).dateStr;
      if (getValidSlotsForDate(todayStr, nowDate).length > 0) return { dateStr: todayStr, isToday: true };
      return { dateStr: addDaysToDateStr(todayStr, 1), isToday: false };
    }

    function refreshPickupSlotOptions(nowDate) {
      const dateIn = $("pickupDateInput");
      const timeSel = $("pickupTimeInput");
      const hint = $("pickupSlotHint");
      if (!dateIn || !timeSel) return;
      const cfg = getPickupConfig();
      const nextAvail = getNextAvailablePickupDate(nowDate);
      dateIn.min = nextAvail.dateStr;
      dateIn.max = addDaysToDateStr(getIstNowParts(nowDate).dateStr, 30);
      if (!dateIn.value || dateIn.value < nextAvail.dateStr) {
        dateIn.value = nextAvail.dateStr;
      }
      const validSlots = getValidSlotsForDate(dateIn.value, nowDate);
      const prevVal = timeSel.value;
      if (!validSlots.length) {
        const nextDay = addDaysToDateStr(dateIn.value, 1);
        dateIn.value = nextDay;
        return refreshPickupSlotOptions(nowDate);
      }
      timeSel.innerHTML = validSlots.map(s => `<option value="${escapeHtml(s.label)}">${escapeHtml(s.label)}</option>`).join("");
      if (validSlots.some(s => s.label === prevVal)) timeSel.value = prevVal;
      if (hint) {
        hint.textContent = nextAvail.isToday
          ? `Minimum ${cfg.leadHours} hours advance notice (Pune/IST). Kitchen closes at ${cfg.closeLabel}.`
          : `No slots remain today with ${cfg.leadHours}-hour notice (IST) — showing next available date (${nextAvail.dateStr}). Closes at ${cfg.closeLabel}.`;
      }
    }

    function updateRecentOrderButtons() {
      const tok = getRecentTrackingToken();
      const bar = $("recentOrderBar");
      if (bar) bar.style.display = tok ? "flex" : "none";
    }

    async function hydrateFromCloud() {
      const res = await apiRequest("GET");
      if (res && res.connected) {
        state.cloudConnected = true;
        state.setupRequired = Boolean(res.setupRequired);
        if (Array.isArray(res.menu) && res.menu.length) state.menu = res.menu;
        if (res.settings && typeof res.settings === "object") {
          state.settings = { ...state.settings, ...res.settings };
        }
        savePersisted();
        // Check if valid HttpOnly admin session cookie already exists
        const sess = await apiRequest("GET", null, "type=admin_session");
        if (sess && sess.authenticated) {
          const syncRes = await apiRequest("POST", { action: "admin_sync" });
          if (syncRes && syncRes.ok) {
            state.adminUnlocked = true;
            if (Array.isArray(syncRes.orders)) state.orders = syncRes.orders;
            if (Array.isArray(syncRes.enquiries)) state.enquiries = syncRes.enquiries;
          }
        }
        renderAll();
      }
      applyBusinessSettingsUi();
      updateDbBadge();
    }

    const $ = (id) => document.getElementById(id);

    function showToast(msg) {
      const t = $("toast");
      t.textContent = msg;
      t.classList.add("show");
      clearTimeout(showToast._timer);
      showToast._timer = setTimeout(() => t.classList.remove("show"), 2400);
    }

    const ROUTE_META = {
      "home": {
        path: "/",
        title: "Suvi’s Crazy Kitchen | Wakad, Pune",
        description: "Pure veg homemade meals · Jain options · Society pre-orders in Wakad, Pune.",
        robots: "index, follow"
      },
      "menu": {
        path: "/menu",
        title: "Menu — Suvi’s Crazy Kitchen | Wakad, Pune",
        description: "Browse our 100% Pure Veg & Jain homemade menu: North Indian gravies, biryani, breads, street food, Indo-Chinese, shakes & desserts.",
        robots: "index, follow"
      },
      "specialty": {
        path: "/specialty",
        title: "Our Specialty Desserts — Suvi’s Crazy Kitchen | Wakad, Pune",
        description: "Signature homemade Gulab Jamun Pudding and Fresh Fruit Custard prepared fresh to order in Wakad, Pune.",
        robots: "index, follow"
      },
      "party-orders": {
        path: "/party-orders",
        title: "Party Orders & Bulk Pre-Orders — Suvi’s Crazy Kitchen | Wakad, Pune",
        description: "Fresh bulk vegetarian and Jain food orders by weight for birthdays, kitty parties, poojas, and family gatherings in Wakad, Pune.",
        robots: "index, follow"
      },
      "track-order": {
        path: "/track-order",
        title: "Track Your Order — Suvi’s Crazy Kitchen | Wakad, Pune",
        description: "Check live kitchen status for your Suvi’s Crazy Kitchen pre-order using your mobile number or private tracking link.",
        robots: "index, follow"
      },
      "contact": {
        path: "/contact",
        title: "Contact & Policies — Suvi’s Crazy Kitchen | Wakad, Pune",
        description: "Contact Namrata Jain at Suvi’s Crazy Kitchen in Pristine Prolife Phase 1, Wakad, Pune for pre-orders and policies.",
        robots: "index, follow"
      },
      "admin": {
        path: "/admin",
        title: "Kitchen Admin Portal — Suvi’s Crazy Kitchen",
        description: "Private kitchen management portal for Suvi’s Crazy Kitchen.",
        robots: "noindex, nofollow"
      }
    };

    function getCanonicalSiteUrl() {
      const raw = (state.settings && state.settings.siteUrl) || "https://suviscrazykitchen.vercel.app";
      return String(raw).replace(/\/+$/, "");
    }

    function applyRouteHeadMeta(target) {
      const meta = ROUTE_META[target] || ROUTE_META.home;
      document.title = meta.title;
      const descEl = $("metaDesc");
      if (descEl) descEl.setAttribute("content", meta.description);
      const canonEl = $("canonicalLink");
      if (canonEl) canonEl.setAttribute("href", getCanonicalSiteUrl() + meta.path);
      const metaRobots = $("metaRobots");
      if (metaRobots) metaRobots.setAttribute("content", meta.robots);
    }

    function navigateTo(page, opts = {}) {
      const target = VALID_PAGES.includes(page) ? page : "home";
      state.currentPage = target;
      if (opts.cat) state.activeCat = opts.cat;

      document.querySelectorAll(".page-view").forEach(el => {
        el.classList.toggle("active", el.id === `page-${target}`);
      });
      document.querySelectorAll(".nav-link").forEach(link => {
        const isAct = link.dataset.route === target;
        link.classList.toggle("active", isAct);
        link.setAttribute("aria-current", isAct ? "page" : "false");
      });

      const meta = ROUTE_META[target] || ROUTE_META.home;
      const desiredUrl = (target === "track-order" && opts.trackToken)
        ? `/track-order?t=${encodeURIComponent(opts.trackToken)}`
        : meta.path;
      const currentFull = window.location.pathname + window.location.search + window.location.hash;
      if (!opts.fromPopstate && currentFull !== desiredUrl) {
        try {
          if (opts.replace) history.replaceState({ page: target, trackToken: opts.trackToken || "" }, "", desiredUrl);
          else history.pushState({ page: target, trackToken: opts.trackToken || "" }, "", desiredUrl);
        } catch (_) {}
      }

      applyRouteHeadMeta(target);
      window.scrollTo({ top: 0, behavior: "instant" });
      renderAll();
      if (target === "track-order") {
        updateRecentOrderButtons();
        if (opts.trackToken) loadPrivateTracking(opts.trackToken);
      }
    }

    function getVariantIdx(itemId) { return state.selectedVariant[itemId] || 0; }
    function cartKey(itemId, label) { return itemId + "::" + label; }

    function findItemById(itemId) {
      for (const cat of state.menu) {
        for (const it of cat.items) {
          if (it.id === itemId) return it;
        }
      }
      return null;
    }

    function addToCart(item, variant) {
      if (item.available === false) { showToast("This item is currently sold out."); return; }
      const key = cartKey(item.id, variant.label);
      const minQty = item.moq || 1;
      if (state.cart[key]) state.cart[key].qty += 1;
      else state.cart[key] = { itemId: item.id, label: variant.label, qty: minQty };
      state.idempotencyKey = "";
      saveCartState();
      renderAll();
      showToast(`Added ${item.name} (${variant.label})`);
    }

    function updateQty(key, delta) {
      const entry = state.cart[key];
      if (!entry) return;
      const item = findItemById(entry.itemId);
      const minQty = (item && item.moq) || 1;
      const next = entry.qty + delta;
      if (next < minQty) delete state.cart[key];
      else entry.qty = next;
      state.idempotencyKey = "";
      saveCartState();
      renderAll();
    }

    function getCartTotals() {
      const entries = [];
      let count = 0, total = 0;
      for (const raw of Object.values(state.cart || {})) {
        if (!raw || !raw.itemId || Number(raw.qty) <= 0) continue;
        const item = findItemById(raw.itemId);
        if (!item || item.available === false) continue;
        const variant = (item.variants || []).find(v => v.label === raw.label);
        if (!variant) continue;
        const qty = Math.max(item.moq || 1, Math.floor(Number(raw.qty)));
        const price = Number(variant.price) || 0;
        entries.push({ itemId: item.id, name: item.name, label: variant.label, price, qty, moq: item.moq || 1 });
        count += qty;
        total += qty * price;
      }
      return { entries, count, total };
    }

    function renderSettingsUI() {
      const dot = $("kitchenStatusDot");
      const txt = $("kitchenStatusText");
      dot.classList.toggle("closed", !state.settings.isOpen);
      txt.textContent = state.settings.isOpen ? "Accepting Pre-Orders" : "Closed Today";
      $("globalNoticeRibbon").textContent = state.settings.notice;
      $("displayUpiId").textContent = state.settings.upiId;
    }

    const CATEGORY_THUMBS = {
      "main-course": "/images/cat-main-course.jpg",
      "breads": "/images/cat-breads.jpg",
      "biryani": "/images/cat-biryani.jpg",
      "street-food": "/images/cat-street-food.jpg",
      "chinese": "/images/cat-chinese.jpg",
      "pasta-snacks": "/images/cat-pasta-snacks.jpg",
      "desserts": "/images/cat-desserts.jpg",
      "shakes": "/images/cat-shakes.jpg"
    };

    function renderHomeCategories() {
      $("homeCategoryGrid").innerHTML = state.menu.map(c => {
        const thumb = CATEGORY_THUMBS[c.id] || "";
        return `
        <button type="button" class="home-cat-card has-thumb ${c.specialty ? "is-spec" : ""}" data-open-menu-cat="${c.id}">
          ${thumb ? `<div class="home-cat-thumb-wrap"><img class="home-cat-thumb" src="${thumb}" alt="${escapeHtml(c.shortName || c.name)}" loading="lazy" decoding="async"></div>` : ""}
          <div class="home-cat-body">
            <span class="home-cat-tag">${escapeHtml(c.tag || "Freshly Made")}</span>
            <h3>${escapeHtml(c.shortName || c.name)}</h3>
            <p>${escapeHtml(c.blurb || "")}</p>
            <span class="home-cat-link">Open Menu →</span>
          </div>
        </button>`;
      }).join("");
      // Click handled via delegated [data-open-menu-cat] listener
    }

    function renderCategoryTabs() {
      const allTabs = [{ id: "all", short: "All Items" }, ...state.menu];
      $("categoryTabs").innerHTML = allTabs.map(c =>
        `<button type="button" class="cat-tab ${state.activeCat === c.id ? "active" : ""}" data-cat="${escapeHtml(c.id)}">${escapeHtml(c.short || c.name)}</button>`
      ).join("");
    }

    function renderMenu() {
      const container = $("menuContainer");
      const q = state.search.trim().toLowerCase();
      let html = "";

      for (const cat of state.menu) {
        if (state.activeCat !== "all" && state.activeCat !== cat.id) continue;
        const filtered = cat.items.filter(it =>
          !q || it.name.toLowerCase().includes(q) || (it.note || "").toLowerCase().includes(q) || cat.name.toLowerCase().includes(q)
        );
        if (!filtered.length) continue;

        html += `<div class="cat-group">
          <div class="cat-group-header ${cat.specialty ? "specialty-head" : ""}">
            <h3 class="cat-group-title">${escapeHtml(cat.name)}</h3>
            <span class="cat-group-badge">${escapeHtml(cat.badge || "")}</span>
          </div>
          <div class="dish-grid">`;

        for (const it of filtered) {
          const vIdx = Math.min(getVariantIdx(it.id), it.variants.length - 1);
          const v = it.variants[vIdx];
          const key = cartKey(it.id, v.label);
          const inCart = state.cart[key];
          const soldOut = it.available === false;

          const variantButtons = it.variants.map((vr, idx) => {
            const txt = state.showPrices ? `${escapeHtml(vr.label)} · ₹${Number(vr.price) || 0}` : escapeHtml(vr.label);
            return `<button type="button" class="variant-btn ${idx === vIdx ? "selected" : ""}" data-select-item="${escapeHtml(it.id)}" data-vidx="${idx}">${txt}</button>`;
          }).join("");

          const priceHtml = state.showPrices
            ? `<span class="dish-price">₹${v.price}</span>`
            : `<span class="dish-price-hidden">DM for price</span>`;

          const actionHtml = soldOut
            ? `<span class="sold-out-pill">Sold Out</span>`
            : inCart
              ? `<div class="qty-stepper">
                  <button type="button" data-qty-key="${escapeHtml(key)}" data-delta="-1" aria-label="Decrease quantity">−</button>
                  <span>${Number(inCart.qty) || 0}</span>
                  <button type="button" data-qty-key="${escapeHtml(key)}" data-delta="1" aria-label="Increase quantity">+</button>
                </div>`
              : `<button type="button" class="btn-add" data-add-item="${escapeHtml(it.id)}">+ Add${it.moq ? " (Min " + Number(it.moq) + ")" : ""}</button>`;

          html += `<article class="dish-card ${soldOut ? "sold-out" : ""}">
            <div>
              <div class="dish-top">
                <h4 class="dish-title">${escapeHtml(it.name)}</h4>
                <span class="veg-dot" title="100% Pure Veg"></span>
              </div>
              <p class="dish-meta">${escapeHtml(it.note || "")}</p>
            </div>
            <div class="variant-pills">${variantButtons}</div>
            <div class="dish-bottom">
              ${priceHtml}
              ${actionHtml}
            </div>
          </article>`;
        }
        html += `</div></div>`;
      }

      container.innerHTML = html || `<div class="empty-state">No dishes matched "${escapeHtml(state.search)}".</div>`;
    }

    function buildUpiUri(amount, noteText) {
      const pa = encodeURIComponent(state.settings.upiId.trim());
      const pn = encodeURIComponent(state.settings.payeeName.trim());
      const tn = encodeURIComponent(noteText || "Suvis Crazy Kitchen Pre-Order");
      return `upi://pay?pa=${pa}&pn=${pn}&am=${amount}&cu=INR&tn=${tn}`;
    }

    function renderDynamicUpiQr(total) {
      const holder = $("dynamicUpiQr");
      const payLink = $("openUpiAppLink");
      $("upiPayAmtLabel").textContent = `₹${total}`;
      const uri = buildUpiUri(total > 0 ? total : 100, "Suvis Crazy Kitchen Order");
      payLink.href = uri;
      holder.innerHTML = "";
      if (typeof QRCode !== "undefined") {
        try {
          new QRCode(holder, {
            text: uri,
            width: 134,
            height: 134,
            colorDark: "#24090E",
            colorLight: "#FFFFFF",
            correctLevel: QRCode.CorrectLevel.M
          });
          return;
        } catch (_) {}
      }
      holder.innerHTML = `<div style="font-size:0.76rem; color:var(--muted); padding:0.5rem;">Tap button below to open UPI app<br><strong>${escapeHtml(state.settings.upiId)}</strong></div>`;
    }

    function renderCartUI() {
      const { entries, count, total } = getCartTotals();
      $("navCartCount").textContent = count;
      $("cartTotalVal").textContent = `₹${total}`;

      const floatBar = $("floatingCartBar");
      if (count > 0) {
        $("floatCartSummary").textContent = `${count} item${count > 1 ? "s" : ""} • ₹${total}`;
        floatBar.classList.add("visible");
      } else {
        floatBar.classList.remove("visible");
      }

      const listEl = $("cartItemsList");
      if (!entries.length) {
        listEl.innerHTML = `<div class="empty-state">Your order bag is empty.<br>Open the <strong>Menu</strong> page and tap <strong>+ Add</strong> on any dish!</div>`;
      } else {
        listEl.innerHTML = entries.map(e => {
          const key = cartKey(e.itemId, e.label);
          return `<div class="cart-item">
            <div>
              <div class="cart-item-name">${escapeHtml(e.name)}</div>
              <div class="cart-item-sub">${escapeHtml(e.label)} &times; ${Number(e.qty) || 0} = ₹${(Number(e.qty) || 0) * (Number(e.price) || 0)}</div>
            </div>
            <div class="qty-stepper">
              <button type="button" data-qty-key="${escapeHtml(key)}" data-delta="-1" aria-label="Decrease">−</button>
              <span>${Number(e.qty) || 0}</span>
              <button type="button" data-qty-key="${escapeHtml(key)}" data-delta="1" aria-label="Increase">+</button>
            </div>
          </div>`;
        }).join("");
      }

      $("payUpiBtn").classList.toggle("active", state.paymentMethod === "upi");
      $("payLaterBtn").classList.toggle("active", state.paymentMethod === "later");
      $("upiPaymentSection").style.display = state.paymentMethod === "upi" ? "block" : "none";
      if (state.paymentMethod === "upi") renderDynamicUpiQr(total);
      syncWhatsAppOrderLink();
    }

    function syncWhatsAppOrderLink() {
      const waLink = $("orderOnWhatsAppLink");
      if (!waLink) return;
      const waPhone = ((state.settings && state.settings.whatsappPhone) || "919075312314").replace(/\D/g, "") || "919075312314";
      const text = buildWhatsAppOrderText();
      waLink.href = text
        ? `https://wa.me/${waPhone}?text=${encodeURIComponent(text)}`
        : `https://wa.me/${waPhone}`;
    }

    function buildWhatsAppOrderText(orderObj) {
      const entries = orderObj ? (orderObj.items || []) : getCartTotals().entries;
      const total = orderObj ? Number(orderObj.total || 0) : getCartTotals().total;
      if (!entries.length) return "";
      const pickupAddr = (state.settings && state.settings.pickupAddress) || "Pristine Prolife Phase 1, Wakad, Pune";
      const lines = [
        orderObj
          ? `Hello Namrata ji, sharing details for my saved *Order #${orderObj.id}* on *Suvi's Crazy Kitchen*:`
          : "Hello Namrata ji, *Pre-order enquiry* from *Suvi's Crazy Kitchen*:"
      ];
      entries.forEach((e, i) => {
        const portion = e.variantLabel || e.label || "";
        const unitP = Number(e.price || e.unitPrice || 0);
        const lineT = Number(e.lineTotal || (Number(e.qty || 1) * unitP));
        lines.push(`${i + 1}. ${e.name} (${portion}) × ${e.qty} = ₹${lineT}`);
      });
      lines.push(`\n*Total:* ₹${total}`);
      if (orderObj) {
        const fType = orderObj.fulfilmentType === "pickup" ? "Pickup" : "Delivery";
        lines.push(`*Order Reference:* #${orderObj.id}`);
        lines.push(`*Fulfilment:* ${fType}`);
        if (fType === "Pickup") {
          lines.push(`*Pickup Location:* ${pickupAddr}`);
          if (orderObj.address) lines.push(`*Customer Note/Landmark:* ${orderObj.address}`);
        } else if (orderObj.address) {
          lines.push(`*Delivery Address:* ${orderObj.address}`);
        }
        if (orderObj.pickupDate || orderObj.pickupTime) {
          lines.push(`*Preferred Slot:* ${orderObj.pickupDate || ""} ${orderObj.pickupTime || ""}`.trim());
        }
        lines.push(`*Customer:* ${orderObj.customerName} (${orderObj.customerPhone})`);
        lines.push(`*Payment:* ${orderObj.paymentMethod === "upi" ? "Direct UPI" : "Pay on Confirmation"}${orderObj.upiRef ? " (Ref: " + orderObj.upiRef + ")" : ""}`);
        if (orderObj.isJain) lines.push("*Dietary:* Jain Food (No Onion / No Garlic)");
        if (orderObj.note) lines.push(`*Note:* ${orderObj.note}`);
      } else {
        const fType = state.fulfilmentType === "pickup" ? "Pickup" : "Delivery";
        lines.push(`*Fulfilment:* ${fType}`);
        const cName = $("custNameInput") ? $("custNameInput").value.trim() : "";
        const cPhone = $("custPhoneInput") ? $("custPhoneInput").value.trim() : "";
        const cAddr = $("custAddrInput") ? $("custAddrInput").value.trim() : "";
        const pDate = $("pickupDateInput") ? $("pickupDateInput").value : "";
        const pTime = $("pickupTimeInput") ? $("pickupTimeInput").value : "";
        if (fType === "Pickup") {
          lines.push(`*Pickup Location:* ${pickupAddr}`);
          if (cAddr) lines.push(`*Landmark/Note:* ${cAddr}`);
        } else if (cAddr) {
          lines.push(`*Delivery Address:* ${cAddr}`);
        }
        if (pDate || pTime) lines.push(`*Preferred Slot:* ${pDate} ${pTime}`.trim());
        if (cName) lines.push(`*Customer Name:* ${cName}`);
        if (cPhone) lines.push(`*Mobile No.:* ${cPhone}`);
        if ($("jainOrderCheckbox") && $("jainOrderCheckbox").checked) lines.push("*Dietary:* Jain Food (No Onion / No Garlic)");
        const note = $("customNoteInput") ? $("customNoteInput").value.trim() : "";
        if (note) lines.push(`*Note:* ${note}`);
      }
      lines.push("\nPlease confirm availability & timing.");
      return lines.join("\n");
    }

    /* ==================== ADMIN PORTAL RENDERING ==================== */
    function renderAdminAuthBox() {
      const title = $("adminAuthTitle");
      const sub = $("adminAuthSubtitle");
      const confirmWrap = $("adminSetupConfirmWrap");
      const submitBtn = $("adminLoginSubmitBtn");
      if (!title) return;
      if (state.cloudConnected && state.setupRequired) {
        title.textContent = "First-Time Admin Passcode Setup";
        sub.textContent = "Enter your Vercel ADMIN_SETUP_TOKEN and create a strong private passcode (10+ characters) to secure your Kitchen Admin Portal, or set ADMIN_PASSCODE directly in Vercel Environment Variables.";
        confirmWrap.style.display = "flex";
        submitBtn.textContent = "Create Passcode & Unlock →";
      } else {
        title.textContent = "Kitchen Owner Login";
        sub.textContent = state.cloudConnected
          ? "Sign in with your private Kitchen Admin Passcode (protected by server-side rate limiting & signed HttpOnly session cookies)."
          : "Local preview mode: connect Upstash Redis & set ADMIN_PASSCODE in Vercel for live cloud security.";
        confirmWrap.style.display = "none";
        submitBtn.textContent = "Sign In Securely →";
      }
    }

    function renderAdmin() {
      updateDbBadge();
      applyBusinessSettingsUi();
      renderAdminAuthBox();
      $("adminLockBox").style.display = state.adminUnlocked ? "none" : "block";
      $("adminDashboard").style.display = state.adminUnlocked ? "block" : "none";
      $("adminLogoutBtn").style.display = state.adminUnlocked ? "inline-flex" : "none";
      if (!state.adminUnlocked) return;

      const orders = state.orders.map(o => ({
        ...o,
        orderStatus: o.orderStatus || o.status || "Pending",
        paymentStatus: o.paymentStatus || (o.paymentMethod === "cod" ? "Pay on Confirmation" : (o.upiRef ? "Pending Verification" : "Awaiting Payment"))
      }));

      const totalOrders = orders.length;
      const activeOrders = orders.filter(o => ["Pending", "Confirmed", "Preparing", "Ready for Pickup"].includes(o.orderStatus)).length;
      const verifiedRev = orders.filter(o => o.orderStatus !== "Cancelled" && o.paymentStatus === "Verified").reduce((s, o) => s + Number(o.total || 0), 0);
      const pendingVerifyCount = orders.filter(o => o.paymentStatus === "Pending Verification").length;

      $("adminKpis").innerHTML = `
        <div class="kpi-card"><div class="kpi-label">Total Orders</div><div class="kpi-value">${totalOrders}</div></div>
        <div class="kpi-card"><div class="kpi-label">Active Queue</div><div class="kpi-value">${activeOrders}</div></div>
        <div class="kpi-card"><div class="kpi-label">Verified Revenue</div><div class="kpi-value">₹${verifiedRev}</div></div>
        <div class="kpi-card"><div class="kpi-label">UPI To Verify</div><div class="kpi-value">${pendingVerifyCount}</div></div>
      `;

      document.querySelectorAll("[data-admin-tab]").forEach(btn => {
        const active = btn.dataset.adminTab === state.adminTab;
        btn.classList.toggle("active", active);
        btn.setAttribute("aria-selected", active ? "true" : "false");
      });

      const panel = $("adminTabContent");
      if (state.adminTab === "orders") {
        const filtered = orders.filter(o => {
          if (state.orderFilter === "pending-verify" && o.paymentStatus !== "Pending Verification") return false;
          if (state.orderFilter === "active" && !["Pending", "Confirmed", "Preparing", "Ready for Pickup"].includes(o.orderStatus)) return false;
          if (state.orderFilter === "completed" && !["Picked up", "Delivered", "Completed"].includes(o.orderStatus)) return false;
          if (state.orderSearch) {
            const q = state.orderSearch.toLowerCase();
            const hay = `${o.id} ${o.customerName} ${o.customerPhone} ${o.upiRef || ""}`.toLowerCase();
            if (!hay.includes(q)) return false;
          }
          return true;
        });

        const filterBar = `
          <div style="display:flex; gap:0.6rem; flex-wrap:wrap; margin-bottom:1rem; align-items:center;">
            <input id="adminOrderSearch" type="search" class="admin-input" style="max-width:260px;" placeholder="Search ID, name, mobile, UTR..." value="${escapeHtml(state.orderSearch)}">
            <select id="adminOrderFilter" class="admin-input" style="width:auto;">
              <option value="all" ${state.orderFilter === "all" ? "selected" : ""}>All Orders (${orders.length})</option>
              <option value="active" ${state.orderFilter === "active" ? "selected" : ""}>Active Queue (${activeOrders})</option>
              <option value="pending-verify" ${state.orderFilter === "pending-verify" ? "selected" : ""}>Pending UPI Verification (${pendingVerifyCount})</option>
              <option value="completed" ${state.orderFilter === "completed" ? "selected" : ""}>Completed</option>
            </select>
          </div>`;

        if (!filtered.length) {
          panel.innerHTML = filterBar + `<div class="empty-state">No matching orders found.</div>`;
          return;
        }
        panel.innerHTML = filterBar + filtered.map(o => `
          <div class="order-card">
            <div>
              <div style="display:flex; align-items:center; gap:0.45rem; flex-wrap:wrap; margin-bottom:0.35rem;">
                <strong style="font-family:var(--serif); font-size:1.15rem; color:var(--maroon);">#${escapeHtml(o.id)}</strong>
                <span class="status-badge st-${o.orderStatus.replace(/\s+/g, "-")}">${escapeHtml(o.orderStatus)}</span>
                ${paymentBadgeHtml(o.paymentStatus)}
                <span style="font-size:0.74rem; color:var(--muted);">${escapeHtml(o.time)}</span>
              </div>
              <div style="font-size:0.86rem; font-weight:700;">${escapeHtml(o.customerName)} &bull; ${escapeHtml(o.customerPhone)}</div>
              ${o.address ? `<div style="font-size:0.8rem; color:var(--muted);">${escapeHtml(o.address)}</div>` : ""}
              ${(o.pickupDate || o.pickupTime) ? `<div style="font-size:0.79rem; font-weight:700; color:var(--maroon); margin-top:0.2rem;">Pickup/Delivery: ${escapeHtml(o.pickupDate || "TBD")} ${escapeHtml(o.pickupTime || "")}</div>` : ""}
              <div style="margin-top:0.45rem; font-size:0.83rem;">
                ${(o.items || []).map(it => `• ${escapeHtml(it.name)} (${escapeHtml(it.variantLabel || it.label || "")}) × ${it.qty} = ₹${Number(it.lineTotal || (it.qty * it.price))}`).join("<br>")}
              </div>
              ${o.isJain ? `<div style="margin-top:0.35rem; font-size:0.77rem; font-weight:700; color:var(--olive);">✓ Jain Food Requested</div>` : ""}
              ${o.note ? `<div style="margin-top:0.25rem; font-size:0.78rem; color:var(--muted);">Note: ${escapeHtml(o.note)}</div>` : ""}
            </div>
            <div style="display:flex; flex-direction:column; gap:0.45rem; align-items:flex-end;">
              <div style="font-size:1.22rem; font-weight:800; color:var(--maroon);">₹${o.total}</div>
              <div style="font-size:0.77rem; color:var(--muted); text-align:right;">
                Method: <strong>${o.paymentMethod === "upi" ? "Direct UPI" : "Pay on Confirmation"}</strong>
                ${o.upiRef ? `<br>UTR: <strong style="color:var(--maroon);">${escapeHtml(o.upiRef)}</strong>` : ""}
              </div>
              <label style="font-size:0.7rem; color:var(--muted); display:flex; flex-direction:column; align-items:flex-end; gap:2px;">Order Status
                <select class="admin-input" style="width:auto; padding:0.35rem 0.6rem; font-size:0.78rem;" data-order-status="${escapeHtml(o.id)}">
                  ${["Pending", "Confirmed", "Preparing", "Ready for Pickup", "Picked up", "Delivered", "Cancelled"].map(st => `<option value="${st}" ${o.orderStatus === st ? "selected" : ""}>${st}</option>`).join("")}
                </select>
              </label>
              <label style="font-size:0.7rem; color:var(--muted); display:flex; flex-direction:column; align-items:flex-end; gap:2px;">Payment Status
                <select class="admin-input" style="width:auto; padding:0.35rem 0.6rem; font-size:0.78rem;" data-payment-status="${escapeHtml(o.id)}">
                  ${["Awaiting Payment", "Pending Verification", "Verified", "Failed", "Pay on Confirmation"].map(st => `<option value="${st}" ${o.paymentStatus === st ? "selected" : ""}>${st}</option>`).join("")}
                </select>
              </label>
              <div style="display:flex; gap:0.4rem; flex-wrap:wrap; justify-content:flex-end;">
                ${o.paymentStatus !== "Verified" && o.paymentMethod === "upi" ? `<button type="button" class="btn-sm on" data-verify-pay="${escapeHtml(o.id)}">✓ Verify UPI</button>` : ""}
                <a class="btn-sm" style="text-decoration:none;" target="_blank" rel="noopener" href="https://wa.me/91${String(o.customerPhone || "").replace(/\D/g, "").slice(-10)}?text=${encodeURIComponent(`Namaste ${o.customerName}! 🙏 Update for your *Suvi's Crazy Kitchen* Order *#${o.id}*:\n• Order Status: *${o.orderStatus}*\n• Payment Status: *${o.paymentStatus}*\n• Private Tracking Link: ${getCanonicalSiteUrl()}/track-order${o.trackingToken ? `?t=${encodeURIComponent(o.trackingToken)}` : ""}`)}">Share Tracking Link</a>
                <button type="button" class="btn-sm off" data-del-order="${escapeHtml(o.id)}">Delete</button>
              </div>
            </div>
          </div>
        `).join("");
      } else if (state.adminTab === "queue") {
        const queueOrders = orders.filter(o => ["Pending", "Confirmed", "Preparing", "Ready for Pickup"].includes(o.orderStatus));
        if (!queueOrders.length) {
          panel.innerHTML = `<div class="empty-state">Kitchen preparation queue is clear!</div>`;
          return;
        }
        panel.innerHTML = `<h3 style="font-family:var(--serif); color:var(--maroon); margin:0 0 0.8rem;">Active Kitchen Preparation Queue (${queueOrders.length})</h3>` + queueOrders.map(o => `
          <div class="queue-card ${o.isJain ? "jain" : ""}">
            <div style="display:flex; justify-content:space-between; flex-wrap:wrap; gap:0.5rem; margin-bottom:0.45rem;">
              <div>
                <strong style="font-family:var(--serif); font-size:1.1rem; color:var(--maroon);">#${escapeHtml(o.id)} — ${escapeHtml(o.customerName)}</strong>
                ${o.isJain ? `<span class="pay-badge pay-verified" style="margin-left:0.4rem;">JAIN</span>` : ""}
              </div>
              <div style="display:flex; gap:0.4rem; align-items:center;">
                <span class="status-badge st-${o.orderStatus.replace(/\s+/g, "-")}">${escapeHtml(o.orderStatus)}</span>
                ${paymentBadgeHtml(o.paymentStatus)}
              </div>
            </div>
            <div style="font-size:0.84rem; margin-bottom:0.45rem;">
              ${(o.items || []).map(it => `<strong>${it.qty}×</strong> ${escapeHtml(it.name)} (${escapeHtml(it.variantLabel || it.label || "")})`).join(" &nbsp;|&nbsp; ")}
            </div>
            ${(o.pickupDate || o.pickupTime) ? `<div style="font-size:0.8rem; color:var(--maroon); font-weight:700;">Slot: ${escapeHtml(o.pickupDate || "Today")} ${escapeHtml(o.pickupTime || "")}</div>` : ""}
            ${o.note ? `<div style="font-size:0.8rem; color:#8A5200; margin-top:0.2rem;"><strong>Chef Note:</strong> ${escapeHtml(o.note)}</div>` : ""}
            <div style="display:flex; gap:0.45rem; flex-wrap:wrap; margin-top:0.65rem;">
              <button type="button" class="btn-sm" data-quick-status="${escapeHtml(o.id)}" data-next-st="Confirmed">Mark Confirmed</button>
              <button type="button" class="btn-sm" data-quick-status="${escapeHtml(o.id)}" data-next-st="Preparing">Start Preparing</button>
              <button type="button" class="btn-sm on" data-quick-status="${escapeHtml(o.id)}" data-next-st="Ready for Pickup">Ready for Pickup</button>
              ${o.fulfilmentType === "pickup" ? `<button type="button" class="btn-sm on" data-quick-status="${escapeHtml(o.id)}" data-next-st="Picked up">Mark Picked up</button>` : `<button type="button" class="btn-sm on" data-quick-status="${escapeHtml(o.id)}" data-next-st="Delivered">Mark Delivered</button>`}
            </div>
          </div>
        `).join("");
      } else if (state.adminTab === "analytics") {
        const nonCancelled = orders.filter(o => o.orderStatus !== "Cancelled");
        const grossRev = nonCancelled.reduce((s, o) => s + Number(o.total || 0), 0);
        const avgOrder = nonCancelled.length ? Math.round(grossRev / nonCancelled.length) : 0;
        const dishCounts = {};
        const custCounts = {};
        nonCancelled.forEach(o => {
          const cKey = `${o.customerName} (${o.customerPhone})`;
          custCounts[cKey] = (custCounts[cKey] || 0) + 1;
          (o.items || []).forEach(it => {
            dishCounts[it.name] = (dishCounts[it.name] || 0) + Number(it.qty || 1);
          });
        });
        const topDishes = Object.entries(dishCounts).sort((a, b) => b[1] - a[1]).slice(0, 6);
        const topCustomers = Object.entries(custCounts).sort((a, b) => b[1] - a[1]).slice(0, 6);

        panel.innerHTML = `
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.6rem; margin-bottom:1rem;">
            <h3 style="font-family:var(--serif); color:var(--maroon); margin:0;">Live Sales Analytics &amp; Exports</h3>
            <div style="display:flex; gap:0.5rem; flex-wrap:wrap;">
              <button type="button" id="exportCsvBtn" class="btn-primary" style="padding:0.5rem 1rem; font-size:0.82rem;">↓ Export Orders CSV</button>
              <button type="button" id="exportBackupBtn" class="btn-secondary" style="padding:0.5rem 1rem; font-size:0.82rem;">↓ Download JSON Backup</button>
            </div>
          </div>
          <div class="analytics-grid">
            <div class="analytics-box">
              <h4>Revenue Summary</h4>
              <p style="font-size:0.85rem; margin:0.25rem 0;">Gross Active Revenue: <strong>₹${grossRev}</strong></p>
              <p style="font-size:0.85rem; margin:0.25rem 0;">Verified UPI Revenue: <strong style="color:#196134;">₹${verifiedRev}</strong></p>
              <p style="font-size:0.85rem; margin:0.25rem 0;">Average Order Value: <strong>₹${avgOrder}</strong></p>
              <p style="font-size:0.85rem; margin:0.25rem 0;">Completed Orders: <strong>${orders.filter(o => o.orderStatus === "Completed").length}</strong> / ${totalOrders}</p>
            </div>
            <div class="analytics-box">
              <h4>Top Ordered Dishes</h4>
              ${topDishes.length ? topDishes.map(([d, c]) => `<div style="display:flex; justify-content:space-between; font-size:0.84rem; padding:0.2rem 0; border-bottom:1px dashed var(--line);"><span>${escapeHtml(d)}</span><strong>${c} pcs</strong></div>`).join("") : `<div style="font-size:0.82rem; color:var(--muted);">No order data yet.</div>`}
            </div>
            <div class="analytics-box">
              <h4>Customer Order History</h4>
              ${topCustomers.length ? topCustomers.map(([cust, cnt]) => `<div style="display:flex; justify-content:space-between; font-size:0.83rem; padding:0.2rem 0; border-bottom:1px dashed var(--line);"><span>${escapeHtml(cust)}</span><strong>${cnt} order${cnt > 1 ? "s" : ""}</strong></div>`).join("") : `<div style="font-size:0.82rem; color:var(--muted);">No customers yet.</div>`}
            </div>
          </div>
        `;
      } else if (state.adminTab === "menu-mgr") {
        const catOptions = state.menu.map(c => `<option value="${c.id}">${escapeHtml(c.name)}</option>`).join("");
        let rowsHtml = "";
        for (const cat of state.menu) {
          rowsHtml += `<h4 style="font-family:var(--serif); color:var(--maroon); margin:1.1rem 0 0.4rem; border-bottom:1px solid var(--line); padding-bottom:0.25rem;">${escapeHtml(cat.name)}</h4>`;
          for (const it of cat.items) {
            const avail = it.available !== false;
            const vChips = it.variants.map((vr, idx) => `
              <span class="price-edit-chip">
                ${escapeHtml(vr.label)}: ₹
                <input type="number" min="1" value="${vr.price}" data-edit-price-cat="${cat.id}" data-edit-price-item="${it.id}" data-edit-price-vidx="${idx}">
              </span>
            `).join("");
            rowsHtml += `
              <div class="admin-menu-row">
                <div>
                  <strong style="color:var(--maroon);">${escapeHtml(it.name)}</strong>
                  <div style="font-size:0.77rem; color:var(--muted);">${escapeHtml(it.note || "")}</div>
                </div>
                <div style="display:flex; flex-wrap:wrap; align-items:center; gap:0.45rem;">
                  ${vChips}
                  <button type="button" class="btn-sm ${avail ? "on" : "off"}" data-toggle-avail-cat="${cat.id}" data-toggle-avail-item="${it.id}">${avail ? "In Stock" : "Sold Out"}</button>
                </div>
              </div>
            `;
          }
        }
        panel.innerHTML = `
          <h3 style="font-family:var(--serif); color:var(--maroon); margin:0 0 0.75rem;">Add a New Dish</h3>
          <form id="adminAddDishForm">
            <div class="admin-form-grid">
              <select id="newDishCat" class="admin-input">${catOptions}</select>
              <input id="newDishName" type="text" class="admin-input" placeholder="Dish Name (e.g., Paneer Butter Masala)" required>
              <input id="newDishLabel" type="text" class="admin-input" placeholder="Portion (e.g., 500 gm / Plate)" required>
              <input id="newDishPrice" type="number" min="1" class="admin-input" placeholder="Price in ₹" required>
            </div>
            <div style="display:flex; gap:0.6rem; flex-wrap:wrap; margin-bottom:1.2rem;">
              <input id="newDishNote" type="text" class="admin-input" style="flex:1; min-width:220px;" placeholder="Short description (optional)">
              <button type="submit" class="btn-primary" style="padding:0.62rem 1.3rem;">+ Add Dish to Live Menu</button>
            </div>
          </form>
          <h3 style="font-family:var(--serif); color:var(--maroon); margin:0.5rem 0 0.4rem;">Edit Live Prices &amp; Availability</h3>
          ${rowsHtml}
        `;
      } else if (state.adminTab === "enquiries") {
        if (!state.enquiries.length) {
          panel.innerHTML = `<div class="empty-state">No party enquiries logged yet. Submissions from the <strong>Party Orders</strong> page will appear here.</div>`;
          return;
        }
        panel.innerHTML = state.enquiries.map((en, idx) => `
          <div class="order-card">
            <div>
              <strong style="font-family:var(--serif); font-size:1.12rem; color:var(--maroon);">${escapeHtml(en.name)} (${escapeHtml(en.phone)})</strong>
              <div style="font-size:0.82rem; color:var(--muted); margin:0.2rem 0;">${escapeHtml(en.occasion)} &bull; Guests: ${escapeHtml(en.guests)}</div>
              <div style="font-size:0.84rem;">Dishes: ${escapeHtml(en.dishes)}</div>
            </div>
            <div style="display:flex; flex-direction:column; gap:0.4rem; align-items:flex-end;">
              <span style="font-size:0.76rem; color:var(--muted);">${escapeHtml(en.time)}</span>
              <select class="admin-input" style="width:auto; padding:0.32rem 0.55rem; font-size:0.78rem;" data-enq-status="${escapeHtml(en.id || "")}" data-enq-idx="${idx}">
                ${["New", "Contacted", "Confirmed", "Closed"].map(st => `<option value="${st}" ${(en.status || "New") === st ? "selected" : ""}>${st}</option>`).join("")}
              </select>
              <a class="btn-sm" style="text-decoration:none;" target="_blank" rel="noopener" href="https://wa.me/91${String(en.phone || "").replace(/\D/g, "").slice(-10)}?text=${encodeURIComponent(`Hello ${en.name}, thank you for your Party Order enquiry for ${en.occasion} at Suvi's Crazy Kitchen!`)}">Reply on WhatsApp</a>
            </div>
          </div>
        `).join("");
      } else if (state.adminTab === "settings") {
        panel.innerHTML = `
          <h3 style="font-family:var(--serif); color:var(--maroon); margin:0 0 0.9rem;">Business, UPI &amp; Holiday Settings</h3>
          <form id="adminSettingsForm" style="display:flex; flex-direction:column; gap:0.85rem; max-width:580px;">
            <div>
              <label class="contact-label">UPI ID (live QR &amp; GPay/PhonePe links)</label>
              <input id="setUpiId" type="text" class="admin-input" value="${escapeHtml(state.settings.upiId)}" required>
            </div>
            <div>
              <label class="contact-label">UPI Payee Display Name</label>
              <input id="setPayeeName" type="text" class="admin-input" value="${escapeHtml(state.settings.payeeName)}" required>
            </div>
            <div>
              <label class="contact-label">WhatsApp Number (with 91 country code)</label>
              <input id="setWaPhone" type="text" class="admin-input" value="${escapeHtml(state.settings.whatsappPhone)}" required>
            </div>
            <div class="pickup-row">
              <div>
                <label class="contact-label">Business Hours</label>
                <input id="setHours" type="text" class="admin-input" value="${escapeHtml(state.settings.businessHours || DEFAULT_SETTINGS.businessHours)}">
              </div>
              <div>
                <label class="contact-label">Pre-Order Lead Time (Hours)</label>
                <input id="setLeadHours" type="number" min="1" max="72" class="admin-input" value="${Number(state.settings.preOrderLeadHours || 4)}">
              </div>
            </div>
            <div>
              <label class="contact-label">Top Announcement Ribbon</label>
              <input id="setNotice" type="text" class="admin-input" value="${escapeHtml(state.settings.notice)}">
            </div>
            <div>
              <label class="contact-label">Holiday / Special Closure Banner (leave blank when open normally)</label>
              <input id="setHoliday" type="text" class="admin-input" placeholder="e.g., Closed on Sunday for family occasion — pre-orders open for Monday" value="${escapeHtml(state.settings.holidayNotice || "")}">
            </div>
            <label class="jain-check">
              <input id="setKitchenOpen" type="checkbox" ${state.settings.isOpen ? "checked" : ""}>
              <span>Kitchen is currently Accepting New Pre-Orders</span>
            </label>
            <button type="submit" class="btn-primary" style="align-self:flex-start;">Save Business Settings</button>
          </form>

          <div style="margin-top:1.8rem; padding-top:1.2rem; border-top:1px solid var(--line); max-width:580px;">
            <h4 style="font-family:var(--serif); color:var(--maroon); margin:0 0 0.5rem;">Change Admin Passcode</h4>
            <p style="font-size:0.78rem; color:var(--muted); margin:0 0 0.7rem;">Stored as a salted scrypt hash in Redis (or override anytime via Vercel <code>ADMIN_PASSCODE</code> env var). Updating passcode signs out all other admin sessions.</p>
            <form id="changePasscodeForm" style="display:flex; flex-direction:column; gap:0.6rem;">
              <input id="currentAdminPasscode" type="password" class="admin-input" placeholder="Current admin passcode" autocomplete="current-password" required>
              <div style="display:flex; gap:0.6rem; flex-wrap:wrap;">
                <input id="newAdminPasscode" type="password" minlength="10" class="admin-input" style="flex:1; min-width:220px;" placeholder="New passcode (min. 10 characters)" autocomplete="new-password" required>
                <button type="submit" class="btn-secondary">Update Passcode</button>
              </div>
            </form>
            <div style="margin-top:1rem; padding-top:0.85rem; border-top:1px dashed var(--line-strong); display:flex; align-items:center; justify-content:space-between; gap:0.75rem; flex-wrap:wrap;">
              <span style="font-size:0.77rem; color:var(--muted);">Need to immediately sign out all phones &amp; browsers?</span>
              <button type="button" id="revokeAllSessionsBtn" class="btn-sm off">Sign Out All Devices</button>
            </div>
          </div>
        `;
      }
    }

    function openDrawer() {
      $("orderReceiptView").style.display = "none";
      $("checkoutMainView").style.display = "block";
      $("drawerFootBar").style.display = "flex";
      $("cartBackdrop").classList.add("open");
      $("cartBackdrop").setAttribute("aria-hidden", "false");
      renderCartUI();
    }
    function closeDrawer() {
      $("cartBackdrop").classList.remove("open");
      $("cartBackdrop").setAttribute("aria-hidden", "true");
    }

    function renderAll() {
      renderSettingsUI();
      renderHomeCategories();
      renderCategoryTabs();
      renderMenu();
      renderCartUI();
      renderAdmin();
    }

    /* ==================== EVENT LISTENERS ==================== */
    document.addEventListener("click", (e) => {
      const routeLink = e.target.closest("[data-route]");
      if (routeLink) {
        e.preventDefault();
        navigateTo(routeLink.dataset.route, { cat: routeLink.dataset.openCat || (routeLink.dataset.route === "menu" ? "all" : undefined) });
        return;
      }
      const homeCatBtn = e.target.closest("[data-open-menu-cat]");
      if (homeCatBtn) {
        navigateTo("menu", { cat: homeCatBtn.dataset.openMenuCat });
      }
    });

    function parseCurrentRoute() {
      const rawHash = String(window.location.hash || "");
      if (rawHash.startsWith("#/")) {
        const cleaned = rawHash.replace(/^#\/?/, "");
        const [pathPart, queryPart] = cleaned.split("?");
        const params = new URLSearchParams(queryPart || "");
        const page = VALID_PAGES.includes(pathPart) ? pathPart : "home";
        return { page, trackToken: params.get("t") || "", fromLegacyHash: true };
      }
      const cleanPath = String(window.location.pathname || "/").replace(/^\/+|\/+$/g, "");
      const page = (!cleanPath || cleanPath === "home") ? "home" : (VALID_PAGES.includes(cleanPath) ? cleanPath : "home");
      const params = new URLSearchParams(window.location.search || "");
      return { page, trackToken: params.get("t") || "", fromLegacyHash: false };
    }

    window.addEventListener("popstate", () => {
      const parsed = parseCurrentRoute();
      navigateTo(parsed.page, { trackToken: parsed.trackToken, fromPopstate: true });
    });

    window.addEventListener("hashchange", () => {
      const parsed = parseCurrentRoute();
      navigateTo(parsed.page, { trackToken: parsed.trackToken, replace: parsed.fromLegacyHash });
    });

    function syncRestoredCartControls() {
      if ($("jainOrderCheckbox")) $("jainOrderCheckbox").checked = Boolean(state.cartIsJain);
      if ($("customNoteInput")) $("customNoteInput").value = state.cartNote || "";
    }

    if ($("jainOrderCheckbox")) {
      $("jainOrderCheckbox").addEventListener("change", (e) => {
        state.cartIsJain = Boolean(e.target.checked);
        state.idempotencyKey = "";
        saveCartState();
        syncWhatsAppOrderLink();
      });
    }
    if ($("customNoteInput")) {
      $("customNoteInput").addEventListener("input", (e) => {
        state.cartNote = String(e.target.value || "").slice(0, 300);
        state.idempotencyKey = "";
        saveCartState();
        syncWhatsAppOrderLink();
      });
    }
    ["custNameInput", "custPhoneInput", "custAddrInput"].forEach(id => {
      if ($(id)) $(id).addEventListener("input", () => syncWhatsAppOrderLink());
    });
    if ($("pickupDateInput")) {
      $("pickupDateInput").addEventListener("change", () => { refreshPickupSlotOptions(); syncWhatsAppOrderLink(); });
    }
    if ($("pickupTimeInput")) {
      $("pickupTimeInput").addEventListener("change", () => syncWhatsAppOrderLink());
    }
    if ($("orderOnWhatsAppLink")) {
      $("orderOnWhatsAppLink").addEventListener("click", (e) => {
        const { entries } = getCartTotals();
        if (!entries.length) {
          e.preventDefault();
          showToast("Please add at least one dish first!");
          return;
        }
        syncWhatsAppOrderLink();
      });
    }
    window.addEventListener("pagehide", saveCartState);
    document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") saveCartState(); });
    window.addEventListener("pageshow", () => {
      const fresh = loadCartState();
      state.cart = fresh.items;
      state.cartIsJain = fresh.isJain;
      state.cartNote = fresh.note;
      state.idempotencyKey = fresh.pendingSubmissionKey;
      syncRestoredCartControls();
      refreshPickupSlotOptions();
      renderCartUI();
      renderMenu();
      updateRecentOrderButtons();
    });

    $("categoryTabs").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-cat]");
      if (!btn) return;
      state.activeCat = btn.dataset.cat;
      renderCategoryTabs();
      renderMenu();
    });

    $("menuSearchInput").addEventListener("input", (e) => { state.search = e.target.value; renderMenu(); });
    $("showPricesToggle").addEventListener("change", (e) => { state.showPrices = e.target.checked; renderMenu(); });

    $("menuContainer").addEventListener("click", (e) => {
      const vBtn = e.target.closest("[data-select-item]");
      if (vBtn) { state.selectedVariant[vBtn.dataset.selectItem] = Number(vBtn.dataset.vidx); renderMenu(); return; }
      const addBtn = e.target.closest("[data-add-item]");
      if (addBtn) {
        const item = findItemById(addBtn.dataset.addItem);
        if (item) addToCart(item, item.variants[Math.min(getVariantIdx(item.id), item.variants.length - 1)]);
        return;
      }
      const qBtn = e.target.closest("[data-qty-key]");
      if (qBtn) updateQty(qBtn.dataset.qtyKey, Number(qBtn.dataset.delta));
    });

    $("cartItemsList").addEventListener("click", (e) => {
      const qBtn = e.target.closest("[data-qty-key]");
      if (qBtn) updateQty(qBtn.dataset.qtyKey, Number(qBtn.dataset.delta));
    });

    $("quickAddPuddingBtn").addEventListener("click", () => {
      const item = findItemById("gulab-jamun-pudding");
      if (item) {
        state.selectedVariant[item.id] = 1;
        addToCart(item, item.variants[1]);
        openDrawer();
      }
    });

    $("openCartNavBtn").addEventListener("click", openDrawer);
    $("openCartFloatBtn").addEventListener("click", openDrawer);
    $("closeCartBtn").addEventListener("click", closeDrawer);
    $("cartBackdrop").addEventListener("click", (e) => { if (e.target === $("cartBackdrop")) closeDrawer(); });

    $("payUpiBtn").addEventListener("click", () => { state.paymentMethod = "upi"; renderCartUI(); });
    $("payLaterBtn").addEventListener("click", () => { state.paymentMethod = "later"; renderCartUI(); });
    function syncFulfilmentUi() {
      const isPickup = state.fulfilmentType === "pickup";
      if ($("fulfilDeliveryBtn")) $("fulfilDeliveryBtn").classList.toggle("active", !isPickup);
      if ($("fulfilPickupBtn")) $("fulfilPickupBtn").classList.toggle("active", isPickup);
      if ($("pickupAddressNotice")) $("pickupAddressNotice").style.display = isPickup ? "block" : "none";
      if ($("pickupAddressText")) $("pickupAddressText").textContent = (state.settings && state.settings.pickupAddress) || "Pristine Prolife Phase 1, Wakad, Pune";
      if ($("custAddrLabel")) $("custAddrLabel").textContent = isPickup ? "Landmark / Flat Note (Optional for Pickup)" : "Full Delivery Address *";
      if ($("custAddrInput")) {
        $("custAddrInput").required = !isPickup;
        $("custAddrInput").placeholder = isPickup
          ? "Optional note (e.g., arriving at gate, flat number)"
          : "Flat No., Wing, Society & Landmark (e.g., Pristine Prolife Phase 1, Wakad)";
      }
      syncWhatsAppOrderLink();
    }
    if ($("fulfilDeliveryBtn") && $("fulfilPickupBtn")) {
      $("fulfilDeliveryBtn").addEventListener("click", () => { state.fulfilmentType = "delivery"; syncFulfilmentUi(); });
      $("fulfilPickupBtn").addEventListener("click", () => { state.fulfilmentType = "pickup"; syncFulfilmentUi(); });
    }

    function copyText(text, okMsg) {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(() => showToast(okMsg)).catch(() => fallbackCopy(text, okMsg));
      } else {
        fallbackCopy(text, okMsg);
      }
    }
    function fallbackCopy(text, okMsg) {
      const ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand("copy"); showToast(okMsg); } catch (_) { showToast("Could not copy automatically."); }
      document.body.removeChild(ta);
    }

    $("copyUpiBtn").addEventListener("click", () => copyText(state.settings.upiId, "UPI ID copied!"));

    $("placeDirectOrderBtn").addEventListener("click", async () => {
      if (state.submittingOrder) return;
      const { entries, total } = getCartTotals();
      if (!entries.length) { showToast("Please add at least one dish first!"); return; }

      const name = $("custNameInput").value.trim();
      const phone = $("custPhoneInput").value.trim();
      const addr = $("custAddrInput").value.trim();
      const isPickup = state.fulfilmentType === "pickup";
      if (!name || phone.replace(/\D/g, "").length < 10) {
        showToast("Please enter your Name and a valid 10-digit Mobile Number!");
        return;
      }
      if (!isPickup && addr.length < 5) {
        showToast("Please enter your Full Delivery Address!");
        return;
      }

      const pickupDate = $("pickupDateInput") ? $("pickupDateInput").value : "";
      const pickupTime = $("pickupTimeInput") ? $("pickupTimeInput").value : "";
      const validSlots = getValidSlotsForDate(pickupDate);
      if (!pickupDate || !pickupTime || !validSlots.some(s => s.label === pickupTime)) {
        refreshPickupSlotOptions();
        showToast("Please select a valid pickup slot (minimum 4 hours advance notice, before 8:00 PM IST).");
        return;
      }

      if (!state.idempotencyKey) {
        state.idempotencyKey = genIdempotencyKey();
        saveCartState();
      }
      const btn = $("placeDirectOrderBtn");
      state.submittingOrder = true;
      btn.disabled = true;
      btn.textContent = "Submitting Order…";

      const upiRef = $("upiRefInput").value.trim();
      const payMethod = state.paymentMethod === "later" ? "cod" : "upi";
      const clientItems = entries.map(e => ({
        itemId: e.itemId,
        name: e.name,
        variantLabel: e.label,
        label: e.label,
        price: e.price,
        qty: e.qty
      }));

      let finalOrder = {
        customerName: name,
        customerPhone: phone.replace(/\D/g, "").slice(-10),
        address: addr,
        pickupDate,
        pickupTime,
        note: $("customNoteInput").value.trim(),
        isJain: $("jainOrderCheckbox").checked,
        fulfilmentType: state.fulfilmentType || "delivery",
        paymentMethod: payMethod,
        upiRef,
        items: clientItems
      };

      const apiRes = await apiRequest("POST", {
        action: "create_order",
        idempotencyKey: state.idempotencyKey,
        order: finalOrder
      });

      state.submittingOrder = false;
      btn.disabled = false;
      btn.textContent = "Place Order →";

      // Clear cart ONLY after backend confirms the order is saved! Keep cart intact on failure or network error.
      if (!apiRes || !apiRes.connected || !apiRes.ok || !apiRes.order) {
        showToast((apiRes && apiRes.error) || "Could not submit order right now. Your cart has been saved — please try again.");
        return;
      }

      state.cloudConnected = true;
      finalOrder = apiRes.order;
      if (finalOrder.trackingToken) saveRecentTrackingToken(finalOrder.trackingToken);

      clearCartState();
      renderAll();
      updateRecentOrderButtons();

      const payLabel = finalOrder.paymentStatus === "Verified"
        ? "Payment verified"
        : (finalOrder.paymentStatus === "Pending Verification" ? "Pending verification" : finalOrder.paymentStatus);

      $("checkoutMainView").style.display = "none";
      $("drawerFootBar").style.display = "none";
      $("orderReceiptView").style.display = "block";
      $("orderReceiptView").innerHTML = `
        <div class="receipt-box">
          <h4>✓ Order received</h4>
          <p style="font-size:0.84rem; font-weight:700; color:var(--maroon); margin:0 0 0.55rem;">Order Reference: #${escapeHtml(finalOrder.id)}</p>
          <p style="font-size:0.85rem; color:var(--text); margin:0 0 0.6rem;">
            Thank you, <strong>${escapeHtml(finalOrder.customerName)}</strong>! Verified total: <strong>₹${finalOrder.total}</strong>.
          </p>
          <div style="display:flex; gap:0.45rem; flex-wrap:wrap; margin-bottom:0.75rem;">
            <span class="status-badge st-Pending">Order: Order received</span>
            ${paymentBadgeHtml(payLabel)}
          </div>
          <p style="font-size:0.77rem; color:var(--muted); margin:0 0 0.85rem;">
            Order confirmation and payment verification are separate. ${finalOrder.paymentStatus === "Pending Verification" ? "Your UPI UTR is currently pending verification by our kitchen." : "Our kitchen will verify payment directly before marking it Payment verified."}
          </p>
          <div style="display:flex; flex-direction:column; gap:0.55rem;">
            <button type="button" id="receiptTrackBtn" class="btn-primary" style="width:100%;">Track my order →</button>
            <a id="receiptShareWaLink" href="https://wa.me/${escapeHtml(((state.settings && state.settings.whatsappPhone) || "919075312314").replace(/\D/g, "") || "919075312314")}?text=${encodeURIComponent(buildWhatsAppOrderText(finalOrder))}" target="_blank" rel="noopener" class="btn-secondary" style="width:100%; justify-content:center; text-align:center; text-decoration:none;">Share Order on WhatsApp →</a>
            <button type="button" id="receiptCopySummaryBtn" class="btn-sm" style="align-self:center; border:none; background:transparent; text-decoration:underline;">Copy Order Summary</button>
            <button type="button" id="receiptDoneBtn" class="btn-sm" style="border:none; background:transparent; text-decoration:underline;">Continue Browsing</button>
          </div>
        </div>
      `;
      $("receiptDoneBtn").addEventListener("click", closeDrawer);
      $("receiptCopySummaryBtn").addEventListener("click", () => copyText(buildWhatsAppOrderText(finalOrder), "Order summary copied!"));
      $("receiptTrackBtn").addEventListener("click", () => {
        closeDrawer();
        navigateTo("track-order", { trackToken: finalOrder.trackingToken || "" });
      });
      showToast(`Order #${finalOrder.id} received!`);
    });

    $("copyOrderBtn").addEventListener("click", () => {
      const msg = buildWhatsAppOrderText();
      if (!msg) { showToast("Order bag is empty!"); return; }
      copyText(msg, "Order copied to clipboard!");
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && $("cartBackdrop").classList.contains("open")) closeDrawer();
    });

    if ($("openRecentOrderBtn")) {
      $("openRecentOrderBtn").addEventListener("click", () => {
        const tok = getRecentTrackingToken();
        if (tok) navigateTo("track-order", { trackToken: tok });
      });
    }

    if ($("waRecoverTrackLink")) {
      const waPhone = (state.settings && state.settings.whatsappPhone) || "919075312314";
      const recoverMsg = "Namaste Namrata ji, mere Suvi's Crazy Kitchen order ka private tracking link kho gaya hai. Kripya mere is mobile number se match karke mera tracking link share kar dijiye.";
      $("waRecoverTrackLink").href = `https://wa.me/${waPhone}?text=${encodeURIComponent(recoverMsg)}`;
    }

    function renderBrandedReceipt(rcpt) {
      const wrap = $("brandedReceiptWrap");
      const sheet = $("brandedReceiptSheet");
      if (!wrap || !sheet || !rcpt) return;
      const logoImg = document.querySelector(".brand-lockup img");
      const logoSrc = logoImg ? logoImg.getAttribute("src") : "/images/og-preview.png";
      const fmtInr = (n) => "₹" + Number(n || 0).toLocaleString("en-IN");
      const fulfilTimeLabel = rcpt.fulfilmentType === "pickup" ? "Picked Up At (IST)" : "Delivered At (IST)";
      const hasNotes = Boolean(rcpt.isJain || (rcpt.note && rcpt.note.trim()));

      sheet.innerHTML = `
        <svg class="br-botanical" viewBox="0 0 140 170" fill="none" aria-hidden="true">
          <path d="M132 10C106 54 88 94 74 152" stroke="#8A8E68" stroke-width="1.2" stroke-linecap="round"/>
          <path d="M104 54C120 44 124 26 106 18C94 30 94 44 104 54Z" fill="#B2B58F" fill-opacity="0.32" stroke="#8A8E68" stroke-width="0.9"/>
          <path d="M92 86C74 78 68 60 84 48C96 60 98 74 92 86Z" fill="#B2B58F" fill-opacity="0.28" stroke="#8A8E68" stroke-width="0.9"/>
          <path d="M84 118C100 110 106 94 90 84C78 94 76 108 84 118Z" fill="#B2B58F" fill-opacity="0.25" stroke="#8A8E68" stroke-width="0.9"/>
        </svg>
        <div class="br-header">
          <img class="br-logo" src="${logoSrc}" alt="Suvi’s Crazy Kitchen logo">
          <h2 class="br-title">Suvi’s Crazy Kitchen</h2>
          <p class="br-loc">Wakad, Pune</p>
          <p class="br-subtitle">Order Receipt &bull; 100% Pure Veg Homemade Kitchen</p>
        </div>
        <div class="br-meta">
          <div><span class="br-meta-label">Order Reference</span><span class="br-meta-val">#${escapeHtml(rcpt.orderRef)}</span></div>
          <div><span class="br-meta-label">Order Date</span><span class="br-meta-val">${escapeHtml(rcpt.orderDate)}</span></div>
          <div><span class="br-meta-label">Fulfilment Type</span><span class="br-meta-val">${escapeHtml(rcpt.fulfilmentLabel)}</span></div>
          <div><span class="br-meta-label">Selected Slot</span><span class="br-meta-val">${escapeHtml(rcpt.selectedSlot || "—")}</span></div>
          <div><span class="br-meta-label">Status</span><span class="br-meta-val">${escapeHtml(rcpt.orderStatus)}</span></div>
          <div><span class="br-meta-label">${fulfilTimeLabel}</span><span class="br-meta-val">${escapeHtml(rcpt.fulfilledAtIst || "—")}</span></div>
          <div><span class="br-meta-label">Payment Status</span><span class="br-meta-val">${escapeHtml(rcpt.paymentLabel)}</span></div>
          <div><span class="br-meta-label">Kitchen</span><span class="br-meta-val">Pristine Prolife Phase 1, Wakad, Pune</span></div>
        </div>
        <div class="br-section-head">Your Dishes</div>
        <table class="br-table">
          <thead>
            <tr>
              <th style="width:42%;">Dish</th>
              <th style="width:18%;">Portion</th>
              <th class="num" style="width:10%;">Qty</th>
              <th class="num" style="width:15%;">Unit Price</th>
              <th class="num" style="width:15%;">Amount</th>
            </tr>
          </thead>
          <tbody>
            ${(rcpt.items || []).map(it => `
              <tr>
                <td><span class="br-dish-name">${escapeHtml(it.name)}</span></td>
                <td>${escapeHtml(it.portion)}</td>
                <td class="num">${it.qty}</td>
                <td class="num">${fmtInr(it.unitPrice)}</td>
                <td class="num"><strong>${fmtInr(it.lineTotal)}</strong></td>
              </tr>
            `).join("")}
          </tbody>
        </table>
        <div class="br-total-block">
          <div>
            <span class="br-total-label">Grand Total</span>
            <span class="br-total-sub">Payment Status: ${escapeHtml(rcpt.paymentLabel)}</span>
          </div>
          <span class="br-total-amt">${fmtInr(rcpt.total)}</span>
        </div>
        ${hasNotes ? `
          <div class="br-notes">
            ${rcpt.isJain ? `<div><strong>Preference:</strong> Jain Preparation (No Onion / No Garlic)</div>` : ""}
            ${rcpt.note ? `<div><strong>Customisation Note:</strong> ${escapeHtml(rcpt.note)}</div>` : ""}
          </div>
        ` : ""}
        <div class="br-footer">
          <div class="br-footer-rule"></div>
          <p class="br-footer-thanks">Hamari kitchen se aapke ghar tak — thank you for ordering!</p>
          <p class="br-footer-sub">Suvi’s Crazy Kitchen &bull; Pristine Prolife Phase 1, Wakad, Pune &bull; +91 9075312314</p>
        </div>
      `;
      wrap.style.display = "block";
      wrap.scrollIntoView({ behavior: "smooth", block: "start" });
    }

    if ($("printReceiptBtn")) {
      $("printReceiptBtn").addEventListener("click", () => window.print());
    }
    if ($("closeReceiptSheetBtn")) {
      $("closeReceiptSheetBtn").addEventListener("click", () => {
        if ($("brandedReceiptWrap")) $("brandedReceiptWrap").style.display = "none";
      });
    }

    async function loadPrivateTracking(token) {
      const view = $("privateTrackView");
      if (!view) return;
      if (!token || token.length < 16) { view.style.display = "none"; return; }
      view.style.display = "block";
      view.innerHTML = `<div style="font-size:0.85rem; color:var(--muted);">Loading your private order status…</div>`;

      const res = await apiRequest("POST", { action: "track_private", token });
      if (!res || !res.connected || !res.ok || !res.tracking) {
        view.innerHTML = `<div class="empty-state" style="color:#9E1C1C;">${escapeHtml((res && res.error) || "Could not load this private tracking link.")}</div>`;
        return;
      }

      const tr = res.tracking;
      const steps = tr.fulfilmentType === "pickup" ? ["Pending", "Confirmed", "Preparing", "Ready for Pickup", "Picked up"] : ["Pending", "Confirmed", "Preparing", "Ready for Pickup", "Delivered"];
      const curIdx = steps.indexOf(tr.orderStatus);
      const timelineHtml = tr.orderStatus === "Cancelled"
        ? `<div class="pay-badge pay-failed" style="margin:0.8rem 0;">Order Cancelled</div>`
        : `<div class="track-timeline">${steps.map((st, idx) => `<div class="track-step ${idx < curIdx ? "done" : (idx === curIdx ? "current" : "")}">${idx < curIdx ? "✓ " : ""}${st}</div>`).join("")}</div>`;
      const payLabel = tr.paymentLabel || (tr.paymentStatus === "Verified"
        ? "Paid"
        : (tr.paymentStatus === "Pending Verification" ? "Pending verification" : "Payment due"));
      const showUtrForm = tr.paymentMethod === "upi" && tr.paymentStatus !== "Verified" && tr.orderStatus !== "Cancelled";

      view.innerHTML = `
        <div style="background:#FFFBF3; border:1.5px solid var(--line-strong); border-radius:14px; padding:1.15rem;">
          <div style="display:flex; justify-content:space-between; flex-wrap:wrap; gap:0.5rem;">
            <div>
              <div style="font-size:0.7rem; text-transform:uppercase; letter-spacing:0.08em; color:var(--gold); font-weight:800;">Private Order View</div>
              <strong style="font-family:var(--serif); font-size:1.25rem; color:var(--maroon);">Order #${escapeHtml(tr.id)}</strong>
              <div style="font-size:0.78rem; color:var(--muted);">Placed: ${escapeHtml(tr.time)}</div>
            </div>
            <div style="text-align:right;">
              <div style="font-size:1.18rem; font-weight:800; color:var(--maroon);">₹${tr.total}</div>
              ${paymentBadgeHtml(payLabel)}
            </div>
          </div>
          <div style="margin-top:0.55rem; font-size:0.84rem; font-weight:700; color:var(--maroon);">Status: ${escapeHtml(tr.statusLabel || tr.orderStatus)}</div>
          ${timelineHtml}
          ${(tr.pickupDate || tr.pickupTime) ? `<div style="font-size:0.82rem; font-weight:700; color:var(--maroon); margin-bottom:0.45rem;">Pickup Slot: ${escapeHtml(tr.pickupDate || "")} ${escapeHtml(tr.pickupTime || "")}</div>` : ""}
          ${tr.isJain ? `<div style="font-size:0.78rem; font-weight:700; color:#1E562A; margin-bottom:0.35rem;">✓ Jain Preparation Requested (No Onion / No Garlic)</div>` : ""}
          ${tr.note ? `<div style="font-size:0.78rem; color:#8A5200; margin-bottom:0.45rem;"><strong>Customisation Note:</strong> ${escapeHtml(tr.note)}</div>` : ""}
          <div style="font-size:0.83rem; color:var(--text);">
            ${(tr.items || []).map(it => `• ${escapeHtml(it.name)} (${escapeHtml(it.variantLabel || it.label || "")}) × ${it.qty}`).join("<br>")}
          </div>
          ${tr.receiptEligible ? `
            <div style="margin-top:0.9rem; padding-top:0.85rem; border-top:1px solid var(--line); display:flex; gap:0.55rem; flex-wrap:wrap;">
              <button type="button" id="viewFinalReceiptBtn" class="btn-primary" style="padding:0.48rem 1.05rem; font-size:0.82rem;">View receipt</button>
              <button type="button" id="printFinalReceiptBtn" class="btn-secondary" style="padding:0.48rem 1.05rem; font-size:0.82rem;">Print / Save as PDF</button>
            </div>
          ` : `<div style="margin-top:0.75rem; font-size:0.76rem; color:var(--muted);">Final receipt will be available here once your order is ${tr.fulfilmentType === "pickup" ? "marked <strong>Picked up</strong>" : "marked <strong>Delivered</strong>"}.</div>`}
          ${showUtrForm ? `
            <form id="privateUtrForm" style="margin-top:0.9rem; padding-top:0.8rem; border-top:1px dashed var(--line-strong); display:flex; gap:0.55rem; flex-wrap:wrap;">
              <input id="privateUtrInput" type="text" minlength="6" maxlength="35" class="admin-input" style="flex:1; min-width:200px;" placeholder="Enter UPI UTR / Reference No. for verification" required>
              <button type="submit" class="btn-primary" style="padding:0.45rem 1rem; font-size:0.82rem;">Submit UTR</button>
            </form>
          ` : ""}
        </div>
      `;

      if ($("brandedReceiptWrap")) $("brandedReceiptWrap").style.display = "none";

      const openFinalReceipt = async (autoPrint) => {
        const rRes = await apiRequest("POST", { action: "get_receipt", token });
        if (!rRes || !rRes.connected || !rRes.ok || !rRes.receipt) {
          showToast((rRes && rRes.error) || "Final receipt is not available yet.");
          return;
        }
        renderBrandedReceipt(rRes.receipt);
        if (autoPrint) setTimeout(() => window.print(), 180);
      };

      if ($("viewFinalReceiptBtn")) {
        $("viewFinalReceiptBtn").addEventListener("click", () => openFinalReceipt(false));
      }
      if ($("printFinalReceiptBtn")) {
        $("printFinalReceiptBtn").addEventListener("click", () => openFinalReceipt(true));
      }

      if ($("privateUtrForm")) {
        $("privateUtrForm").addEventListener("submit", async (ev) => {
          ev.preventDefault();
          const upiRef = $("privateUtrInput").value.trim();
          const uRes = await apiRequest("POST", { action: "submit_utr", token, upiRef });
          if (uRes && uRes.ok) {
            showToast("UTR submitted! Payment is now Pending verification.");
            loadPrivateTracking(token);
          } else {
            showToast((uRes && uRes.error) || "Could not submit UTR.");
          }
        });
      }
    }

    // Public Mobile-Only Basic Tracking (Privacy-Hardened: Active Kitchen Status ONLY — zero PII/history/edit/cancel)
    $("trackOrderForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      const phone10 = $("trackPhoneInput").value.replace(/\D/g, "").slice(-10);
      const box = $("trackResultBox");
      if (phone10.length !== 10) {
        box.innerHTML = `<div class="empty-state" style="color:#9E1C1C;">Please enter a valid 10-digit mobile number.</div>`;
        return;
      }

      box.innerHTML = `<div style="font-size:0.85rem; color:var(--muted);">Checking active kitchen status…</div>`;
      const res = await apiRequest("POST", { action: "track_order", phone: phone10 });
      if (!res || !res.connected) {
        box.innerHTML = `<div class="empty-state" style="color:#9E1C1C;">Could not check status right now. Please try again.</div>`;
        return;
      }
      if (!res.ok) {
        box.innerHTML = `<div class="empty-state" style="color:#9E1C1C;">${escapeHtml(res.error || "Could not check status.")}</div>`;
        return;
      }
      if (!res.found || !res.status) {
        box.innerHTML = `<div class="empty-state">${escapeHtml(res.message || "No active order was found for this mobile number.")}</div>`;
        return;
      }

      const st = res.status;
      const steps = ["Pending", "Confirmed", "Preparing", "Ready for Pickup"];
      const curIdx = steps.indexOf(st.orderStatus);
      box.innerHTML = `
        <div style="background:#FFFBF3; border:1px solid var(--line-strong); border-radius:14px; padding:1.1rem;">
          <div style="font-size:0.74rem; text-transform:uppercase; letter-spacing:0.07em; color:var(--muted); font-weight:700;">Active Order Kitchen Status</div>
          <div style="font-family:var(--serif); font-size:1.3rem; font-weight:700; color:var(--maroon); margin:0.25rem 0 0.65rem;">${escapeHtml(st.statusLabel || st.orderStatus)}</div>
          <div class="track-timeline" style="grid-template-columns:repeat(4,1fr);">
            ${steps.map((s, idx) => `<div class="track-step ${idx < curIdx ? "done" : (idx === curIdx ? "current" : "")}">${idx < curIdx ? "✓ " : ""}${s}</div>`).join("")}
          </div>
          <div style="font-size:0.74rem; color:var(--muted); margin-top:0.5rem;">For full order items or payment details, open your private tracking link or tap <strong>My Recent Order</strong> on the phone you ordered from.</div>
        </div>
      `;
    });

    $("partyEnquiryForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const name = $("partyName").value.trim();
      const phone = $("partyPhone").value.trim();
      const occ = $("partyOccasion").value;
      const guests = $("partyGuests").value.trim() || "To be discussed";
      const dishes = $("partyDishes").value.trim() || "Mixed Menu";

      const enqObj = {
        name, phone, occasion: occ, guests, dishes, status: "New",
        time: new Date().toLocaleString("en-IN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })
      };
      state.enquiries.unshift(enqObj);
      savePersisted();
      apiRequest("POST", { action: "create_enquiry", enquiry: enqObj });
      renderAdmin();
      showToast("Party enquiry saved & opening WhatsApp!");

      const text = `Hello Namrata ji, *Party Order Enquiry* from *Suvi's Crazy Kitchen* website:\n• Name: ${name} (${phone})\n• Occasion: ${occ}\n• Approx. Guests: ${guests}\n• Dishes: ${dishes}`;
      window.open(`https://wa.me/${state.settings.whatsappPhone}?text=${encodeURIComponent(text)}`, "_blank", "noopener");
      $("partyEnquiryForm").reset();
    });

    /* ==================== ADMIN LISTENERS (COOKIE SESSION + SERVER AUTH) ==================== */
    function applyAdminData(res) {
      if (Array.isArray(res.orders)) state.orders = res.orders;
      if (Array.isArray(res.enquiries)) state.enquiries = res.enquiries;
      if (Array.isArray(res.menu) && res.menu.length) state.menu = res.menu;
      if (res.settings && typeof res.settings === "object") state.settings = { ...state.settings, ...res.settings };
      savePersisted();
    }

    $("adminLoginForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      const entered = $("adminPinInput").value.trim();
      if (!entered) return;

      if (state.cloudConnected && state.setupRequired) {
        const setupToken = $("adminSetupTokenInput") ? $("adminSetupTokenInput").value.trim() : "";
        const confirmVal = $("adminPinConfirm").value.trim();
        if (!setupToken) { showToast("Owner Setup Token (ADMIN_SETUP_TOKEN) is required."); return; }
        if (entered.length < 10) { showToast("Passcode must be at least 10 characters."); return; }
        if (entered !== confirmVal) { showToast("Passcodes do not match."); return; }
        const res = await apiRequest("POST", { action: "admin_setup", setupToken, passcode: entered });
        if (res && res.ok) {
          state.setupRequired = false;
          state.adminUnlocked = true;
          $("adminPinInput").value = "";
          $("adminPinConfirm").value = "";
          if ($("adminSetupTokenInput")) $("adminSetupTokenInput").value = "";
          applyAdminData(res);
          renderAll();
          showToast("Admin passcode created & portal unlocked!");
        } else {
          showToast((res && res.error) || "Setup failed.");
        }
        return;
      }

      const res = await apiRequest("POST", { action: "admin_login", passcode: entered });
      if (res && res.connected) {
        state.cloudConnected = true;
        if (res.setupRequired) {
          state.setupRequired = true;
          renderAdminAuthBox();
          showToast("First-time setup required: create your private passcode.");
          return;
        }
        if (res.ok) {
          state.adminUnlocked = true;
          $("adminPinInput").value = "";
          applyAdminData(res);
          renderAll();
          showToast("Signed in securely to Kitchen Admin!");
        } else {
          showToast(res.error || "Invalid Admin passcode.");
        }
      } else {
        showToast("Admin sign-in requires a live cloud database connection.");
      }
    });

    $("adminRefreshBtn").addEventListener("click", async () => {
      if (!state.adminUnlocked) return;
      const res = await apiRequest("POST", { action: "admin_sync" });
      if (res && res.ok) {
        applyAdminData(res);
        renderAll();
        showToast("Live orders & payments synced!");
      } else if (res && res.status === 401) {
        state.adminUnlocked = false;
        renderAdmin();
        showToast("Session expired. Please sign in again.");
      }
    });

    $("adminLogoutBtn").addEventListener("click", async () => {
      await apiRequest("POST", { action: "admin_logout" });
      state.adminUnlocked = false;
      renderAdmin();
      showToast("Signed out of Admin Portal");
    });

    $("adminTabBar").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-admin-tab]");
      if (!btn) return;
      state.adminTab = btn.dataset.adminTab;
      renderAdmin();
    });

    $("adminTabContent").addEventListener("input", (e) => {
      if (e.target.id === "adminOrderSearch") {
        state.orderSearch = e.target.value;
        renderAdmin();
        const el = $("adminOrderSearch");
        if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); }
      }
    });

    $("adminTabContent").addEventListener("change", (e) => {
      if (e.target.id === "adminOrderFilter") {
        state.orderFilter = e.target.value;
        renderAdmin();
        return;
      }
      const stSel = e.target.closest("[data-order-status]");
      if (stSel) {
        const ord = state.orders.find(o => o.id === stSel.dataset.orderStatus);
        if (ord) {
          ord.orderStatus = stSel.value;
          ord.status = stSel.value;
          savePersisted();
          renderAdmin();
          apiRequest("POST", { action: "update_order", orderId: ord.id, orderStatus: ord.orderStatus });
          showToast(`Order #${ord.id} → ${ord.orderStatus}`);
        }
        return;
      }
      const paySel = e.target.closest("[data-payment-status]");
      if (paySel) {
        const ord = state.orders.find(o => o.id === paySel.dataset.paymentStatus);
        if (ord) {
          ord.paymentStatus = paySel.value;
          savePersisted();
          renderAdmin();
          apiRequest("POST", { action: "update_order", orderId: ord.id, paymentStatus: ord.paymentStatus });
          showToast(`Payment #${ord.id} → ${ord.paymentStatus}`);
        }
        return;
      }
      const enqSel = e.target.closest("[data-enq-status]");
      if (enqSel) {
        const idx = Number(enqSel.dataset.enqIdx);
        if (state.enquiries[idx]) {
          state.enquiries[idx].status = enqSel.value;
          savePersisted();
          apiRequest("POST", { action: "update_enquiry", enquiryId: enqSel.dataset.enqStatus, enquiryIndex: idx, status: enqSel.value });
          showToast(`Enquiry marked ${enqSel.value}`);
        }
        return;
      }
      const prIn = e.target.closest("[data-edit-price-item]");
      if (prIn) {
        const cat = state.menu.find(c => c.id === prIn.dataset.editPriceCat);
        const it = cat && cat.items.find(i => i.id === prIn.dataset.editPriceItem);
        const val = Math.max(1, Number(prIn.value) || 0);
        if (it) {
          it.variants[Number(prIn.dataset.editPriceVidx)].price = val;
          savePersisted();
          renderMenu();
          apiRequest("POST", { action: "save_menu", menu: state.menu });
          showToast(`Updated ${it.name} price to ₹${val}`);
        }
      }
    });

    $("adminTabContent").addEventListener("click", async (e) => {
      const verifyBtn = e.target.closest("[data-verify-pay]");
      if (verifyBtn) {
        const ord = state.orders.find(o => o.id === verifyBtn.dataset.verifyPay);
        if (ord) {
          ord.paymentStatus = "Verified";
          savePersisted();
          renderAdmin();
          apiRequest("POST", { action: "update_order", orderId: ord.id, paymentStatus: "Verified" });
          showToast(`UPI payment verified for #${ord.id}`);
        }
        return;
      }
      const qBtn = e.target.closest("[data-quick-status]");
      if (qBtn) {
        const ord = state.orders.find(o => o.id === qBtn.dataset.quickStatus);
        const nextSt = qBtn.dataset.nextSt;
        if (ord && nextSt) {
          ord.orderStatus = nextSt;
          ord.status = nextSt;
          savePersisted();
          renderAdmin();
          apiRequest("POST", { action: "update_order", orderId: ord.id, orderStatus: nextSt });
          showToast(`Order #${ord.id} → ${nextSt}`);
        }
        return;
      }
      if (e.target.id === "exportCsvBtn") {
        const headers = ["Order ID", "Time", "Customer", "Phone", "Address", "Pickup Date", "Pickup Time", "Items", "Total (INR)", "Method", "UTR", "Payment Status", "Order Status", "Jain", "Note"];
        const esc = v => `"${String(v ?? "").replace(/"/g, '""')}"`;
        const rows = state.orders.map(o => [
          o.id, o.time, o.customerName, o.customerPhone, o.address, o.pickupDate || "", o.pickupTime || "",
          (o.items || []).map(i => `${i.name} (${i.variantLabel || i.label || ""}) x${i.qty}`).join("; "),
          o.total, o.paymentMethod, o.upiRef || "", o.paymentStatus || "", o.orderStatus || o.status || "", o.isJain ? "Yes" : "No", o.note || ""
        ].map(esc).join(","));
        const blob = new Blob([[headers.map(esc).join(","), ...rows].join("\n")], { type: "text/csv;charset=utf-8;" });
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = `suvis-orders-${new Date().toISOString().slice(0, 10)}.csv`;
        a.click();
        showToast("Orders CSV exported!");
        return;
      }
      if (e.target.id === "revokeAllSessionsBtn") {
        const res = await apiRequest("POST", { action: "revoke_all_sessions" });
        if (res && res.ok) {
          state.adminUnlocked = false;
          renderAdmin();
          showToast("Signed out of all admin devices!");
        } else {
          showToast((res && res.error) || "Could not revoke sessions.");
        }
        return;
      }
      if (e.target.id === "exportBackupBtn") {
        const res = await apiRequest("POST", { action: "export_backup" });
        const data = (res && res.backup) || { exportedAt: new Date().toISOString(), orders: state.orders, enquiries: state.enquiries, menu: state.menu, settings: state.settings };
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = `suvis-backup-${new Date().toISOString().slice(0, 10)}.json`;
        a.click();
        showToast("Full database backup downloaded!");
        return;
      }
      const delOrd = e.target.closest("[data-del-order]");
      if (delOrd) {
        const ordId = delOrd.dataset.delOrder;
        state.orders = state.orders.filter(o => o.id !== ordId);
        savePersisted();
        renderAdmin();
        apiRequest("POST", { action: "delete_order", orderId: ordId });
        showToast("Order deleted");
        return;
      }
      const togBtn = e.target.closest("[data-toggle-avail-item]");
      if (togBtn) {
        const cat = state.menu.find(c => c.id === togBtn.dataset.toggleAvailCat);
        const it = cat && cat.items.find(i => i.id === togBtn.dataset.toggleAvailItem);
        if (it) {
          it.available = it.available === false;
          savePersisted();
          renderAll();
          apiRequest("POST", { action: "save_menu", menu: state.menu });
          showToast(`${it.name}: ${it.available ? "In Stock" : "Sold Out"}`);
        }
      }
    });

    $("adminTabContent").addEventListener("submit", async (e) => {
      if (e.target.id === "adminAddDishForm") {
        e.preventDefault();
        const catId = $("newDishCat").value;
        const name = $("newDishName").value.trim();
        const label = $("newDishLabel").value.trim();
        const price = Math.max(1, Number($("newDishPrice").value) || 0);
        const note = $("newDishNote").value.trim();
        const cat = state.menu.find(c => c.id === catId);
        if (cat && name && label && price) {
          cat.items.push({ id: "dish-" + Date.now(), name, note, available: true, variants: [{ label, price }] });
          savePersisted();
          renderAll();
          apiRequest("POST", { action: "save_menu", menu: state.menu });
          showToast(`Added "${name}" to live menu!`);
        }
      } else if (e.target.id === "adminSettingsForm") {
        e.preventDefault();
        state.settings.upiId = $("setUpiId").value.trim() || DEFAULT_SETTINGS.upiId;
        state.settings.payeeName = $("setPayeeName").value.trim() || DEFAULT_SETTINGS.payeeName;
        state.settings.whatsappPhone = $("setWaPhone").value.trim() || DEFAULT_SETTINGS.whatsappPhone;
        state.settings.businessHours = $("setHours").value.trim() || DEFAULT_SETTINGS.businessHours;
        state.settings.preOrderLeadHours = Math.max(1, Math.min(72, Number($("setLeadHours").value) || 4));
        state.settings.notice = $("setNotice").value.trim() || DEFAULT_SETTINGS.notice;
        state.settings.holidayNotice = $("setHoliday").value.trim();
        state.settings.isOpen = $("setKitchenOpen").checked;
        savePersisted();
        renderAll();
        applyBusinessSettingsUi();
        apiRequest("POST", { action: "save_settings", settings: state.settings });
        showToast("Business & UPI settings saved!");
      } else if (e.target.id === "changePasscodeForm") {
        e.preventDefault();
        const currentPasscode = $("currentAdminPasscode") ? $("currentAdminPasscode").value.trim() : "";
        const newPasscode = $("newAdminPasscode").value.trim();
        if (!currentPasscode) { showToast("Enter your current admin passcode."); return; }
        if (newPasscode.length < 10) { showToast("New passcode must be at least 10 characters."); return; }
        const res = await apiRequest("POST", { action: "change_passcode", currentPasscode, newPasscode });
        if (res && res.ok) {
          if ($("currentAdminPasscode")) $("currentAdminPasscode").value = "";
          $("newAdminPasscode").value = "";
          showToast("Admin passcode updated & other devices signed out!");
        } else {
          showToast((res && res.error) || "Could not update passcode.");
        }
      }
    });

    syncRestoredCartControls();
    syncFulfilmentUi();
    applyBusinessSettingsUi();
    hydrateFromCloud();
    const initialRoute = parseCurrentRoute();
    navigateTo(initialRoute.page, { trackToken: initialRoute.trackToken, replace: true });
  
    // Mobile Hamburger Menu Drawer
    (function initMobileMenu() {
      const toggleBtn = $("mobileMenuToggleBtn");
      const drawer = $("mobileNavDrawer");
      if (!toggleBtn || !drawer) return;
      const closeMenu = () => {
        drawer.classList.remove("open");
        toggleBtn.setAttribute("aria-expanded", "false");
      };
      toggleBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        const isOpen = drawer.classList.toggle("open");
        toggleBtn.setAttribute("aria-expanded", String(isOpen));
      });
      drawer.querySelectorAll("a[data-route]").forEach(link => {
        link.addEventListener("click", closeMenu);
      });
      document.addEventListener("click", (e) => {
        if (drawer.classList.contains("open") && !drawer.contains(e.target) && !toggleBtn.contains(e.target)) {
          closeMenu();
        }
      });
      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && drawer.classList.contains("open")) closeMenu();
      });
    })();
