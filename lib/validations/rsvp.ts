import { z } from "zod";

// Schéma partagé entre le formulaire client (react-hook-form) et l'API /api/rsvp
export const rsvpSchema = z
  .object({
    willAttend: z.boolean({
      required_error: "Veuillez indiquer si vous serez présent·e.",
      invalid_type_error: "Veuillez indiquer si vous serez présent·e.",
    }),
    fullName: z
      .string({
        required_error: "Le nom complet est requis.",
        invalid_type_error: "Le nom complet est requis.",
      })
      .trim()
      .min(2, "Le nom complet doit contenir au moins 2 caractères.")
      .max(100, "Le nom complet est trop long."),
    email: z
      .string({
        required_error: "L'adresse courriel est requise.",
        invalid_type_error: "L'adresse courriel est requise.",
      })
      .trim()
      .min(1, "L'adresse courriel est requise.")
      .email("Veuillez entrer une adresse courriel valide."),
    // Requis seulement si on assiste : voir le superRefine ci-dessous.
    // adultCount + childCount remplacent guestCount (gardé pour compatibilité
    // avec un ancien formulaire encore ouvert dans un navigateur).
    adultCount: z.coerce
      .number()
      .int()
      .min(1, "Il doit y avoir au moins 1 adulte.")
      .max(6, "Le nombre d'adultes doit être entre 1 et 6.")
      .optional(),
    childCount: z.coerce
      .number()
      .int()
      .min(0, "Le nombre d'enfants doit être entre 0 et 4.")
      .max(4, "Le nombre d'enfants doit être entre 0 et 4.")
      .optional(),
    guestCount: z.coerce
      .number()
      .int()
      .min(1, "Le nombre de personnes doit être entre 1 et 10.")
      .max(10, "Le nombre de personnes doit être entre 1 et 10.")
      .optional(),
    messageForBaby: z
      .string()
      .trim()
      .max(500, "Le message ne peut pas dépasser 500 caractères.")
      .optional()
      .or(z.literal("")),
    dietaryRestrictions: z
      .string()
      .trim()
      .max(300, "Ce champ ne peut pas dépasser 300 caractères.")
      .optional()
      .or(z.literal("")),
    allowPublicMessage: z.boolean().optional().default(false),
  })
  .superRefine((data, ctx) => {
    if (data.willAttend && data.adultCount == null && data.guestCount == null) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["adultCount"],
        message: "Veuillez indiquer le nombre d'adultes.",
      });
    }
  });

export type RsvpFormValues = z.infer<typeof rsvpSchema>;
