import { Head, Link, router } from '@inertiajs/react';
import { type ColumnDef } from '@tanstack/react-table';
import {
    BookOpen,
    Calendar,
    Download,
    Edit3,
    FileSpreadsheet,
    GraduationCap,
    Info,
    Printer,
    School,
    Users,
} from 'lucide-react';
import { useMemo } from 'react';
import { toast } from 'sonner';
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
import { SearchableSelect } from '@/components/ui/searchable-select';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { formatDate, formatAnneeLabel } from '@/lib/utils';
import type { BreadcrumbItem } from '@/types';

/**
 * Interface représentant une évaluation sommative / séquentielle.
 */
interface EvaluationItem {
    id: number;
    nom: string;
    code: string;
    ordre: number;
}

/**
 * Interface représentant une période pédagogique (ex: Trimestre 1).
 */
interface PeriodeItem {
    id: number;
    nom: string;
    code: string;
    evaluations: EvaluationItem[];
}

/**
 * Interface représentant une attribution de cours pour un enseignant.
 */
interface AttributionItem {
    id: number;
    classe_id: number;
    matiere_id: number;
    personnel_id: number;
    volume_horaire_reel?: number | null;
    classe?: {
        id: number;
        nom: string;
        code: string;
    };
    matiere?: {
        id: number;
        nom: string;
        code: string;
    };
    personnel?: {
        id: number;
        nom: string;
        prenom?: string;
        matricule: string;
    };
}

/**
 * Interface représentant une classe de cours.
 */
interface ClasseItem {
    id: number;
    nom: string;
    code: string;
    niveau?: {
        id: number;
        nom: string;
    };
}

/**
 * Ligne de données élève pour la grille TanStack Table.
 */
interface EleveReleveLigne {
    numero: number;
    inscription_id: number;
    eleve_id: number;
    matricule: string;
    nom: string;
    prenom: string;
    nom_complet: string;
    sexe: string;
    date_naissance?: string | null;
    notes: Record<
        number,
        | {
              valeur_note: number | null;
              statut_presence: string;
              appreciation?: string | null;
              is_verrouillee?: boolean;
          }
        | undefined
    >;
    moyenne: number | null;
}

/**
 * Propriétés transmises au composant par le contrôleur Inertia.
 */
interface RelevesProps {
    etablissements: Array<{ id: number; nom: string; code: string }>;
    currentEtablissement: { id: number; nom: string; code: string } | null;
    annees: Array<{
        id: number;
        nom: string;
        code?: string;
        session?: string;
        is_active?: boolean;
        is_current?: boolean;
    }>;
    anneeActiveId: number;
    periodes: PeriodeItem[];
    classes: ClasseItem[];
    selectedClasse: ClasseItem | null;
    attributions: AttributionItem[];
    selectedAttribution: AttributionItem | null;
    selectedEvaluations: EvaluationItem[];
    eleves: EleveReleveLigne[];
    isGestionnaire: boolean;
    absenceNonJustifieeZero?: boolean;
    filters: {
        annee_id: number;
        classe_id: number;
        attribution_id: number;
        periode_id: number;
        evaluation_id: number;
        mode: 'rempli' | 'vierge';
    };
}

const breadcrumbs: BreadcrumbItem[] = [
    {
        title: 'Accueil',
        href: '/dashboard',
    },
    {
        title: 'Pédagogie & Évaluations',
        href: '/administration',
    },
    {
        title: 'Relevés de Notes',
        href: '/administration/notes/releves',
    },
];

/**
 * Page de Consultation et d'Exportation des Relevés de Notes / Fiches Officielles de Notation.
 *
 * Conforme au principe de sécurité du moindre privilège (Least Privilege) et aux directives SYGES :
 * - Permet la sélection par classe seule (fiche manuscrite polyvalente à photocopier) ou par attribution (classe + matière).
 * - Tableau de données propulsé obligatoirement par TanStack Table.
 * - Dates formatées en jj-mm-aaaa via formatDate.
 * - Toasts positionnés en top-right et verts pour les succès.
 * - Multi-tenant SaaS : cloisonnement strict par établissement.
 *
 * @param {RelevesProps} props Propriétés du composant.
 * @returns {JSX.Element}
 */
export default function RelevesNotesIndex({
    etablissements: _etablissements,
    currentEtablissement: _currentEtablissement,
    annees,
    anneeActiveId,
    periodes,
    classes,
    selectedClasse,
    attributions,
    selectedAttribution,
    selectedEvaluations,
    eleves,
    isGestionnaire,
    absenceNonJustifieeZero = true,
    filters,
}: RelevesProps) {
    // Période courante et évaluation ciblée (permet d'adapter dynamiquement les libellés État de Remplissage vs Babillard)
    const currentPeriode = periodes.find(
        (p) => p.id === Number(filters.periode_id),
    );
    const selectedEvaluation =
        Number(filters.evaluation_id) > 0
            ? ((currentPeriode?.evaluations ?? []).find(
                  (ev) => ev.id === Number(filters.evaluation_id),
              ) ??
              selectedEvaluations.find(
                  (ev) => ev.id === Number(filters.evaluation_id),
              ) ??
              null)
            : null;
    const etatButtonLabel = selectedEvaluation
        ? `État de Remplissage — ${selectedEvaluation.nom} (PDF)`
        : currentPeriode
          ? `Babillard Récapitulatif — ${currentPeriode.nom} (PDF)`
          : 'Babillard Récapitulatif Annuel (PDF)';

    /**
     * Met à jour les filtres d'affichage et recharge les données via Inertia.
     *
     * @param {string} key Nom du filtre à modifier.
     * @param {string | number} value Nouvelle valeur.
     */
    const handleFilterChange = (key: string, value: string | number) => {
        const nextFilters: Record<string, string | number> = {
            ...filters,
            [key]: value,
        };

        // Si on change de classe, on réinitialise l'attribution à 0 (Fiche polyvalente par défaut)
        if (key === 'classe_id') {
            nextFilters.attribution_id = 0;
            nextFilters.mode = 'vierge';
        }

        // Bascule automatiquement sur « Notes Remplies » dès qu'une matière précise est choisie,
        // et revient sur « Fiche Vierge » lorsque la fiche polyvalente (0) est sélectionnée.
        if (key === 'attribution_id') {
            nextFilters.mode = Number(value) === 0 ? 'vierge' : 'rempli';
        }

        // Réinitialiser l'évaluation si on change de période
        if (key === 'periode_id') {
            nextFilters.evaluation_id = 0;
        }

        router.get('/administration/notes/releves', nextFilters, {
            preserveState: true,
            preserveScroll: true,
        });
    };

    /**
     * Génère et ouvre le document PDF officiel de l'État de Remplissage de la Classe (séquentiel)
     * ou du Babillard Récapitulatif (trimestriel / multi-évaluations).
     * Présente la grille croisée complète de la classe avec toutes les matières en colonnes et les élèves en lignes.
     */
    const handlePrintEtatRemplissage = () => {
        if (!selectedClasse) {
            toast.error("Veuillez d'abord sélectionner une classe.", {
                position: 'top-right',
            });
            return;
        }

        const queryParams = new URLSearchParams({
            classe_id: selectedClasse.id.toString(),
            annee_id: (filters.annee_id || anneeActiveId).toString(),
            periode_id: (filters.periode_id || 0).toString(),
            evaluation_id: (filters.evaluation_id || 0).toString(),
        });

        const url = `/administration/notes/releves/etat-remplissage?${queryParams.toString()}`;
        window.open(url, '_blank');

        toast.success(
            selectedEvaluation
                ? `Génération de l'état de remplissage (${selectedEvaluation.nom}) en cours...`
                : `Génération du babillard récapitulatif (${currentPeriode?.nom ?? 'Année complète'}) en cours...`,
            {
                position: 'top-right',
            },
        );
    };

    /**
     * Déclenche l'ouverture ou le téléchargement du document PDF officiel.
     *
     * @param {'rempli' | 'vierge'} [forceMode] Mode optionnel pour forcer une version vierge ou remplie.
     */
    const handlePrintPdf = (forceMode?: 'rempli' | 'vierge') => {
        if (!selectedClasse) {
            toast.error("Veuillez d'abord sélectionner une classe.", {
                position: 'top-right',
            });
            return;
        }

        const modeToUse = forceMode || filters.mode;

        // Si on tente d'imprimer en mode rempli sans matière sélectionnée
        if (modeToUse === 'rempli' && !selectedAttribution) {
            toast.error(
                'Veuillez sélectionner une matière spécifique pour imprimer les notes saisies.',
                { position: 'top-right' },
            );
            return;
        }

        const queryParams = new URLSearchParams({
            classe_id: selectedClasse.id.toString(),
            attribution_id: (selectedAttribution?.id ?? 0).toString(),
            annee_id: (filters.annee_id || anneeActiveId).toString(),
            periode_id: (filters.periode_id || 0).toString(),
            evaluation_id: (filters.evaluation_id || 0).toString(),
            mode: modeToUse,
        });

        const url = `/administration/notes/releves/pdf?${queryParams.toString()}`;
        window.open(url, '_blank');

        toast.success(
            modeToUse === 'vierge'
                ? !selectedAttribution
                    ? 'Génération de la fiche de notation vierge polyvalente (à photocopier)...'
                    : 'Génération de la fiche de notation vierge en cours...'
                : 'Génération du relevé de notes officiel en cours...',
            { position: 'top-right' },
        );
    };

    /**
     * Définition dynamique des colonnes du tableau TanStack Table.
     */
    const columns = useMemo<ColumnDef<EleveReleveLigne>[]>(() => {
        const cols: ColumnDef<EleveReleveLigne>[] = [
            {
                accessorKey: 'numero',
                header: 'N°',
                cell: ({ row }) => (
                    <span className="text-muted-foreground text-xs font-semibold">
                        {row.original.numero}
                    </span>
                ),
            },
            {
                accessorKey: 'matricule',
                header: 'Matricule',
                cell: ({ row }) => (
                    <span className="text-foreground font-mono text-xs font-semibold">
                        {row.original.matricule}
                    </span>
                ),
            },
            {
                accessorKey: 'nom_complet',
                header: "Nom & Prénom de l'élève",
                cell: ({ row }) => (
                    <div className="flex flex-col">
                        <span className="text-foreground text-sm font-medium">
                            {row.original.nom_complet}
                        </span>
                        {row.original.date_naissance && (
                            <span className="text-muted-foreground text-[11px]">
                                Né(e) le{' '}
                                {formatDate(row.original.date_naissance)}
                            </span>
                        )}
                    </div>
                ),
            },
            {
                accessorKey: 'sexe',
                header: 'Sexe',
                cell: ({ row }) => (
                    <Badge
                        variant={
                            row.original.sexe === 'F' ? 'secondary' : 'outline'
                        }
                        className="text-[11px]"
                    >
                        {row.original.sexe}
                    </Badge>
                ),
            },
        ];

        // Colonnes pour chaque évaluation sélectionnée
        selectedEvaluations.forEach((evalItem) => {
            cols.push({
                id: `eval_${evalItem.id}`,
                header: () => (
                    <div className="text-center">
                        <div>{evalItem.nom}</div>
                        <div className="text-muted-foreground text-[10px] font-normal">
                            / 20
                        </div>
                    </div>
                ),
                cell: ({ row }) => {
                    const noteInfo = row.original.notes?.[evalItem.id];

                    if (filters.mode === 'vierge' || !selectedAttribution) {
                        return (
                            <span className="text-muted-foreground/30 text-xs italic">
                                —
                            </span>
                        );
                    }

                    if (!noteInfo) {
                        return (
                            <span className="text-muted-foreground/50 text-xs italic">
                                Non saisie
                            </span>
                        );
                    }

                    // Affiche explicitement les absences et statuts « Non évalué » enregistrés sans note chiffrée
                    if (noteInfo.statut_presence === 'absent_justifie') {
                        return (
                            <div className="text-center">
                                <Badge
                                    variant="outline"
                                    className="border-amber-300 bg-amber-50 text-[10px] font-semibold text-amber-700"
                                >
                                    ABS J
                                </Badge>
                            </div>
                        );
                    }

                    if (
                        noteInfo.statut_presence === 'absent_non_justifie' ||
                        noteInfo.statut_presence === 'A'
                    ) {
                        return (
                            <div className="text-center">
                                <Badge
                                    variant="outline"
                                    className="border-rose-300 bg-rose-50 text-[10px] font-semibold text-rose-700"
                                >
                                    {absenceNonJustifieeZero
                                        ? 'ABS (0)'
                                        : 'ABS'}
                                </Badge>
                            </div>
                        );
                    }

                    if (noteInfo.statut_presence === 'non_evalue') {
                        return (
                            <div className="text-center">
                                <span className="text-muted-foreground text-xs font-medium">
                                    N.E.
                                </span>
                            </div>
                        );
                    }

                    if (
                        noteInfo.valeur_note === null ||
                        noteInfo.valeur_note === undefined
                    ) {
                        return (
                            <span className="text-muted-foreground/50 text-xs italic">
                                Non saisie
                            </span>
                        );
                    }

                    const numVal = Number(noteInfo.valeur_note);
                    if (isNaN(numVal)) {
                        return (
                            <span className="text-muted-foreground/50 text-xs italic">
                                —
                            </span>
                        );
                    }

                    return (
                        <div className="text-center">
                            <span
                                className={`font-mono text-xs font-bold ${
                                    numVal < 10
                                        ? 'text-rose-600'
                                        : 'text-emerald-600'
                                }`}
                            >
                                {numVal.toFixed(2)}
                            </span>
                        </div>
                    );
                },
            });
        });

        // Colonne moyenne si plusieurs évaluations et si une matière spécifique est sélectionnée en mode rempli
        if (
            selectedEvaluations.length > 1 &&
            filters.mode === 'rempli' &&
            selectedAttribution
        ) {
            cols.push({
                accessorKey: 'moyenne',
                header: () => (
                    <div className="text-center font-bold">
                        <div>Moyenne</div>
                        <div className="text-muted-foreground text-[10px] font-normal">
                            / 20
                        </div>
                    </div>
                ),
                cell: ({ row }) => {
                    const rawMoy = row.original.moyenne;
                    if (rawMoy === null || rawMoy === undefined) {
                        return (
                            <span className="text-muted-foreground block text-center text-xs">
                                —
                            </span>
                        );
                    }
                    const numMoy = Number(rawMoy);
                    if (isNaN(numMoy)) {
                        return (
                            <span className="text-muted-foreground block text-center text-xs">
                                —
                            </span>
                        );
                    }
                    return (
                        <div className="text-center">
                            <Badge
                                variant={
                                    numMoy < 10 ? 'destructive' : 'default'
                                }
                                className="px-2 py-0.5 font-mono text-xs"
                            >
                                {numMoy.toFixed(2)}/20
                            </Badge>
                        </div>
                    );
                },
            });
        }

        return cols;
    }, [
        selectedEvaluations,
        filters.mode,
        selectedAttribution,
        absenceNonJustifieeZero,
    ]);

    return (
        <>
            <Head title="Relevés de Notes & Fiches de Notation" />

            {/* Conteneur principal plein écran fluide et responsive sans contrainte artificielle de largeur */}
            <div className="flex w-full min-w-0 flex-1 flex-col gap-6 p-4 sm:p-6 lg:p-8">
                {/* En-tête de la page */}
                <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                    <div className="min-w-0">
                        <div className="flex items-start gap-2.5 sm:items-center">
                            <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-700">
                                <FileSpreadsheet className="size-5" />
                            </div>
                            <h1 className="text-foreground text-xl font-bold tracking-tight sm:text-2xl">
                                Relevés de Notes & Fiches de Notation
                            </h1>
                        </div>
                        <p className="text-muted-foreground mt-1 text-sm">
                            Génération des fiches officielles de report de notes
                            (format papier vierge ou polyvalente à photocopier)
                            et des relevés de notes saisis
                        </p>
                    </div>

                    {/* Actions d'impression PDF */}
                    <div className="flex flex-wrap items-center gap-2">
                        <Button
                            variant="default"
                            size="sm"
                            onClick={handlePrintEtatRemplissage}
                            disabled={!selectedClasse}
                            className="gap-1.5 bg-blue-600 text-white shadow-xs hover:bg-blue-700"
                            title={
                                selectedEvaluation
                                    ? `Contrôle des notes brutes et du taux de saisie pour ${selectedEvaluation.nom} (toutes matières)`
                                    : 'Tableau croisé récapitulatif : moyennes et taux de saisie cumulés de toutes les matières de la classe'
                            }
                        >
                            <FileSpreadsheet className="size-4 shrink-0" />
                            {etatButtonLabel}
                        </Button>
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handlePrintPdf('vierge')}
                            disabled={!selectedClasse}
                            className="gap-1.5"
                        >
                            <Printer className="size-4 shrink-0 text-amber-600" />
                            Fiche Vierge (PDF)
                        </Button>
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handlePrintPdf('rempli')}
                            disabled={!selectedClasse || !selectedAttribution}
                            className="gap-1.5 border-amber-600 text-amber-700 hover:bg-amber-50 disabled:opacity-50"
                        >
                            <Download className="size-4 shrink-0" />
                            Relevé Rempli (Matière)
                        </Button>
                    </div>
                </div>

                {/* Filtres de sélection contextuelle */}
                <Card className="border-border/60 shadow-xs">
                    <CardHeader className="px-4 pb-3 sm:px-6">
                        <CardTitle className="flex items-center gap-2 text-base font-semibold">
                            <GraduationCap className="text-primary size-4 shrink-0" />
                            Sélection de la Classe & de la Matière
                        </CardTitle>
                        <CardDescription>
                            Choisissez votre classe et éventuellement votre
                            matière pour afficher la liste des élèves ou tirer
                            votre fiche de notes
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="px-4 sm:px-6">
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-5">
                            {/* 1. Année Scolaire (affichée sans redondance) */}
                            <div className="flex min-w-0 flex-col gap-1.5">
                                <label className="text-muted-foreground flex items-center gap-1 text-xs font-medium">
                                    <Calendar className="size-3.5" />
                                    Année Scolaire
                                </label>
                                <Select
                                    value={
                                        filters.annee_id?.toString() ||
                                        anneeActiveId.toString()
                                    }
                                    onValueChange={(val) =>
                                        handleFilterChange('annee_id', val)
                                    }
                                >
                                    <SelectTrigger className="w-full min-w-0 overflow-hidden">
                                        <div className="flex min-w-0 flex-1 items-center gap-2 truncate">
                                            {(() => {
                                                const an = annees.find(
                                                    (a) =>
                                                        a.id.toString() ===
                                                        (filters.annee_id?.toString() ||
                                                            anneeActiveId.toString()),
                                                );
                                                return an &&
                                                    (an.is_current ||
                                                        an.is_active) ? (
                                                    <span
                                                        className="relative flex h-2 w-2 shrink-0"
                                                        title="Année scolaire active"
                                                    >
                                                        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75"></span>
                                                        <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500 shadow-xs shadow-emerald-500/50"></span>
                                                    </span>
                                                ) : null;
                                            })()}
                                            <SelectValue placeholder="Année">
                                                {(() => {
                                                    const an = annees.find(
                                                        (a) =>
                                                            a.id.toString() ===
                                                            (filters.annee_id?.toString() ||
                                                                anneeActiveId.toString()),
                                                    );
                                                    return an
                                                        ? formatAnneeLabel(
                                                              an.nom,
                                                              an.code,
                                                              an.session,
                                                          )
                                                        : undefined;
                                                })()}
                                            </SelectValue>
                                        </div>
                                    </SelectTrigger>
                                    <SelectContent>
                                        {annees.map((a) => (
                                            <SelectItem
                                                key={a.id}
                                                value={a.id.toString()}
                                            >
                                                <div className="flex items-center gap-2">
                                                    {(a.is_current ||
                                                        a.is_active) && (
                                                        <span className="relative flex h-2 w-2 shrink-0">
                                                            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75"></span>
                                                            <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500"></span>
                                                        </span>
                                                    )}
                                                    <span>
                                                        {formatAnneeLabel(
                                                            a.nom,
                                                            a.code,
                                                            a.session,
                                                        )}
                                                    </span>
                                                </div>
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>

                            {/* 2. Sélection de la Classe */}
                            <div className="flex min-w-0 flex-col gap-1.5">
                                <label className="text-muted-foreground flex items-center gap-1 text-xs font-medium">
                                    <School className="size-3.5" />
                                    Classe
                                </label>
                                <SearchableSelect
                                    options={classes.map((cls) => ({
                                        value: cls.id.toString(),
                                        label: cls.nom,
                                    }))}
                                    value={
                                        filters.classe_id?.toString() ||
                                        (selectedClasse?.id?.toString() ?? '')
                                    }
                                    onValueChange={(val) =>
                                        handleFilterChange('classe_id', val)
                                    }
                                    placeholder="Sélectionnez une classe"
                                    searchPlaceholder="Rechercher une classe..."
                                    emptyMessage="Aucune classe trouvée."
                                    className="h-9 text-xs font-normal"
                                />
                            </div>

                            {/* 3. Matière & Enseignant (optionnelle pour permettre la fiche polyvalente) */}
                            <div className="flex min-w-0 flex-col gap-1.5">
                                <label className="text-muted-foreground flex items-center gap-1 text-xs font-medium">
                                    <BookOpen className="size-3.5" />
                                    Matière & Enseignant
                                </label>
                                <SearchableSelect
                                    options={[
                                        {
                                            value: '0',
                                            label: 'Fiche vierge polyvalente (toutes matières)',
                                        },
                                        ...attributions.map((attr) => ({
                                            value: attr.id.toString(),
                                            label:
                                                attr.matiere?.nom || 'Matière',
                                            description:
                                                isGestionnaire && attr.personnel
                                                    ? attr.personnel.nom
                                                    : undefined,
                                        })),
                                    ]}
                                    value={
                                        filters.attribution_id?.toString() ||
                                        (selectedAttribution?.id?.toString() ??
                                            '0')
                                    }
                                    onValueChange={(val) =>
                                        handleFilterChange(
                                            'attribution_id',
                                            val || '0',
                                        )
                                    }
                                    disabled={!selectedClasse}
                                    placeholder="Toutes matières / Vierge"
                                    searchPlaceholder="Rechercher une matière..."
                                    emptyMessage="Aucune matière trouvée."
                                    className="h-9 text-xs font-normal"
                                />
                            </div>

                            {/* 4. Période / Trimestre */}
                            <div className="flex min-w-0 flex-col gap-1.5">
                                <label className="text-muted-foreground text-xs font-medium">
                                    Période / Trimestre
                                </label>
                                <Select
                                    value={
                                        filters.periode_id?.toString() ||
                                        (periodes[0]?.id?.toString() ?? '0')
                                    }
                                    onValueChange={(val) =>
                                        handleFilterChange('periode_id', val)
                                    }
                                >
                                    <SelectTrigger className="w-full min-w-0 overflow-hidden [&>span]:truncate">
                                        <SelectValue placeholder="Période" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="0">
                                            Toutes les périodes
                                        </SelectItem>
                                        {periodes.map((p) => (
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

                            {/* 5. Séquence / Évaluation */}
                            <div className="flex min-w-0 flex-col gap-1.5">
                                <label className="text-muted-foreground text-xs font-medium">
                                    Évaluation Ciblée
                                </label>
                                <Select
                                    value={
                                        filters.evaluation_id?.toString() || '0'
                                    }
                                    onValueChange={(val) =>
                                        handleFilterChange('evaluation_id', val)
                                    }
                                >
                                    <SelectTrigger className="w-full min-w-0 overflow-hidden [&>span]:truncate">
                                        <SelectValue placeholder="Toutes les évaluations" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="0">
                                            {currentPeriode
                                                ? 'Toutes les évaluations (Babillard trimestriel)'
                                                : 'Toutes les évaluations (Récapitulatif)'}
                                        </SelectItem>
                                        {(
                                            currentPeriode?.evaluations ?? []
                                        ).map((ev) => (
                                            <SelectItem
                                                key={ev.id}
                                                value={ev.id.toString()}
                                            >
                                                {ev.nom}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>

                        {/* Sélecteur de mode d'affichage rapide */}
                        <div className="border-border/50 mt-4 flex flex-wrap items-center justify-between gap-3 border-t pt-3">
                            <div className="text-muted-foreground flex flex-wrap items-center gap-2 text-xs">
                                <span>Mode de vue :</span>
                                <Badge
                                    variant={
                                        filters.mode === 'rempli'
                                            ? 'default'
                                            : 'outline'
                                    }
                                    className={
                                        selectedAttribution
                                            ? 'cursor-pointer hover:opacity-80'
                                            : 'cursor-not-allowed opacity-40'
                                    }
                                    onClick={() => {
                                        if (selectedAttribution) {
                                            handleFilterChange(
                                                'mode',
                                                'rempli',
                                            );
                                        } else {
                                            toast.error(
                                                'Veuillez sélectionner une matière spécifique pour afficher les notes saisies.',
                                                { position: 'top-right' },
                                            );
                                        }
                                    }}
                                >
                                    Notes Remplies
                                </Badge>
                                <Badge
                                    variant={
                                        filters.mode === 'vierge'
                                            ? 'default'
                                            : 'outline'
                                    }
                                    className="cursor-pointer hover:opacity-80"
                                    onClick={() =>
                                        handleFilterChange('mode', 'vierge')
                                    }
                                >
                                    Fiche Vierge
                                </Badge>
                            </div>

                            {selectedAttribution && (
                                <Link
                                    href={`/administration/notes?attribution_id=${selectedAttribution.id}&annee_id=${filters.annee_id || anneeActiveId}`}
                                    className="flex items-center gap-1 text-xs font-medium text-rose-600 hover:text-rose-700"
                                >
                                    <Edit3 className="size-3.5 shrink-0" />
                                    Basculer vers la Saisie des Notes
                                </Link>
                            )}
                        </div>
                    </CardContent>
                </Card>

                {/* Bannière récapitulative du cours sélectionné */}
                {selectedClasse ? (
                    <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                        <Card className="bg-primary/5 border-primary/20 flex items-center gap-3 p-4">
                            <div className="bg-primary/10 text-primary flex size-10 shrink-0 items-center justify-center rounded-lg">
                                <GraduationCap className="size-5" />
                            </div>
                            <div className="min-w-0">
                                <div className="text-muted-foreground text-xs">
                                    Classe assignée
                                </div>
                                <div className="text-foreground truncate text-base font-bold">
                                    {selectedClasse.nom}
                                </div>
                            </div>
                        </Card>

                        <Card className="flex items-center gap-3 border-amber-500/20 bg-amber-500/5 p-4">
                            <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-amber-500/10 text-amber-600">
                                <BookOpen className="size-5" />
                            </div>
                            <div className="min-w-0">
                                <div className="text-muted-foreground text-xs">
                                    Discipline / Matière
                                </div>
                                <div className="text-foreground truncate text-base font-bold">
                                    {selectedAttribution
                                        ? selectedAttribution.matiere?.nom
                                        : 'Fiche vierge polyvalente'}
                                </div>
                                <div className="text-muted-foreground truncate text-[11px]">
                                    {selectedAttribution
                                        ? selectedAttribution.personnel
                                            ? `${selectedAttribution.personnel.nom} ${selectedAttribution.personnel.prenom ?? ''}`
                                            : 'Enseignant assigné'
                                        : 'À renseigner au stylo (multi-matières)'}
                                </div>
                            </div>
                        </Card>

                        <Card className="flex items-center gap-3 border-emerald-500/20 bg-emerald-500/5 p-4">
                            <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600">
                                <Users className="size-5" />
                            </div>
                            <div className="min-w-0">
                                <div className="text-muted-foreground text-xs">
                                    Effectif total
                                </div>
                                <div className="text-foreground text-base font-bold tabular-nums">
                                    {eleves.length} élèves inscrits
                                </div>
                            </div>
                        </Card>
                    </div>
                ) : (
                    <Card className="border-dashed p-6 text-center sm:p-8">
                        <div className="flex flex-col items-center gap-2">
                            <FileSpreadsheet className="text-muted-foreground/60 size-8" />
                            <h3 className="text-foreground font-semibold">
                                Aucune classe sélectionnée
                            </h3>
                            <p className="text-muted-foreground max-w-sm text-sm">
                                Veuillez sélectionner une classe dans les
                                filtres ci-dessus pour afficher la liste des
                                élèves et générer les relevés de notes.
                            </p>
                        </div>
                    </Card>
                )}

                {/* Tableau TanStack Table officiel */}
                {selectedClasse && (
                    <Card className="border-border/60 min-w-0 overflow-hidden shadow-xs">
                        <CardHeader className="flex flex-wrap items-center justify-between gap-2 px-4 pb-3 sm:px-6">
                            <div className="min-w-0">
                                <CardTitle className="text-base font-semibold">
                                    Liste Officielle des Élèves ({eleves.length}
                                    ) — {selectedClasse.nom}
                                </CardTitle>
                                <CardDescription>
                                    {!selectedAttribution ||
                                    filters.mode === 'vierge'
                                        ? 'Aperçu du gabarit pour saisie manuelle. Cliquez sur « Fiche Vierge (PDF) » pour imprimer ou photocopier.'
                                        : "Aperçu des notes enregistrées. Cliquez sur « Imprimer Relevé Rempli (PDF) » pour l'export officiel."}
                                </CardDescription>
                            </div>
                        </CardHeader>
                        <CardContent className="px-3 sm:px-6">
                            {/* Bandeau pédagogique évitant toute confusion lorsque le tableau affiche les tirets « — » en mode Fiche Vierge */}
                            {(!selectedAttribution ||
                                filters.mode === 'vierge') && (
                                <div
                                    role="status"
                                    className="mb-4 flex items-start gap-2.5 rounded-lg border border-amber-200/80 bg-amber-50/80 px-3.5 py-2.5 text-xs text-amber-950"
                                >
                                    <Info className="mt-0.5 size-4 shrink-0 text-amber-600" />
                                    <div className="leading-relaxed">
                                        {!selectedAttribution ? (
                                            <>
                                                <span className="font-semibold">
                                                    Aperçu en mode Fiche Vierge
                                                    (aucune matière
                                                    sélectionnée) :
                                                </span>{' '}
                                                les colonnes d&apos;évaluations
                                                ci-dessous restent
                                                volontairement vides (
                                                <code>—</code>) pour
                                                l&apos;impression papier.
                                                Choisissez une{' '}
                                                <strong>
                                                    Matière &amp; Enseignant
                                                </strong>{' '}
                                                ci-dessus pour consulter les
                                                notes saisies dans ce tableau,
                                                ou cliquez sur{' '}
                                                <strong>
                                                    « {etatButtonLabel} »
                                                </strong>{' '}
                                                pour contrôler toutes les
                                                matières de la classe
                                                {!selectedEvaluation
                                                    ? ' (sélectionnez une séquence dans Évaluation Ciblée pour vérifier les notes brutes).'
                                                    : '.'}
                                            </>
                                        ) : (
                                            <>
                                                <span className="font-semibold">
                                                    Mode Fiche Vierge actif
                                                </span>{' '}
                                                pour{' '}
                                                <strong>
                                                    {
                                                        selectedAttribution
                                                            .matiere?.nom
                                                    }
                                                </strong>
                                                . Cliquez sur le badge{' '}
                                                <strong>Notes Remplies</strong>{' '}
                                                ci-dessus pour réafficher les
                                                notes saisies.
                                            </>
                                        )}
                                    </div>
                                </div>
                            )}
                            <DataTable columns={columns} data={eleves} />
                        </CardContent>
                    </Card>
                )}
            </div>
        </>
    );
}

/**
 * Configuration de la mise en page persistante et du fil d'Ariane pour les Relevés de Notes.
 */
RelevesNotesIndex.layout = {
    breadcrumbs,
};
