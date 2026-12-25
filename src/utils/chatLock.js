// Chat lock no PIN: ank, akshar ke nishan (backend/controllers/chatLock.controller.js jetlu j)
export const PIN_MIN = 4;
export const PIN_MAX = 20;
export const isValidPin = (pin) => pin.length >= PIN_MIN && pin.length <= PIN_MAX;
