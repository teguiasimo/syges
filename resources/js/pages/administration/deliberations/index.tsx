import { Head, router } from '@inertiajs/react';
import type { ColumnDef } from '@tanstack/react-table';
import {
    AlertCircle,
    Award,
    BookOpen,
    Check,
    Clock,
    HelpCircle,
    Printer,
    Save,
    ShieldCheck,
    UserCheck,
} from 'lucide-react';
import * as React from 'react';
import { useState } from 'react';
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
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { SearchableSelect } from '@/components/ui/searchable-select';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import type { BreadcrumbItem } from '@/types';
import type {
    DeliberationData,
    LigneDeliberation,
} from '@/types/statistique-deliberation';

interface EtablissementOption {
    id: number;
    nom: string;
    code: string;
}

interface AnneeOption {
    id: number;
    nom: string;
}

interface ClasseOption {
    id: number;
    nom: string;
    niveau?: { nom: string };
}

interface PeriodeOption {
    id: number;
    nom: string;
    ordre: number;
}

interface DeliberationsPageProps {
    etablissements: EtablissementOption[];
    currentEtablissement: EtablissementOption | null;
    annees: AnneeOption[];
    currentAnneeId: number;
    classes: ClasseOption[];
    selectedClasseId: number | null;
    periodes: PeriodeOption[];
    selectedPeriodeId: number | null;
    typeSession: 'trimestre' | 'annuel';
    deliberationData: DeliberationData | null;
    canValider: boolean;
    canManage: boolean;
}

const breadcrumbs: BreadcrumbItem[] = [
    {
        title: 'Administration',
        href: '/administration',
    },
    {
        title: 'Délibérations du Conseil de Classe',
        href: '/administration/deliberations',
    },
];

/**
 * Page de gestion des Délibérations du Conseil de Classe et PV (Module 15 & Module 2.6).
 *
 * Implémente :
 * - Le tableau TanStack interactif des notes, moyennes, rangs et mentions d'honneur.
 * - Le blocage d'office des mentions en cas d'absences non justifiées >= 15h ou note éliminatoire (12.4 & 4.3).
 * - La proposition automatisée de passage de fin d'année (Promu / Redouble / Exclu) (2.6 Étape A).
 * - Le vote du conseil avec modification individuelle du statut retenu.
 * - La validation humaine obligatoire de promotion par la Direction (2.6 Étape B).
 * - L'édition et le téléchargement du Procès-Verbal officiel du Conseil de Classe en PDF.
 *
 * @param {DeliberationsPageProps} props
 * @returns {JSX.Element}
 */
export default function DeliberationsIndex({
    etablissements,
    currentEtablissement,
    annees: _annees,
    currentAnneeId,
    classes,
    selectedClasseId,
    periodes,
    selectedPeriodeId,
    typeSession,
    deliberationData,
    canValider,
    canManage,
}: DeliberationsPageProps) {
    // État local des lignes pour édition interactive avant sauvegarde
    const [lignesLocales, setLignesLocales] = useState<LigneDeliberation[]>(
        deliberationData?.eleves ?? [],
    );
    const [isSaving, setIsSaving] = useState(false);
    const [isValidationModalOpen, setIsValidationModalOpen] = useState(false);
    const [isValidating, setIsValidating] = useState(false);

    // Mettre à jour l'état local lors d'un changement de données reçues
    React.useEffect(() => {
        setLignesLocales(deliberationData?.eleves ?? []);
    }, [deliberationData]);

    /**
     * Rechargement avec nouveaux paramètres.
     */
    const handleNavigation = (
        params: Record<string, string | number | null | undefined>,
    ) => {
        router.get(
            '/administration/deliberations',
            {
                etablissement_id: currentEtablissement?.id,
                annee_id: currentAnneeId,
                classe_id: selectedClasseId,
                type: typeSession,
                periode_id: selectedPeriodeId,
                ...params,
            },
            { preserveState: true, preserveScroll: true },
        );
    };

    /**
     * Modification d'un champ d'une ligne d'élève.
     */
    const handleLineChange = (
        inscriptionId: number,
        field: keyof LigneDeliberation,
        value: any,
    ) => {
        setLignesLocales((prev) =>
            prev.map((ligne) => {
                if (ligne.inscription_id === inscriptionId) {
                    return { ...ligne, [field]: value };
                }
                return ligne;
            }),
        );
    };

    /**
     * Sauvegarde des délibérations et appréciations saisies (Brouillon de séance).
     */
    const handleSaveDeliberations = () => {
        if (!selectedClasseId) return;

        setIsSaving(true);
        router.post(
            '/administration/deliberations/sauvegarder',
            {
                classe_id: selectedClasseId,
                annee_id: currentAnneeId,
                periode_id:
                    typeSession === 'trimestre' ? selectedPeriodeId : null,
                lignes: lignesLocales as any,
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    toast.success('Délibérations enregistrées avec succès.', {
                        position: 'top-right',
                        className:
                            'bg-emerald-600 text-white border-emerald-700',
                    });
                    setIsSaving(false);
                },
                onError: () => {
                    toast.error(
                        'Erreur lors de la sauvegarde des délibérations.',
                        {
                            position: 'top-right',
                        },
                    );
                    setIsSaving(false);
                },
            },
        );
    };

    /**
     * Validation définitive de la promotion (Module 2.6 Étape B).
     */
    const handleValiderPromotions = () => {
        if (!selectedClasseId) return;

        setIsValidating(true);
        router.post(
            '/administration/deliberations/valider-promotion',
            {
                classe_id: selectedClasseId,
                annee_id: currentAnneeId,
                decisions: lignesLocales.map((l) => ({
                    inscription_id: l.inscription_id,
                    statut_retenu: l.statut_retenu,
                    appreciation_globale: l.appreciation_globale,
                })),
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    toast.success(
                        "Promotions de fin d'année validées et scellées.",
                        {
                            position: 'top-right',
                            className:
                                'bg-emerald-600 text-white border-emerald-700',
                        },
                    );
                    setIsValidating(false);
                    setIsValidationModalOpen(false);
                },
                onError: () => {
                    toast.error(
                        'Erreur lors de la validation des promotions.',
                        {
                            position: 'top-right',
                        },
                    );
                    setIsValidating(false);
                },
            },
        );
    };

    /**
     * Formate de manière sécurisée une moyenne numérique sur 20.
     *
     * @param {number | string | undefined | null} val - Valeur de la moyenne
     * @returns {string} Moyenne formatée à 2 décimales ou '-' si absente
     */
    const formatMoyenne = (val: number | string | undefined | null): string => {
        if (val === undefined || val === null || val === '') return '-';
        const num = typeof val === 'number' ? val : Number(val);
        return isNaN(num) ? '-' : num.toFixed(2);
    };

    /**
     * Définition des colonnes TanStack Table pour la délibération.
     */
    const columns = React.useMemo<ColumnDef<LigneDeliberation>[]>(
        () => [
            {
                accessorKey: 'rang',
                header: 'Rang',
                cell: ({ row }) => (
                    <span className="block w-8 text-center text-xs font-bold">
                        {row.original.rang ? `${row.original.rang}e` : '-'}
                    </span>
                ),
            },
            {
                accessorKey: 'nom_complet',
                header: 'Élève',
                cell: ({ row }) => (
                    <div className="flex min-w-37.5 flex-col">
                        <span className="text-foreground text-sm font-semibold">
                            {row.original.nom_complet}
                        </span>
                        <div className="text-muted-foreground flex items-center gap-2 text-xs">
                            <span className="font-mono">
                                {row.original.matricule}
                            </span>
                            <span>•</span>
                            <span>
                                {row.original.sexe === 'F' ? 'Fille' : 'Garçon'}
                            </span>
                            {row.original.is_redoublant && (
                                <Badge
                                    variant="secondary"
                                    className="h-4 px-1 py-0 text-[10px]"
                                >
                                    Redoublant
                                </Badge>
                            )}
                        </div>
                    </div>
                ),
            },
            {
                accessorKey: 'moyenne_obtenue',
                header: 'Moyenne',
                cell: ({ row }) => {
                    const moy = Number(row.original.moyenne_obtenue) || 0;
                    const color =
                        moy >= 12
                            ? 'text-emerald-700 bg-emerald-50 border-emerald-200'
                            : moy >= 10
                              ? 'text-blue-700 bg-blue-50 border-blue-200'
                              : moy >= 8.5
                                ? 'text-amber-700 bg-amber-50 border-amber-200'
                                : 'text-rose-700 bg-rose-50 border-rose-200';
                    return (
                        <span
                            className={`inline-block rounded border px-2 py-0.5 font-mono text-xs font-bold ${color}`}
                        >
                            {moy.toFixed(2)}/20
                        </span>
                    );
                },
            },
            {
                accessorKey: 'absences_non_justifiees',
                header: 'Abs. NJ',
                cell: ({ row }) => {
                    const abs = row.original.absences_non_justifiees;
                    return (
                        <div className="flex flex-col items-center">
                            <span
                                className={`text-xs font-semibold ${abs >= 15 ? 'text-destructive' : 'text-muted-foreground'}`}
                            >
                                {abs}h
                            </span>
                            {abs >= 15 && (
                                <span className="text-destructive text-[10px] font-medium italic">
                                    Déchéance &ge;15h
                                </span>
                            )}
                        </div>
                    );
                },
            },
            {
                accessorKey: 'mention_obtenue',
                header: 'Distinction / Mention',
                cell: ({ row }) => {
                    const l = row.original;
                    if (l.mention_bloquee) {
                        return (
                            <Badge variant="destructive" className="text-xs">
                                Refusée (
                                {l.motif_blocage_mention ===
                                'absences_excessives'
                                    ? '&ge;15h abs.'
                                    : 'Note élim.'}
                                )
                            </Badge>
                        );
                    }
                    if (l.mention_obtenue === 'felicitations') {
                        return (
                            <Badge className="bg-emerald-600 text-xs text-white">
                                Félicitations
                            </Badge>
                        );
                    }
                    if (l.mention_obtenue === 'encouragements') {
                        return (
                            <Badge className="bg-blue-600 text-xs text-white">
                                Encouragements
                            </Badge>
                        );
                    }
                    if (l.mention_obtenue === 'tableau_honneur') {
                        return (
                            <Badge className="bg-amber-600 text-xs text-white">
                                Tableau d'Honneur
                            </Badge>
                        );
                    }
                    return (
                        <span className="text-muted-foreground text-xs">-</span>
                    );
                },
            },
            {
                accessorKey: 'statut_propose',
                header: 'Prop. Auto',
                cell: ({ row }) => {
                    if (typeSession !== 'annuel')
                        return (
                            <span className="text-muted-foreground text-xs">
                                -
                            </span>
                        );
                    const st = row.original.statut_propose;
                    return (
                        <span
                            className={`text-xs font-medium ${st === 'promu' ? 'text-emerald-600' : st === 'redouble' ? 'text-amber-600' : 'text-destructive'}`}
                        >
                            {st === 'promu'
                                ? 'Promu'
                                : st === 'redouble'
                                  ? 'Redouble'
                                  : 'Exclu'}
                        </span>
                    );
                },
            },
            {
                accessorKey: 'statut_retenu',
                header: 'Décision Conseil',
                cell: ({ row }) => {
                    const l = row.original;
                    if (typeSession !== 'annuel') {
                        return (
                            <span className="text-muted-foreground text-xs italic">
                                {l.decision_conseil || 'Délibéré'}
                            </span>
                        );
                    }
                    return (
                        <Select
                            value={l.statut_retenu}
                            onValueChange={(val) =>
                                handleLineChange(
                                    l.inscription_id,
                                    'statut_retenu',
                                    val,
                                )
                            }
                            disabled={!canManage || l.est_valide}
                        >
                            <SelectTrigger className="h-8 w-32.5 text-xs">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem
                                    value="promu"
                                    className="font-medium text-emerald-600"
                                >
                                    Promu
                                </SelectItem>
                                <SelectItem
                                    value="redouble"
                                    className="font-medium text-amber-600"
                                >
                                    Redouble
                                </SelectItem>
                                <SelectItem
                                    value="exclu"
                                    className="text-destructive font-medium"
                                >
                                    Exclu
                                </SelectItem>
                                <SelectItem
                                    value="en_attente"
                                    className="text-muted-foreground font-medium"
                                >
                                    En attente
                                </SelectItem>
                            </SelectContent>
                        </Select>
                    );
                },
            },
            {
                accessorKey: 'appreciation_globale',
                header: 'Appréciation Générale du Conseil',
                cell: ({ row }) => {
                    const l = row.original;
                    return (
                        <Input
                            value={l.appreciation_globale}
                            onChange={(e) =>
                                handleLineChange(
                                    l.inscription_id,
                                    'appreciation_globale',
                                    e.target.value,
                                )
                            }
                            disabled={!canManage || l.est_valide}
                            className="h-8 min-w-60 text-xs"
                            placeholder="Avis motivé du conseil de classe..."
                        />
                    );
                },
            },
            {
                accessorKey: 'est_valide',
                header: 'État',
                cell: ({ row }) => {
                    const l = row.original;
                    return l.est_valide ? (
                        <Badge
                            variant="outline"
                            className="gap-1 border-emerald-300 bg-emerald-50 text-[11px] text-emerald-700"
                        >
                            <ShieldCheck className="size-3" />
                            Validé
                        </Badge>
                    ) : (
                        <Badge
                            variant="outline"
                            className="gap-1 border-amber-300 bg-amber-50 text-[11px] text-amber-700"
                        >
                            <Clock className="size-3" />
                            Provisoire
                        </Badge>
                    );
                },
            },
        ],
        [typeSession, canManage, lignesLocales],
    );

    const stats = deliberationData?.statistiques_classe ?? {};
    const totalEleves = lignesLocales.length;
    const totalAdmis = lignesLocales.filter(
        (e) => e.moyenne_obtenue >= 10.0,
    ).length;
    const tauxReussite =
        totalEleves > 0 ? Math.round((totalAdmis / totalEleves) * 100) : 0;

    return (
        <>
            <Head title="Délibérations du Conseil de Classe" />

            {/* Conteneur principal responsive sans débordement horizontal */}
            <div className="flex w-full min-w-0 flex-1 flex-col gap-6 p-4 sm:p-6 lg:p-8">
                {/* En-tête de page */}
                <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
                    <div className="min-w-0">
                        <h1 className="text-foreground flex items-start gap-2.5 text-xl font-bold tracking-tight sm:items-center sm:text-2xl">
                            <Award className="mt-0.5 size-6 shrink-0 text-amber-600 sm:mt-0" />
                            <span>Délibérations & Conseil de Classe</span>
                        </h1>
                        <p className="text-muted-foreground mt-0.5 text-sm">
                            Attribution des mentions, procès-verbal officiel et
                            validation humaine des passages de classe.
                        </p>
                    </div>

                    {/* Actions d'impression et sauvegarde */}
                    <div className="flex flex-wrap items-center gap-2">
                        {selectedClasseId && (
                            <Button
                                variant="outline"
                                size="sm"
                                className="gap-1.5"
                                asChild
                            >
                                <a
                                    href={`/administration/deliberations/pv-pdf?classe_id=${selectedClasseId}&annee_id=${currentAnneeId}${typeSession === 'trimestre' && selectedPeriodeId ? `&periode_id=${selectedPeriodeId}` : ''}`}
                                    target="_blank"
                                    rel="noreferrer"
                                >
                                    <Printer className="size-4" />
                                    Imprimer le PV Officiel
                                </a>
                            </Button>
                        )}

                        {canManage && (
                            <Button
                                variant="outline"
                                size="sm"
                                className="gap-1.5"
                                onClick={handleSaveDeliberations}
                                disabled={isSaving || totalEleves === 0}
                            >
                                <Save className="size-4" />
                                {isSaving
                                    ? 'Enregistrement...'
                                    : 'Sauvegarder le vote'}
                            </Button>
                        )}

                        {canValider && typeSession === 'annuel' && (
                            <Button
                                size="sm"
                                className="gap-1.5 bg-emerald-600 text-white hover:bg-emerald-700"
                                onClick={() => setIsValidationModalOpen(true)}
                                disabled={isValidating || totalEleves === 0}
                            >
                                <UserCheck className="size-4" />
                                Valider la Promotion (Définitif)
                            </Button>
                        )}
                    </div>
                </div>

                {/* Filtres de sélection : Établissement, Classe, Session, Trimestre */}
                <Card>
                    <CardContent className="p-4">
                        <div className="grid grid-cols-1 items-end gap-4 sm:grid-cols-2 xl:grid-cols-4">
                            {/* Établissement */}
                            {etablissements.length > 1 && (
                                <div className="min-w-0 space-y-1.5">
                                    <label className="text-muted-foreground text-xs font-semibold">
                                        Établissement
                                    </label>
                                    <SearchableSelect
                                        options={etablissements.map((etab) => ({
                                            value: etab.id.toString(),
                                            label: etab.nom,
                                            description: etab.code
                                                ? `Code : ${etab.code}`
                                                : undefined,
                                        }))}
                                        value={
                                            currentEtablissement?.id
                                                ? currentEtablissement.id.toString()
                                                : ''
                                        }
                                        onValueChange={(val) => {
                                            if (val)
                                                handleNavigation({
                                                    etablissement_id: val,
                                                });
                                        }}
                                        placeholder="Établissement"
                                        searchPlaceholder="Rechercher un établissement..."
                                        emptyMessage="Aucun établissement trouvé."
                                        className="h-9 text-xs font-normal"
                                    />
                                </div>
                            )}

                            {/* Classe */}
                            <div className="min-w-0 space-y-1.5">
                                <label className="text-muted-foreground text-xs font-semibold">
                                    Classe à délibérer
                                </label>
                                <SearchableSelect
                                    options={classes.map((cls) => ({
                                        value: cls.id.toString(),
                                        label: cls.nom,
                                    }))}
                                    value={
                                        selectedClasseId
                                            ? selectedClasseId.toString()
                                            : ''
                                    }
                                    onValueChange={(val) => {
                                        if (val)
                                            handleNavigation({
                                                classe_id: val,
                                            });
                                    }}
                                    placeholder="Choisir une classe"
                                    searchPlaceholder="Rechercher une classe..."
                                    emptyMessage="Aucune classe trouvée."
                                    className="h-9 text-xs font-normal"
                                />
                            </div>

                            {/* Type de session (Trimestre vs Annuel) */}
                            <div className="space-y-1.5">
                                <label className="text-muted-foreground text-xs font-semibold">
                                    Portée de la session
                                </label>
                                <Tabs
                                    value={typeSession}
                                    onValueChange={(val: string) =>
                                        handleNavigation({
                                            type: val as 'trimestre' | 'annuel',
                                        })
                                    }
                                    className="w-full"
                                >
                                    <TabsList className="grid h-9 w-full grid-cols-2">
                                        <TabsTrigger
                                            value="trimestre"
                                            className="text-xs"
                                        >
                                            Trimestriel
                                        </TabsTrigger>
                                        <TabsTrigger
                                            value="annuel"
                                            className="text-xs"
                                        >
                                            Bilan Annuel
                                        </TabsTrigger>
                                    </TabsList>
                                </Tabs>
                            </div>

                            {/* Période / Trimestre */}
                            {typeSession === 'trimestre' && (
                                <div className="space-y-1.5">
                                    <label className="text-muted-foreground text-xs font-semibold">
                                        Période d'évaluation
                                    </label>
                                    <Select
                                        value={
                                            selectedPeriodeId
                                                ? selectedPeriodeId.toString()
                                                : undefined
                                        }
                                        onValueChange={(val) =>
                                            handleNavigation({
                                                periode_id: val,
                                            })
                                        }
                                    >
                                        <SelectTrigger className="h-9">
                                            <SelectValue placeholder="Choisir un trimestre" />
                                        </SelectTrigger>
                                        <SelectContent>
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
                            )}
                        </div>
                    </CardContent>
                </Card>

                {/* Synthèse Chiffrée de la Classe */}
                {deliberationData && (
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-5">
                        <Card className="min-w-0 p-3.5">
                            <span className="text-muted-foreground text-xs font-medium">
                                Effectif Délibéré
                            </span>
                            <div className="text-foreground mt-0.5 text-xl font-bold tabular-nums">
                                {totalEleves} élèves
                            </div>
                            <span className="text-muted-foreground block truncate text-[11px]">
                                Prof. Principal :{' '}
                                {deliberationData.classe
                                    ?.professeur_principal ?? 'Non assigné'}
                            </span>
                        </Card>

                        <Card className="min-w-0 p-3.5">
                            <span className="text-muted-foreground text-xs font-medium">
                                Admis (&ge;10/20)
                            </span>
                            <div className="mt-0.5 text-xl font-bold text-emerald-600 tabular-nums">
                                {totalAdmis} élèves
                            </div>
                            <span className="text-muted-foreground text-[11px]">
                                {tauxReussite}% de réussite
                            </span>
                        </Card>

                        <Card className="min-w-0 p-3.5">
                            <span className="text-muted-foreground text-xs font-medium">
                                Moyenne de Classe
                            </span>
                            <div className="text-foreground mt-0.5 text-xl font-bold tabular-nums">
                                {formatMoyenne(stats.moyenne_classe)} / 20
                            </div>
                            <span className="text-muted-foreground text-[11px]">
                                Moyenne générale calculée
                            </span>
                        </Card>

                        <Card className="min-w-0 p-3.5">
                            <span className="text-muted-foreground text-xs font-medium">
                                Plus Forte Moyenne
                            </span>
                            <div className="mt-0.5 text-xl font-bold text-blue-600 tabular-nums">
                                {formatMoyenne(stats.moyenne_max)} / 20
                            </div>
                            <span className="text-muted-foreground text-[11px]">
                                Major de promotion
                            </span>
                        </Card>

                        <Card className="min-w-0 p-3.5">
                            <span className="text-muted-foreground text-xs font-medium">
                                Plus Faible Moyenne
                            </span>
                            <div className="text-destructive mt-0.5 text-xl font-bold tabular-nums">
                                {formatMoyenne(stats.moyenne_min)} / 20
                            </div>
                            <span className="text-muted-foreground text-[11px]">
                                Seuil minimum classe
                            </span>
                        </Card>
                    </div>
                )}

                {/* Tableau Principal des Délibérations TanStack */}
                <Card className="min-w-0 overflow-hidden">
                    <CardHeader className="px-4 pb-3 sm:px-6">
                        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                            <div className="min-w-0">
                                <CardTitle className="flex items-center gap-2 text-base">
                                    <BookOpen className="text-primary size-4 shrink-0" />
                                    Grille de Délibération & Décisions du
                                    Conseil
                                </CardTitle>
                                <CardDescription>
                                    {deliberationData?.classe
                                        ? `${deliberationData.classe.nom} • ${typeSession === 'annuel' ? 'Bilan Annuel Définitif' : (deliberationData.periode?.nom ?? 'Trimestre')}`
                                        : 'Sélectionnez une classe pour afficher les délibérations'}
                                </CardDescription>
                            </div>

                            {deliberationData?.toutes_validees && (
                                <Badge className="w-fit shrink-0 gap-1.5 bg-emerald-600 text-white">
                                    <Check className="size-3.5" />
                                    Promotion Annuelle Validée
                                </Badge>
                            )}
                        </div>
                    </CardHeader>
                    <CardContent className="px-3 sm:px-6">
                        {deliberationData ? (
                            lignesLocales.length > 0 ? (
                                <DataTable
                                    columns={columns}
                                    data={lignesLocales}
                                    searchPlaceholder="Rechercher par nom d'élève ou matricule..."
                                    defaultPageSize={20}
                                />
                            ) : (
                                <div className="text-muted-foreground flex flex-col items-center justify-center p-12 text-center">
                                    <AlertCircle className="mb-2 size-10 stroke-1 text-amber-500" />
                                    <p className="text-foreground text-sm font-semibold">
                                        Aucune note ou élève évalué pour cette
                                        classe
                                    </p>
                                    <p className="mt-1 max-w-md text-xs">
                                        Les délibérations ne peuvent être
                                        calculées car aucun bulletin ou note n'a
                                        encore été enregistré pour cette classe
                                        et cette session.
                                    </p>
                                </div>
                            )
                        ) : (
                            <div className="text-muted-foreground flex flex-col items-center justify-center p-12 text-center">
                                <HelpCircle className="text-muted-foreground/60 mb-2 size-10 stroke-1" />
                                <p className="text-sm font-medium">
                                    Aucune classe sélectionnée
                                </p>
                                <p className="text-xs">
                                    Veuillez sélectionner une classe ci-dessus
                                    pour charger la grille de délibération.
                                </p>
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>

            {/* Modale de Confirmation de Validation de Promotion (Module 2.6 Étape B) */}
            <Dialog
                open={isValidationModalOpen}
                onOpenChange={setIsValidationModalOpen}
            >
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle className="text-foreground flex items-center gap-2">
                            <ShieldCheck className="size-5 text-emerald-600" />
                            Validation Officielle de la Promotion de Fin d'Année
                        </DialogTitle>
                        <DialogDescription>
                            La validation de la promotion est un acte officiel
                            sous la responsabilité du Chef d'Établissement.
                        </DialogDescription>
                    </DialogHeader>

                    <div className="space-y-3 py-3 text-sm">
                        <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                            <p className="mb-1 font-semibold">
                                Attention : Action définitive
                            </p>
                            <p>
                                Cette validation va sceller les statuts de fin
                                d'année (Promu, Redouble, Exclu) pour les{' '}
                                <strong>{totalEleves} élèves</strong> de la
                                classe{' '}
                                <strong>
                                    {deliberationData?.classe?.nom ?? ''}
                                </strong>
                                . Les décisions retenues écraseront toute
                                proposition automatique antérieure.
                            </p>
                        </div>

                        <div className="grid grid-cols-1 gap-2 text-center text-xs min-[380px]:grid-cols-3">
                            <div className="rounded border border-emerald-200 bg-emerald-50 p-2 text-emerald-800">
                                <span className="block text-base font-bold">
                                    {
                                        lignesLocales.filter(
                                            (l) => l.statut_retenu === 'promu',
                                        ).length
                                    }
                                </span>
                                <span>Promus</span>
                            </div>
                            <div className="rounded border border-amber-200 bg-amber-50 p-2 text-amber-800">
                                <span className="block text-base font-bold">
                                    {
                                        lignesLocales.filter(
                                            (l) =>
                                                l.statut_retenu === 'redouble',
                                        ).length
                                    }
                                </span>
                                <span>Redoublants</span>
                            </div>
                            <div className="rounded border border-rose-200 bg-rose-50 p-2 text-rose-800">
                                <span className="block text-base font-bold">
                                    {
                                        lignesLocales.filter(
                                            (l) => l.statut_retenu === 'exclu',
                                        ).length
                                    }
                                </span>
                                <span>Exclus</span>
                            </div>
                        </div>
                    </div>

                    <DialogFooter>
                        <Button
                            variant="outline"
                            onClick={() => setIsValidationModalOpen(false)}
                        >
                            Annuler
                        </Button>
                        <Button
                            className="bg-emerald-600 text-white hover:bg-emerald-700"
                            onClick={handleValiderPromotions}
                            disabled={isValidating}
                        >
                            {isValidating
                                ? 'Validation en cours...'
                                : 'Confirmer et Valider la Promotion'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    );
}

/**
 * Configuration du layout persistant et des fils d'Ariane pour la page Délibérations.
 */
DeliberationsIndex.layout = {
    breadcrumbs,
};
