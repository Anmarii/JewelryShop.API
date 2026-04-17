const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isValidEmailFormat(value: string) {
  return emailRegex.test(value.trim());
}

export function getPasswordStrengthError(value: string) {
  const password = value ?? "";

  if (password.length < 8) {
    return "Hasło musi mieć co najmniej 8 znaków.";
  }

  if (!/[A-Z]/.test(password)) {
    return "Hasło musi zawierać co najmniej jedną wielką literę.";
  }

  if (!/\d/.test(password)) {
    return "Hasło musi zawierać co najmniej jedną cyfrę.";
  }

  if (!/[^A-Za-z0-9]/.test(password)) {
    return "Hasło musi zawierać co najmniej jeden znak specjalny.";
  }

  return null;
}
