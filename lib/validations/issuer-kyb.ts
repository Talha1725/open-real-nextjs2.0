import { z } from "zod";

export const issuerKybSchema = z.object({
  organizationName: z.string().min(1, "Entity legal name is required"),
  countryOfIncorporation: z.string().min(1, "Country is required"),
  entityType: z.string().min(1, "Entity type is required"),
  registrationNumber: z.string().min(1, "Registration number is required"),
  representativeName: z.string().min(1, "Representative name is required"),
  representativeEmail: z
    .string()
    .min(1, "Representative email is required")
    .email("Please enter a valid representative email"),
  ownershipControlInformation: z
    .string()
    .min(1, "Ownership / Control information is required"),
});

export type IssuerKybFormValues = z.infer<typeof issuerKybSchema>;
