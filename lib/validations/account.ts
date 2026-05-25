import { z } from "zod";

const NAME_MAX_LENGTH = 50;
const PHONE_MAX_LENGTH = 20;
const PHONE_DIGIT_MIN = 8;
const PHONE_DIGIT_MAX = 15;

export const profileSchema = z.object({
    firstName: z
        .string()
        .trim()
        .min(1, "First name is required")
        .max(NAME_MAX_LENGTH, `First name must be ${NAME_MAX_LENGTH} characters or less`)
        .regex(/^[^0-9]*$/, "Name cannot contain numbers"),
    lastName: z
        .string()
        .trim()
        .min(1, "Last name is required")
        .max(NAME_MAX_LENGTH, `Last name must be ${NAME_MAX_LENGTH} characters or less`)
        .regex(/^[^0-9]*$/, "Name cannot contain numbers"),
    phone: z
        .string()
        .trim()
        .min(1, "Please enter a valid phone number")
        .max(PHONE_MAX_LENGTH, `Phone number must be ${PHONE_MAX_LENGTH} characters or less`)
        .refine((val) => /^\+?[0-9 ]+$/.test(val), {
            message: "Use digits, spaces, and an optional leading + only",
        })
        .refine((val) => val.indexOf("+") <= 0, {
            message: "The + sign can only appear at the start",
        })
        .refine((val) => {
            const digitLength = val.replace(/\D/g, "").length;
            return digitLength >= PHONE_DIGIT_MIN && digitLength <= PHONE_DIGIT_MAX;
        }, {
            message: `Phone number must contain ${PHONE_DIGIT_MIN}-${PHONE_DIGIT_MAX} digits`,
        }),
});

export type ProfileFormValues = z.infer<typeof profileSchema>;
