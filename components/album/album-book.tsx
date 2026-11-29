import type { CSSProperties, ReactNode } from "react";
import { jeuxConfig } from "@/lib/jeux/config";
import { siteConfig } from "@/lib/site-config";
import {
  buildAttendance,
  buildBetting,
  buildGifts,
  buildMessages,
  coverPhoto,
  formatDay,
  formatMoney,
  photoCount,
  photoGalleries,
  plural,
  type AlbumData,
  type AlbumGift,
  type AlbumPhoto,
} from "@/lib/album";
import "./album.css";

const TILTS = ["-1.6deg", "1deg", "-0.8deg", "1.5deg", "-1deg", "0.8deg", "-1.3deg"];

function Leaf({ style, flip }: { style: CSSProperties; flip?: boolean }) {
  return (
    <svg
      className="alb-leaf"
      viewBox="0 0 100 100"
      width="120"
      height="120"
      aria-hidden="true"
      style={{ ...style, transform: `${style.transform ?? ""} ${flip ? "scaleX(-1)" : ""}` }}
    >
      <path
        d="M50 6 C80 20 94 52 70 90 C60 98 42 98 30 90 C6 52 20 20 50 6Z"
        fill="#6f8545"
        opacity="0.85"
      />
      <path d="M50 12 L50 94" stroke="#fbf5e8" strokeWidth="2" opacity="0.7" fill="none" />
      <path
        d="M50 32 L34 22 M50 46 L28 36 M50 60 L30 52 M50 32 L66 22 M50 46 L72 36 M50 60 L70 52"
        stroke="#fbf5e8"
        strokeWidth="1.6"
        opacity="0.6"
        fill="none"
      />
    </svg>
  );
}

function Pawprints() {
  return (
    <div className="alb-divider" aria-hidden="true">
      <span>🐾</span>
    </div>
  );
}

function SectionHead({
  kicker,
  title,
  subtitle,
}: {
  kicker: string;
  title: string;
  subtitle?: ReactNode;
}) {
  return (
    <header>
      <p className="alb-kicker">{kicker}</p>
      <h2 className="alb-title">{title}</h2>
      {subtitle ? <p className="alb-subtitle">{subtitle}</p> : null}
      <Pawprints />
    </header>
  );
}

function Polaroid({ photo, index }: { photo: AlbumPhoto; index: number }) {
  return (
    <figure
      className={`alb-polaroid${photo.landscape ? " landscape" : ""}`}
      style={{ "--tilt": TILTS[index % TILTS.length] } as CSSProperties}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={photo.src} alt={photo.alt} />
    </figure>
  );
}

function GiftGroup({ title, emoji, items }: { title: string; emoji: string; items: AlbumGift[] }) {
  if (items.length === 0) return null;
  return (
    <div className="alb-gift-group">
      <h3 className="alb-subhead" style={{ marginTop: 0 }}>
        {emoji} {title} · {items.length}
      </h3>
      <div className="alb-gifts">
        {items.map((gift) => (
          <div key={gift.id} className="alb-gift">
            <div className="thumb">
              {gift.image_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={gift.image_url} alt="" />
              ) : (
                <span aria-hidden="true">🎁</span>
              )}
            </div>
            <div>
              <div className="name">{gift.name}</div>
              <div className="date">Réservé le {formatDay(gift.purchased_at)}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AlbumBook({ data }: { data: AlbumData }) {
  const attendance = buildAttendance(data.rsvps);
  const messages = buildMessages(data.rsvps);
  const gifts = buildGifts(data.gifts);
  const betting = buildBetting(data.bets, data.babyGender);

  const votes = data.guesses.girl + data.guesses.boy;
  const girlPct = votes > 0 ? Math.round((data.guesses.girl / votes) * 100) : 0;
  const boyPct = votes > 0 ? 100 - girlPct : 0;

  const reveal =
    data.babyGender === "girl"
      ? jeuxConfig.reveal.girl
      : data.babyGender === "boy"
        ? jeuxConfig.reveal.boy
        : null;

  const [galleryA, galleryB, galleryC] = photoGalleries;

  const renderGallery = (gallery: (typeof photoGalleries)[number]) => (
    <section className="alb-sheet">
      <SectionHead kicker={gallery.kicker} title={gallery.title} />
      <div className="alb-gallery">
        {gallery.photos.map((photo, i) => (
          <Polaroid key={photo.src} photo={photo} index={i} />
        ))}
      </div>
    </section>
  );

  return (
    <div className="alb-root">
      {/* ===== Couverture ===== */}
      <section className="alb-sheet alb-cover">
        <div className="alb-spots top" aria-hidden="true" />
        <div className="alb-spots bottom" aria-hidden="true" />
        <Leaf style={{ top: 40, left: -14, transform: "rotate(-20deg)" }} />
        <Leaf style={{ top: 40, right: -14, transform: "rotate(20deg)" }} flip />
        <p className="tagline">Born to be wild</p>
        <h1>Album souvenir</h1>
        <p className="sub">{siteConfig.title}</p>
        <div className="alb-arch">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={coverPhoto.src} alt={coverPhoto.alt} />
        </div>
        <p className="when">
          <strong>{siteConfig.eventDateLabel}</strong> · {siteConfig.eventTimeLabel}
          <br />
          {siteConfig.location.name}, {siteConfig.location.city}
        </p>
      </section>

      {/* ===== Introduction ===== */}
      <section className="alb-sheet">
        <SectionHead kicker="Notre histoire du jour" title="Une journée safari" />
        <p className="alb-lead">
          Famille et amis se sont réunis autour de Bébé Lafrenière pour une matinée remplie de
          rires, de cadeaux, de jeux et de mots doux. Voici de quoi s’en souvenir longtemps.
        </p>
        <div className="alb-stats">
          <div className="alb-stat">
            <div className="n">{attendance.people}</div>
            <div className="l">personnes attendues</div>
          </div>
          <div className="alb-stat">
            <div className="n">{messages.length}</div>
            <div className="l">{messages.length === 1 ? "message pour bébé" : "messages pour bébé"}</div>
          </div>
          <div className="alb-stat">
            <div className="n">{data.giftsLocked ? "—" : gifts.total}</div>
            <div className="l">cadeaux réservés sur le site</div>
          </div>
          <div className="alb-stat">
            <div className="n">{votes}</div>
            <div className="l">{votes === 1 ? "mission terminée" : "missions terminées"}</div>
          </div>
          <div className="alb-stat">
            <div className="n">{betting.accepted.length}</div>
            <div className="l">{betting.accepted.length === 1 ? "pari amical" : "paris amicaux"}</div>
          </div>
          <div className="alb-stat">
            <div className="n">{photoCount}</div>
            <div className="l">photos souvenirs</div>
          </div>
        </div>
      </section>

      {/* ===== Présences ===== */}
      <section className="alb-sheet">
        <SectionHead
          kicker="La grande troupe"
          title="Ils ont répondu présent"
          subtitle={
            <>
              {plural(attendance.confirmed.length, "réponse confirmée", "réponses confirmées")} ·{" "}
              {plural(attendance.people, "personne", "personnes")}
              {attendance.adults + attendance.children > 0 && (
                <>
                  {" "}
                  ({plural(attendance.adults, "adulte", "adultes")},{" "}
                  {plural(attendance.children, "enfant", "enfants")}
                  {attendance.unspecified > 0 ? `, ${attendance.unspecified} à préciser` : ""})
                </>
              )}
            </>
          }
        />
        {attendance.confirmed.length === 0 ? (
          <p className="alb-empty">Aucune présence confirmée pour le moment.</p>
        ) : (
          <div className="alb-guests">
            {attendance.confirmed.map((r) => (
              <div key={`${r.full_name}-${r.created_at}`} className="alb-guest">
                <span className="who">{r.full_name}</span>
                <span className="detail">
                  {r.adult_count != null
                    ? [
                        plural(r.adult_count, "adulte", "adultes"),
                        (r.child_count ?? 0) > 0 ? plural(r.child_count ?? 0, "enfant", "enfants") : null,
                      ]
                        .filter(Boolean)
                        .join(" + ")
                    : plural(r.guest_count, "personne", "personnes")}
                </span>
              </div>
            ))}
          </div>
        )}

        {attendance.declined.length > 0 && (
          <>
            <h3 className="alb-subhead">💌 Avec nous par la pensée</h3>
            <p className="alb-note">{attendance.declined.map((r) => r.full_name).join(" · ")}</p>
          </>
        )}
      </section>

      {renderGallery(galleryA)}

      {/* ===== Messages ===== */}
      <section className="alb-sheet">
        <SectionHead
          kicker="Pour toi, bébé"
          title="Les mots doux"
          subtitle="Les petits mots laissés par celles et ceux qui t’attendent avec impatience."
        />
        {messages.length === 0 ? (
          <p className="alb-empty">Aucun message pour le moment.</p>
        ) : (
          <div className="alb-messages">
            {messages.map((m) => (
              <blockquote key={`${m.full_name}-${m.created_at}`} className="alb-msg">
                <p>« {m.message_for_baby?.trim()} »</p>
                <div className="by">— {m.full_name}</div>
              </blockquote>
            ))}
          </div>
        )}
      </section>

      {/* ===== Cadeaux ===== */}
      <section className="alb-sheet">
        <SectionHead
          kicker="Merci pour tant de générosité"
          title="Les cadeaux"
          subtitle="Les articles réservés avec « Je l’offre » sur le site, dans l’ordre où ils ont été choisis."
        />
        {data.giftsLocked ? (
          <p className="alb-empty">
            Le registre est verrouillé (cadenas de surprise). Déverrouille-le dans le tableau de bord
            pour que les cadeaux réservés apparaissent ici, puis recharge cette page.
          </p>
        ) : gifts.total === 0 ? (
          <p className="alb-empty">Aucun cadeau n’a été réservé sur le site.</p>
        ) : (
          <>
            <GiftGroup title="Registre pour bébé" emoji="🍼" items={gifts.bebe} />
            <GiftGroup title="Cadeaux spéciaux" emoji="🎁" items={gifts.cadeau} />
            <GiftGroup title="Idées de livres" emoji="📚" items={gifts.livre} />
          </>
        )}
        <p className="alb-note" style={{ marginTop: 26, textAlign: "center" }}>
          Plusieurs cadeaux ont aussi été apportés en main propre : tous ne passent pas par le site.
        </p>
      </section>

      {renderGallery(galleryB)}

      {/* ===== Missions Bébé Lafrenière ===== */}
      <section className="alb-sheet">
        <SectionHead
          kicker="Le jeu des invités"
          title={jeuxConfig.intro.title}
          subtitle="Trois missions à réussir pour dévoiler le plus grand secret de l’année."
        />
        <div className="alb-missions">
          {jeuxConfig.missions.map((mission, i) => (
            <div key={mission.label} className="alb-mission">
              <div className="sym" aria-hidden="true">
                {mission.symbol}
              </div>
              <div className="num">Mission {i + 1}</div>
              <div className="lab">{mission.label}</div>
            </div>
          ))}
        </div>

        <h3 className="alb-subhead">🗳️ Team Fille ou Team Garçon ?</h3>
        {votes === 0 ? (
          <p className="alb-empty">Aucun vote n’a été enregistré.</p>
        ) : (
          <>
            <div className="alb-versus" role="img" aria-label={`${girlPct} % fille, ${boyPct} % garçon`}>
              {data.guesses.girl > 0 && (
                <div className="girl" style={{ width: `${girlPct}%` }}>
                  Fille · {data.guesses.girl}
                </div>
              )}
              {data.guesses.boy > 0 && (
                <div className="boy" style={{ width: `${boyPct}%` }}>
                  Garçon · {data.guesses.boy}
                </div>
              )}
            </div>
            <p className="alb-note" style={{ marginTop: 10, textAlign: "center" }}>
              {plural(votes, "vote", "votes")} · {girlPct} % Team Fille, {boyPct} % Team Garçon
            </p>
          </>
        )}

        <div className={`alb-reveal ${data.babyGender ?? "none"}`}>
          <p className="alb-kicker" style={{ marginBottom: 8 }}>
            Le secret dévoilé
          </p>
          <div className="big">{reveal ? reveal.title : "Le secret n’est pas encore configuré"}</div>
          {reveal && <p style={{ marginTop: 8 }}>{reveal.subtitle}</p>}
        </div>
      </section>

      {/* ===== Pari amical ===== */}
      <section className="alb-sheet">
        <SectionHead
          kicker="Entre amis, pour le plaisir"
          title="Le pari amical"
          subtitle="Chaque mise allait dans un pot commun ; les gagnant·es se partagent le tout au prorata de leur mise."
        />
        {betting.accepted.length === 0 ? (
          <p className="alb-empty">Aucune mise acceptée.</p>
        ) : (
          <>
            <div className="alb-pools">
              <div className="alb-stat">
                <div className="n">{formatMoney(betting.poolGirl)}</div>
                <div className="l">
                  côté Fille · {plural(betting.girlBets.length, "mise", "mises")}
                </div>
              </div>
              <div className="alb-stat">
                <div className="n">{formatMoney(betting.poolBoy)}</div>
                <div className="l">
                  côté Garçon · {plural(betting.boyBets.length, "mise", "mises")}
                </div>
              </div>
              <div className="alb-stat">
                <div className="n">{formatMoney(betting.total)}</div>
                <div className="l">pot total</div>
              </div>
            </div>

            {reveal && (
              <>
                <h3 className="alb-subhead">🏆 Les gagnant·es</h3>
                {betting.winners.length === 0 ? (
                  <p className="alb-note">Personne n’avait parié sur le bon côté.</p>
                ) : (
                  <table className="alb-table">
                    <thead>
                      <tr>
                        <th>Nom</th>
                        <th className="num">Mise</th>
                        <th className="num">Gain total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {betting.winners.map((w, i) => (
                        <tr key={`${w.name}-${i}`}>
                          <td>
                            <span className="alb-chip win">{w.name}</span>
                          </td>
                          <td className="num">{formatMoney(w.amount)}</td>
                          <td className="num">
                            <strong>{formatMoney(w.payout)}</strong>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </>
            )}

            <h3 className="alb-subhead">🎟️ Toutes les mises</h3>
            <table className="alb-table">
              <thead>
                <tr>
                  <th>Nom</th>
                  <th>Choix</th>
                  <th className="num">Mise</th>
                </tr>
              </thead>
              <tbody>
                {betting.accepted.map((b, i) => (
                  <tr key={`${b.bettor_name}-${i}`}>
                    <td>{b.bettor_name}</td>
                    <td>
                      <span className={`alb-chip ${b.choice}`}>
                        {b.choice === "girl" ? "Fille" : "Garçon"}
                      </span>
                    </td>
                    <td className="num">{formatMoney(Number(b.amount))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {betting.pendingCount > 0 && (
              <p className="alb-note" style={{ marginTop: 12 }}>
                {plural(betting.pendingCount, "mise est encore", "mises sont encore")} en attente de
                confirmation et {betting.pendingCount === 1 ? "n’est" : "ne sont"} pas comptée
                {betting.pendingCount === 1 ? "" : "s"} ici.
              </p>
            )}
          </>
        )}
      </section>

      {renderGallery(galleryC)}

      {/* ===== Mot de la fin ===== */}
      <section className="alb-sheet alb-closing">
        <div className="alb-spots top" aria-hidden="true" />
        <div className="alb-spots bottom" aria-hidden="true" />
        <Leaf style={{ bottom: 40, left: -14, transform: "rotate(-160deg)" }} />
        <Leaf style={{ bottom: 40, right: -14, transform: "rotate(160deg)" }} flip />
        <p className="alb-kicker">Merci</p>
        <p className="thanks" style={{ marginTop: 14 }}>
          Merci d’avoir fait de cette journée un souvenir inoubliable. Bébé Lafrenière est déjà
          entouré de tant d’amour.
        </p>
        <p className="sign">Avec toute notre affection, les futurs parents 🦒</p>
      </section>
    </div>
  );
}
