const EMAIL_FORMAT = /^[a-z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[a-z0-9!#$%&'*+/=?^_`{|}~-]+)*@(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/i;
const MOBILE_FORMAT = /^(?:\+91)?[6-9][0-9]{9}$/;
const CITY_FORMAT = /^(?=.*\p{L})[\p{L}\p{M}\p{N} .,'’()-]+$/u;

export function emailError(value) {
  const email = value.trim();
  if (!email) return "Email is required";
  if (email.length > 190 || email.split("@")[0].length > 64 || !EMAIL_FORMAT.test(email)) {
    return "Enter a valid email address, such as you@gmail.com";
  }
  return "";
}

export const normalizeMobile = (value) => value.trim().replace(/[ ()-]/g, "");

export function mobileError(value) {
  if (!value.trim()) return "Mobile number is required";
  if (!MOBILE_FORMAT.test(normalizeMobile(value))) return "Enter a valid 10-digit Indian mobile number, with or without +91";
  return "";
}

export function cityError(value) {
  const city = value.trim();
  if (!city) return "City is required";
  const length = Array.from(city).length;
  if (length < 2 || length > 100 || !CITY_FORMAT.test(city)) return "Enter a valid city or location name";
  return "";
}
