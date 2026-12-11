const AppError = require('./AppError');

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

/**
 * Normalize and validate selected seat numbers (uniqueness and non-empty strings).
 * @param {string[]} seatNumbers
 * @returns {string[]}
 */
const normalizeSeatNumbers = (seatNumbers) => {
  if (!Array.isArray(seatNumbers) || seatNumbers.length === 0) {
    throw new AppError('seatNumbers must be a non-empty array', 400);
  }
  const normalized = seatNumbers.map((seat) => {
    if (typeof seat !== 'string' || !seat.trim()) {
      throw new AppError('Invalid seat label', 400);
    }
    return seat.trim().toUpperCase();
  });

  if (new Set(normalized).size !== normalized.length) {
    throw new AppError('Duplicate seat numbers cannot be selected', 400);
  }
  return normalized;
};

/**
 * Ensure every requested seat exists within the event's total seat capacity.
 * @param {string[]} seatNumbers
 * @param {number} totalCapacity
 */
const assertSeatsWithinCapacity = (seatNumbers, totalCapacity) => {
  const validSet = getValidSeatSet(totalCapacity);
  const invalidSeat = seatNumbers.find((seat) => !validSet.has(seat));
  if (invalidSeat) {
    throw new AppError(`Seat "${invalidSeat}" does not exist for this event`, 400);
  }
};

/**
 * Merge booked seats from the Event document and any confirmed Booking records.
 * @param {object} event
 * @param {import('../repositories/booking.repository')} [bookingRepository]
 * @returns {Promise<string[]>}
 */
const resolveEventBookedSeats = async (event, bookingRepository = null) => {
  const eventBooked = (event.bookedSeats || []).map((s) => s.trim().toUpperCase());
  if (typeof bookingRepository?.findConfirmedSeatsByEvent !== 'function') {
    return Array.from(new Set(eventBooked));
  }
  const confirmedSeats = await bookingRepository.findConfirmedSeatsByEvent(
    event._id.toString()
  );
  return Array.from(new Set([...eventBooked, ...confirmedSeats]));
};

module.exports = {
  SEATS_PER_ROW,
  indexToRowLabel,
  generateSeatMap,
  getValidSeatSet,
  normalizeSeatNumbers,
  assertSeatsWithinCapacity,
  resolveEventBookedSeats,
};
