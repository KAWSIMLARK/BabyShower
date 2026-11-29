// Données et calculs de l'album souvenir (page admin /admin/album).
// Tout est calculé à partir des données déjà enregistrées : rien n'est écrit
// ni supprimé en base par l'album.

export type AlbumRsvp = {
  full_name: string;
  will_attend: boolean;
  guest_count: number;
  adult_count: number | null;
  child_count: number | null;
  message_for_baby: string | null;
  created_at: string;
};

export type AlbumGift = {
  id: string;
  name: string;
  image_url: string | null;
  category: "cadeau" | "livre" | "bebe";
  purchased_at: string | null;
};

export type AlbumBet = {
  bettor_name: string;
  amount: number;
  choice: "girl" | "boy";
  status: "pending" | "accepted" | "rejected";
};

export type AlbumData = {
  rsvps: AlbumRsvp[];
  gifts: AlbumGift[];
  // Cadenas du registre actif : on ne révèle alors pas les cadeaux offerts.
  giftsLocked: boolean;
  babyGender: "girl" | "boy" | null;
  guesses: { girl: number; boy: number };
  bets: AlbumBet[];
};

export type AlbumPhoto = {
  src: string;
  alt: string;
  landscape?: boolean;
};

const photo = (n: number, alt: string, landscape = false): AlbumPhoto => ({
  src: `/images/album/photo-${String(n).padStart(2, "0")}.jpg`,
  alt,
  landscape,
});

// Photo de couverture : la bannière « Bienvenue au shower ».
export const coverPhoto = photo(1, "Arche de ballons safari et bannière Bienvenue au shower");

// Trois pages de photos, intercalées entre les sections de données.
export const photoGalleries: { title: string; kicker: string; photos: AlbumPhoto[] }[] = [
  {
    kicker: "Les amis et la famille",
    title: "Le grand jour",
    photos: [
      photo(19, "Souvenir du grand jour"),
      photo(20, "Souvenir du grand jour"),
      photo(2, "Souvenir du grand jour"),
      photo(17, "Souvenir du grand jour"),
      photo(18, "Souvenir du grand jour"),
      photo(9, "Souvenir du grand jour"),
    ],
  },
  {
    kicker: "Déballage en famille",
    title: "Les cadeaux",
    photos: [
      photo(3, "Souvenir du déballage des cadeaux"),
      photo(4, "Souvenir du déballage des cadeaux"),
      photo(5, "Souvenir du déballage des cadeaux"),
      photo(6, "Souvenir du déballage des cadeaux"),
      photo(7, "Souvenir du déballage des cadeaux"),
      photo(8, "Souvenir du déballage des cadeaux"),
    ],
  },
  {
    kicker: "Des souvenirs à garder",
    title: "Entourés d’amour",
    photos: [
      photo(10, "Souvenir de la fête entouré·e d’amour"),
      photo(11, "Souvenir de la fête entouré·e d’amour"),
      photo(12, "Souvenir de la fête entouré·e d’amour"),
      photo(13, "Souvenir de la fête entouré·e d’amour"),
      photo(14, "Souvenir de la fête entouré·e d’amour"),
      photo(15, "Souvenir de la fête entouré·e d’amour"),
      photo(16, "Souvenir de la fête entouré·e d’amour", true),
    ],
  },
];

export const photoCount = photoGalleries.reduce((n, g) => n + g.photos.length, 0) + 1;

const money = new Intl.NumberFormat("fr-CA", { style: "currency", currency: "CAD" });
export const formatMoney = (value: number) => money.format(value);

export function formatDay(iso: string | null) {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString("fr-CA", {
    day: "numeric",
    month: "long",
    timeZone: "America/Toronto",
  });
}

export function plural(n: number, one: string, many: string) {
  return `${n} ${n === 1 ? one : many}`;
}

export function buildAttendance(rsvps: AlbumRsvp[]) {
  const byName = (a: AlbumRsvp, b: AlbumRsvp) => a.full_name.localeCompare(b.full_name, "fr");
  const confirmed = rsvps.filter((r) => r.will_attend).sort(byName);
  const declined = rsvps.filter((r) => !r.will_attend).sort(byName);

  const people = confirmed.reduce((s, r) => s + r.guest_count, 0);
  const adults = confirmed.reduce((s, r) => s + (r.adult_count ?? 0), 0);
  const children = confirmed.reduce((s, r) => s + (r.child_count ?? 0), 0);
  const unspecified = confirmed
    .filter((r) => r.adult_count == null)
    .reduce((s, r) => s + r.guest_count, 0);

  return { confirmed, declined, people, adults, children, unspecified };
}

export function buildMessages(rsvps: AlbumRsvp[]) {
  return rsvps
    .filter((r) => r.message_for_baby && r.message_for_baby.trim().length > 0)
    .sort((a, b) => a.created_at.localeCompare(b.created_at));
}

export function buildGifts(gifts: AlbumGift[]) {
  const offered = gifts
    .filter((g) => g.purchased_at)
    .sort((a, b) => (a.purchased_at ?? "").localeCompare(b.purchased_at ?? ""));
  return {
    bebe: offered.filter((g) => g.category === "bebe"),
    cadeau: offered.filter((g) => g.category === "cadeau"),
    livre: offered.filter((g) => g.category === "livre"),
    total: offered.length,
  };
}

// Pari à la pari-mutuel (même formule que le tableau admin) : chaque
// gagnant·e récupère sa mise + une part du pot des perdant·es,
// proportionnelle à sa mise : mise × pot total ÷ pot du côté gagnant.
export function buildBetting(bets: AlbumBet[], gender: "girl" | "boy" | null) {
  const accepted = bets.filter((b) => b.status === "accepted");
  const pendingCount = bets.filter((b) => b.status === "pending").length;
  const sum = (list: AlbumBet[]) => list.reduce((s, b) => s + Number(b.amount), 0);

  const girlBets = accepted.filter((b) => b.choice === "girl");
  const boyBets = accepted.filter((b) => b.choice === "boy");
  const poolGirl = sum(girlBets);
  const poolBoy = sum(boyBets);
  const total = poolGirl + poolBoy;

  const winnersBets = gender ? (gender === "girl" ? girlBets : boyBets) : [];
  const poolWin = gender ? (gender === "girl" ? poolGirl : poolBoy) : 0;
  const winners = winnersBets
    .map((b) => ({
      name: b.bettor_name,
      amount: Number(b.amount),
      payout: poolWin > 0 ? (Number(b.amount) * total) / poolWin : Number(b.amount),
    }))
    .sort((a, b) => b.payout - a.payout);

  return {
    accepted,
    pendingCount,
    girlBets,
    boyBets,
    poolGirl,
    poolBoy,
    total,
    winners,
  };
}
