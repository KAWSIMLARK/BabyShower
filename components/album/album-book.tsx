import type { CSSProperties, ReactNode } from "react";
import { jeuxConfig } from "@/lib/jeux/config";
import { siteConfig } from "@/lib/site-config";
import {
  buildAttendance,
  buildBetting,
  buildMessages,
  coverPhoto,
  formatMoney,
  photoGalleries,
  plural,
  type AlbumData,
} from "@/lib/album";
import "./album.css";

// Taches de girafe : polygones aux coins arrondis (trait épais + jointure ronde).
function Blobs({ style, color }: { style: CSSProperties; color: string }) {
  return (
    <svg
      className="alb-blobs"
      viewBox="0 0 220 220"
      width="220"
      height="220"
      aria-hidden="true"
      style={style}
    >
      <g fill={color} stroke={color} strokeWidth="14" strokeLinejoin="round">
        <path d="M30 40 L78 24 L104 62 L82 108 L36 96Z" />
        <path d="M128 18 L176 34 L186 78 L148 96 L116 64Z" />
        <path d="M118 128 L168 120 L196 160 L164 198 L120 182Z" />
        <path d="M20 140 L58 132 L74 168 L44 196 L14 176Z" />
      </g>
    </svg>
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
    <header className="alb-head">
      <p className="alb-kicker">{kicker}</p>
      <h2 className="alb-title">{title}</h2>
      {subtitle ? <p className="alb-subtitle">{subtitle}</p> : null}
    </header>
  );
}

export function AlbumBook({ data }: { data: AlbumData }) {
  const attendance = buildAttendance(data.rsvps);
  const messages = buildMessages(data.rsvps);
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
        {gallery.photos.map((photo) => (
          <figure key={photo.src} className={`alb-photo${photo.landscape ? " wide" : ""}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photo.src} alt={photo.alt} />
          </figure>
        ))}
      </div>
    </section>
  );

  return (
    <div className="alb-root">
      {/* ===== Couverture ===== */}
      <section className="alb-sheet alb-dark alb-cover">
        <Blobs style={{ top: -50, right: -50 }} color="#3d4b2f" />
        <Blobs style={{ bottom: 120, left: -90, transform: "rotate(40deg)" }} color="#3d4b2f" />
        <div>
          <p className="alb-kicker">Born to be wild</p>
          <h1>
            Pour toi,
            <br />
            <span>bébé.</span>
          </h1>
          <p className="sub">
            L’album souvenir de ton baby shower, pour que tu saches à quel point on t’attendait.
          </p>
        </div>
        <div className="alb-arch">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={coverPhoto.src} alt={coverPhoto.alt} />
        </div>
        <div className="meta">
          <div>
            <strong>Quand</strong>
            {siteConfig.eventDateLabel} · {siteConfig.eventTimeLabel}
          </div>
          <div>
            <strong>Où</strong>
            {siteConfig.location.name}, {siteConfig.location.city}
          </div>
        </div>
      </section>

      {/* ===== Introduction ===== */}
      <section className="alb-sheet">
        <SectionHead kicker="Ton baby shower" title="Une journée pour toi" />
        <p className="alb-lead">
          Bébé, ce jour-là, tous ceux qui t’aiment se sont réunis rien que pour toi. Il y a eu des
          rires, des jeux, des paris et beaucoup de mots doux. Voici comment c’était, juste avant
          ton arrivée.
        </p>
        <div className="alb-stats">
          <div className="alb-stat">
            <div className="n">{attendance.people}</div>
            <div className="l">personnes sont venues pour toi</div>
          </div>
          <div className="alb-stat">
            <div className="n">{messages.length}</div>
            <div className="l">{messages.length === 1 ? "mot doux écrit" : "mots doux écrits"} pour toi</div>
          </div>
          <div className="alb-stat">
            <div className="n">{votes}</div>
            <div className="l">
              {votes === 1 ? "invité a" : "invités ont"} cherché ton secret
            </div>
          </div>
          <div className="alb-stat">
            <div className="n">{betting.accepted.length}</div>
            <div className="l">{betting.accepted.length === 1 ? "pari sur toi" : "paris sur toi"}</div>
          </div>
        </div>
      </section>

      {/* ===== Présences ===== */}
      <section className="alb-sheet">
        <SectionHead
          kicker="Ils étaient là"
          title="Ceux qui t’attendaient"
          subtitle={
            <>
              {plural(attendance.confirmed.length, "invitation acceptée", "invitations acceptées")}{" "}
              · {plural(attendance.people, "personne", "personnes")}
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
            <h3 className="alb-subhead">Là par la pensée</h3>
            <p className="alb-note">{attendance.declined.map((r) => r.full_name).join(" · ")}</p>
          </>
        )}
      </section>

      {renderGallery(galleryA)}

      {/* ===== Messages ===== */}
      <section className="alb-sheet">
        <SectionHead
          kicker="Écrits pour toi"
          title="Les mots doux"
          subtitle="Ceux qui t’aiment t’ont laissé ces petits mots. Relis-les quand tu seras grand."
        />
        {messages.length === 0 ? (
          <p className="alb-empty">Aucun message pour le moment.</p>
        ) : (
          <div className="alb-messages">
            {messages.map((m) => (
              <blockquote key={`${m.full_name}-${m.created_at}`} className="alb-msg">
                <p>{m.message_for_baby?.trim()}</p>
                <div className="by">{m.full_name}</div>
              </blockquote>
            ))}
          </div>
        )}
      </section>

      {renderGallery(galleryB)}

      {/* ===== Missions Bébé Lafrenière ===== */}
      <section className="alb-sheet">
        <SectionHead
          kicker="Le jeu de tes invités"
          title={jeuxConfig.intro.title}
          subtitle="Pour découvrir ton secret, tes invités ont dû réussir trois missions."
        />
        <div className="alb-missions">
          {jeuxConfig.missions.map((mission, i) => (
            <div key={mission.label} className="alb-mission">
              <span className="sym" aria-hidden="true">
                {mission.symbol}
              </span>
              <div className="num">0{i + 1}</div>
              <div className="lab">{mission.label}</div>
            </div>
          ))}
        </div>

        <h3 className="alb-subhead">Team Fille ou Team Garçon ?</h3>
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
            <p className="alb-note" style={{ marginTop: 12 }}>
              {plural(votes, "vote", "votes")} : {girlPct} % pensaient à une fille, {boyPct} % à un
              garçon.
            </p>
          </>
        )}

        <div className={`alb-reveal ${data.babyGender ?? "none"}`}>
          <p className="alb-kicker">Ton secret dévoilé</p>
          <div className="big">{reveal ? reveal.title : "Le secret n’est pas encore configuré"}</div>
          {reveal && <p className="s">{reveal.subtitle}</p>}
        </div>
      </section>

      {/* ===== Pari amical ===== */}
      <section className="alb-sheet">
        <SectionHead
          kicker="Entre amis, pour le plaisir"
          title="Ils ont parié sur toi"
          subtitle="Chaque mise allait dans un pot commun, partagé entre les gagnant·es au prorata de leur mise."
        />
        {betting.accepted.length === 0 ? (
          <p className="alb-empty">Aucune mise acceptée.</p>
        ) : (
          <>
            <div className="alb-pools">
              <div className="alb-stat">
                <div className="n">{formatMoney(betting.poolGirl)}</div>
                <div className="l">sur une fille · {plural(betting.girlBets.length, "mise", "mises")}</div>
              </div>
              <div className="alb-stat">
                <div className="n">{formatMoney(betting.poolBoy)}</div>
                <div className="l">sur un garçon · {plural(betting.boyBets.length, "mise", "mises")}</div>
              </div>
              <div className="alb-stat">
                <div className="n">{formatMoney(betting.total)}</div>
                <div className="l">pot total</div>
              </div>
            </div>

            {reveal && (
              <>
                <h3 className="alb-subhead">Les gagnant·es</h3>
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
                            <strong>{w.name}</strong>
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

            <h3 className="alb-subhead">Toutes les mises</h3>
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
      <section className="alb-sheet alb-dark alb-closing">
        <Blobs style={{ bottom: -60, right: -60 }} color="#3d4b2f" />
        <p className="alb-kicker">Bienvenue, bébé</p>
        <p className="letter">
          Tu as reçu tellement d’amour avant même d’arriver. Garde cet album : un jour, tu pourras
          relire les mots de ceux qui t’attendaient, et tu sauras que <em>tout le monde t’aimait déjà</em>.
        </p>
        <p className="sign">Avec tout notre amour, papa et maman</p>
      </section>
    </div>
  );
}
