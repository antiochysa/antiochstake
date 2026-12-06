(() => {
  const REMOTE_DATA_URL = 'https://raw.githubusercontent.com/antiochysa/antiochstake/main/calendar/stake-events.json';
  const LOCAL_DATA_URL = '/stake-events.json';
  const IS_LOCAL_DEV = ['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname);
  const calendarEl = document.getElementById('stake-calendar');
  const filterEl = document.getElementById('ward-filter');
  const statusEl = document.getElementById('stake-calendar-status');
  const prevBtn = document.getElementById('cal-prev-btn');
  const nextBtn = document.getElementById('cal-next-btn');
  const todayBtn = document.getElementById('cal-today-btn');
  const titleEl = document.getElementById('cal-title');
  const monthBtn = document.getElementById('cal-view-month');
  const listBtn = document.getElementById('cal-view-list');

  if (!calendarEl || !filterEl) return;

  function getCurrentWeekStartDate() {
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    now.setDate(now.getDate() - now.getDay());
    return now;
  }

  function toLocalIsoDate(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function setStatus(message, isError = false) {
    if (!statusEl) return;
    if (!message) {
      statusEl.textContent = '';
      statusEl.classList.add('hidden');
      return;
    }
    statusEl.textContent = message;
    statusEl.classList.remove('hidden');
    statusEl.classList.toggle('text-error', isError);
    statusEl.classList.toggle('text-base-content/70', !isError);
  }

  function formatShortTime(date) {
    if (!date) return '';
    return date.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
    });
  }

  function formatTimeRange(event) {
    if (event.allDay) return 'All day';
    const start = formatShortTime(event.start);
    const end = event.end ? formatShortTime(event.end) : '';
    return end && end !== start ? `${start} – ${end}` : start;
  }

  function buildMonthEventNode(arg) {
    const { unitShortName, color } = arg.event.extendedProps;

    const wrapper = document.createElement('div');
    wrapper.className = 'fc-stake-month-event';

    const meta = document.createElement('div');
    meta.className = 'fc-stake-month-meta';

    const ward = document.createElement('span');
    ward.className = 'fc-stake-ward-label';

    const dot = document.createElement('span');
    dot.className = 'fc-stake-dot';
    dot.style.backgroundColor = color || '#007ca3';

    const wardText = document.createElement('span');
    wardText.textContent = unitShortName || '';

    ward.append(dot, wardText);

    const time = document.createElement('span');
    time.className = 'fc-stake-time';
    time.textContent = arg.event.allDay ? 'All day' : formatShortTime(arg.event.start);

    meta.append(ward, time);

    const title = document.createElement('div');
    title.className = 'fc-stake-month-title';
    title.textContent = arg.event.title;

    wrapper.append(meta, title);
    return wrapper;
  }

  function buildListEventNode(arg) {
    const { unitShortName, color } = arg.event.extendedProps;

    const wrapper = document.createElement(arg.event.url ? 'a' : 'div');
    wrapper.className = 'fc-stake-list-event';
    if (arg.event.url) {
      wrapper.href = arg.event.url;
      wrapper.target = '_blank';
      wrapper.rel = 'noopener noreferrer';
    }

    const title = document.createElement('span');
    title.className = 'fc-stake-list-title';
    title.textContent = arg.event.title;

    const ward = document.createElement('span');
    ward.className = 'fc-stake-list-ward';

    const dot = document.createElement('span');
    dot.className = 'fc-stake-dot';
    dot.style.backgroundColor = color || '#007ca3';

    const wardText = document.createElement('span');
    wardText.textContent = unitShortName || '';

    ward.append(dot, wardText);
    wrapper.append(title, ward);
    return wrapper;
  }

  async function fetchCalendarData() {
    if (IS_LOCAL_DEV) {
      try {
        const localRes = await fetch(LOCAL_DATA_URL, { cache: 'no-cache' });
        if (localRes.ok) return await localRes.json();
      } catch {
        // Fall back to GitHub Raw if local file is unavailable
      }
    }
    const remoteRes = await fetch(REMOTE_DATA_URL);
    if (!remoteRes.ok) throw new Error(`HTTP ${remoteRes.status}`);
    return await remoteRes.json();
  }

  async function init() {
    if (typeof window.FullCalendar === 'undefined') {
      setStatus('Unable to load the calendar component. Please refresh and try again.', true);
      return;
    }

    setStatus('Loading upcoming activities…');

    let payload;
    try {
      payload = await fetchCalendarData();
    } catch (err) {
      console.error('Failed to load stake calendar events:', err);
      setStatus('Unable to load upcoming activities right now. Please try again later.', true);
      return;
    }

    const units = Array.isArray(payload.units) ? payload.units : [];
    const allEvents = (Array.isArray(payload.events) ? payload.events : []).map((ev) => ({
      id: ev.id,
      title: ev.title,
      start: ev.start,
      end: ev.end || ev.start,
      allDay: Boolean(ev.allDay),
      url: ev.url,
      backgroundColor: ev.color || '#007ca3',
      borderColor: ev.color || '#007ca3',
      extendedProps: {
        unitId: ev.unitId,
        unitName: ev.unitName,
        unitShortName: ev.unitShortName || ev.unitName,
        color: ev.color || '#007ca3',
      },
    }));

    // Populate ward dropdown
    filterEl.innerHTML = '';
    const allOption = document.createElement('option');
    allOption.value = 'all';
    allOption.textContent = 'All Wards & Stake';
    filterEl.appendChild(allOption);

    const unitOptions = new Map();
    for (const unit of units) {
      const option = document.createElement('option');
      option.value = unit.id;
      option.textContent = unit.name;
      filterEl.appendChild(option);
      unitOptions.set(unit.id, { option, name: unit.name });
    }

    const requestedWard = new URLSearchParams(window.location.search).get('ward');
    if (requestedWard && unitOptions.has(requestedWard)) {
      filterEl.value = requestedWard;
    }

    function updateEventCounts(rangeStart, rangeEnd) {
      const counts = new Map();
      let total = 0;
      for (const ev of allEvents) {
        const start = new Date(ev.start);
        const end = ev.end ? new Date(ev.end) : start;
        const effectiveEnd = end > start ? end : new Date(start.getTime() + 1);
        if (effectiveEnd > rangeStart && start < rangeEnd) {
          const id = ev.extendedProps.unitId;
          counts.set(id, (counts.get(id) || 0) + 1);
          total += 1;
        }
      }
      allOption.textContent = `All Wards & Stake (${total})`;
      for (const [id, { option, name }] of unitOptions.entries()) {
        option.textContent = `${name} (${counts.get(id) || 0})`;
      }
    }

    const today = new Date();
    const currentMonthStart = new Date(today.getFullYear(), today.getMonth(), 1);
    const validStartDate = getCurrentWeekStartDate();
    const maxMonthStart = new Date(today.getFullYear() + 1, today.getMonth(), 1);
    const validEndDate = new Date(today.getFullYear() + 1, today.getMonth() + 1, 1);

    function syncHeaderControls(view) {
      if (titleEl) titleEl.textContent = view.title;

      const isCurrentMonth = view.currentStart <= currentMonthStart;
      if (prevBtn) prevBtn.disabled = isCurrentMonth;
      if (nextBtn) nextBtn.disabled = view.currentStart >= maxMonthStart;
      if (todayBtn) todayBtn.classList.toggle('hidden', isCurrentMonth);

      const isMonth = view.type === 'dayGridMonth';
      if (monthBtn) {
        monthBtn.classList.toggle('btn-active', isMonth);
        monthBtn.setAttribute('aria-pressed', String(isMonth));
      }
      if (listBtn) {
        listBtn.classList.toggle('btn-active', !isMonth);
        listBtn.setAttribute('aria-pressed', String(!isMonth));
      }

      const effectiveStart =
        view.currentStart > validStartDate ? view.currentStart : validStartDate;
      updateEventCounts(effectiveStart, view.currentEnd);
    }

    const MOBILE_BREAKPOINT = 768;
    let userChoseView = false;

    const calendar = new window.FullCalendar.Calendar(calendarEl, {
      initialView: window.innerWidth < MOBILE_BREAKPOINT ? 'listMonth' : 'dayGridMonth',
      headerToolbar: false,
      validRange: {
        start: toLocalIsoDate(validStartDate),
        end: toLocalIsoDate(validEndDate),
      },
      height: window.innerWidth < MOBILE_BREAKPOINT ? 460 : 680,
      windowResize: () => {
        const isMobile = window.innerWidth < MOBILE_BREAKPOINT;
        calendar.setOption('height', isMobile ? 460 : 680);
        if (!userChoseView) {
          const targetView = isMobile ? 'listMonth' : 'dayGridMonth';
          if (calendar.view.type !== targetView) {
            calendar.changeView(targetView);
          }
        }
      },
      fixedWeekCount: false,
      dayMaxEvents: 2,
      navLinks: false,
      displayEventEnd: true,
      eventDisplay: 'block',
      eventTimeFormat: {
        hour: 'numeric',
        minute: '2-digit',
        meridiem: 'short',
      },
      noEventsContent: 'No upcoming activities for this ward in this month.',
      datesSet: (info) => {
        syncHeaderControls(info.view);
      },
      events: (_fetchInfo, successCallback) => {
        const selectedWard = filterEl.value;
        const filtered =
          selectedWard === 'all'
            ? allEvents
            : allEvents.filter((ev) => ev.extendedProps.unitId === selectedWard);
        successCallback(filtered);
      },
      eventContent: (arg) => {
        if (arg.view.type === 'listMonth') {
          return { domNodes: [buildListEventNode(arg)] };
        }
        return { domNodes: [buildMonthEventNode(arg)] };
      },
      eventDidMount: (info) => {
        const { unitName, color } = info.event.extendedProps;
        const timeRange = formatTimeRange(info.event);
        info.el.title = [unitName, info.event.title, timeRange].filter(Boolean).join(' • ');

        if (info.view.type === 'dayGridMonth') {
          info.el.style.backgroundColor = '#ffffff';
          info.el.style.borderColor = '#e5e7eb';
          info.el.style.borderLeftColor = color || '#007ca3';
        }

        if (info.view.type === 'listMonth' && info.event.url) {
          info.el.style.cursor = 'pointer';
          info.el.addEventListener('click', (e) => {
            if (e.defaultPrevented || e.target.closest('a')) return;
            e.preventDefault();
            window.open(info.event.url, '_blank', 'noopener,noreferrer');
          });
        }

        const anchor = info.el.matches('a') ? info.el : info.el.querySelector('a');
        if (anchor && info.event.url) {
          anchor.setAttribute('target', '_blank');
          anchor.setAttribute('rel', 'noopener noreferrer');
        }
      },
      eventClick: (info) => {
        if (!info.event.url) return;
        const clickedAnchor = info.jsEvent.target && info.jsEvent.target.closest('a');
        if (clickedAnchor) {
          // Let the native <a href="..." target="_blank" rel="noopener noreferrer"> handle it
          return;
        }
        if (info.jsEvent.defaultPrevented) return;
        info.jsEvent.preventDefault();
        window.open(info.event.url, '_blank', 'noopener,noreferrer');
      },
    });

    setStatus('');
    calendar.render();

    if (prevBtn) prevBtn.addEventListener('click', () => calendar.prev());
    if (nextBtn) nextBtn.addEventListener('click', () => calendar.next());
    if (todayBtn) todayBtn.addEventListener('click', () => calendar.today());
    if (monthBtn) monthBtn.addEventListener('click', () => {
      userChoseView = true;
      calendar.changeView('dayGridMonth');
    });
    if (listBtn) listBtn.addEventListener('click', () => {
      userChoseView = true;
      calendar.changeView('listMonth');
    });

    filterEl.addEventListener('change', () => {
      calendar.refetchEvents();
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
