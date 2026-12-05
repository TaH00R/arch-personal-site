function startClock() {
  const el = document.querySelector(".panel-clock");
  if (!el) return;
  const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const mon = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  function tick() {
    const d = new Date();
    const hh = String(d.getHours()).padStart(2, "0");
    const mm = String(d.getMinutes()).padStart(2, "0");
    el.innerHTML =
      '<span class="clock-time">' +
      hh +
      ":" +
      mm +
      "</span> " +
      '<span class="clock-date">' +
      days[d.getDay()] +
      " " +
      String(d.getDate()).padStart(2, "0") +
      " " +
      mon[d.getMonth()] +
      "</span>";
  }
  tick();
  setInterval(tick, 15000);
}

export { startClock };
