const SEATS_PER_ROW = 10;

/**
 * Convert zero-based row index to spreadsheet-style alphabetic row label (A..Z, AA..).
 * @param {number} index
 * @returns {string}
 */
const indexToRowLabel = (index) => {
  let num = index;
  let label = '';
  while (num >= 0) {
    label = String.fromCharCode(65 + (num % 26)) + label;
    num = Math.floor(num / 26) - 1;
  }
  return label;
};

/**
 * Deterministically generate seat objects for an event given total capacity and booked seat labels.
 * @param {number} totalSeats
 * @param {string[]} [bookedSeats=[]]
 * @returns {{ seatNumber: string, row: string, number: number, status: 'available' | 'booked' }[]}
 */
const generateSeatMap = (totalSeats, bookedSeats = []) => {
  const bookedSet = new Set(bookedSeats.map((s) => s.trim().toUpperCase()));
  const seats = [];

  for (let i = 0; i < totalSeats; i += 1) {
    const rowIndex = Math.floor(i / SEATS_PER_ROW);
    const seatInRow = (i % SEATS_PER_ROW) + 1;
    const row = indexToRowLabel(rowIndex);
    const seatNumber = `${row}${seatInRow}`;

    seats.push({
      seatNumber,
      row,
      number: seatInRow,
      status: bookedSet.has(seatNumber) ? 'booked' : 'available',
    });
  }

  return seats;
};

/**
 * Build a Set of valid seat numbers for an event's capacity.
 * @param {number} totalSeats
 * @returns {Set<string>}
 */
const getValidSeatSet = (totalSeats) => {
  return new Set(generateSeatMap(totalSeats).map((s) => s.seatNumber));
};

module.exports = {
  SEATS_PER_ROW,
  indexToRowLabel,
  generateSeatMap,
  getValidSeatSet,
};
