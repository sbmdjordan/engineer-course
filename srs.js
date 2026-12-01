'use strict';
// Spaced repetition. Each card: {box, due:'YYYY-MM-DD'}. Knew it → next box, longer gap. Didn't → back to box 0, due tomorrow.
const SRS = (() => {
  const INTERVALS = [1, 2, 4, 8, 16, 32, 64]; // days until next review, by box

  function today(d = new Date()) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${dd}`;
  }

  function addDays(iso, n) {
    const [y, m, d] = iso.split('-').map(Number);
    return today(new Date(y, m - 1, d + n, 12)); // noon avoids clock-change edge cases
  }

  function grade(card, knewIt, now) {
    const prev = card && Number.isInteger(card.box) ? card.box : -1;
    const box = knewIt ? Math.min(prev + 1, INTERVALS.length - 1) : 0;
    return { box, due: addDays(now, knewIt ? INTERVALS[box] : 1) };
  }

  function dueIds(cards, now) {
    return Object.keys(cards)
      .filter((id) => cards[id] && typeof cards[id].due === 'string' && cards[id].due <= now)
      .sort((a, b) => cards[a].due.localeCompare(cards[b].due));
  }

  return { INTERVALS, today, addDays, grade, dueIds };
})();

if (typeof module !== 'undefined') module.exports = SRS;
