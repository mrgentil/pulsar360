export const PASSWORD_HINT = "8 caractères minimum, avec une majuscule, une minuscule et un chiffre";

/** Mêmes règles que l'API (RegisterDto et ResetPasswordDto). */
export const isStrongPassword = (password: string) =>
  password.length >= 8 && /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).+$/.test(password);
