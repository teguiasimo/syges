import { Head, router, usePage } from '@inertiajs/react';
import { type ColumnDef } from '@tanstack/react-table';
import {
    Award,
    BookOpen,
    Calculator,
    CheckCircle2,
    Edit3,
    FileSpreadsheet,
    Lock,
    Save,
    Unlock,
    Users,
} from 'lucide-react';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { EleveAvatar } from '@/components/eleves/eleve-avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { DataTable } from '@/components/ui/data-table';
import { Input } from '@/components/ui/input';
import {
    SearchableSelect,
    type SearchableOption,
} from '@/components/ui/searchable-select';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { useTranslation } from '@/contexts/language-context';
import { formatAnneeLabel } from '@/lib/utils';
import type {
    AttributionNote,
    CoteAPC,
    EvaluationNote,
    NoteLigneGrille,
    StatutPresence,
} from '@/types/note';

/**
 * Propriétés transmises par Inertia à la page de saisie des notes.
 */
interface NotesPageProps {
    annees: Array<{
        id: number;
        nom: string;
        code?: string;
        session?: string;
        is_active?: boolean;
        is_current?: boolean;
    }>;
    anneeActiveId: number;
    periodes: Array<{
        id: number;
        nom: string;
        evaluations: EvaluationNote[];
    }>;
    classes: Array<{ id: number; nom: string; code: string }>;
    attributions: AttributionNote[];
    isGestionnaire: boolean;
    filters: {
        annee_id?: number | string;
        classe_id?: number | string;
        attribution_id?: number | string;
        evaluation_id?: number | string;
    };
}

/**
 * Page principale du Module 10 : Saisie des Notes & Évaluations.
 *
 * Implémente :
 * - Le contrôle d'accès strict (attributions enseignant vs gestionnaire).
 * - La grille tabulaire TanStack Table avec navigation au clavier.
 * - La gestion des présences et appréciations.
 * - Le calcul automatique de la cote APC (CTBA, CBA, CMA, CNA).
 * - Le verrouillage et déverrouillage sécurisé.
 *
 * @param {NotesPageProps} props Propriétés du composant.
 * @returns {JSX.Element}
 */
export default function NotesIndex({
    annees,
    anneeActiveId,
    periodes,
    classes,
    attributions,
    isGestionnaire,
    filters,
}: NotesPageProps) {
    const { t } = useTranslation();
    const { flash } = usePage<{
        flash?: { success?: string; error?: string };
    }>().props;

    // États des filtres de sélection
    const [selectedAnnee, setSelectedAnnee] = useState<string>(
        String(filters.annee_id || anneeActiveId || (annees[0]?.id ?? '')),
    );

    // Année scolaire activement sélectionnée (pour affichage concis dans le déclencheur Select)
    const selectedAnneeObj = useMemo(() => {
        return annees.find((a) => String(a.id) === selectedAnnee);
    }, [annees, selectedAnnee]);

    const [selectedClasse, setSelectedClasse] = useState<string>(
        String(filters.classe_id || ''),
    );
    const [selectedAttribution, setSelectedAttribution] = useState<string>(
        String(filters.attribution_id || ''),
    );
    const [selectedEvaluation, setSelectedEvaluation] = useState<string>(
        String(filters.evaluation_id || ''),
    );

    // Données de la grille de notes
    const [grille, setGrille] = useState<NoteLigneGrille[]>([]);
    const [competenceSession, setCompetenceSession] = useState<string>('');
    const [isLocked, setIsLocked] = useState<boolean>(false);
    const [absenceNonJustifieeZero, setAbsenceNonJustifieeZero] =
        useState<boolean>(false);
    const [isLoadingGrille, setIsLoadingGrille] = useState<boolean>(false);
    const [isSaving, setIsSaving] = useState<boolean>(false);
    const [showApcSessionBar, setShowApcSessionBar] = useState<boolean>(false);

    // Références pour la navigation au clavier (haut / bas / entrée)
    const inputsRef = useRef<Record<number, HTMLInputElement | null>>({});

    // Notifications Flash (déduplication stricte pour éviter tout toast superposé)
    useEffect(() => {
        if (flash?.success) {
            toast.dismiss('notes-action-toast');
            toast.success(flash.success, {
                id: 'notes-action-toast',
                position: 'top-right',
                className: 'bg-emerald-600 text-white border-emerald-700',
            });
        }
        if (flash?.error) {
            toast.dismiss('notes-action-toast');
            toast.error(flash.error, {
                id: 'notes-action-toast',
                position: 'top-right',
            });
        }
    }, [flash]);

    // Filtrer les attributions selon la classe sélectionnée
    const attributionsDeLaClasse = useMemo(() => {
        if (!selectedClasse) return [];
        return attributions.filter(
            (a) => String(a.classe_id) === selectedClasse,
        );
    }, [attributions, selectedClasse]);

    // Options de cours et matières formatées pour le composant SearchableSelect avec recherche
    const matiereOptions = useMemo<SearchableOption[]>(() => {
        return attributionsDeLaClasse.map((attr) => {
            const nomMatiere = attr.matiere?.nom ?? '-';
            const codeMatiere = attr.matiere?.code
                ? `[${attr.matiere.code}] `
                : '';
            const enseignant = attr.personnel?.nom_complet;
            const displayText =
                isGestionnaire && enseignant
                    ? `${nomMatiere} (${enseignant})`
                    : nomMatiere;

            return {
                value: String(attr.id),
                label: displayText,
                description: [
                    codeMatiere ? `Code : ${attr.matiere?.code}` : null,
                    enseignant ? `Prof : ${enseignant}` : null,
                ]
                    .filter(Boolean)
                    .join(' • '),
            };
        });
    }, [attributionsDeLaClasse, isGestionnaire]);

    // Charger la grille lorsque le triplet Attribution + Évaluation est sélectionné
    useEffect(() => {
        if (selectedAttribution && selectedEvaluation) {
            setIsLoadingGrille(true);
            fetch(
                `/administration/notes/grille?attribution_id=${selectedAttribution}&evaluation_id=${selectedEvaluation}`,
                {
                    headers: {
                        Accept: 'application/json',
                    },
                },
            )
                .then((res) => {
                    if (!res.ok) throw new Error('Erreur de chargement');
                    return res.json();
                })
                .then((data) => {
                    const loadedGrille = data.grille || [];
                    setGrille(loadedGrille);
                    setIsLocked(Boolean(data.is_locked));
                    setAbsenceNonJustifieeZero(
                        Boolean(data.absence_non_justifiee_zero),
                    );
                    // Pré-remplir la compétence générale de session si déjà saisie
                    const firstComp =
                        loadedGrille.find((g: any) => g.competence_evaluee)
                            ?.competence_evaluee || '';
                    setCompetenceSession(firstComp);
                })
                .catch((err) => {
                    console.error(err);
                    toast.error('Impossible de charger la grille de notes.', {
                        position: 'top-right',
                    });
                })
                .finally(() => {
                    setIsLoadingGrille(false);
                });
        } else {
            setGrille([]);
            setIsLocked(false);
            setAbsenceNonJustifieeZero(false);
            setCompetenceSession('');
        }
    }, [selectedAttribution, selectedEvaluation]);

    /**
     * Met à jour un champ spécifique pour un élève dans l'état local de la grille.
     */
    const updateLigne = (
        inscriptionId: number,
        field: keyof NoteLigneGrille,
        value: any,
    ) => {
        setGrille((prev) =>
            prev.map((row) => {
                if (row.inscription_id !== inscriptionId) return row;

                const updated = { ...row, [field]: value };

                // Recalcul immédiat de la cote APC si la note change
                if (field === 'valeur_note') {
                    const num = Number(value);
                    if (value !== '' && !isNaN(num)) {
                        if (num >= 16.0) updated.cote = 'CTBA';
                        else if (num >= 14.0) updated.cote = 'CBA';
                        else if (num >= 10.0) updated.cote = 'CMA';
                        else updated.cote = 'CNA';
                    } else {
                        updated.cote = null;
                    }
                }

                // Réinitialiser la note si le statut de présence n'est pas "présent"
                if (field === 'statut_presence' && value !== 'present') {
                    updated.valeur_note = null;
                    updated.cote = null;
                }

                return updated;
            }),
        );
    };

    /**
     * Enregistre l'ensemble des notes saisies en base de données.
     */
    const handleSaveGrille = () => {
        if (!selectedAttribution || !selectedEvaluation) return;

        setIsSaving(true);
        router.post(
            '/administration/notes/sauvegarder',
            {
                attribution_id: Number(selectedAttribution),
                evaluation_id: Number(selectedEvaluation),
                notes: grille.map((g) => ({
                    inscription_id: g.inscription_id,
                    valeur_note: g.valeur_note,
                    statut_presence: g.statut_presence,
                    appreciation: g.appreciation,
                    competence_evaluee: g.competence_evaluee,
                    cote: g.cote,
                })),
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setIsSaving(false);
                },
                onError: () => {
                    setIsSaving(false);
                    toast.error("Erreur lors de l'enregistrement des notes.", {
                        id: 'notes-action-toast',
                        position: 'top-right',
                    });
                },
            },
        );
    };

    /**
     * Verrouille la grille de notes pour empêcher les modifications.
     */
    const handleLockGrille = () => {
        if (!selectedAttribution || !selectedEvaluation) return;

        router.post(
            '/administration/notes/verrouiller',
            {
                attribution_id: Number(selectedAttribution),
                evaluation_id: Number(selectedEvaluation),
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setIsLocked(true);
                },
                onError: () => {
                    toast.error('Erreur lors du verrouillage de la session.', {
                        id: 'notes-action-toast',
                        position: 'top-right',
                    });
                },
            },
        );
    };

    /**
     * Déverrouille la grille de notes (Censeur / Super-Admin).
     */
    const handleUnlockGrille = () => {
        if (!selectedAttribution || !selectedEvaluation) return;

        router.post(
            '/administration/notes/deverrouiller',
            {
                attribution_id: Number(selectedAttribution),
                evaluation_id: Number(selectedEvaluation),
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setIsLocked(false);
                },
                onError: () => {
                    toast.error(
                        'Erreur lors du déverrouillage de la session.',
                        {
                            id: 'notes-action-toast',
                            position: 'top-right',
                        },
                    );
                },
            },
        );
    };

    // Statistiques rapides de la saisie (inclut 0/20 pour les ANJ si l'option établissement est active)
    const totalEleves = grille.length;
    const notesValides = grille
        .filter(
            (g) =>
                (g.statut_presence === 'present' && g.valeur_note !== null) ||
                (absenceNonJustifieeZero &&
                    g.statut_presence === 'absent_non_justifie'),
        )
        .map((g) =>
            g.statut_presence === 'present' && g.valeur_note !== null
                ? Number(g.valeur_note)
                : 0,
        );
    const moyenneProvisoire =
        notesValides.length > 0
            ? (
                  notesValides.reduce((a, b) => a + b, 0) / notesValides.length
              ).toFixed(2)
            : '-';

    /**
     * Définition des colonnes de la table TanStack Table (@tanstack/react-table).
     */
    const columns = useMemo<ColumnDef<NoteLigneGrille>[]>(() => {
        return [
            {
                accessorKey: 'matricule',
                header: t('notes.col_matricule'),
                cell: ({ row }) => (
                    <span className="text-muted-foreground font-mono text-xs font-semibold">
                        {row.original.matricule}
                    </span>
                ),
            },
            {
                accessorKey: 'nom_complet',
                header: t('notes.col_eleve'),
                cell: ({ row }) => (
                    <div className="flex items-center gap-2.5">
                        {/* Photo d'identité de l'élève dans la grille de saisie avec repli sur initiale */}
                        <div className="bg-primary/10 border-primary/20 text-primary flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full border text-xs font-bold">
                            <EleveAvatar
                                photoUrl={row.original.photo_url}
                                alt={row.original.nom_complet}
                                fallback={
                                    <span>
                                        {row.original.nom_complet
                                            .charAt(0)
                                            .toUpperCase()}
                                    </span>
                                }
                            />
                        </div>
                        <span className="text-foreground font-medium">
                            {row.original.nom_complet}
                        </span>
                    </div>
                ),
            },
            {
                accessorKey: 'statut_presence',
                header: t('notes.col_statut'),
                cell: ({ row }) => {
                    const item = row.original;
                    return (
                        <Select
                            disabled={isLocked}
                            value={item.statut_presence}
                            onValueChange={(val: StatutPresence) =>
                                updateLigne(
                                    item.inscription_id,
                                    'statut_presence',
                                    val,
                                )
                            }
                        >
                            <SelectTrigger className="h-8 w-32 text-xs">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="present">
                                    <span className="font-medium text-emerald-600">
                                        Présent
                                    </span>
                                </SelectItem>
                                <SelectItem value="absent_justifie">
                                    <span className="font-medium text-amber-600">
                                        Abs. Justifié
                                    </span>
                                </SelectItem>
                                <SelectItem value="absent_non_justifie">
                                    <span className="font-medium text-rose-600">
                                        {absenceNonJustifieeZero
                                            ? 'Abs. Non Just. (0)'
                                            : 'Abs. Non Just.'}
                                    </span>
                                </SelectItem>
                                <SelectItem value="non_evalue">
                                    <span className="text-muted-foreground">
                                        Non Évalué
                                    </span>
                                </SelectItem>
                            </SelectContent>
                        </Select>
                    );
                },
            },
            {
                accessorKey: 'valeur_note',
                header: t('notes.col_note'),
                cell: ({ row, table }) => {
                    const item = row.original;
                    const rowIndex = row.index;
                    const rows = table.getRowModel().rows;

                    return (
                        <div className="flex items-center gap-1.5">
                            <Input
                                ref={(el) => {
                                    inputsRef.current[item.inscription_id] = el;
                                }}
                                disabled={
                                    isLocked ||
                                    item.statut_presence !== 'present'
                                }
                                type="number"
                                min="0"
                                max="20"
                                step="0.25"
                                placeholder={
                                    absenceNonJustifieeZero &&
                                    item.statut_presence ===
                                        'absent_non_justifie'
                                        ? '0,00 (ANJ)'
                                        : '-- / 20'
                                }
                                className="h-8 w-24 text-center text-sm font-bold"
                                value={item.valeur_note ?? ''}
                                onChange={(e) => {
                                    const val =
                                        e.target.value === ''
                                            ? null
                                            : parseFloat(e.target.value);
                                    updateLigne(
                                        item.inscription_id,
                                        'valeur_note',
                                        val,
                                    );
                                }}
                                onKeyDown={(e) => {
                                    if (
                                        e.key === 'Enter' ||
                                        e.key === 'ArrowDown'
                                    ) {
                                        e.preventDefault();
                                        const nextRow = rows[rowIndex + 1];
                                        if (nextRow) {
                                            inputsRef.current[
                                                nextRow.original.inscription_id
                                            ]?.focus();
                                        }
                                    } else if (e.key === 'ArrowUp') {
                                        e.preventDefault();
                                        const prevRow = rows[rowIndex - 1];
                                        if (prevRow) {
                                            inputsRef.current[
                                                prevRow.original.inscription_id
                                            ]?.focus();
                                        }
                                    }
                                }}
                            />
                        </div>
                    );
                },
            },
            {
                accessorKey: 'cote',
                header: t('notes.col_cote'),
                cell: ({ row }) => {
                    const cote = row.original.cote;
                    if (!cote)
                        return (
                            <span className="text-muted-foreground text-xs">
                                -
                            </span>
                        );

                    const styles: Record<CoteAPC, string> = {
                        CTBA: 'bg-emerald-100 text-emerald-800 border-emerald-300',
                        CBA: 'bg-blue-100 text-blue-800 border-blue-300',
                        CMA: 'bg-amber-100 text-amber-800 border-amber-300',
                        CNA: 'bg-rose-100 text-rose-800 border-rose-300',
                    };

                    return (
                        <Badge
                            variant="outline"
                            className={`text-xs font-bold ${styles[cote]}`}
                        >
                            {cote}
                        </Badge>
                    );
                },
            },
            {
                accessorKey: 'appreciation',
                header: t('notes.col_appreciation'),
                cell: ({ row }) => {
                    const item = row.original;
                    return (
                        <div className="flex items-center gap-1">
                            <Input
                                disabled={isLocked}
                                type="text"
                                placeholder="Appréciation..."
                                className="h-8 min-w-40 text-xs"
                                value={item.appreciation}
                                onChange={(e) =>
                                    updateLigne(
                                        item.inscription_id,
                                        'appreciation',
                                        e.target.value,
                                    )
                                }
                            />
                        </div>
                    );
                },
            },
            {
                accessorKey: 'competence_evaluee',
                header: t('notes.col_competence'),
                cell: ({ row }) => {
                    const item = row.original;
                    return (
                        <Input
                            disabled={isLocked}
                            type="text"
                            placeholder="Compétence spécifique APC..."
                            className="h-8 min-w-50 text-xs"
                            value={item.competence_evaluee}
                            onChange={(e) =>
                                updateLigne(
                                    item.inscription_id,
                                    'competence_evaluee',
                                    e.target.value,
                                )
                            }
                        />
                    );
                },
            },
        ];
    }, [isLocked, absenceNonJustifieeZero, t]);

    return (
        <>
            <Head title={t('notes.title')} />

            {/* Conteneur principal responsive sans débordement horizontal */}
            <div className="flex w-full min-w-0 flex-1 flex-col gap-5 p-4 sm:p-6 lg:p-8">
                {/* En-tête de page adaptatif */}
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                            <h1 className="text-foreground text-xl font-bold tracking-tight sm:text-2xl">
                                {t('notes.title')}
                            </h1>
                            {isLocked ? (
                                <Badge
                                    variant="destructive"
                                    className="flex shrink-0 items-center gap-1"
                                >
                                    <Lock className="h-3 w-3" />
                                    {t('notes.locked_badge')}
                                </Badge>
                            ) : (
                                <Badge
                                    variant="secondary"
                                    className="flex shrink-0 items-center gap-1 bg-emerald-100 text-emerald-800"
                                >
                                    <CheckCircle2 className="h-3 w-3" />
                                    {t('notes.open_badge')}
                                </Badge>
                            )}
                        </div>
                        <p className="text-muted-foreground mt-0.5 text-sm">
                            {t('notes.subtitle')}
                        </p>
                    </div>

                    {/* Actions de sauvegarde, verrouillage et impression de l'état de remplissage */}
                    <div className="flex flex-wrap items-center gap-2">
                        {selectedClasse && (
                            <Button
                                variant="outline"
                                size="sm"
                                asChild
                                className="gap-1.5 border-blue-500/50 text-blue-600 hover:bg-blue-50"
                                title="Génère la matrice croisée de la classe avec toutes les matières en colonnes et les élèves en lignes pour affichage et contrôle"
                            >
                                <a
                                    href={`/administration/notes/releves/etat-remplissage?classe_id=${selectedClasse}&annee_id=${selectedAnnee}&evaluation_id=${selectedEvaluation}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                >
                                    <FileSpreadsheet className="h-4 w-4 text-blue-600" />
                                    État de Remplissage (PDF)
                                </a>
                            </Button>
                        )}

                        {grille.length > 0 && (
                            <>
                                {isLocked && isGestionnaire && (
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={handleUnlockGrille}
                                        className="gap-1.5 border-amber-500 text-amber-600 hover:bg-amber-50"
                                    >
                                        <Unlock className="h-4 w-4" />
                                        {t('notes.btn_unlock')}
                                    </Button>
                                )}

                                {!isLocked && (
                                    <>
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={handleLockGrille}
                                            className="gap-1.5"
                                        >
                                            <Lock className="h-4 w-4" />
                                            {t('notes.btn_lock')}
                                        </Button>

                                        <Button
                                            size="sm"
                                            onClick={handleSaveGrille}
                                            disabled={isSaving}
                                            className="gap-1.5 bg-emerald-600 text-white hover:bg-emerald-700"
                                        >
                                            <Save className="h-4 w-4" />
                                            {isSaving
                                                ? 'Enregistrement...'
                                                : t('notes.btn_save')}
                                        </Button>
                                    </>
                                )}
                            </>
                        )}
                    </div>
                </div>

                {/* Barre des Filtres Sélecteurs (1 col mobile, 2 cols tablette/sidebar ouverte, 4 cols grand écran) */}
                <Card className="border-border/60 shadow-sm">
                    <CardContent className="p-3.5 sm:p-4">
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
                            {/* Année Scolaire */}
                            <div className="min-w-0">
                                <label className="text-muted-foreground mb-1 block text-xs font-semibold">
                                    {t('notes.select_annee')}
                                </label>
                                <Select
                                    value={selectedAnnee}
                                    onValueChange={(val) => {
                                        setSelectedAnnee(val);
                                        setSelectedClasse('');
                                        setSelectedAttribution('');
                                    }}
                                >
                                    <SelectTrigger className="h-9 w-full min-w-0 overflow-hidden [&>span]:block [&>span]:truncate">
                                        <div className="flex min-w-0 flex-1 items-center gap-2 truncate">
                                            {(selectedAnneeObj?.is_active ||
                                                selectedAnneeObj?.is_current) && (
                                                <span
                                                    className="relative flex h-2 w-2 shrink-0"
                                                    title="Année scolaire active"
                                                >
                                                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75"></span>
                                                    <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500 shadow-xs shadow-emerald-500/50"></span>
                                                </span>
                                            )}
                                            <SelectValue placeholder="Choisir une année">
                                                {selectedAnneeObj
                                                    ? formatAnneeLabel(
                                                          selectedAnneeObj.nom,
                                                          selectedAnneeObj.code,
                                                          selectedAnneeObj.session,
                                                      )
                                                    : undefined}
                                            </SelectValue>
                                        </div>
                                    </SelectTrigger>
                                    <SelectContent>
                                        {annees.map((a) => (
                                            <SelectItem
                                                key={a.id}
                                                value={String(a.id)}
                                            >
                                                <div className="flex items-center gap-2">
                                                    {(a.is_active ||
                                                        a.is_current) && (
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

                            {/* Classe */}
                            <div className="min-w-0">
                                <label className="text-muted-foreground mb-1 block text-xs font-semibold">
                                    {t('notes.select_classe')}
                                </label>
                                <SearchableSelect
                                    options={classes.map((c) => ({
                                        value: String(c.id),
                                        label: c.nom,
                                    }))}
                                    value={selectedClasse}
                                    onValueChange={(val) => {
                                        setSelectedClasse(val);
                                        setSelectedAttribution('');
                                    }}
                                    placeholder="Choisir une classe"
                                    searchPlaceholder="Rechercher une classe..."
                                    emptyMessage="Aucune classe trouvée."
                                    className="h-9 w-full min-w-0 text-xs font-normal"
                                />
                            </div>

                            {/* Matière / Cours Attribué */}
                            <div className="min-w-0">
                                <label className="text-muted-foreground mb-1 block text-xs font-semibold">
                                    {t('notes.select_matiere')}
                                </label>
                                <SearchableSelect
                                    disabled={
                                        !selectedClasse ||
                                        attributionsDeLaClasse.length === 0
                                    }
                                    value={selectedAttribution}
                                    onValueChange={setSelectedAttribution}
                                    options={matiereOptions}
                                    placeholder={
                                        !selectedClasse
                                            ? 'Choisir une classe'
                                            : attributionsDeLaClasse.length ===
                                                0
                                              ? 'Aucun cours disponible'
                                              : 'Choisir une matière'
                                    }
                                    searchPlaceholder="Rechercher une matière ou cours..."
                                    emptyMessage="Aucune matière ne correspond à"
                                    className="h-9 w-full min-w-0 text-xs font-normal"
                                />
                            </div>

                            {/* Évaluation / Séquence */}
                            <div className="min-w-0">
                                <label className="text-muted-foreground mb-1 block text-xs font-semibold">
                                    {t('notes.select_periode')}
                                </label>
                                <Select
                                    value={selectedEvaluation}
                                    onValueChange={setSelectedEvaluation}
                                >
                                    <SelectTrigger className="h-9 w-full min-w-0 overflow-hidden [&>span]:block [&>span]:truncate">
                                        <SelectValue placeholder="Choisir une évaluation" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {periodes.map((p) => (
                                            <React.Fragment key={p.id}>
                                                <div className="text-muted-foreground bg-muted/40 px-2 py-1 text-xs font-bold">
                                                    {p.nom}
                                                </div>
                                                {p.evaluations.map((ev) => (
                                                    <SelectItem
                                                        key={ev.id}
                                                        value={String(ev.id)}
                                                        className="truncate"
                                                    >
                                                        {ev.nom} ({ev.code})
                                                    </SelectItem>
                                                ))}
                                            </React.Fragment>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                {/* Synthèse provisoire de la saisie (grille responsive dès 320px) */}
                {grille.length > 0 && (
                    <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 lg:grid-cols-4">
                        <Card className="border-border/60">
                            <CardContent className="flex items-center gap-3 p-3">
                                <div className="shrink-0 rounded-lg bg-blue-50 p-2 text-blue-600">
                                    <Users className="h-5 w-5" />
                                </div>
                                <div className="min-w-0">
                                    <div className="text-muted-foreground truncate text-xs font-medium">
                                        Effectif classe
                                    </div>
                                    <div className="text-foreground text-lg font-bold tabular-nums">
                                        {totalEleves}
                                    </div>
                                </div>
                            </CardContent>
                        </Card>

                        <Card className="border-border/60">
                            <CardContent className="flex items-center gap-3 p-3">
                                <div className="shrink-0 rounded-lg bg-emerald-50 p-2 text-emerald-600">
                                    <CheckCircle2 className="h-5 w-5" />
                                </div>
                                <div className="min-w-0">
                                    <div className="text-muted-foreground truncate text-xs font-medium">
                                        {t('notes.graded_count')}
                                    </div>
                                    <div className="text-foreground text-lg font-bold tabular-nums">
                                        {notesValides.length} / {totalEleves}
                                    </div>
                                </div>
                            </CardContent>
                        </Card>

                        <Card className="border-border/60">
                            <CardContent className="flex items-center gap-3 p-3">
                                <div className="shrink-0 rounded-lg bg-teal-50 p-2 text-teal-600">
                                    <Calculator className="h-5 w-5" />
                                </div>
                                <div className="min-w-0">
                                    <div className="text-muted-foreground truncate text-xs font-medium">
                                        {t('notes.class_average_preview')}
                                    </div>
                                    <div className="text-foreground text-lg font-bold tabular-nums">
                                        {moyenneProvisoire} / 20
                                    </div>
                                </div>
                            </CardContent>
                        </Card>

                        <Card className="border-border/60">
                            <CardContent className="flex items-center gap-3 p-3">
                                <div className="shrink-0 rounded-lg bg-rose-50 p-2 text-rose-600">
                                    <Award className="h-5 w-5" />
                                </div>
                                <div className="min-w-0">
                                    <div className="text-muted-foreground truncate text-xs font-medium">
                                        Cote APC dominante
                                    </div>
                                    <div className="text-foreground text-lg font-bold">
                                        {Number(moyenneProvisoire) >= 16
                                            ? 'CTBA'
                                            : Number(moyenneProvisoire) >= 14
                                              ? 'CBA'
                                              : Number(moyenneProvisoire) >= 10
                                                ? 'CMA'
                                                : 'CNA'}
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    </div>
                )}

                {/* Tableau TanStack Table ou Message de sélection */}
                {isLoadingGrille ? (
                    <div className="bg-card border-border/60 flex flex-col items-center justify-center rounded-lg border p-8 sm:p-12">
                        <div className="border-primary mb-3 h-8 w-8 animate-spin rounded-full border-4 border-t-transparent" />
                        <p className="text-muted-foreground text-sm font-medium">
                            Chargement de la grille d'évaluation...
                        </p>
                    </div>
                ) : grille.length > 0 ? (
                    <div className="flex min-w-0 flex-col gap-3">
                        {/* Bannière informative lorsque l'évaluation ou la session est verrouillée */}
                        {isLocked && (
                            <div className="flex items-center gap-2.5 rounded-lg border border-amber-200 bg-amber-50/80 px-4 py-3 text-xs text-amber-900 sm:text-sm">
                                <Lock className="h-4 w-4 shrink-0 text-amber-600" />
                                <span>
                                    <strong>Session verrouillée :</strong> La
                                    saisie des notes pour cette évaluation est
                                    close (verrouillage administratif ou date
                                    limite de saisie dépassée). Les notes sont
                                    consultables en lecture seule.
                                </span>
                            </div>
                        )}

                        {/* Barre d'affectation globale de compétence de session (masquée par défaut) */}
                        {showApcSessionBar && (
                            <Card className="border-teal-200 bg-teal-50/50">
                                <CardContent className="flex flex-col gap-3 p-3.5 sm:flex-row sm:items-center">
                                    <div className="min-w-0 flex-1">
                                        <label className="mb-1 block text-xs font-semibold text-teal-950">
                                            Compétence évaluée pour cette
                                            session (APC - Nouvelles normes
                                            Cameroun)
                                        </label>
                                        <Input
                                            disabled={isLocked}
                                            type="text"
                                            placeholder="Ex: Résoudre des situations-problèmes relatives aux équations linéaires..."
                                            value={competenceSession}
                                            onChange={(e) =>
                                                setCompetenceSession(
                                                    e.target.value,
                                                )
                                            }
                                            className="bg-background h-8 text-xs"
                                        />
                                    </div>
                                    <Button
                                        type="button"
                                        size="sm"
                                        disabled={
                                            isLocked ||
                                            !competenceSession.trim()
                                        }
                                        onClick={() => {
                                            setGrille((prev) =>
                                                prev.map((item) => ({
                                                    ...item,
                                                    competence_evaluee:
                                                        competenceSession,
                                                })),
                                            );
                                            toast.success(
                                                'Compétence appliquée à tous les élèves de la classe !',
                                                {
                                                    position: 'top-right',
                                                    className:
                                                        'bg-emerald-600 text-white border-emerald-700',
                                                },
                                            );
                                        }}
                                        className="h-8 w-full shrink-0 gap-1 bg-teal-600 text-xs text-white hover:bg-teal-700 sm:w-auto sm:self-end"
                                    >
                                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                                        Appliquer à toute la classe
                                    </Button>
                                </CardContent>
                            </Card>
                        )}

                        {/* Grille TanStack Table */}
                        <Card className="border-border/60 min-w-0 overflow-hidden shadow-sm">
                            <CardContent className="p-0">
                                <DataTable
                                    columns={columns}
                                    data={grille}
                                    searchPlaceholder="Rechercher un élève par nom ou matricule..."
                                    defaultPageSize={50}
                                    initialColumnVisibility={{
                                        appreciation: false,
                                        competence_evaluee: false,
                                    }}
                                    showColumnVisibilityToggle={true}
                                    columnLabels={{
                                        numero: 'N°',
                                        matricule: 'Matricule',
                                        nom_complet: "Nom & Prénom de l'élève",
                                        statut_presence: 'Présence',
                                        valeur_note: 'Note / 20',
                                        cote: 'Cote APC',
                                        appreciation:
                                            "Appréciation de l'enseignant",
                                        competence_evaluee:
                                            'Compétence évaluée (APC)',
                                    }}
                                    actionSlot={
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            onClick={() =>
                                                setShowApcSessionBar(
                                                    !showApcSessionBar,
                                                )
                                            }
                                            className="bg-card border-input hover:bg-accent h-9 w-full cursor-pointer gap-1.5 text-xs sm:w-auto"
                                            title="Afficher ou masquer le champ de saisie de compétence globale APC"
                                        >
                                            <BookOpen className="text-muted-foreground size-3.5 shrink-0" />
                                            <span className="truncate">
                                                {showApcSessionBar
                                                    ? 'Masquer compétence session'
                                                    : 'Compétence session (APC)'}
                                            </span>
                                        </Button>
                                    }
                                />
                            </CardContent>
                        </Card>
                    </div>
                ) : (
                    <div className="bg-muted/20 border-border/80 flex flex-col items-center justify-center rounded-lg border border-dashed p-6 text-center sm:p-12">
                        <Edit3 className="text-muted-foreground/60 mb-2 h-10 w-10" />
                        <h3 className="text-foreground text-base font-semibold">
                            {t('notes.grille_title')}
                        </h3>
                        <p className="text-muted-foreground mt-1 max-w-md text-sm">
                            {t('notes.no_course_selected')}
                        </p>
                    </div>
                )}
            </div>
        </>
    );
}

/**
 * Fil d'Ariane et configuration de mise en page pour la page Saisie des Notes.
 */
NotesIndex.layout = {
    breadcrumbs: [
        {
            title: 'Administration',
            href: '/administration',
        },
        {
            title: 'Saisie des Notes',
            href: '/administration/notes',
        },
    ],
};
