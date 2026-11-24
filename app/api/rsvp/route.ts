import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { rsvpSchema } from "@/lib/validations/rsvp";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { message: "Requête invalide." },
      { status: 400 },
    );
  }

  const parsed = rsvpSchema.safeParse(body);

  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    return NextResponse.json(
      { message: firstIssue?.message ?? "Formulaire invalide.", errors: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const {
    fullName,
    email,
    willAttend,
    adultCount,
    childCount,
    guestCount,
    messageForBaby,
    dietaryRestrictions,
    allowPublicMessage,
  } = parsed.data;

  const supabase = createClient();

  // Le nombre de personnes et les allergies n'ont de sens que si on assiste :
  // on les ignore côté serveur en cas de refus, peu importe ce que le
  // formulaire a envoyé (défense en profondeur, pas seulement côté client).
  // guest_count reste le total (adultes + enfants). Un ancien formulaire qui
  // n'enverrait que guestCount est conservé tel quel (répartition "à préciser").
  let adults: number | null = null;
  let children: number | null = null;
  let total = 0;
  if (!willAttend) {
    adults = 0;
    children = 0;
  } else if (adultCount != null) {
    adults = adultCount;
    children = childCount ?? 0;
    total = adults + children;
  } else {
    total = guestCount!;
  }

  const baseRow = {
    full_name: fullName,
    email,
    guest_count: total,
    will_attend: willAttend,
    message_for_baby: messageForBaby || null,
    dietary_restrictions: willAttend ? dietaryRestrictions || null : null,
    allow_public_message: allowPublicMessage ?? false,
  };

  let { error } = await supabase
    .from("rsvp_responses")
    .insert({ ...baseRow, adult_count: adults, child_count: children });

  // Filet de sécurité : si la migration SQL adultes/enfants n'a pas encore été
  // exécutée, les nouvelles colonnes n'existent pas. On enregistre alors la
  // réponse avec le total seulement (si ≤ 5, l'ancienne limite de la base)
  // plutôt que de perdre la réponse d'un·e invité·e.
  const missingColumn =
    error &&
    (error.code === "PGRST204" ||
      error.code === "42703" ||
      /adult_count|child_count/.test(error.message ?? ""));
  if (missingColumn && total <= 5) {
    ({ error } = await supabase.from("rsvp_responses").insert(baseRow));
  }

  if (error) {
    console.error("Erreur d'insertion RSVP :", error);
    return NextResponse.json(
      { message: "Impossible d'enregistrer votre réponse pour le moment. Veuillez réessayer." },
      { status: 500 },
    );
  }

  return NextResponse.json({ message: "RSVP enregistré avec succès." }, { status: 201 });
}
