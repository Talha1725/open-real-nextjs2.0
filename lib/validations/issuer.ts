import { z } from "zod";

const requiredPositiveNumber = (requiredMessage: string, minMessage: string) =>
    z.number({ message: requiredMessage }).min(1, minMessage);

export const newOpportunitySchema = z.object({
    title: z
        .string()
        .min(1, "Opportunity title is required")
        .max(200, "Title must be less than 200 characters"),
    assetClass: z.string().min(1, "Asset class is required"),
    targetReturn: z
        .string()
        .min(1, "Target return is required")
        .refine((val) => !isNaN(Number(val)), { message: "Must be a valid number" })
        .refine((val) => Number(val) >= 0, { message: "Cannot be negative" })
        .max(20, "Target return is too long"),
    country: z.string().min(1, "Country is required"),
    structure: z.string().min(1, "Structure is required"),
    currency: z.string().min(1, "Currency is required"),
    summary: z
        .string()
        .min(1, "Summary is required")
        .max(5000, "Summary is too long"),
    investmentThesis: z
        .string()
        .min(1, "Investment thesis is required")
        .max(5000, "Investment thesis is too long"),
    whatInvestorsAreBuying: z
        .string()
        .min(1, "Please describe what investors are buying")
        .max(5000, "Description is too long"),
    risks: z
        .string()
        .min(1, "Risks are required")
        .max(5000, "Risks section is too long"),
    feesAndConflicts: z
        .string()
        .min(1, "Fees and conflicts are required")
        .max(5000, "Fees and conflicts section is too long"),
    minimumAmount: requiredPositiveNumber(
        "Minimum amount is required",
        "Minimum amount must be greater than 0",
    ),
    maximumAmount: requiredPositiveNumber(
        "Maximum amount is required",
        "Maximum amount must be greater than 0",
    ),
    faq: z.array(
        z.object({
            question: z.string().min(1, "Question is required"),
            answer: z.string().min(1, "Answer is required"),
        }),
    ),
}).refine((values) => values.maximumAmount >= values.minimumAmount, {
    message: "Minimum amount cannot exceed maximum amount",
    path: ["maximumAmount"],
});

export type NewOpportunityFormValues = z.infer<typeof newOpportunitySchema>;

export const editOpportunitySchema = z.object({
    title: z
        .string()
        .min(1, "Opportunity title is required")
        .max(200, "Title must be less than 200 characters"),
    assetClass: z.string().min(1, "Asset class is required"),
    country: z.string().min(1, "Country is required"),
    currency: z.string().min(1, "Currency is required"),
    summary: z
        .string()
        .min(1, "Summary is required")
        .max(5000, "Summary is too long"),
    investmentThesis: z
        .string()
        .min(1, "Investment thesis is required")
        .max(5000, "Investment thesis is too long"),
    whatInvestorsAreBuying: z
        .string()
        .min(1, "Please describe what investors are buying")
        .max(5000, "Description is too long"),
    risks: z
        .string()
        .min(1, "Risks are required")
        .max(5000, "Risks section is too long"),
    feesAndConflicts: z
        .string()
        .min(1, "Fees and conflicts are required")
        .max(5000, "Fees and conflicts section is too long"),
    minimumAmount: requiredPositiveNumber(
        "Minimum amount is required",
        "Minimum amount must be greater than 0",
    ),
    maximumAmount: requiredPositiveNumber(
        "Maximum amount is required",
        "Maximum amount must be greater than 0",
    ),
    faq: z.array(
        z.object({
            question: z.string().min(1, "Question is required"),
            answer: z.string().min(1, "Answer is required"),
        }),
    ),
}).refine((values) => values.maximumAmount >= values.minimumAmount, {
    message: "Minimum amount cannot exceed maximum amount",
    path: ["maximumAmount"],
});

export type EditOpportunityFormValues = z.infer<typeof editOpportunitySchema>;
