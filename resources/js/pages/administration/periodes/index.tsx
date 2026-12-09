import { Head, router, useForm } from '@inertiajs/react';
import { type ColumnDef } from '@tanstack/react-table';
import {
    CalendarRange,
    Plus,
    Edit2,
    Trash2,
    CheckCircle2,
    Clock,
    Lock,
    Unlock,
    Calendar,
    AlertCircle,
    Check,
    Building2,
} from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { usePermission } from '@/hooks/use-permission';
import { useConfirmDelete } from '@/components/confirm-delete-dialog';
import { formatDate, formatDateForInput } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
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
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';

/**
 * Interface pour un Établissement (Campus).
 */
interface EtablissementItem {
    id: number;
    code: string;
    nom: string;
    nom_en?: string | null;
}

/**
 * Interface pour une Évaluation (Séquence d'évaluation).
 */
interface EvaluationItem {
    id: number;
    periode_id: number;
    code: string;
    nom: string;
    nom_en?: string | null;
    ordre: number;
    ponderation: number;
    date_debut?: string | null;
    date_fin?: string | null;
    date_limite_saisie?: string | null;
    is_locked: boolean;
    statut: 'a_venir' | 'ouverte' | 'verrouillee' | 'cloturee';
}

/**
 * Interface pour un Trimestre / Période.
 */
interface PeriodeItem {
    id: number;
    etablissement_id?: number | null;
    annee_scolaire_id: number;
    code: string;
    nom: string;
    nom_en?: string | null;
    ordre: number;
    date_debut?: string | null;
    date_fin?: string | null;
    statut: 'a_venir' | 'en_cours' | 'cloturee';
    evaluations: EvaluationItem[];
}

/**
 * Interface pour une Année Scolaire.
 */
interface AnneeScolaireItem {
    id: number;
    code: string;
    nom: string;
    nom_en?: string | null;
    date_debut: string;
    date_fin: string;
    statut: 'en_preparation' | 'en_cours' | 'cloturee';
    mode_calcul_moyenne: 'arithmetique_simple' | 'ponderee_pourcentage';
    is_current: boolean;
}

/**
 * Props attendues par la page Index.
 */
interface PeriodeIndexProps {
    etablissements: EtablissementItem[];
    selectedEtablissement?: EtablissementItem | null;
    annees: AnneeScolaireItem[];
    selectedAnnee?: AnneeScolaireItem | null;
    periodes: PeriodeItem[];
    can: {
        periodes_manage: boolean;
        periodes_lock: boolean;
    };
    flash?: {
        success?: string;
        error?: string;
    };
}

/**
 * Page de gestion des Périodes, Trimestres, Évaluations et Paramètres de Calcul.
 * Implémente le Module 3 du cahier des charges Gesco avec découpage par établissement (Option A).
 */
export default function PeriodesIndex({
    etablissements,
    selectedEtablissement,
    annees,
    selectedAnnee,
    periodes,
    can: propCan,
    flash,
}: PeriodeIndexProps) {
    const { can: checkPerm } = usePermission();
    const can = {
        periodes_manage:
            propCan?.periodes_manage ?? checkPerm('periodes.manage'),
        periodes_lock: propCan?.periodes_lock ?? checkPerm('periodes.lock'),
    };

    // Hook universel de confirmation de suppression
    const { confirmDelete, ConfirmDialog } = useConfirmDelete();

    // Gestion des toasts de notification en haut à droite avec style vert pour le succès
    useEffect(() => {
        if (flash?.success) {
            toast.success(flash.success, {
                style: {
                    backgroundColor: '#10b981',
                    color: '#ffffff',
                    border: '1px solid #059669',
                },
            });
        }
        if (flash?.error) {
            toast.error(flash.error);
        }
    }, [flash]);

    // États des modales
    const [isAnneeModalOpen, setIsAnneeModalOpen] = useState(false);
    const [editingAnnee, setEditingAnnee] = useState<AnneeScolaireItem | null>(
        null,
    );

    const [isTrimestreModalOpen, setIsTrimestreModalOpen] = useState(false);
    const [editingTrimestre, setEditingTrimestre] =
        useState<PeriodeItem | null>(null);

    const [isEvaluationModalOpen, setIsEvaluationModalOpen] = useState(false);
    const [editingEvaluation, setEditingEvaluation] =
        useState<EvaluationItem | null>(null);
    const [targetPeriodeId, setTargetPeriodeId] = useState<number | null>(null);

    // Formulaires Inertia
    const anneeForm = useForm({
        code: '',
        nom: '',
        nom_en: '',
        date_debut: '',
        date_fin: '',
        statut: 'en_preparation',
        mode_calcul_moyenne: 'arithmetique_simple',
        is_current: false,
        auto_generate_structure: true,
    });

    const trimestreForm = useForm({
        etablissement_id: selectedEtablissement?.id || 0,
        annee_scolaire_id: selectedAnnee?.id || 0,
        code: '',
        nom: '',
        nom_en: '',
        ordre: 1,
        date_debut: '',
        date_fin: '',
        statut: 'a_venir',
    });

    const evaluationForm = useForm({
        periode_id: 0,
        code: '',
        nom: '',
        nom_en: '',
        ordre: 1,
        ponderation: 50,
        date_debut: '',
        date_fin: '',
        date_limite_saisie: '',
        statut: 'a_venir',
    });

    /**
     * Changement de l'année scolaire affichée (préserve l'établissement actif).
     */
    const handleSelectAnnee = (anneeId: number) => {
        router.get(
            '/administration/periodes',
            {
                annee_id: anneeId,
                etablissement_id: selectedEtablissement?.id,
            },
            { preserveScroll: true, preserveState: true },
        );
    };

    /**
     * Changement de l'établissement actif (préserve l'année scolaire affichée).
     */
    const handleSelectEtablissement = (etabId: number) => {
        router.get(
            '/administration/periodes',
            {
                etablissement_id: etabId,
                annee_id: selectedAnnee?.id,
            },
            { preserveScroll: true, preserveState: true },
        );
    };

    /**
     * Définir l'année comme active pour l'ensemble du système.
     */
    const handleSetCurrentAnnee = (annee: AnneeScolaireItem) => {
        router.patch(
            `/administration/periodes/annees/${annee.id}/set-current`,
            {},
            {
                preserveScroll: true,
            },
        );
    };

    /**
     * Bascule du verrouillage de la saisie des notes pour une évaluation de l'établissement.
     */
    const handleToggleLock = (evaluation: EvaluationItem) => {
        if (!can.periodes_lock) return;
        router.patch(
            `/administration/periodes/evaluations/${evaluation.id}/toggle-lock`,
            {},
            {
                preserveScroll: true,
            },
        );
    };

    /**
     * Génération de la structure officielle (3 trimestres, 6 évaluations) pour l'établissement sélectionné.
     */
    const handleGenerateStandardStructure = () => {
        if (!selectedAnnee || !selectedEtablissement || !can.periodes_manage)
            return;
        confirmDelete({
            title: 'Génération de la structure officielle',
            variant: 'primary',
            confirmLabel: 'Générer la structure',
            promptText: `Voulez-vous générer automatiquement la structure officielle (3 Trimestres et 6 Évaluations) pour « ${selectedEtablissement.nom} » (${selectedAnnee.nom}) ?`,
            description:
                'Cette opération va initialiser les 3 trimestres et 6 évaluations standards (EVA-1 à EVA-6) conformes au calendrier officiel pour cet établissement.',
            onConfirm: () => {
                router.post(
                    `/administration/periodes/annees/${selectedAnnee.id}/generate-standard`,
                    {
                        etablissement_id: selectedEtablissement.id,
                    },
                    {
                        preserveScroll: true,
                    },
                );
            },
        });
    };

    // Soumission du formulaire Année
    const submitAnnee = (e: React.FormEvent) => {
        e.preventDefault();
        const autoNom =
            anneeForm.data.nom || `Année Scolaire ${anneeForm.data.code}`;

        anneeForm.transform((data) => ({
            ...data,
            nom: autoNom,
            nom_en: anneeForm.data.nom_en || null,
        }));

        if (editingAnnee) {
            anneeForm.put(
                `/administration/periodes/annees/${editingAnnee.id}`,
                {
                    preserveScroll: true,
                    onSuccess: () => {
                        setIsAnneeModalOpen(false);
                        setEditingAnnee(null);
                    },
                },
            );
        } else {
            anneeForm.post('/administration/periodes/annees', {
                preserveScroll: true,
                onSuccess: () => {
                    setIsAnneeModalOpen(false);
                    anneeForm.reset();
                },
            });
        }
    };

    // Soumission du formulaire Trimestre
    const submitTrimestre = (e: React.FormEvent) => {
        e.preventDefault();
        if (editingTrimestre) {
            trimestreForm.put(
                `/administration/periodes/trimestres/${editingTrimestre.id}`,
                {
                    preserveScroll: true,
                    onSuccess: () => {
                        setIsTrimestreModalOpen(false);
                        setEditingTrimestre(null);
                        trimestreForm.reset();
                    },
                },
            );
        } else {
            trimestreForm.transform((data) => ({
                ...data,
                etablissement_id: selectedEtablissement?.id || 0,
                annee_scolaire_id: selectedAnnee?.id || 0,
            }));
            trimestreForm.post('/administration/periodes/trimestres', {
                preserveScroll: true,
                onSuccess: () => {
                    setIsTrimestreModalOpen(false);
                    trimestreForm.reset();
                },
            });
        }
    };

    // Soumission du formulaire Évaluation
    const submitEvaluation = (e: React.FormEvent) => {
        e.preventDefault();
        if (editingEvaluation) {
            evaluationForm.put(
                `/administration/periodes/evaluations/${editingEvaluation.id}`,
                {
                    preserveScroll: true,
                    onSuccess: () => {
                        setIsEvaluationModalOpen(false);
                        setEditingEvaluation(null);
                    },
                },
            );
        } else {
            evaluationForm.post('/administration/periodes/evaluations', {
                preserveScroll: true,
                onSuccess: () => {
                    setIsEvaluationModalOpen(false);
                    evaluationForm.reset();
                },
            });
        }
    };

    /**
     * Définition des colonnes TanStack Table pour les Évaluations / Séquences d'un trimestre.
     */
    const makeEvaluationColumns = (
        _periode: PeriodeItem,
    ): ColumnDef<EvaluationItem>[] => [
        {
            accessorKey: 'code',
            header: () => (
                <span className="text-[11px] font-bold tracking-wider text-slate-700 uppercase">
                    Code
                </span>
            ),
            cell: ({ row }) => (
                <span className="rounded-md border border-sky-200/60 bg-sky-50 px-2 py-0.5 font-mono text-xs font-bold text-sky-700">
                    {row.original.code}
                </span>
            ),
        },
        {
            accessorKey: 'nom',
            header: () => (
                <span className="text-[11px] font-bold tracking-wider text-slate-700 uppercase">
                    Libellé
                </span>
            ),
            cell: ({ row }) => (
                <div className="text-foreground text-sm font-semibold">
                    {row.original.nom}
                </div>
            ),
        },
        ...(selectedAnnee?.mode_calcul_moyenne === 'ponderee_pourcentage'
            ? [
                  {
                      accessorKey: 'ponderation',
                      header: () => (
                          <span className="text-[11px] font-bold tracking-wider text-slate-700 uppercase">
                              Poids (%)
                          </span>
                      ),
                      cell: ({
                          row,
                      }: {
                          row: { original: EvaluationItem };
                      }) => (
                          <div className="flex items-center gap-1.5 font-medium">
                              <span className="text-foreground rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold">
                                  {row.original.ponderation}%
                              </span>
                          </div>
                      ),
                  } as ColumnDef<EvaluationItem>,
              ]
            : []),
        {
            accessorKey: 'date_debut',
            header: () => (
                <span className="text-[11px] font-bold tracking-wider text-slate-700 uppercase">
                    Période & Dates
                </span>
            ),
            cell: ({ row }) => (
                <div className="text-muted-foreground text-xs">
                    {row.original.date_debut && row.original.date_fin ? (
                        <span>
                            Du {formatDate(row.original.date_debut)} au{' '}
                            {formatDate(row.original.date_fin)}
                        </span>
                    ) : (
                        <span className="italic">Dates non définies</span>
                    )}
                </div>
            ),
        },
        {
            accessorKey: 'date_limite_saisie',
            header: () => (
                <span className="flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-slate-700 uppercase">
                    <Clock className="size-3 text-slate-500" />
                    Date Butoir Saisie
                </span>
            ),
            cell: ({ row }) => (
                <div className="flex items-center gap-1 text-xs">
                    <Clock className="text-muted-foreground size-3" />
                    {row.original.date_limite_saisie ? (
                        <span className="text-foreground font-medium">
                            {formatDate(row.original.date_limite_saisie)}
                        </span>
                    ) : (
                        <span className="text-muted-foreground italic">
                            Illimitée
                        </span>
                    )}
                </div>
            ),
        },
        {
            accessorKey: 'is_locked',
            header: () => (
                <span className="text-[11px] font-bold tracking-wider text-slate-700 uppercase">
                    Verrou Saisie
                </span>
            ),
            cell: ({ row }) => {
                const isLocked = row.original.is_locked;
                return (
                    <div className="flex items-center gap-2">
                        {isLocked ? (
                            <span className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-2 py-0.5 text-[11px] font-semibold text-rose-700">
                                <Lock className="size-3 text-rose-600" />
                                Verrouillée
                            </span>
                        ) : (
                            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                                <Unlock className="size-3 text-emerald-600" />
                                Ouverte
                            </span>
                        )}

                        {can.periodes_lock && (
                            <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => handleToggleLock(row.original)}
                                title={
                                    isLocked
                                        ? 'Déverrouiller la saisie'
                                        : 'Verrouiller la saisie'
                                }
                                className="hover:bg-muted h-7 cursor-pointer px-2 text-[11px]"
                            >
                                {isLocked ? (
                                    <span className="text-emerald-600">
                                        Déverrouiller
                                    </span>
                                ) : (
                                    <span className="text-rose-600">
                                        Verrouiller
                                    </span>
                                )}
                            </Button>
                        )}
                    </div>
                );
            },
        },
        {
            id: 'actions',
            header: () => (
                <div className="pr-2 text-right text-[11px] font-bold tracking-wider text-slate-700 uppercase">
                    Actions
                </div>
            ),
            cell: ({ row }) => {
                const item = row.original;
                return (
                    <div className="flex items-center justify-end gap-1.5">
                        {can.periodes_manage && (
                            <>
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    title="Modifier l'évaluation"
                                    onClick={() => {
                                        setEditingEvaluation(item);
                                        evaluationForm.setData({
                                            periode_id: item.periode_id,
                                            code: item.code,
                                            nom: item.nom,
                                            nom_en: item.nom_en || '',
                                            ordre: item.ordre,
                                            ponderation: item.ponderation,
                                            date_debut: formatDateForInput(
                                                item.date_debut,
                                            ),
                                            date_fin: formatDateForInput(
                                                item.date_fin,
                                            ),
                                            date_limite_saisie:
                                                formatDateForInput(
                                                    item.date_limite_saisie,
                                                ),
                                            statut: item.statut,
                                        });
                                        setIsEvaluationModalOpen(true);
                                    }}
                                    className="size-8 cursor-pointer rounded-lg border border-blue-200 bg-blue-50 text-blue-600 shadow-xs hover:bg-blue-100"
                                >
                                    <Edit2 className="size-3.5" />
                                    <span className="sr-only">Modifier</span>
                                </Button>

                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    title="Supprimer l'évaluation"
                                    onClick={() => {
                                        confirmDelete({
                                            title: "Supprimer l'évaluation",
                                            itemType: "l'évaluation",
                                            itemName: item.nom,
                                            description:
                                                'Toutes les notes saisies pour cette évaluation seront définitivement supprimées.',
                                            onConfirm: () =>
                                                router.delete(
                                                    `/administration/periodes/evaluations/${item.id}`,
                                                ),
                                        });
                                    }}
                                    className="size-8 cursor-pointer rounded-lg border border-rose-200 bg-rose-50 text-rose-600 shadow-xs hover:bg-rose-100"
                                >
                                    <Trash2 className="size-3.5" />
                                    <span className="sr-only">Supprimer</span>
                                </Button>
                            </>
                        )}
                    </div>
                );
            },
        },
    ];

    return (
        <>
            <Head title="Années & Périodes d'Évaluation - Administration" />

            {/* Conteneur principal plein écran fluide et responsive sans contrainte artificielle de largeur */}
            <div className="flex h-full w-full min-w-0 flex-1 flex-col gap-6 p-4 sm:p-6 lg:p-8">
                {/* 1. EN-TÊTE DU MODULE */}
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h1 className="text-foreground flex items-center gap-2.5 text-2xl font-bold tracking-tight sm:text-3xl">
                            <CalendarRange className="size-7 text-sky-600" />
                            Périodes & Paramètres d'Évaluation
                        </h1>
                        <p className="text-muted-foreground mt-1 text-xs sm:text-sm">
                            Cadre temporel de l'établissement, trimestres,
                            séquences d'évaluation et règles de calcul des
                            moyennes.
                        </p>
                    </div>

                    {can.periodes_manage && (
                        <Button
                            type="button"
                            size="sm"
                            onClick={() => {
                                setEditingAnnee(null);
                                anneeForm.reset();
                                anneeForm.setData({
                                    code: '',
                                    nom: '',
                                    nom_en: '',
                                    date_debut: '',
                                    date_fin: '',
                                    statut: 'en_preparation',
                                    mode_calcul_moyenne: 'arithmetique_simple',
                                    is_current: false,
                                    auto_generate_structure: true,
                                });
                                setIsAnneeModalOpen(true);
                            }}
                            className="bg-primary text-primary-foreground hover:bg-primary/90 cursor-pointer gap-2"
                        >
                            <Plus className="size-4" />
                            <span>Nouvelle Année Scolaire</span>
                        </Button>
                    )}
                </div>

                {/* 2. SÉLECTEUR DE CAMPUS / ÉTABLISSEMENT */}
                {etablissements && etablissements.length > 0 && (
                    <div className="bg-card overflow-hidden rounded-2xl border-2 border-slate-300/90 shadow-sm transition-all duration-200 hover:border-slate-400 hover:shadow-md">
                        {/* En-tête contrasté et plus foncé */}
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-slate-300 bg-linear-to-r from-slate-200/95 via-emerald-100/60 to-slate-200/80 px-6 py-3.5">
                            <div className="flex items-center gap-2.5">
                                <div className="flex size-7 items-center justify-center rounded-lg bg-emerald-600 text-white shadow-xs">
                                    <Building2 className="size-4" />
                                </div>
                                <span className="text-xs font-bold tracking-wider text-slate-900 uppercase">
                                    Campus & Établissement
                                </span>
                            </div>
                            {etablissements.length > 1 && (
                                <span className="text-xs font-medium text-slate-600">
                                    Sélectionnez un campus pour configurer ses
                                    trimestres et verrouillages d'évaluation.
                                </span>
                            )}
                        </div>

                        {/* Corps du Campus */}
                        <div className="bg-card p-4 sm:p-5">
                            {etablissements.length > 1 ? (
                                <div className="flex max-w-full items-center gap-2 overflow-x-auto pb-1">
                                    {etablissements.map((etab) => {
                                        const isSelected =
                                            selectedEtablissement?.id ===
                                            etab.id;
                                        return (
                                            <button
                                                key={etab.id}
                                                type="button"
                                                onClick={() =>
                                                    handleSelectEtablissement(
                                                        etab.id,
                                                    )
                                                }
                                                className={`flex shrink-0 cursor-pointer items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold whitespace-nowrap transition-all ${
                                                    isSelected
                                                        ? 'border-emerald-600 bg-emerald-600 text-white shadow-xs'
                                                        : 'border-slate-300 bg-slate-100 text-slate-700 hover:bg-slate-200 hover:text-slate-900'
                                                }`}
                                            >
                                                <span className="font-mono text-[11px] opacity-85">
                                                    {etab.code}
                                                </span>
                                                <span>{etab.nom}</span>
                                                {isSelected && (
                                                    <Check className="ml-0.5 size-3 stroke-3" />
                                                )}
                                            </button>
                                        );
                                    })}
                                </div>
                            ) : (
                                <div className="text-muted-foreground flex items-center gap-2 text-xs">
                                    <Badge
                                        variant="secondary"
                                        className="border border-emerald-300 bg-emerald-100 font-mono font-bold text-emerald-800"
                                    >
                                        {selectedEtablissement?.code}
                                    </Badge>
                                    <span className="text-foreground text-sm font-semibold">
                                        {selectedEtablissement?.nom}
                                    </span>
                                    <span className="text-slate-500">
                                        (Votre campus assigné)
                                    </span>
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {/* 3. SÉLECTEUR ET STATUT DE L'ANNÉE SCOLAIRE */}
                <div className="bg-card overflow-hidden rounded-2xl border-2 border-slate-300/90 shadow-sm transition-all duration-200 hover:border-slate-400 hover:shadow-md">
                    {/* En-tête contrasté et foncé contenant la ligne des codes d'années et les actions */}
                    <div className="flex flex-wrap items-center justify-between gap-4 border-b-2 border-slate-300 bg-linear-to-r from-slate-200/95 via-sky-100/70 to-slate-200/80 px-6 py-4">
                        <div className="flex max-w-full min-w-0 items-center gap-3">
                            <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-linear-to-br from-sky-600 to-teal-600 font-bold text-white shadow-xs">
                                <Calendar className="size-4" />
                            </div>

                            <div className="flex max-w-full items-center gap-2 overflow-x-auto pb-0.5">
                                {annees.map((annee) => {
                                    const isSelected =
                                        selectedAnnee?.id === annee.id;
                                    return (
                                        <button
                                            key={annee.id}
                                            type="button"
                                            onClick={() =>
                                                handleSelectAnnee(annee.id)
                                            }
                                            className={`flex shrink-0 cursor-pointer items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold whitespace-nowrap transition-all ${
                                                isSelected
                                                    ? 'border-sky-700 bg-sky-600 text-white shadow-xs'
                                                    : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                                            }`}
                                        >
                                            <span>{annee.code}</span>
                                            {annee.is_current && (
                                                <span
                                                    className="relative flex size-2 shrink-0"
                                                    title="Année active par défaut"
                                                >
                                                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                                                    <span className="relative inline-flex size-2 rounded-full bg-emerald-400 ring-1 ring-white/70" />
                                                </span>
                                            )}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        {selectedAnnee && (
                            <div className="flex flex-wrap items-center gap-2">
                                {!selectedAnnee.is_current &&
                                    can.periodes_manage && (
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            onClick={() =>
                                                handleSetCurrentAnnee(
                                                    selectedAnnee,
                                                )
                                            }
                                            className="h-8 cursor-pointer gap-1.5 border-slate-300 bg-white text-xs font-semibold text-sky-700 shadow-xs hover:bg-sky-50"
                                        >
                                            <Check className="size-3.5" />
                                            <span>
                                                Définir comme année active
                                            </span>
                                        </Button>
                                    )}

                                {can.periodes_manage && (
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        onClick={() => {
                                            setEditingAnnee(selectedAnnee);
                                            anneeForm.setData({
                                                code: selectedAnnee.code,
                                                nom: selectedAnnee.nom,
                                                nom_en:
                                                    selectedAnnee.nom_en || '',
                                                date_debut: formatDateForInput(
                                                    selectedAnnee.date_debut,
                                                ),
                                                date_fin: formatDateForInput(
                                                    selectedAnnee.date_fin,
                                                ),
                                                statut: selectedAnnee.statut,
                                                mode_calcul_moyenne:
                                                    selectedAnnee.mode_calcul_moyenne,
                                                is_current:
                                                    selectedAnnee.is_current,
                                                auto_generate_structure: false,
                                            });
                                            setIsAnneeModalOpen(true);
                                        }}
                                        className="h-8 cursor-pointer gap-1.5 border-slate-300 bg-white text-xs font-semibold text-blue-700 shadow-xs hover:bg-blue-50"
                                    >
                                        <Edit2 className="size-3.5 text-blue-600" />
                                        <span>Modifier l'année</span>
                                    </Button>
                                )}
                            </div>
                        )}
                    </div>

                    {/* Corps de la carte Année */}
                    {selectedAnnee && (
                        <div className="bg-card flex flex-wrap items-center justify-between gap-4 p-5 text-xs">
                            <div className="text-muted-foreground flex flex-wrap items-center gap-3">
                                <span className="text-foreground text-sm font-bold">
                                    {selectedAnnee.nom}
                                </span>
                                <span>•</span>
                                <span className="flex items-center gap-1.5 font-medium">
                                    <Calendar className="size-3.5 text-sky-600" />
                                    Du {formatDate(selectedAnnee.date_debut)} au{' '}
                                    {formatDate(selectedAnnee.date_fin)}
                                </span>
                            </div>

                            <div className="flex items-center gap-2">
                                {selectedAnnee.is_current ? (
                                    <Badge className="gap-1.5 bg-emerald-600 px-3 py-1 text-xs font-semibold text-white shadow-xs ring-2 ring-emerald-500/20 hover:bg-emerald-600">
                                        <span className="relative flex size-2 shrink-0">
                                            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-200 opacity-80" />
                                            <span className="relative inline-flex size-2 rounded-full bg-white" />
                                        </span>
                                        <span>Année Active</span>
                                    </Badge>
                                ) : (
                                    <Badge
                                        variant="secondary"
                                        className="text-muted-foreground border border-slate-300 px-3 py-1 text-xs"
                                    >
                                        Année Non Active
                                    </Badge>
                                )}
                                <Badge
                                    variant="outline"
                                    className="border-slate-300 px-2.5 py-1 text-xs capitalize"
                                >
                                    {selectedAnnee.statut.replace('_', ' ')}
                                </Badge>
                            </div>
                        </div>
                    )}
                </div>

                {selectedAnnee && (
                    <>
                        {/* 4. DÉCOUPAGE PÉRIODIQUE (TRIMESTRES & ÉVALUATIONS DE L'ÉTABLISSEMENT) */}
                        <div className="space-y-6">
                            <div className="flex flex-wrap items-center justify-between gap-3">
                                <div>
                                    <h3 className="text-foreground flex items-center gap-2 text-lg font-bold">
                                        <Calendar className="size-5 text-sky-600" />
                                        Découpage des Trimestres & Évaluations
                                        {selectedEtablissement && (
                                            <Badge
                                                variant="outline"
                                                className="ml-1 border-emerald-300 bg-emerald-50/50 text-xs text-emerald-700"
                                            >
                                                {selectedEtablissement.nom}
                                            </Badge>
                                        )}
                                    </h3>
                                    <p className="text-muted-foreground text-xs">
                                        Structure chronologique des périodes
                                        d'examen et contrôle de la saisie des
                                        notes pour cet établissement.
                                    </p>
                                </div>

                                <div className="flex flex-wrap items-center gap-2.5">
                                    {periodes.length === 0 &&
                                        can.periodes_manage && (
                                            <Button
                                                type="button"
                                                variant="outline"
                                                size="sm"
                                                onClick={
                                                    handleGenerateStandardStructure
                                                }
                                                className="h-auto min-h-9 cursor-pointer gap-2 border-emerald-200 py-2 text-left text-xs whitespace-normal text-emerald-600 hover:bg-emerald-50"
                                            >
                                                <CalendarRange className="size-3.5 shrink-0" />
                                                <span>
                                                    Initialiser le standard
                                                    officiel (3 Trimestres / 6
                                                    Évaluations)
                                                </span>
                                            </Button>
                                        )}

                                    {can.periodes_manage && (
                                        <Button
                                            type="button"
                                            size="sm"
                                            onClick={() => {
                                                setEditingTrimestre(null);
                                                trimestreForm.reset();
                                                trimestreForm.setData({
                                                    etablissement_id:
                                                        selectedEtablissement?.id ||
                                                        0,
                                                    annee_scolaire_id:
                                                        selectedAnnee?.id || 0,
                                                    code: '',
                                                    nom: '',
                                                    nom_en: '',
                                                    ordre: periodes.length + 1,
                                                    date_debut: '',
                                                    date_fin: '',
                                                    statut: 'a_venir',
                                                });
                                                setIsTrimestreModalOpen(true);
                                            }}
                                            className="bg-primary text-primary-foreground hover:bg-primary/90 h-9 cursor-pointer gap-2 text-xs"
                                        >
                                            <Plus className="size-4" />
                                            <span>Ajouter un Trimestre</span>
                                        </Button>
                                    )}
                                </div>
                            </div>

                            {/* Liste des Trimestres */}
                            {periodes.length === 0 ? (
                                <div className="border-border bg-card/40 flex flex-col items-center justify-center rounded-2xl border border-dashed p-12 text-center">
                                    <CalendarRange className="text-muted-foreground/40 mb-3 size-12" />
                                    <h4 className="text-foreground text-base font-semibold">
                                        Aucun trimestre configuré
                                    </h4>
                                    <p className="text-muted-foreground mt-1 max-w-md text-xs">
                                        L'établissement{' '}
                                        <strong>
                                            {selectedEtablissement?.nom}
                                        </strong>{' '}
                                        ne comporte encore aucun découpage pour
                                        l'année scolaire{' '}
                                        <strong>{selectedAnnee.nom}</strong>.
                                    </p>
                                    {can.periodes_manage && (
                                        <Button
                                            type="button"
                                            onClick={
                                                handleGenerateStandardStructure
                                            }
                                            className="mt-4 h-auto cursor-pointer gap-2 bg-emerald-600 py-2 text-center text-xs whitespace-normal text-white hover:bg-emerald-700"
                                        >
                                            <CalendarRange className="size-3.5 shrink-0" />
                                            <span>
                                                Initialiser le standard officiel
                                                pour cet établissement
                                            </span>
                                        </Button>
                                    )}
                                </div>
                            ) : (
                                <div className="space-y-6">
                                    {periodes.map((periode, index) => {
                                        const totalPonderation =
                                            periode.evaluations.reduce(
                                                (acc, curr) =>
                                                    acc + curr.ponderation,
                                                0,
                                            );
                                        const is100Percent =
                                            Math.abs(totalPonderation - 100) <
                                            0.01;
                                        const evalColumns =
                                            makeEvaluationColumns(periode);

                                        return (
                                            <div
                                                key={periode.id}
                                                className="bg-card overflow-hidden rounded-2xl border-2 border-slate-300/90 shadow-sm transition-all duration-200 hover:border-slate-400 hover:shadow-md"
                                            >
                                                {/* =========================================================================
                                                 * EN-TÊTE DU TRIMESTRE (Bandeau contrasté, plus foncé et bien délimité)
                                                 * ========================================================================= */}
                                                <div className="flex flex-wrap items-center justify-between gap-4 border-b-2 border-slate-300 bg-linear-to-r from-slate-200/95 via-sky-100/70 to-slate-200/80 px-6 py-4.5">
                                                    <div className="flex items-center gap-3.5">
                                                        {/* Badge visuel T1, T2, T3 avec dégradé distinctif */}
                                                        <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-linear-to-br from-sky-600 to-indigo-600 text-sm font-bold tracking-tight text-white shadow-xs">
                                                            {`T${periode.ordre || index + 1}`}
                                                        </div>

                                                        <div className="space-y-1">
                                                            <div className="flex flex-wrap items-center gap-2">
                                                                <span className="rounded-md border border-slate-300 bg-white px-2.5 py-0.5 font-mono text-xs font-bold text-sky-800 shadow-xs">
                                                                    {
                                                                        periode.code
                                                                    }
                                                                </span>
                                                                <h4 className="text-base font-bold tracking-tight text-slate-900">
                                                                    {
                                                                        periode.nom
                                                                    }
                                                                </h4>
                                                            </div>

                                                            <div className="text-muted-foreground flex flex-wrap items-center gap-2.5 text-xs">
                                                                <span className="inline-flex items-center gap-1 font-medium">
                                                                    <Calendar className="size-3.5 text-sky-600" />
                                                                    {periode.date_debut &&
                                                                    periode.date_fin ? (
                                                                        <span>
                                                                            Du{' '}
                                                                            {formatDate(
                                                                                periode.date_debut,
                                                                            )}{' '}
                                                                            au{' '}
                                                                            {formatDate(
                                                                                periode.date_fin,
                                                                            )}
                                                                        </span>
                                                                    ) : (
                                                                        <span className="text-muted-foreground italic">
                                                                            Dates
                                                                            non
                                                                            renseignées
                                                                        </span>
                                                                    )}
                                                                </span>
                                                                <span>•</span>
                                                                {/* Badge de statut expressif */}
                                                                {periode.statut ===
                                                                'en_cours' ? (
                                                                    <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300/70 bg-emerald-100/90 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
                                                                        <span className="size-1.5 animate-pulse rounded-full bg-emerald-500" />
                                                                        En cours
                                                                    </span>
                                                                ) : periode.statut ===
                                                                  'cloturee' ? (
                                                                    <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 bg-slate-200/80 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                                                                        <Lock className="size-3 text-slate-500" />
                                                                        Clôturé
                                                                    </span>
                                                                ) : (
                                                                    <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-300/60 bg-sky-100/80 px-2.5 py-0.5 text-xs font-medium text-sky-800">
                                                                        <Clock className="size-3 text-sky-600" />
                                                                        À venir
                                                                    </span>
                                                                )}
                                                            </div>
                                                        </div>
                                                    </div>

                                                    {/* Indicateur de poids et actions du trimestre */}
                                                    <div className="flex flex-wrap items-center gap-2.5">
                                                        {selectedAnnee.mode_calcul_moyenne ===
                                                            'ponderee_pourcentage' && (
                                                            <div className="flex items-center gap-1.5">
                                                                <span className="text-muted-foreground hidden text-xs font-medium sm:inline">
                                                                    Poids total
                                                                    :
                                                                </span>
                                                                <span
                                                                    className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-bold shadow-2xs ${
                                                                        is100Percent
                                                                            ? 'border-emerald-300/80 bg-emerald-50 text-emerald-700'
                                                                            : 'border-amber-300/80 bg-amber-50 text-amber-700'
                                                                    }`}
                                                                >
                                                                    {is100Percent ? (
                                                                        <CheckCircle2 className="size-3.5 text-emerald-600" />
                                                                    ) : (
                                                                        <AlertCircle className="size-3.5 text-amber-600" />
                                                                    )}
                                                                    <span>
                                                                        {
                                                                            totalPonderation
                                                                        }
                                                                        %{' '}
                                                                        {is100Percent
                                                                            ? '✓'
                                                                            : '(Incomplet)'}
                                                                    </span>
                                                                </span>
                                                            </div>
                                                        )}

                                                        {can.periodes_manage && (
                                                            <div className="flex flex-wrap items-center gap-1.5">
                                                                <Button
                                                                    type="button"
                                                                    size="sm"
                                                                    onClick={() => {
                                                                        setTargetPeriodeId(
                                                                            periode.id,
                                                                        );
                                                                        setEditingEvaluation(
                                                                            null,
                                                                        );
                                                                        evaluationForm.reset();
                                                                        evaluationForm.setData(
                                                                            {
                                                                                periode_id:
                                                                                    periode.id,
                                                                                code: '',
                                                                                nom: '',
                                                                                nom_en: '',
                                                                                ordre:
                                                                                    periode
                                                                                        .evaluations
                                                                                        .length +
                                                                                    1,
                                                                                ponderation: 50,
                                                                                date_debut:
                                                                                    '',
                                                                                date_fin:
                                                                                    '',
                                                                                date_limite_saisie:
                                                                                    '',
                                                                                statut: 'a_venir',
                                                                            },
                                                                        );
                                                                        setIsEvaluationModalOpen(
                                                                            true,
                                                                        );
                                                                    }}
                                                                    className="h-8 cursor-pointer gap-1.5 bg-sky-600 text-xs font-semibold text-white shadow-xs hover:bg-sky-700"
                                                                >
                                                                    <Plus className="size-3.5" />
                                                                    <span>
                                                                        Ajouter
                                                                        une
                                                                        Évaluation
                                                                    </span>
                                                                </Button>

                                                                <Button
                                                                    type="button"
                                                                    variant="ghost"
                                                                    size="icon"
                                                                    title="Modifier le trimestre"
                                                                    onClick={() => {
                                                                        setEditingTrimestre(
                                                                            periode,
                                                                        );
                                                                        trimestreForm.setData(
                                                                            {
                                                                                annee_scolaire_id:
                                                                                    periode.annee_scolaire_id,
                                                                                code: periode.code,
                                                                                nom: periode.nom,
                                                                                nom_en:
                                                                                    periode.nom_en ||
                                                                                    '',
                                                                                ordre: periode.ordre,
                                                                                date_debut:
                                                                                    formatDateForInput(
                                                                                        periode.date_debut,
                                                                                    ),
                                                                                date_fin:
                                                                                    formatDateForInput(
                                                                                        periode.date_fin,
                                                                                    ),
                                                                                statut: periode.statut,
                                                                            },
                                                                        );
                                                                        setIsTrimestreModalOpen(
                                                                            true,
                                                                        );
                                                                    }}
                                                                    className="size-8 cursor-pointer rounded-lg border border-slate-300 bg-white text-blue-600 shadow-xs hover:bg-slate-50 hover:text-blue-700"
                                                                >
                                                                    <Edit2 className="size-3.5" />
                                                                </Button>

                                                                <Button
                                                                    type="button"
                                                                    variant="ghost"
                                                                    size="icon"
                                                                    title="Supprimer le trimestre"
                                                                    onClick={() => {
                                                                        confirmDelete(
                                                                            {
                                                                                title: 'Supprimer le trimestre',
                                                                                itemType:
                                                                                    'le trimestre',
                                                                                itemName:
                                                                                    periode.nom,
                                                                                description:
                                                                                    'Toutes les séquences et les évaluations associées à ce trimestre seront également supprimées.',
                                                                                onConfirm:
                                                                                    () => {
                                                                                        router.delete(
                                                                                            `/administration/periodes/trimestres/${periode.id}`,
                                                                                        );
                                                                                    },
                                                                            },
                                                                        );
                                                                    }}
                                                                    className="size-8 cursor-pointer rounded-lg border border-slate-300 bg-white text-rose-600 shadow-xs hover:bg-slate-50 hover:text-rose-700"
                                                                >
                                                                    <Trash2 className="size-3.5" />
                                                                </Button>
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>

                                                {/* =========================================================================
                                                 * CORPS DU TRIMESTRE (Tableau des Évaluations & Séquences)
                                                 * ========================================================================= */}
                                                <div className="bg-card space-y-3 p-4 sm:p-5">
                                                    <div className="text-muted-foreground flex flex-wrap items-center justify-between gap-2 px-1 text-xs">
                                                        <span className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
                                                            <Calendar className="size-3.5 text-sky-600" />
                                                            Évaluations du{' '}
                                                            {periode.nom}
                                                        </span>
                                                        <span className="font-medium">
                                                            {
                                                                periode
                                                                    .evaluations
                                                                    .length
                                                            }{' '}
                                                            évaluation
                                                            {periode.evaluations
                                                                .length > 1
                                                                ? 's'
                                                                : ''}{' '}
                                                            configurée
                                                            {periode.evaluations
                                                                .length > 1
                                                                ? 's'
                                                                : ''}
                                                        </span>
                                                    </div>

                                                    <DataTable
                                                        columns={evalColumns}
                                                        data={
                                                            periode.evaluations
                                                        }
                                                        containerClassName="border-2 border-slate-300/85 shadow-xs"
                                                        headerClassName="bg-linear-to-r from-slate-200/90 via-slate-100/95 to-slate-200/85 border-b-2 border-slate-300"
                                                    />
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    </>
                )}
            </div>

            {/* =========================================================================
             * MODALES CRUD
             * ========================================================================= */}

            {/* Modale Année Scolaire */}
            <Dialog
                open={isAnneeModalOpen}
                onOpenChange={(open) => {
                    setIsAnneeModalOpen(open);
                    if (!open) {
                        setEditingAnnee(null);
                        anneeForm.reset();
                        anneeForm.setData({
                            code: '',
                            nom: '',
                            nom_en: '',
                            date_debut: '',
                            date_fin: '',
                            statut: 'en_preparation',
                            mode_calcul_moyenne: 'arithmetique_simple',
                            is_current: false,
                            auto_generate_structure: true,
                        });
                    }
                }}
            >
                <DialogContent className="max-h-[90vh] max-w-xl overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>
                            {editingAnnee
                                ? "Modifier l'Année Scolaire"
                                : 'Nouvelle Année Scolaire'}
                        </DialogTitle>
                        <DialogDescription>
                            Définit le cadre temporel officiel des activités
                            scolaires et administratives.
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={submitAnnee} className="space-y-4 pt-2">
                        {/* Première ligne en 2 colonnes : Code de l'année & Statut */}
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <div className="space-y-1">
                                <Label className="text-xs font-semibold">
                                    Code de l'année scolaire *
                                </Label>
                                <Input
                                    value={anneeForm.data.code}
                                    onChange={(e) =>
                                        anneeForm.setData(
                                            'code',
                                            e.target.value,
                                        )
                                    }
                                    placeholder="ex: 2028/2029"
                                    required
                                />
                            </div>
                            <div className="space-y-1">
                                <Label className="text-xs font-semibold">
                                    Statut de l'année scolaire *
                                </Label>
                                <Select
                                    value={anneeForm.data.statut}
                                    onValueChange={(val) =>
                                        anneeForm.setData('statut', val)
                                    }
                                >
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="en_preparation">
                                            En préparation
                                        </SelectItem>
                                        <SelectItem value="en_cours">
                                            En cours
                                        </SelectItem>
                                        <SelectItem value="cloturee">
                                            Clôturée
                                        </SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>

                        {/* Deuxième ligne en 2 colonnes : Dates d'ouverture et de fermeture */}
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <div className="space-y-1">
                                <Label className="text-xs font-semibold">
                                    Date d'ouverture (Début) *
                                </Label>
                                <Input
                                    type="date"
                                    value={anneeForm.data.date_debut}
                                    onChange={(e) =>
                                        anneeForm.setData(
                                            'date_debut',
                                            e.target.value,
                                        )
                                    }
                                    required
                                />
                            </div>
                            <div className="space-y-1">
                                <Label className="text-xs font-semibold">
                                    Date de fermeture (Fin) *
                                </Label>
                                <Input
                                    type="date"
                                    value={anneeForm.data.date_fin}
                                    onChange={(e) =>
                                        anneeForm.setData(
                                            'date_fin',
                                            e.target.value,
                                        )
                                    }
                                    required
                                />
                            </div>
                        </div>

                        {!editingAnnee && (
                            <div className="space-y-1.5 rounded-xl border border-emerald-200/70 bg-emerald-50/70 p-3.5">
                                <label className="flex cursor-pointer items-center gap-2">
                                    <input
                                        type="checkbox"
                                        checked={
                                            anneeForm.data
                                                .auto_generate_structure
                                        }
                                        onChange={(e) =>
                                            anneeForm.setData(
                                                'auto_generate_structure',
                                                e.target.checked,
                                            )
                                        }
                                        className="cursor-pointer rounded text-emerald-600 focus:ring-emerald-500"
                                    />
                                    <span className="text-xs font-bold text-emerald-900">
                                        Initialiser automatiquement le découpage
                                        standard pour{' '}
                                        {selectedEtablissement?.nom ||
                                            "l'établissement"}
                                    </span>
                                </label>
                                <p className="pl-5 text-[11px] text-emerald-700">
                                    Pré-remplit les 3 trimestres officiels et
                                    leurs 6 évaluations (EVA-1 à EVA-6) avec
                                    pondérations équitables (50% / 50%).
                                </p>
                            </div>
                        )}

                        <DialogFooter>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setIsAnneeModalOpen(false)}
                            >
                                Annuler
                            </Button>
                            <Button
                                type="submit"
                                disabled={anneeForm.processing}
                            >
                                {editingAnnee
                                    ? 'Mettre à jour'
                                    : "Créer l'année"}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Modale Trimestre */}
            <Dialog
                open={isTrimestreModalOpen}
                onOpenChange={(open) => {
                    setIsTrimestreModalOpen(open);
                    if (!open) {
                        setEditingTrimestre(null);
                        trimestreForm.reset();
                        trimestreForm.setData({
                            etablissement_id: selectedEtablissement?.id || 0,
                            annee_scolaire_id: selectedAnnee?.id || 0,
                            code: '',
                            nom: '',
                            nom_en: '',
                            ordre: periodes.length + 1,
                            date_debut: '',
                            date_fin: '',
                            statut: 'a_venir',
                        });
                    }
                }}
            >
                <DialogContent className="max-w-lg">
                    <DialogHeader>
                        <DialogTitle>
                            {editingTrimestre
                                ? 'Modifier le Trimestre'
                                : 'Nouveau Trimestre'}
                        </DialogTitle>
                    </DialogHeader>

                    <form onSubmit={submitTrimestre} className="space-y-4 pt-2">
                        {selectedEtablissement && (
                            <div className="flex items-center gap-2 rounded-lg border border-emerald-200/60 bg-emerald-50/60 p-2.5 text-xs text-emerald-800">
                                <Building2 className="size-3.5 shrink-0" />
                                <span>
                                    Établissement cible :{' '}
                                    <strong>{selectedEtablissement.nom}</strong>{' '}
                                    ({selectedEtablissement.code})
                                </span>
                            </div>
                        )}
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                            <div className="space-y-1">
                                <Label className="text-xs font-semibold">
                                    Code *
                                </Label>
                                <Input
                                    value={trimestreForm.data.code}
                                    onChange={(e) =>
                                        trimestreForm.setData(
                                            'code',
                                            e.target.value,
                                        )
                                    }
                                    placeholder="TRIM-1"
                                    required
                                />
                            </div>
                            <div className="space-y-1 sm:col-span-2">
                                <Label className="text-xs font-semibold">
                                    Libellé du trimestre *
                                </Label>
                                <Input
                                    value={trimestreForm.data.nom}
                                    onChange={(e) =>
                                        trimestreForm.setData(
                                            'nom',
                                            e.target.value,
                                        )
                                    }
                                    placeholder="ex: 1er Trimestre"
                                    required
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                            <div className="space-y-1">
                                <Label className="text-xs font-semibold">
                                    Ordre
                                </Label>
                                <Input
                                    type="number"
                                    min="1"
                                    value={trimestreForm.data.ordre}
                                    onChange={(e) =>
                                        trimestreForm.setData(
                                            'ordre',
                                            parseInt(e.target.value) || 1,
                                        )
                                    }
                                    required
                                />
                            </div>
                            <div className="space-y-1">
                                <Label className="text-xs font-semibold">
                                    Date Début
                                </Label>
                                <Input
                                    type="date"
                                    value={trimestreForm.data.date_debut}
                                    onChange={(e) =>
                                        trimestreForm.setData(
                                            'date_debut',
                                            e.target.value,
                                        )
                                    }
                                />
                            </div>
                            <div className="space-y-1">
                                <Label className="text-xs font-semibold">
                                    Date Fin
                                </Label>
                                <Input
                                    type="date"
                                    value={trimestreForm.data.date_fin}
                                    onChange={(e) =>
                                        trimestreForm.setData(
                                            'date_fin',
                                            e.target.value,
                                        )
                                    }
                                />
                            </div>
                        </div>

                        <div className="space-y-1">
                            <Label className="text-xs font-semibold">
                                Statut
                            </Label>
                            <Select
                                value={trimestreForm.data.statut}
                                onValueChange={(val) =>
                                    trimestreForm.setData('statut', val)
                                }
                            >
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="a_venir">
                                        À venir
                                    </SelectItem>
                                    <SelectItem value="en_cours">
                                        En cours
                                    </SelectItem>
                                    <SelectItem value="cloturee">
                                        Clôturée
                                    </SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        <DialogFooter>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setIsTrimestreModalOpen(false)}
                            >
                                Annuler
                            </Button>
                            <Button
                                type="submit"
                                disabled={trimestreForm.processing}
                            >
                                {editingTrimestre
                                    ? 'Mettre à jour'
                                    : 'Ajouter le trimestre'}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Modale Séquence / Évaluation */}
            <Dialog
                open={isEvaluationModalOpen}
                onOpenChange={(open) => {
                    setIsEvaluationModalOpen(open);
                    if (!open) {
                        setEditingEvaluation(null);
                        evaluationForm.reset();
                        evaluationForm.setData({
                            periode_id: targetPeriodeId || 0,
                            code: '',
                            nom: '',
                            nom_en: '',
                            ordre: 1,
                            ponderation: 50,
                            date_debut: '',
                            date_fin: '',
                            date_limite_saisie: '',
                            statut: 'a_venir',
                        });
                    }
                }}
            >
                <DialogContent className="max-w-lg">
                    <DialogHeader>
                        <DialogTitle>
                            {editingEvaluation
                                ? "Modifier l'Évaluation"
                                : 'Nouvelle Évaluation'}
                        </DialogTitle>
                        <DialogDescription>
                            Composante du trimestre pour la collecte des notes
                            et le calcul des moyennes.
                        </DialogDescription>
                    </DialogHeader>

                    <form
                        onSubmit={submitEvaluation}
                        className="space-y-4 pt-2"
                    >
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                            <div className="space-y-1">
                                <Label className="text-xs font-semibold">
                                    Code *
                                </Label>
                                <Input
                                    value={evaluationForm.data.code}
                                    onChange={(e) =>
                                        evaluationForm.setData(
                                            'code',
                                            e.target.value,
                                        )
                                    }
                                    placeholder="EVA-1"
                                    required
                                />
                            </div>
                            <div className="space-y-1 sm:col-span-2">
                                <Label className="text-xs font-semibold">
                                    Libellé de l'évaluation *
                                </Label>
                                <Input
                                    value={evaluationForm.data.nom}
                                    onChange={(e) =>
                                        evaluationForm.setData(
                                            'nom',
                                            e.target.value,
                                        )
                                    }
                                    placeholder="ex: Évaluation 1"
                                    required
                                />
                            </div>
                        </div>

                        {selectedAnnee?.mode_calcul_moyenne ===
                            'ponderee_pourcentage' && (
                            <div className="space-y-1">
                                <Label className="text-xs font-semibold">
                                    Poids / Pondération (%) *
                                </Label>
                                <Input
                                    type="number"
                                    min="0"
                                    max="100"
                                    step="0.5"
                                    value={evaluationForm.data.ponderation}
                                    onChange={(e) =>
                                        evaluationForm.setData(
                                            'ponderation',
                                            parseFloat(e.target.value) || 0,
                                        )
                                    }
                                    required
                                />
                            </div>
                        )}

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <div className="space-y-1">
                                <Label className="text-xs font-semibold">
                                    Date Début
                                </Label>
                                <Input
                                    type="date"
                                    value={evaluationForm.data.date_debut}
                                    onChange={(e) =>
                                        evaluationForm.setData(
                                            'date_debut',
                                            e.target.value,
                                        )
                                    }
                                />
                            </div>
                            <div className="space-y-1">
                                <Label className="text-xs font-semibold">
                                    Date Fin
                                </Label>
                                <Input
                                    type="date"
                                    value={evaluationForm.data.date_fin}
                                    onChange={(e) =>
                                        evaluationForm.setData(
                                            'date_fin',
                                            e.target.value,
                                        )
                                    }
                                />
                            </div>
                        </div>

                        {/* Dernière ligne en 2 colonnes : Ordre chronologique & Date butoir */}
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <div className="space-y-1">
                                <Label className="text-xs font-semibold">
                                    Ordre chronologique *
                                </Label>
                                <Input
                                    type="number"
                                    min="1"
                                    value={evaluationForm.data.ordre}
                                    onChange={(e) =>
                                        evaluationForm.setData(
                                            'ordre',
                                            parseInt(e.target.value) || 1,
                                        )
                                    }
                                    required
                                />
                            </div>
                            <div className="space-y-1">
                                <Label className="flex items-center gap-1.5 text-xs font-semibold">
                                    <Clock className="size-3 text-sky-600" />
                                    Date Butoir Saisie (Optionnelle)
                                </Label>
                                <Input
                                    type="date"
                                    value={
                                        evaluationForm.data.date_limite_saisie
                                    }
                                    onChange={(e) =>
                                        evaluationForm.setData(
                                            'date_limite_saisie',
                                            e.target.value,
                                        )
                                    }
                                />
                            </div>
                        </div>

                        <DialogFooter>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setIsEvaluationModalOpen(false)}
                            >
                                Annuler
                            </Button>
                            <Button
                                type="submit"
                                disabled={evaluationForm.processing}
                            >
                                {editingEvaluation
                                    ? 'Mettre à jour'
                                    : "Ajouter l'évaluation"}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Dialogue de confirmation de suppression globale */}
            <ConfirmDialog />
        </>
    );
}

/**
 * Layout racine et breadcrumb.
 */
PeriodesIndex.layout = {
    breadcrumbs: [
        {
            title: 'Administration',
            href: '/administration',
        },
        {
            title: 'Périodes & Évaluation',
            href: '/administration/periodes',
        },
    ],
};
