export function getSeasonContext(date = new Date()) {
  const month = date.getMonth() + 1;
  const seasons = [
    { key: 'rabi', name: 'Rabi (Yasangi)', months: [11,12,1,2] },
    { key: 'zaid', name: 'Zaid (Summer)', months: [3,4,5] },
    { key: 'kharif', name: 'Kharif (Vanakalam)', months: [6,7,8,9,10] },
  ];
  const current = seasons.find(s => s.months.includes(month)) || seasons[0];
  const order = ['rabi','zaid','kharif'];
  const upcoming = seasons.find(s => s.key === order[(order.indexOf(current.key)+1)%3]);
  return { currentSeason: current, upcomingSeason: upcoming };
}
