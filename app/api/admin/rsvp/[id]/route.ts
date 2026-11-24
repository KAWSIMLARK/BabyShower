import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

// Permet à l'administrateur de corriger manuellement une présence ou le nombre
// d'adultes / d'enfants, ou de retirer uniquement le message pour bébé (sans
// supprimer tout le RSVP).
// (protégé par le middleware, voir lib/supabase/middleware.ts)
export async function PATCH(request: Request, { params }: { params: { id: string } }) {
  let body: {
    willAttend?: boolean;
    adultCount?: number;
    childCount?: number;
    clearMessage?: boolean;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ message: "Requête invalide." }, { status: 400 });
  }

  const update: Record<string, unknown> = {};

  // Adultes + enfants : guest_count reste toujours le total des deux. Mêmes
  // limites que la base (0 à 10 chacun, 10 au total) ; 0 adulte et 0 enfant =
  // réponse "absent·e".
  if (body.adultCount !== undefined || body.childCount !== undefined) {
    const { adultCount, childCount } = body;
    const valid = (n: unknown) => typeof n === "number" && Number.isInteger(n) && n >= 0 && n <= 10;
    if (!valid(adultCount) || !valid(childCount) || adultCount! + childCount! > 10) {
      return NextResponse.json(
        { message: "Adultes et enfants doivent être des entiers de 0 à 10 (10 personnes au total)." },
        { status: 400 },
      );
    }
    update.adult_count = adultCount;
    update.child_count = childCount;
    update.guest_count = adultCount! + childCount!;
  }

  if (body.willAttend !== undefined) {
    if (typeof body.willAttend !== "boolean") {
      return NextResponse.json(
        { message: "Le champ willAttend (booléen) est requis." },
        { status: 400 },
      );
    }
    update.will_attend = body.willAttend;
  }

  if (body.clearMessage) {
    update.message_for_baby = null;
    update.allow_public_message = false;
  }

  if (Object.keys(update).length === 0) {
    return NextResponse.json({ message: "Aucune modification fournie." }, { status: 400 });
  }

  const supabase = createClient();

  // .select("id") est indispensable ici : sans lui, une politique RLS qui
  // bloque silencieusement la ligne (0 ligne touchée) renvoie quand même un
  // succès sans erreur — le front afficherait "mis à jour" alors que rien ne
  // s'est passé, et la valeur reviendrait à l'ancienne au prochain chargement.
  const { data, error } = await supabase
    .from("rsvp_responses")
    .update(update)
    .eq("id", params.id)
    .select("id");

  if (error) {
    console.error("Erreur de mise à jour du RSVP :", error);
    return NextResponse.json({ message: "Impossible de mettre à jour ce RSVP." }, { status: 500 });
  }

  if (!data || data.length === 0) {
    return NextResponse.json(
      { message: "Cette réponse est introuvable ou l'action n'a pas été autorisée." },
      { status: 404 },
    );
  }

  return NextResponse.json({ message: "RSVP mis à jour." });
}

// Permet à l'administrateur de supprimer une réponse (ex. entrée de test ou en double)
export async function DELETE(_request: Request, { params }: { params: { id: string } }) {
  const supabase = createClient();

  const { data, error } = await supabase
    .from("rsvp_responses")
    .delete()
    .eq("id", params.id)
    .select("id");

  if (error) {
    console.error("Erreur de suppression du RSVP :", error);
    return NextResponse.json({ message: "Impossible de supprimer ce RSVP." }, { status: 500 });
  }

  if (!data || data.length === 0) {
    return NextResponse.json(
      { message: "Cette réponse est introuvable ou la suppression n'a pas été autorisée." },
      { status: 404 },
    );
  }

  return NextResponse.json({ message: "RSVP supprimé." });
}
