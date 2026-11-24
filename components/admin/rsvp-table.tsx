"use client";

import { useMemo, useState } from "react";
import {
  Download,
  Users,
  CheckCircle2,
  XCircle,
  Trash2,
  MessageSquareX,
  UserRound,
  Baby,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export type RsvpRow = {
  id: string;
  created_at: string;
  full_name: string;
  email: string;
  guest_count: number;
  // Répartition adultes / enfants (null = ancienne réponse, "à préciser").
  adult_count: number | null;
  child_count: number | null;
  will_attend: boolean;
  message_for_baby: string | null;
  dietary_restrictions: string | null;
  allow_public_message: boolean;
};

function toCsv(rows: RsvpRow[]) {
  const headers = [
    "Nom complet",
    "Courriel",
    "Nombre de personnes",
    "Adultes",
    "Enfants",
    "Présence confirmée",
    "Message pour bébé",
    "Allergies / restrictions",
    "Message public autorisé",
    "Date de soumission",
  ];

  const escape = (value: string) => `"${value.replace(/"/g, '""')}"`;

  const lines = rows.map((row) =>
    [
      row.full_name,
      row.email,
      String(row.guest_count),
      row.adult_count == null ? "" : String(row.adult_count),
      row.child_count == null ? "" : String(row.child_count),
      row.will_attend ? "Oui" : "Non",
      row.message_for_baby ?? "",
      row.dietary_restrictions ?? "",
      row.allow_public_message ? "Oui" : "Non",
      new Date(row.created_at).toLocaleString("fr-CA"),
    ]
      .map((v) => escape(String(v)))
      .join(","),
  );

  return [headers.map(escape).join(","), ...lines].join("\n");
}

// Options des listes déroulantes : on ajoute toujours la valeur actuelle, au cas
// où elle sortirait de la plage habituelle (ancienne réponse).
function countOptions(range: number[], current: number) {
  return range.includes(current) ? range : [...range, current].sort((a, b) => a - b);
}

export function AdminRsvpTable({ initialData }: { initialData: RsvpRow[] }) {
  const [rows, setRows] = useState<RsvpRow[]>(initialData);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [clearingMessageId, setClearingMessageId] = useState<string | null>(null);

  const stats = useMemo(() => {
    const confirmed = rows.filter((r) => r.will_attend);
    const declined = rows.filter((r) => !r.will_attend);
    const totalGuests = confirmed.reduce((sum, r) => sum + r.guest_count, 0);
    // Pour la nourriture : adultes / enfants. Les anciennes réponses sans
    // répartition sont comptées à part ("à préciser").
    const adults = confirmed.reduce((sum, r) => sum + (r.adult_count ?? 0), 0);
    const children = confirmed.reduce((sum, r) => sum + (r.child_count ?? 0), 0);
    const unspecified = confirmed
      .filter((r) => r.adult_count == null)
      .reduce((sum, r) => sum + r.guest_count, 0);
    return {
      confirmedCount: confirmed.length,
      declinedCount: declined.length,
      totalGuests,
      adults,
      children,
      unspecified,
    };
  }, [rows]);

  function handleExportCsv() {
    const csv = toCsv(rows);
    const blob = new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `rsvp-baby-shower-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  async function updateRow(
    row: RsvpRow,
    changes: { willAttend?: boolean; adultCount?: number; childCount?: number },
    errorMessage: string,
  ) {
    setUpdatingId(row.id);
    try {
      const response = await fetch(`/api/admin/rsvp/${row.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(changes),
      });
      if (response.ok) {
        setRows((prev) =>
          prev.map((r) =>
            r.id === row.id
              ? {
                  ...r,
                  ...(changes.willAttend !== undefined ? { will_attend: changes.willAttend } : {}),
                  ...(changes.adultCount !== undefined && changes.childCount !== undefined
                    ? {
                        adult_count: changes.adultCount,
                        child_count: changes.childCount,
                        guest_count: changes.adultCount + changes.childCount,
                      }
                    : {}),
                }
              : r,
          ),
        );
      } else {
        const data = await response.json().catch(() => null);
        window.alert(data?.message ?? errorMessage);
      }
    } finally {
      setUpdatingId(null);
    }
  }

  function toggleAttendance(row: RsvpRow) {
    const nextValue = !row.will_attend;
    // Une réponse "absent" est enregistrée avec 0 personne : en la repassant
    // à "confirmé", on met 1 adulte par défaut (modifiable ensuite). Dans
    // l'autre sens, les nombres existants ne sont jamais effacés.
    const needsDefaultCount = nextValue && row.guest_count === 0;
    updateRow(
      row,
      {
        willAttend: nextValue,
        ...(needsDefaultCount ? { adultCount: 1, childCount: 0 } : {}),
      },
      "Impossible de mettre à jour cette présence.",
    );
  }

  // Une ancienne réponse sans répartition est affichée comme "tous adultes" ;
  // dès qu'on modifie l'un des deux nombres, les deux sont enregistrés.
  function currentAdults(row: RsvpRow) {
    return row.adult_count ?? row.guest_count;
  }
  function currentChildren(row: RsvpRow) {
    return row.child_count ?? 0;
  }

  function changeAdults(row: RsvpRow, adults: number) {
    updateRow(
      row,
      { adultCount: adults, childCount: currentChildren(row) },
      "Impossible de modifier le nombre d'adultes.",
    );
  }

  function changeChildren(row: RsvpRow, children: number) {
    updateRow(
      row,
      { adultCount: currentAdults(row), childCount: children },
      "Impossible de modifier le nombre d'enfants.",
    );
  }

  async function handleClearMessage(row: RsvpRow) {
    const confirmed = window.confirm(
      `Retirer le message pour bébé de ${row.full_name} ? Sa présence et le reste de sa réponse resteront intacts — seul le message disparaîtra (aussi de la page d'accueil).`,
    );
    if (!confirmed) return;

    setClearingMessageId(row.id);
    try {
      const response = await fetch(`/api/admin/rsvp/${row.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ clearMessage: true }),
      });
      if (response.ok) {
        setRows((prev) =>
          prev.map((r) =>
            r.id === row.id ? { ...r, message_for_baby: null, allow_public_message: false } : r,
          ),
        );
      } else {
        const data = await response.json().catch(() => null);
        window.alert(data?.message ?? "Impossible de retirer ce message.");
      }
    } finally {
      setClearingMessageId(null);
    }
  }

  async function handleDelete(row: RsvpRow) {
    const confirmed = window.confirm(
      `Supprimer la réponse de ${row.full_name} ? Cette action est irréversible.`,
    );
    if (!confirmed) return;

    setDeletingId(row.id);
    try {
      const response = await fetch(`/api/admin/rsvp/${row.id}`, { method: "DELETE" });
      if (response.ok) {
        setRows((prev) => prev.filter((r) => r.id !== row.id));
      } else {
        const data = await response.json().catch(() => null);
        window.alert(data?.message ?? "Impossible de supprimer cette réponse.");
      }
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Présences confirmées
            </CardTitle>
            <CheckCircle2 className="h-5 w-5 text-primary" />
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">{stats.confirmedCount}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Refus</CardTitle>
            <XCircle className="h-5 w-5 text-destructive" />
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">{stats.declinedCount}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total d&apos;invités attendus
            </CardTitle>
            <Users className="h-5 w-5 text-primary" />
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">{stats.totalGuests}</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Adultes attendus
            </CardTitle>
            <UserRound className="h-5 w-5 text-primary" />
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">{stats.adults}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Enfants attendus
            </CardTitle>
            <Baby className="h-5 w-5 text-primary" />
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">{stats.children}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Répartition à préciser
            </CardTitle>
            <Users className="h-5 w-5 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">{stats.unspecified}</p>
            <p className="mt-1 text-xs text-muted-foreground">
              {stats.unspecified > 0
                ? "personnes d'anciennes réponses : choisis adultes / enfants dans le tableau"
                : "toutes les réponses sont réparties"}
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="flex items-center justify-between">
        <h2 className="font-display text-xl font-semibold">Toutes les réponses ({rows.length})</h2>
        <Button variant="outline" size="sm" onClick={handleExportCsv} disabled={rows.length === 0}>
          <Download className="h-4 w-4" /> Exporter en CSV
        </Button>
      </div>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-muted/60 text-xs uppercase tracking-wide text-muted-foreground">
              <tr>
                <th className="px-4 py-3">Nom</th>
                <th className="px-4 py-3">Courriel</th>
                <th className="px-4 py-3">Adultes</th>
                <th className="px-4 py-3">Enfants</th>
                <th className="px-4 py-3">Présence</th>
                <th className="px-4 py-3">Allergies</th>
                <th className="px-4 py-3">Message</th>
                <th className="px-4 py-3">Reçu le</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.map((row) => (
                <tr key={row.id} className="align-top">
                  <td className="px-4 py-3 font-medium">{row.full_name}</td>
                  <td className="px-4 py-3 text-muted-foreground">{row.email}</td>
                  <td className="px-4 py-3">
                    <select
                      value={currentAdults(row)}
                      onChange={(e) => changeAdults(row, Number(e.target.value))}
                      disabled={updatingId === row.id}
                      aria-label={`Nombre d'adultes pour ${row.full_name}`}
                      className="h-9 rounded-lg border border-input bg-background px-2 text-sm disabled:opacity-50"
                    >
                      {countOptions(
                        row.will_attend ? [1, 2, 3, 4, 5, 6] : [0, 1, 2, 3, 4, 5, 6],
                        currentAdults(row),
                      ).map((n) => (
                        <option key={n} value={n}>
                          {n}
                        </option>
                      ))}
                    </select>
                    {row.will_attend && row.adult_count == null && (
                      <p className="mt-1 text-xs text-amber-700">à préciser</p>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <select
                      value={currentChildren(row)}
                      onChange={(e) => changeChildren(row, Number(e.target.value))}
                      disabled={updatingId === row.id}
                      aria-label={`Nombre d'enfants pour ${row.full_name}`}
                      className="h-9 rounded-lg border border-input bg-background px-2 text-sm disabled:opacity-50"
                    >
                      {countOptions([0, 1, 2, 3, 4], currentChildren(row)).map((n) => (
                        <option key={n} value={n}>
                          {n}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-4 py-3">
                    <button
                      onClick={() => toggleAttendance(row)}
                      disabled={updatingId === row.id}
                      title="Cliquer pour basculer entre Confirmé et Absent"
                    >
                      <Badge variant={row.will_attend ? "default" : "destructive"}>
                        {row.will_attend ? "Confirmé" : "Absent"}
                      </Badge>
                    </button>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {row.dietary_restrictions || "—"}
                  </td>
                  <td className="max-w-xs px-4 py-3 text-muted-foreground">
                    {row.message_for_baby ? (
                      <div className="flex items-start gap-2">
                        <span>{row.message_for_baby}</span>
                        <button
                          onClick={() => handleClearMessage(row)}
                          disabled={clearingMessageId === row.id}
                          title="Retirer ce message (garde le reste de la réponse)"
                          className="shrink-0 rounded-lg p-1 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive disabled:opacity-50"
                        >
                          <MessageSquareX className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                    {new Date(row.created_at).toLocaleDateString("fr-CA")}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      onClick={() => handleDelete(row)}
                      disabled={deletingId === row.id}
                      title="Supprimer cette réponse"
                      className="rounded-lg p-2 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive disabled:opacity-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={9} className="px-4 py-10 text-center text-muted-foreground">
                    Aucune réponse pour le moment.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
