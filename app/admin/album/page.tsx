import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { resolveIsLocked } from "@/lib/registry-lock";
import { AlbumBook } from "@/components/album/album-book";
import { PrintButton } from "@/components/album/print-button";
import { Button } from "@/components/ui/button";
import type { AlbumBet, AlbumGift, AlbumRsvp } from "@/lib/album";

export const dynamic = "force-dynamic";

export const metadata = { title: "Album souvenir — Bébé Lafrenière" };

// Album souvenir : page en lecture seule, réservée à l'admin (protégée par le
// middleware comme tout /admin). Rien n'est écrit ni supprimé en base.
export default async function AlbumPage() {
  const supabase = createClient();

  const [rsvp, lock, gifts, settings, guesses, bets] = await Promise.all([
    supabase
      .from("rsvp_responses")
      .select("full_name, will_attend, guest_count, adult_count, child_count, message_for_baby, created_at")
      .order("created_at", { ascending: true }),
    supabase.from("registry_lock").select("is_locked").eq("id", true).maybeSingle(),
    supabase
      .from("gift_items")
      .select("id, name, image_url, category, purchased_at")
      .eq("is_purchased", true),
    supabase.from("gender_reveal_settings").select("baby_gender").eq("id", true).maybeSingle(),
    supabase.from("gender_reveal_guesses").select("guess"),
    supabase.from("gender_bets").select("bettor_name, amount, choice, status"),
  ]);

  // Les colonnes adultes / enfants n'existent qu'après la migration SQL
  // « adultes / enfants » : sans elle, on relit sans ces colonnes.
  let rsvpRows = rsvp.data as AlbumRsvp[] | null;
  if (rsvp.error) {
    const fallback = await supabase
      .from("rsvp_responses")
      .select("full_name, will_attend, guest_count, message_for_baby, created_at")
      .order("created_at", { ascending: true });
    rsvpRows = (fallback.data ?? []).map((r) => ({
      ...r,
      adult_count: null,
      child_count: null,
    })) as AlbumRsvp[];
    if (fallback.error) console.error("Erreur de lecture des RSVP pour l'album :", fallback.error);
  }

  for (const [label, error] of [
    ["verrou", lock.error],
    ["cadeaux", gifts.error],
    ["configuration du jeu", settings.error],
    ["votes", guesses.error],
    ["paris", bets.error],
  ] as const) {
    if (error) console.error(`Erreur de lecture (${label}) pour l'album :`, error);
  }

  const guessCounts = (guesses.data ?? []).reduce(
    (acc, row) => {
      if (row.guess === "girl") acc.girl += 1;
      else if (row.guess === "boy") acc.boy += 1;
      return acc;
    },
    { girl: 0, boy: 0 },
  );

  const gender = settings.data?.baby_gender;

  return (
    <>
      <div className="alb-root" style={{ minHeight: 0, paddingBottom: 0 }}>
        <div className="alb-toolbar">
          <Button asChild variant="outline">
            <Link href="/admin">
              <ArrowLeft className="h-4 w-4" /> Tableau de bord
            </Link>
          </Button>
          <p>
            Pour en faire un livre : « Imprimer », puis choisis « Enregistrer en PDF » (format
            Lettre, marges par défaut, option « Graphiques d’arrière-plan » cochée).
          </p>
          <PrintButton />
        </div>
      </div>
      <AlbumBook
        data={{
          rsvps: rsvpRows ?? [],
          gifts: (gifts.data ?? []) as AlbumGift[],
          giftsLocked: resolveIsLocked(lock.data, lock.error),
          babyGender: gender === "girl" || gender === "boy" ? gender : null,
          guesses: guessCounts,
          bets: (bets.data ?? []) as AlbumBet[],
        }}
      />
    </>
  );
}
