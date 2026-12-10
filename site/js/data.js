/* The 30 works. Plate number = (row − 1) × 5 + column of the original sheet.
   Only titles the artist has supplied are used; the rest read “Plate NN”.
   Medium, size, year and availability are still to come (see docs/Open-Questions.md). */
const TITLES = {
  r4c5: 'Snake in the Glass',
  r5c1: 'Fortune Favors the Well-Dressed',
  r3c2: 'Wanted for Stealing Hearts and Occasionally Livestock',
  r6c4: 'By Morning There Will Be Stories',
  r2c4: 'Not All Who Wander Have a Driver’s License',
  r6c5: 'Don’t Tell Mom We Took Her Truck',
};
const WORKS = [];
for (let r = 1; r <= 6; r++) for (let c = 1; c <= 5; c++) {
  const id = `r${r}c${c}`, n = (r - 1) * 5 + c;
  WORKS.push({ id, n, no: String(n).padStart(2, '0'), title: TITLES[id] || `Plate ${n}`, titled: !!TITLES[id], src: `art/${id}.png` });
}
const WORK = Object.fromEntries(WORKS.map(w => [w.id, w]));
const INQUIRE = w => `mailto:howdy@connyre.studio?subject=${encodeURIComponent(`Inquiry: No. ${w.no}, ${w.title}`)}&body=${encodeURIComponent(`Hi Connyre,\n\nI’d love to hear more about No. ${w.no}, ${w.title}.\n\n`)}`;
