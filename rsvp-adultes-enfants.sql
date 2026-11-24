-- =============================================================================
-- RSVP : séparer adultes / enfants (pour calculer la nourriture)
-- Migration ADDITIVE : aucune réponse existante n'est supprimée ni modifiée.
-- Les anciennes réponses gardent leur "guest_count" ; leur répartition
-- adultes/enfants reste vide ("à préciser") jusqu'à ce que tu la renseignes
-- depuis /admin.
-- Idempotent : peut être exécuté plusieurs fois sans problème.
-- =============================================================================

alter table public.rsvp_responses
  add column if not exists adult_count integer,
  add column if not exists child_count integer;

-- Les contraintes sont (re)créées de façon idempotente.
alter table public.rsvp_responses
  drop constraint if exists rsvp_responses_adult_count_check;
alter table public.rsvp_responses
  add constraint rsvp_responses_adult_count_check
  check (adult_count is null or (adult_count >= 0 and adult_count <= 10));

alter table public.rsvp_responses
  drop constraint if exists rsvp_responses_child_count_check;
alter table public.rsvp_responses
  add constraint rsvp_responses_child_count_check
  check (child_count is null or (child_count >= 0 and child_count <= 10));

-- Le total (adultes + enfants) peut maintenant dépasser 5 : on élargit la
-- limite de guest_count à 10. Toutes les valeurs existantes (0 à 5) restent valides.
alter table public.rsvp_responses
  drop constraint if exists rsvp_responses_guest_count_check;
alter table public.rsvp_responses
  add constraint rsvp_responses_guest_count_check
  check (guest_count >= 0 and guest_count <= 10);
