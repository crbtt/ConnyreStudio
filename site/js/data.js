/* The 30 works. Plate number = (row − 1) × 5 + column of the original sheet.
   Titles are the artist's, from her title sheet. A work without one would read
   “Plate NN”, and in the Shop the Gallery captions it would show TITLE_PLACEHOLDER.
   Medium and size are still to come (see docs/Open-Questions.md). */

// Shown in gallery captions until Connyre sends the real titles. Left empty so untitled
// cards show just the year; set it to 'Title' to show a placeholder instead.
const TITLE_PLACEHOLDER = '';
// Sold plates (by plate number, w.n). Everything else is available.
const SOLD = [9, 10, 11, 15, 19, 20, 21, 24, 25, 29];

const TITLES = {
  r1c1: 'I Said Make it a Large',
  r1c2: 'Meeting of the Minds',
  r1c3: 'Nine Lives and No Intention to Behave',
  r1c4: 'Made for Walkin’, but Also Light Acrobatics',
  r1c5: 'Hell of an Entrance',
  r2c1: 'Things that Bite',
  r2c2: 'Wild Hares and Wayward Affairs',
  r2c3: 'Get it off! Get it off me!',
  r2c4: 'Not All Who Wander Have a Driver’s License',
  r2c5: 'Hoped You’d Drop In',
  r3c1: 'One for the Road, Two for the Headache',
  r3c2: 'Wanted for Stealing Hearts and Occasionally Livestock',
  r3c3: 'The Good, the Bad, and the Dirty',
  r3c4: 'Dress for the Party You Want',
  r3c5: 'Fortune Favors the Well-Dressed',
  r4c1: 'By Morning There Will be Stories',
  r4c2: 'Companion Through the Canyon — Part 1',
  r4c3: 'Companion Through the Canyon — Part 2',
  r4c4: 'Petticoats and Petty Thieves',
  r4c5: 'Snake in the Glass',
  r5c1: 'Borrowed Jewelry',
  r5c2: 'Woman’s Two Best Friends',
  r5c3: 'Cherry Pit & Lucky Hit',
  r5c4: 'Fastest Hand in the Produce Aisle',
  r5c5: '12 Angry Cows',
  r6c1: 'Sun’s Goin’ Down but Trouble’s Just Clockin’ In',
  r6c2: 'Full Tank & Nowhere to Graze',
  r6c3: 'Unlucky Strike',
  r6c4: 'Count Stitches Twice & Blessing Thrice',
  r6c5: 'Don’t Tell Mom We Took Her Truck',
};
// The three Shop the Gallery dropdowns. A work's series sets its eyebrow in the
// work panel and, where known, its medium and size (inches, square).
const SERIES = {
  paintings: { name: 'Original Paintings' },
  studies: { name: '30x30 Studies', medium: 'Acrylic on canvas', size: 6 },
  fiber: { name: 'Original Fiber Works' },
};
const WORKS = [];
for (let r = 1; r <= 6; r++) for (let c = 1; c <= 5; c++) {
  const id = `r${r}c${c}`, n = (r - 1) * 5 + c;
  WORKS.push({
    id, n, no: String(n).padStart(2, '0'), title: TITLES[id] || `Plate ${n}`, titled: !!TITLES[id],
    caption: TITLES[id] || TITLE_PLACEHOLDER, year: 2026, sold: SOLD.includes(n),
    series: 'studies', // which Shop the Gallery dropdown: 'paintings', 'studies' or 'fiber'
    medium: SERIES.studies.medium, size: SERIES.studies.size,
    src: `art/${id}.jpg`,
  });
}
const WORK = Object.fromEntries(WORKS.map(w => [w.id, w]));
const BUY = w => `mailto:howdy@connyre.studio?subject=${encodeURIComponent(`Buy: No. ${w.no}, ${w.title}`)}&body=${encodeURIComponent(`Hi Connyre,\n\nI’d like to buy No. ${w.no}, ${w.title}.\n\n`)}`;
const INQUIRE = w => `mailto:howdy@connyre.studio?subject=${encodeURIComponent(`Inquiry: No. ${w.no}, ${w.title}`)}&body=${encodeURIComponent(`Hi Connyre,\n\nI’d love to hear more about No. ${w.no}, ${w.title}.\n\n`)}`;
