import { Head, router } from '@inertiajs/react';
import type { ColumnDef } from '@tanstack/react-table';
import {
    AlertCircle,
    BookOpen,
    Calendar,
    CalendarDays,
    CheckCircle2,
    DollarSign,
    Download,
    Lock,
    Receipt,
    ShieldAlert,
    Users,
} from 'lucide-react';
import * as React from 'react';
import { EleveAvatar } from '@/components/eleves/eleve-avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { DataTable } from '@/components/ui/data-table';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { formatDate } from '@/lib/utils';
import type { BreadcrumbItem } from '@/types';
import type {
    EnfantResume,
    LigneMatierePortail,
    ProfilCompletEnfant,
    SanctionPortail,
    SeanceEmploiTempsPortail,
    VersementPortail,
} from '@/types/portail-parent';

interface PortailPageProps {
    enfants: EnfantResume[];
    enfantActif: EnfantResume | null;
    profil: ProfilCompletEnfant | null;
    filters: {
        periode_id?: number;
        tab?: string;
    };
}

const breadcrumbs: BreadcrumbItem[] = [
    {
        title: 'Portail Parents & Élèves',
        href: '/portail',
    },
];

/**
 * Colonnes TanStack Table pour le relevé des notes par matière (Gesco 16.2).
 */
const notesColumns: ColumnDef<LigneMatierePortail>[] = [
    {
        accessorKey: 'matiere_nom',
        header: 'Discipline / Matière',
        cell: ({ row }) => (
            <div className="flex flex-col">
                <span className="text-foreground text-sm font-semibold">
                    {row.original.matiere_nom}
                </span>
                <span className="text-muted-foreground text-xs">
                    {row.original.enseignant_nom}
                </span>
            </div>
        ),
    },
    {
        accessorKey: 'coefficient',
        header: 'Coeff.',
        cell: ({ row }) => (
            <span className="block w-8 text-center font-mono text-xs font-bold">
                {row.original.coefficient}
            </span>
        ),
    },
    {
        accessorKey: 'moyenne',
        header: 'Note / 20',
        cell: ({ row }) => {
            const val = row.original.moyenne ?? row.original.note;
            if (val === null || val === undefined) {
                return (
                    <span className="text-muted-foreground text-xs italic">
                        Non évalué
                    </span>
                );
            }
            const color =
                val >= 12
                    ? 'text-emerald-700 bg-emerald-50 border-emerald-200'
                    : val >= 10
                      ? 'text-blue-700 bg-blue-50 border-blue-200'
                      : val >= 8.5
                        ? 'text-amber-700 bg-amber-50 border-amber-200'
                        : 'text-rose-700 bg-rose-50 border-rose-200';
            return (
                <div className="flex items-center gap-2">
                    <span
                        className={`rounded border px-2 py-0.5 font-mono text-xs font-bold ${color}`}
                    >
                        {Number(val).toFixed(2)} / 20
                    </span>
                    {row.original.est_eliminatoire && (
                        <Badge
                            variant="destructive"
                            className="h-4 px-1 py-0 text-[10px]"
                        >
                            Éliminatoire
                        </Badge>
                    )}
                </div>
            );
        },
    },
    {
        accessorKey: 'cote_apc',
        header: 'Cote APC',
        cell: ({ row }) =>
            row.original.cote_apc ? (
                <Badge variant="outline" className="font-mono text-xs">
                    {row.original.cote_apc}
                </Badge>
            ) : (
                <span className="text-muted-foreground text-xs">-</span>
            ),
    },
    {
        accessorKey: 'appreciation',
        header: 'Appréciation Enseignant',
        cell: ({ row }) => (
            <span className="text-muted-foreground text-xs italic">
                {row.original.appreciation || 'Travail régulier'}
            </span>
        ),
    },
];

/**
 * Colonnes TanStack Table pour l'emploi du temps hebdomadaire (Gesco 16.2).
 */
const emploiTempsColumns: ColumnDef<SeanceEmploiTempsPortail>[] = [
    {
        accessorKey: 'jour_libelle',
        header: 'Jour',
        cell: ({ row }) => (
            <span className="text-foreground text-xs font-semibold">
                {row.original.jour_libelle}
            </span>
        ),
    },
    {
        accessorKey: 'plage_horaire',
        header: 'Horaire',
        cell: ({ row }) => (
            <span className="text-muted-foreground font-mono text-xs">
                {row.original.plage_horaire}
            </span>
        ),
    },
    {
        accessorKey: 'matiere_nom',
        header: 'Cours / Matière',
        cell: ({ row }) => (
            <div className="flex flex-col">
                <span className="text-foreground text-sm font-medium">
                    {row.original.matiere_nom}
                </span>
                <span className="text-muted-foreground text-xs">
                    {row.original.enseignant_nom}
                </span>
            </div>
        ),
    },
    {
        accessorKey: 'salle_nom',
        header: 'Salle de cours',
        cell: ({ row }) => (
            <span className="text-muted-foreground font-mono text-xs">
                {row.original.salle_nom}
            </span>
        ),
    },
    {
        accessorKey: 'statut',
        header: 'Statut',
        cell: ({ row }) =>
            row.original.is_annule ? (
                <Badge variant="destructive" className="text-xs">
                    Cours Annulé
                </Badge>
            ) : (
                <Badge
                    variant="outline"
                    className="border-emerald-300 bg-emerald-50 text-xs text-emerald-700"
                >
                    Confirmé
                </Badge>
            ),
    },
];

/**
 * Colonnes TanStack Table pour les versements financiers et reçus (Gesco 16.2).
 */
const versementsColumns: ColumnDef<VersementPortail>[] = [
    {
        accessorKey: 'numero_recu',
        header: 'N° Reçu',
        cell: ({ row }) => (
            <span className="text-primary font-mono text-xs font-bold">
                {row.original.numero_recu}
            </span>
        ),
    },
    {
        accessorKey: 'date_versement',
        header: 'Date',
        cell: ({ row }) => (
            <span className="text-muted-foreground text-xs">
                {formatDate(row.original.date_versement)}
            </span>
        ),
    },
    {
        accessorKey: 'montant',
        header: 'Montant Versé',
        cell: ({ row }) => (
            <span className="font-mono text-xs font-bold text-emerald-600">
                {new Intl.NumberFormat('fr-FR').format(row.original.montant)}{' '}
                FCFA
            </span>
        ),
    },
    {
        accessorKey: 'mode_paiement',
        header: 'Mode',
        cell: ({ row }) => (
            <Badge variant="outline" className="text-xs">
                {row.original.mode_paiement}
            </Badge>
        ),
    },
    {
        id: 'actions',
        header: 'Reçu PDF',
        cell: ({ row }) => (
            <Button
                size="sm"
                variant="ghost"
                className="text-primary h-8 gap-1 text-xs"
                asChild
            >
                <a
                    href={`/portail/recu/${row.original.id}`}
                    target="_blank"
                    rel="noreferrer"
                >
                    <Receipt className="size-3.5" />
                    Télécharger
                </a>
            </Button>
        ),
    },
];

/**
 * Colonnes TanStack Table pour le registre des sanctions disciplinaires.
 */
const sanctionsColumns: ColumnDef<SanctionPortail>[] = [
    {
        accessorKey: 'date_decision',
        header: 'Date',
        cell: ({ row }) => (
            <span className="text-muted-foreground text-xs">
                {formatDate(row.original.date_decision)}
            </span>
        ),
    },
    {
        accessorKey: 'nature_sanction',
        header: 'Sanction',
        cell: ({ row }) => (
            <Badge variant="destructive" className="text-xs">
                {row.original.nature_sanction}
            </Badge>
        ),
    },
    {
        accessorKey: 'motif',
        header: 'Motif de la sanction',
        cell: ({ row }) => (
            <span className="text-muted-foreground text-xs">
                {row.original.motif}
            </span>
        ),
    },
];

/**
 * Page principale du Portail Parents & Élèves (Module 16 Gesco V1.1).
 *
 * @param {PortailPageProps} props
 * @returns {JSX.Element}
 */
export default function PortailParentIndex({
    enfants,
    enfantActif,
    profil,
    filters,
}: PortailPageProps) {
    const activeTab = filters.tab || 'academique';

    const handleNavigation = (
        params: Record<string, string | number | null | undefined>,
    ) => {
        router.get(
            '/portail',
            {
                enfant_id: enfantActif?.id,
                periode_id: profil?.active_periode_id,
                tab: activeTab,
                ...params,
            },
            { preserveState: true, preserveScroll: true },
        );
    };

    // Transformation des lignes de matières pour TanStack Table
    const matieresArray: LigneMatierePortail[] = React.useMemo(() => {
        if (!profil?.academique?.lignes_matieres) return [];
        if (Array.isArray(profil.academique.lignes_matieres)) {
            return profil.academique.lignes_matieres;
        }
        return Object.values(profil.academique.lignes_matieres);
    }, [profil]);

    return (
        <>
            <Head title="Portail Parents & Élèves" />

            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                {/* 1. Sélecteur Multi-Enfants (Gesco 16.1) */}
                {enfants.length > 0 && (
                    <div className="flex flex-col gap-2">
                        <span className="text-muted-foreground flex items-center gap-1.5 text-xs font-bold tracking-wider uppercase">
                            <Users className="text-primary size-4" />
                            Mes Enfants Rattachés ({enfants.length})
                        </span>
                        <div className="flex flex-wrap gap-2.5">
                            {enfants.map((enf) => {
                                const isSelected = enf.id === enfantActif?.id;
                                const classeNom =
                                    enf.inscriptions?.[0]?.classe?.nom ||
                                    'Inscrit';
                                return (
                                    <button
                                        key={enf.id}
                                        type="button"
                                        onClick={() =>
                                            handleNavigation({
                                                enfant_id: enf.id,
                                            })
                                        }
                                        className={`flex w-full min-w-0 items-center gap-3 rounded-xl border px-4 py-2.5 text-left transition-all sm:w-auto ${
                                            isSelected
                                                ? 'bg-primary text-primary-foreground border-primary shadow-sm'
                                                : 'bg-card text-card-foreground border-border hover:bg-muted/50'
                                        }`}
                                    >
                                        {/* Avatar photo de l'enfant dans le sélecteur multi-enfants */}
                                        <div className="bg-primary/10 text-primary flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-full text-sm font-bold">
                                            <EleveAvatar
                                                photoUrl={enf.photo_url}
                                                alt={`${enf.nom} ${enf.prenom ?? ''}`.trim()}
                                                fallback={
                                                    <span>
                                                        {enf.nom.charAt(0)}
                                                    </span>
                                                }
                                            />
                                        </div>
                                        <div className="flex min-w-0 flex-col">
                                            <span className="truncate text-sm leading-tight font-semibold">
                                                {enf.nom} {enf.prenom}
                                            </span>
                                            <span
                                                className={`truncate text-xs ${isSelected ? 'text-primary-foreground/80' : 'text-muted-foreground'}`}
                                            >
                                                {classeNom} • {enf.matricule}
                                            </span>
                                        </div>
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                )}

                {/* 2. Profil de l'enfant actif */}
                {profil ? (
                    <>
                        {/* Carte récapitulative de l'enfant */}
                        <Card className="border-border/80 from-card via-card to-primary/5 bg-linear-to-r">
                            <CardContent className="flex flex-col items-start justify-between gap-4 p-4 sm:flex-row sm:items-center sm:p-5">
                                <div className="flex w-full min-w-0 items-center gap-3.5 sm:w-auto sm:gap-4">
                                    {/* Portrait d'identité de l'enfant actif avec repli sur initiale */}
                                    <div className="bg-primary/10 border-primary/20 text-primary flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-2xl border text-xl font-bold sm:size-14">
                                        <EleveAvatar
                                            photoUrl={profil.eleve.photo_url}
                                            alt={profil.eleve.nom_complet}
                                            fallback={
                                                <span>
                                                    {profil.eleve.nom.charAt(0)}
                                                </span>
                                            }
                                        />
                                    </div>
                                    <div className="min-w-0 flex-1 space-y-0.5">
                                        <h1 className="text-foreground text-lg font-bold wrap-break-word sm:text-xl">
                                            {profil.eleve.nom_complet}
                                        </h1>
                                        <div className="text-muted-foreground flex flex-wrap items-center gap-2 text-xs">
                                            <span className="text-primary font-semibold">
                                                {profil.classe?.nom}
                                            </span>
                                            <span>•</span>
                                            <span>
                                                Matricule :{' '}
                                                <strong>
                                                    {profil.eleve.matricule}
                                                </strong>
                                            </span>
                                            <span>•</span>
                                            <span>
                                                Prof. Principal :{' '}
                                                {
                                                    profil.classe
                                                        ?.professeur_principal
                                                }
                                            </span>
                                        </div>
                                    </div>
                                </div>

                                {/* Résumé financier & état du verrou */}
                                <div className="flex flex-wrap items-center gap-2 sm:self-center">
                                    {profil.verrou_solvabilite.est_bloque ? (
                                        <Badge
                                            variant="destructive"
                                            className="gap-1.5 px-2.5 py-1"
                                        >
                                            <Lock className="size-3.5" />
                                            Solde Restant Exigible
                                        </Badge>
                                    ) : (
                                        <Badge
                                            variant="outline"
                                            className="gap-1.5 border-emerald-300 bg-emerald-50 px-2.5 py-1 text-emerald-700"
                                        >
                                            <CheckCircle2 className="size-3.5" />
                                            En règle avec l'intendance
                                        </Badge>
                                    )}
                                </div>
                            </CardContent>
                        </Card>

                        {/* Onglets de navigation principale (Gesco 16.2) */}
                        <Tabs
                            value={activeTab}
                            onValueChange={(val: string) =>
                                handleNavigation({ tab: val })
                            }
                            className="w-full"
                        >
                            <TabsList className="mb-4 grid h-auto w-full max-w-2xl grid-cols-2 gap-1 p-1 sm:grid-cols-4">
                                <TabsTrigger
                                    value="academique"
                                    className="min-w-0 gap-1.5 px-2 py-1.5 text-[11px] sm:text-xs"
                                >
                                    <BookOpen className="size-3.5 shrink-0" />
                                    <span className="truncate">
                                        Notes & Bulletins
                                    </span>
                                </TabsTrigger>
                                <TabsTrigger
                                    value="emploi-temps"
                                    className="min-w-0 gap-1.5 px-2 py-1.5 text-[11px] sm:text-xs"
                                >
                                    <CalendarDays className="size-3.5 shrink-0" />
                                    <span className="truncate">
                                        Emploi du Temps
                                    </span>
                                </TabsTrigger>
                                <TabsTrigger
                                    value="discipline"
                                    className="min-w-0 gap-1.5 px-2 py-1.5 text-[11px] sm:text-xs"
                                >
                                    <ShieldAlert className="size-3.5 shrink-0" />
                                    <span className="truncate">Discipline</span>
                                </TabsTrigger>
                                <TabsTrigger
                                    value="finances"
                                    className="min-w-0 gap-1.5 px-2 py-1.5 text-[11px] sm:text-xs"
                                >
                                    <DollarSign className="size-3.5 shrink-0" />
                                    <span className="truncate">
                                        Finances & Reçus
                                    </span>
                                </TabsTrigger>
                            </TabsList>

                            {/* Onglet 1 : Suivi Académique & Notes (Gesco 16.2) */}
                            <TabsContent
                                value="academique"
                                className="space-y-4"
                            >
                                {/* Sélecteur de Trimestre & Téléchargement Bulletin */}
                                <div className="bg-muted/40 flex flex-col gap-3 rounded-xl border p-3.5 sm:flex-row sm:items-center sm:justify-between">
                                    <div className="flex w-full items-center gap-2 sm:w-auto">
                                        <span className="text-muted-foreground shrink-0 text-xs font-semibold">
                                            Période :
                                        </span>
                                        <Select
                                            value={
                                                profil.active_periode_id
                                                    ? profil.active_periode_id.toString()
                                                    : ''
                                            }
                                            onValueChange={(val) =>
                                                handleNavigation({
                                                    periode_id: val,
                                                })
                                            }
                                        >
                                            <SelectTrigger className="h-8 w-full text-xs sm:w-48">
                                                <SelectValue placeholder="Choisir un trimestre" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {profil.periodes.map((p) => (
                                                    <SelectItem
                                                        key={p.id}
                                                        value={p.id.toString()}
                                                    >
                                                        {p.nom}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </div>

                                    {/* Action de Téléchargement OU Message de Verrou (Gesco 11.5 & 16.3) */}
                                    {profil.verrou_solvabilite.est_bloque ? (
                                        <div className="text-destructive flex items-center gap-2 text-xs font-semibold">
                                            <Lock className="size-4 shrink-0" />
                                            <span>
                                                Bulletin verrouillé
                                                (insolvabilité)
                                            </span>
                                        </div>
                                    ) : (
                                        profil.inscription && (
                                            <Button
                                                size="sm"
                                                className="h-auto w-full gap-1.5 bg-emerald-600 py-2 text-center whitespace-normal text-white hover:bg-emerald-700 sm:w-auto"
                                                asChild
                                            >
                                                <a
                                                    href={`/portail/bulletin/${profil.inscription.id}${profil.active_periode_id ? `?periode_id=${profil.active_periode_id}` : ''}`}
                                                    target="_blank"
                                                    rel="noreferrer"
                                                >
                                                    <Download className="size-4 shrink-0" />
                                                    <span>
                                                        Télécharger le Bulletin
                                                        Officiel (PDF)
                                                    </span>
                                                </a>
                                            </Button>
                                        )
                                    )}
                                </div>

                                {/* Encadré Rouge Réglementaire de Verrou Financier (Gesco 11.5 & 16.3) */}
                                {profil.verrou_solvabilite.est_bloque && (
                                    <div className="border-destructive/50 bg-destructive/10 text-destructive space-y-1 rounded-xl border p-4">
                                        <div className="flex items-center gap-2 text-sm font-bold">
                                            <AlertCircle className="size-5 shrink-0" />
                                            <span>
                                                Accès restreint au bulletin de
                                                notes
                                            </span>
                                        </div>
                                        <p className="text-foreground pl-7 text-xs">
                                            {profil.verrou_solvabilite.message}
                                        </p>
                                    </div>
                                )}

                                {/* Carte Moyenne Générale & Rang */}
                                {profil.academique && (
                                    <div className="grid gap-3 sm:grid-cols-3">
                                        <Card className="p-4">
                                            <span className="text-muted-foreground text-xs font-medium">
                                                Moyenne Générale
                                            </span>
                                            <div className="text-foreground mt-1 text-2xl font-bold">
                                                {Number(
                                                    profil.academique
                                                        .moyenne_generale,
                                                ).toFixed(2)}{' '}
                                                / 20
                                            </div>
                                            <span className="text-muted-foreground mt-0.5 block text-xs">
                                                {
                                                    profil.academique
                                                        .total_coefficients
                                                }{' '}
                                                coefficients cumulés
                                            </span>
                                        </Card>

                                        <Card className="p-4">
                                            <span className="text-muted-foreground text-xs font-medium">
                                                Rang dans la Classe
                                            </span>
                                            <div className="text-primary mt-1 text-2xl font-bold">
                                                {profil.academique.rang_general
                                                    ? `${profil.academique.rang_general}e`
                                                    : '-'}
                                            </div>
                                            <span className="text-muted-foreground mt-0.5 block text-xs">
                                                Sur{' '}
                                                {profil.statistiques_classe
                                                    ?.moyenne_classe
                                                    ? "l'ensemble des élèves"
                                                    : 'la classe'}
                                            </span>
                                        </Card>

                                        <Card className="p-4">
                                            <span className="text-muted-foreground text-xs font-medium">
                                                Moyenne de Classe
                                            </span>
                                            <div className="text-muted-foreground mt-1 text-2xl font-bold">
                                                {profil.statistiques_classe
                                                    ?.moyenne_classe
                                                    ? Number(
                                                          profil
                                                              .statistiques_classe
                                                              .moyenne_classe,
                                                      ).toFixed(2)
                                                    : '-'}{' '}
                                                / 20
                                            </div>
                                            <span className="text-muted-foreground mt-0.5 block text-xs">
                                                Taux réussite :{' '}
                                                {profil.statistiques_classe
                                                    ?.taux_reussite ?? 0}
                                                %
                                            </span>
                                        </Card>
                                    </div>
                                )}

                                {/* Tableau TanStack des Notes par Matière */}
                                <Card>
                                    <CardHeader className="pb-3">
                                        <CardTitle className="text-base">
                                            Détail des Matières & Évaluations
                                        </CardTitle>
                                        <CardDescription>
                                            Notes individuelles, appréciations
                                            pédagogiques et compétences acquises
                                        </CardDescription>
                                    </CardHeader>
                                    <CardContent>
                                        <DataTable
                                            columns={notesColumns}
                                            data={matieresArray}
                                            searchPlaceholder="Rechercher une matière..."
                                            defaultPageSize={12}
                                        />
                                    </CardContent>
                                </Card>
                            </TabsContent>

                            {/* Onglet 2 : Emploi du Temps Hebdomadaire (Gesco 13 & 16.2) */}
                            <TabsContent
                                value="emploi-temps"
                                className="space-y-4"
                            >
                                <Card>
                                    <CardHeader className="pb-3">
                                        <CardTitle className="flex items-center gap-2 text-base">
                                            <Calendar className="text-primary size-4" />
                                            Planning Hebdomadaire des Cours (
                                            {profil.classe?.nom})
                                        </CardTitle>
                                        <CardDescription>
                                            Matières, horaires, enseignants et
                                            salles de classe attitrées
                                        </CardDescription>
                                    </CardHeader>
                                    <CardContent>
                                        <DataTable
                                            columns={emploiTempsColumns}
                                            data={profil.emploi_du_temps}
                                            searchPlaceholder="Filtrer par jour ou matière..."
                                            defaultPageSize={15}
                                        />
                                    </CardContent>
                                </Card>
                            </TabsContent>

                            {/* Onglet 3 : Discipline & Assiduité (Gesco 12 & 16.2) */}
                            <TabsContent
                                value="discipline"
                                className="space-y-4"
                            >
                                <div className="grid gap-3 sm:grid-cols-3">
                                    <Card className="p-4">
                                        <span className="text-muted-foreground text-xs font-medium">
                                            Absences Justifiées
                                        </span>
                                        <div className="text-foreground mt-1 text-2xl font-bold">
                                            {
                                                profil.discipline
                                                    .absences_justifiees
                                            }{' '}
                                            heures
                                        </div>
                                        <span className="text-muted-foreground mt-0.5 block text-xs">
                                            Motifs régularisés
                                        </span>
                                    </Card>

                                    <Card className="p-4">
                                        <span className="text-muted-foreground text-xs font-medium">
                                            Absences Non Justifiées
                                        </span>
                                        <div
                                            className={`mt-1 text-2xl font-bold ${profil.discipline.absences_non_justifiees >= 15 ? 'text-destructive font-extrabold' : 'text-foreground'}`}
                                        >
                                            {
                                                profil.discipline
                                                    .absences_non_justifiees
                                            }{' '}
                                            heures
                                        </div>
                                        {profil.discipline
                                            .absences_non_justifiees >= 15 ? (
                                            <span className="text-destructive mt-0.5 block text-xs font-semibold">
                                                Alerte : Seuil de déchéance des
                                                mentions atteint (&ge;15h)
                                            </span>
                                        ) : (
                                            <span className="text-muted-foreground mt-0.5 block text-xs">
                                                Seuil d'alerte : 15h
                                            </span>
                                        )}
                                    </Card>

                                    <Card className="p-4">
                                        <span className="text-muted-foreground text-xs font-medium">
                                            Consignes & Retenues
                                        </span>
                                        <div className="mt-1 text-2xl font-bold text-amber-600">
                                            {profil.discipline.consignes} heures
                                        </div>
                                        <span className="text-muted-foreground mt-0.5 block text-xs">
                                            Heures de retenue effectuées
                                        </span>
                                    </Card>
                                </div>

                                <Card>
                                    <CardHeader className="pb-3">
                                        <CardTitle className="flex items-center gap-2 text-base">
                                            <ShieldAlert className="text-destructive size-4" />
                                            Registre des Sanctions
                                            Disciplinaires
                                        </CardTitle>
                                        <CardDescription>
                                            Historique des avertissements,
                                            blâmes et exclusions
                                        </CardDescription>
                                    </CardHeader>
                                    <CardContent>
                                        <DataTable
                                            columns={sanctionsColumns}
                                            data={profil.discipline.sanctions}
                                            searchPlaceholder="Rechercher une sanction..."
                                            defaultPageSize={5}
                                        />
                                    </CardContent>
                                </Card>
                            </TabsContent>

                            {/* Onglet 4 : Espace Financier & Reçus (Gesco 11 & 16.2) */}
                            <TabsContent value="finances" className="space-y-4">
                                <div className="grid gap-3 sm:grid-cols-3">
                                    <Card className="p-4">
                                        <span className="text-muted-foreground text-xs font-medium">
                                            Montant Net Scolarité
                                        </span>
                                        <div className="text-foreground mt-1 text-2xl font-bold">
                                            {new Intl.NumberFormat(
                                                'fr-FR',
                                            ).format(
                                                profil.finances
                                                    .montant_net_exigible,
                                            )}{' '}
                                            FCFA
                                        </div>
                                        <span className="text-muted-foreground mt-0.5 block text-xs">
                                            Frais obligatoires annuels
                                        </span>
                                    </Card>

                                    <Card className="p-4">
                                        <span className="text-muted-foreground text-xs font-medium">
                                            Total Déjà Réglé
                                        </span>
                                        <div className="mt-1 text-2xl font-bold text-emerald-600">
                                            {new Intl.NumberFormat(
                                                'fr-FR',
                                            ).format(
                                                profil.finances.total_paye,
                                            )}{' '}
                                            FCFA
                                        </div>
                                        <span className="text-muted-foreground mt-0.5 block text-xs">
                                            Versements encaissés
                                        </span>
                                    </Card>

                                    <Card className="p-4">
                                        <span className="text-muted-foreground text-xs font-medium">
                                            Solde Restant Dû
                                        </span>
                                        <div
                                            className={`mt-1 text-2xl font-bold ${profil.finances.solde_restant > 0 ? 'text-destructive' : 'text-emerald-600'}`}
                                        >
                                            {new Intl.NumberFormat(
                                                'fr-FR',
                                            ).format(
                                                profil.finances.solde_restant,
                                            )}{' '}
                                            FCFA
                                        </div>
                                        <span className="text-muted-foreground mt-0.5 block text-xs">
                                            Statut :{' '}
                                            {profil.finances
                                                .statut_financier === 'solde'
                                                ? 'Soldé'
                                                : 'Débiteur'}
                                        </span>
                                    </Card>
                                </div>

                                <Card>
                                    <CardHeader className="pb-3">
                                        <CardTitle className="flex items-center gap-2 text-base">
                                            <Receipt className="text-primary size-4" />
                                            Historique des Versements & Reçus
                                            Officiels
                                        </CardTitle>
                                        <CardDescription>
                                            Téléchargement direct des reçus PDF
                                            certifiés avec QR Code de sécurité
                                        </CardDescription>
                                    </CardHeader>
                                    <CardContent>
                                        <DataTable
                                            columns={versementsColumns}
                                            data={profil.finances.versements}
                                            searchPlaceholder="Rechercher par numéro de reçu..."
                                            defaultPageSize={10}
                                        />
                                    </CardContent>
                                </Card>
                            </TabsContent>
                        </Tabs>
                    </>
                ) : (
                    <Card className="text-muted-foreground p-12 text-center">
                        <Users className="text-muted-foreground/60 mx-auto mb-3 size-12 stroke-1" />
                        <h3 className="text-foreground text-lg font-semibold">
                            Aucun enfant sélectionné
                        </h3>
                        <p className="mt-1 text-sm">
                            Veuillez sélectionner un enfant ci-dessus pour
                            consulter son dossier.
                        </p>
                    </Card>
                )}
            </div>
        </>
    );
}

/**
 * Configuration du layout persistant et des fils d'Ariane pour le Portail Parents & Élèves.
 */
PortailParentIndex.layout = {
    breadcrumbs,
};
