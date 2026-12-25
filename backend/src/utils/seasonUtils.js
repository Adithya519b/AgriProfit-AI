const SEASONS = [
  { key: 'rabi', name: 'Rabi (Yasangi)', months: [11, 12, 1, 2], description: 'Winter cropping season (general).' },
  { key: 'zaid', name: 'Zaid (Summer)', months: [3, 4, 5], description: 'Summer cropping season (general).' },
  { key: 'kharif', name: 'Kharif (Vanakalam)', months: [6, 7, 8, 9, 10], description: 'Monsoon cropping season (general).' },
];

function monthName(m) {
  return ['January','February','March','April','May','June','July','August','September','October','November','December'][m-1];
}

function getSeasonForMonth(month) {
  return SEASONS.find((s) => s.months.includes(month)) || null;
}

function getNextSeason(currentKey) {
  const order = ['rabi', 'zaid', 'kharif'];
  const idx = order.indexOf(currentKey);
  return SEASONS.find((s) => s.key === order[(idx + 1) % order.length]) || null;
}

function getSeasonContext(date = new Date()) {
  const month = date.getMonth() + 1;
  const current = getSeasonForMonth(month);
  const upcoming = current ? getNextSeason(current.key) : null;
  return {
    currentDate: date.toISOString().slice(0, 10),
    month: monthName(month),
    currentSeason: current ? { key: current.key, name: current.name, description: current.description } : null,
    upcomingSeason: upcoming ? { key: upcoming.key, name: upcoming.name, description: upcoming.description } : null,
    note: 'Season is calculated from calendar month (general India/AP guide). Actual sowing windows vary by crop, district, rainfall, and local advisories.',
  };
}

module.exports = { getSeasonContext };
