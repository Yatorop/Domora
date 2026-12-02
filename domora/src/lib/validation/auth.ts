import { z } from "zod";

const email = z.string().trim().toLowerCase().email("Введіть коректний email");
const password = z
  .string()
  .min(8, "Пароль має містити щонайменше 8 символів")
  .max(72, "Пароль занадто довгий")
  .regex(/[A-Za-zА-Яа-яІіЇїЄєҐґ]/, "Додайте хоча б одну літеру")
  .regex(/[0-9]/, "Додайте хоча б одну цифру");

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "Введіть пароль"),
});

export const registerSchema = z.object({
  fullName: z.string().trim().min(2, "Вкажіть ім'я").max(120, "Занадто довге ім'я"),
  email,
  password,
  accountType: z.enum(["tenant", "owner", "realtor"]),
});

export const forgotSchema = z.object({ email });

export const resetSchema = z
  .object({ password, confirm: z.string() })
  .refine((v) => v.password === v.confirm, { message: "Паролі не збігаються", path: ["confirm"] });

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type ForgotInput = z.infer<typeof forgotSchema>;
export type ResetInput = z.infer<typeof resetSchema>;
