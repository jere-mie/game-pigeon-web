// Inline vectors keep the board independent of emoji and chess font availability.
const shapes: Record<string, string> = {
  p: '<path d="M13 34Q13 31 17 29L20 23Q15 20 16 15A8 8 0 1 1 32 15Q33 20 28 23L31 29Q35 31 35 34Z"/>',
  r: '<path d="M14 34L17 21L10 16V7H16V12H21V7H27V12H32V7H38V16L31 21L34 34Z"/><path d="M17 21H31"/>',
  b: '<path d="M12 34Q14 30 19 28L19 25Q7 20 24 6Q41 20 29 25V28Q34 30 36 34Z"/><path d="M19 25H29M22 19L28 12"/><circle cx="24" cy="6" r="2"/>',
  n: '<path d="M12 34Q12 28 24 20Q18 20 14 24L9 22L8 18L17 10L17 5L23 9Q37 9 36 34Z"/><path d="M18 15L19 14M24 20L26 17"/>',
  q: '<path d="M15 34L7 13L18 22L16 10L24 21L32 10L30 22L41 13L33 34Z"/><circle cx="7" cy="12" r="2.2"/><circle cx="16" cy="9" r="2.2"/><circle cx="32" cy="9" r="2.2"/><circle cx="41" cy="12" r="2.2"/><path d="M14 30H34"/>',
  k: '<path d="M24 4V16M19 8H29M15 34Q1 10 17 15L24 19L31 15Q47 10 33 34Z"/><path d="M24 19V30M14 30H34"/>',
}
export const chessPiece = (type: string, color: string) =>
  `<svg class="man ${color}" viewBox="0 0 48 48" aria-hidden="true" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${shapes[type]}<path d="M12 34H36L39 40Q39 42 37 42H11Q9 42 9 40Z"/></svg>`
