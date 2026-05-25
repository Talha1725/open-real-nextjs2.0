import { z } from "zod";

const SUPPORT_EMAIL_MAX_LENGTH = 254;
const SUPPORT_PHONE_MAX_LENGTH = 20;
const SUPPORT_PHONE_DIGIT_MIN = 8;
const SUPPORT_PHONE_DIGIT_MAX = 15;

export const optionalSupportPhoneSchema = z
    .string()
    .trim()
    .max(SUPPORT_PHONE_MAX_LENGTH, `Phone number must be ${SUPPORT_PHONE_MAX_LENGTH} characters or less`)
    .refine((val) => val === "" || /^\+?[0-9 ]+$/.test(val), {
        message: "Use digits, spaces, and an optional leading + only",
    })
    .refine((val) => val.indexOf("+") <= 0, {
        message: "The + sign can only appear at the start",
    })
    .refine((val) => {
        if (val === "") return true;
        const digitLength = val.replace(/\D/g, "").length;
        return digitLength >= SUPPORT_PHONE_DIGIT_MIN && digitLength <= SUPPORT_PHONE_DIGIT_MAX;
    }, {
        message: `Phone number must contain ${SUPPORT_PHONE_DIGIT_MIN}-${SUPPORT_PHONE_DIGIT_MAX} digits`,
    });

export const supportSettingsSchema = z.object({
    email: z
        .string()
        .trim()
        .max(SUPPORT_EMAIL_MAX_LENGTH, `Email must be ${SUPPORT_EMAIL_MAX_LENGTH} characters or less`)
        .email("Enter a valid support email")
        .or(z.literal("")),
    phone: optionalSupportPhoneSchema,
    chatEnabled: z.boolean().optional(),
});

export type SupportSettingsFormValues = z.infer<typeof supportSettingsSchema>;
