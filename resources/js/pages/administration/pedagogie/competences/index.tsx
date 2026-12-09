import React, { useState, useMemo } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import {
    type ColumnDef,
    type SortingState,
    getCoreRowModel,
    getPaginationRowModel,
    getSortedRowModel,
    useReactTable,
    flexRender,
} from '@tanstack/react-table';
import {
    Award,
    BookOpen,
    Copy,
    Plus,
    Trash2,
    Edit2,
    Search,
    CheckCircle2,
    ChevronLeft,
    ChevronRight,
    ChevronsLeft,
    ChevronsRight,
    ArrowLeft,
    SlidersHorizontal,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
    CardDescription,
} from '@/components/ui/card';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from 'sonner';
import {
    SearchableSelect,
    type SearchableOption,
} from '@/components/ui/searchable-select';
import type {
    CompetencePeriodiqueItem,
    CoteConfigurationItem,
    MatiereRef,
    PeriodeRef,
} from '@/types/pedagogie';
import type { EtablissementRef, AnneeScolaireRef } from '@/types/eleve';

/**
 * Référence d'un Niveau scolaire et de ses classes.
 */
interface NiveauRef {
    id: number;
    nom: string;
    code?: string;
    classes?: Array<{
        id: number;
        nom: string;
        code?: string;
        niveau_id: number;
    }>;
}

/**
 * Interface des propriétés passées par le contrôleur CompetencePeriodiqueController.
 */
interface CompetencesPageProps {
    competences: CompetencePeriodiqueItem[];
    cotes: CoteConfigurationItem[];
    matieres: MatiereRef[];
    periodes: PeriodeRef[];
    classeMatieresMap?: Record<number, number[]>;
    niveauMatieresMap?: Record<number, number[]>;
    niveaux?: NiveauRef[];
    etablissements: EtablissementRef[];
    selectedEtabId: number;
    selectedAnneeId: number;
    anneesScolaires: AnneeScolaireRef[];
    filters: {
        etablissement_id?: string;
        classe_id?: string;
        matiere_id?: string;
        periode_id?: string;
        evaluation_id?: string;
        search?: string;
    };
    can?: {
        view?: boolean;
        create?: boolean;
        edit?: boolean;
        delete?: boolean;
        duplicate?: boolean;
        programmer_niveau?: boolean;
        cotes_manage?: boolean;
    };
}

/**
 * Page principale de gestion de la Pédagogie par Compétences (APC) et Cotes d'Acquisition.
 *
 * Fonctionnalités :
 * - Banque de compétences périodiques officielles par classe ou par niveau d'enseignement, matière et période.
 * - Duplication et transfert en masse des compétences vers des classes parallèles.
 * - Paramétrage des cotes d'acquisition personnalisées (A/B/C/D ou CTBA/CBA).
 */
export default function CompetencesIndex({
    competences,
    cotes,
    matieres,
    periodes,
    classeMatieresMap = {},
    niveauMatieresMap = {},
    niveaux = [],
    etablissements,
    selectedEtabId,
    selectedAnneeId: _selectedAnneeId,
    anneesScolaires: _anneesScolaires,
    filters,
    can = {},
}: CompetencesPageProps) {
    // États de filtrage
    const [selectedEtab, _setSelectedEtab] = useState<number>(selectedEtabId);
    const [selectedClasse, setSelectedClasse] = useState<string>(
        filters.classe_id || '',
    );
    const [selectedMatiere, setSelectedMatiere] = useState<string>(
        filters.matiere_id || '',
    );
    const [selectedPeriode, setSelectedPeriode] = useState<string>(
        filters.periode_id || '',
    );
    const [selectedEvaluation, setSelectedEvaluation] = useState<string>(
        filters.evaluation_id || '',
    );
    const [searchTerm, setSearchTerm] = useState<string>(filters.search || '');

    // États des dialogues
    const [isCreateOpen, setIsCreateOpen] = useState<boolean>(false);
    const [isEditOpen, setIsEditOpen] = useState<boolean>(false);
    const [isTransferOpen, setIsTransferOpen] = useState<boolean>(false);
    const [isCoteModalOpen, setIsCoteModalOpen] = useState<boolean>(false);
    const [editingCompetence, setEditingCompetence] =
        useState<CompetencePeriodiqueItem | null>(null);

    // Formulaire d'ajout / édition de compétence
    const [formData, setFormData] = useState({
        mode: 'classe' as 'classe' | 'niveau',
        niveau_id: '',
        classe_id: '',
        matiere_id: '',
        periode_id: '',
        evaluation_id: '',
        libelle_competence: '',
        description: '',
    });

    // Formulaire de transfert / duplication
    const [transferData, setTransferData] = useState({
        classe_source_id: '',
        classes_cibles_ids: [] as number[],
        periode_id: '',
        ecraser_existant: false,
    });

    // Formulaire de configuration des cotes
    const [coteFormData, setCoteFormData] = useState({
        code_cote: '',
        libelle: '',
        libelle_en: '',
        borne_minimale: 0,
        borne_maximale: 20,
        couleur: '#10B981',
        ordre: 1,
    });

    // Liste aplatie de toutes les classes de l'établissement actif
    const currentEtab = useMemo(() => {
        return (
            etablissements.find((e) => e.id === selectedEtab) ||
            etablissements[0]
        );
    }, [etablissements, selectedEtab]);

    const allClasses = useMemo(() => {
        const list: Array<{ id: number; nom: string; code?: string }> = [];
        if (!currentEtab?.sections) return list;
        for (const sec of currentEtab.sections) {
            for (const cyc of sec.cycles || []) {
                for (const niv of cyc.niveaux || []) {
                    for (const cls of niv.classes || []) {
                        list.push(cls);
                    }
                }
            }
        }
        return list;
    }, [currentEtab]);

    // Matières disponibles pour le filtre principal (restreintes à la classe si sélectionnée)
    const availableMatieresForFilter = useMemo(() => {
        if (!selectedClasse) return matieres;
        const allowedIds = classeMatieresMap[Number(selectedClasse)];
        if (!allowedIds || allowedIds.length === 0) return matieres;
        return matieres.filter((m) => allowedIds.includes(m.id));
    }, [matieres, selectedClasse, classeMatieresMap]);

    // Options formatées pour SearchableSelect dans la barre de filtre (code en préfixe pour rester lisible)
    const matiereFilterOptions: SearchableOption[] = useMemo(() => {
        return availableMatieresForFilter.map((m) => ({
            value: String(m.id),
            label: `[${m.code}] ${m.nom}`,
            group: selectedClasse
                ? 'Disciplines enseignées dans cette classe'
                : 'Toutes les disciplines',
        }));
    }, [availableMatieresForFilter, selectedClasse]);

    // Matières disponibles pour le formulaire d'ajout (restreintes au niveau ou à la classe choisie)
    const availableMatieresForCreate = useMemo(() => {
        if (formData.mode === 'niveau') {
            if (!formData.niveau_id) return [];
            const allowedIds =
                (niveauMatieresMap &&
                    niveauMatieresMap[Number(formData.niveau_id)]) ||
                [];
            if (!allowedIds || allowedIds.length === 0) return matieres;
            return matieres.filter((m) => allowedIds.includes(m.id));
        }

        if (!formData.classe_id) return [];
        const allowedIds = classeMatieresMap[Number(formData.classe_id)];
        if (!allowedIds || allowedIds.length === 0) return matieres;
        return matieres.filter((m) => allowedIds.includes(m.id));
    }, [
        matieres,
        formData.mode,
        formData.niveau_id,
        formData.classe_id,
        classeMatieresMap,
        niveauMatieresMap,
    ]);

    // Options formatées pour SearchableSelect dans le modal de création
    const createMatiereOptions: SearchableOption[] = useMemo(() => {
        const groupLabel =
            formData.mode === 'niveau'
                ? 'Disciplines au programme du niveau'
                : 'Disciplines au programme de cette classe';
        return availableMatieresForCreate.map((m) => ({
            value: String(m.id),
            label: `[${m.code}] ${m.nom}`,
            group: groupLabel,
        }));
    }, [availableMatieresForCreate, formData.mode]);

    // Évaluations disponibles pour le filtre principal (selon la période active)
    const availableEvaluationsForFilter = useMemo(() => {
        if (!selectedPeriode) {
            return periodes.flatMap((p) => p.evaluations || []);
        }
        const found = periodes.find((p) => String(p.id) === selectedPeriode);
        return found?.evaluations || [];
    }, [periodes, selectedPeriode]);

    // Filtrage dynamique
    const handleFilterChange = (params: Record<string, string | number>) => {
        router.get(
            '/administration/pedagogie/competences',
            {
                etablissement_id: selectedEtab,
                classe_id: selectedClasse,
                matiere_id: selectedMatiere,
                periode_id: selectedPeriode,
                evaluation_id: selectedEvaluation,
                search: searchTerm,
                ...params,
            },
            {
                preserveState: true,
                preserveScroll: true,
            },
        );
    };

    /**
     * Enregistre une nouvelle compétence (par classe spécifique ou par niveau d'enseignement).
     */
    const handleCreateCompetence = (e: React.FormEvent) => {
        e.preventDefault();
        if (formData.mode === 'niveau' && !formData.niveau_id) {
            toast.error("Veuillez sélectionner un niveau d'enseignement.", {
                position: 'top-right',
            });
            return;
        }
        if (formData.mode === 'classe' && !formData.classe_id) {
            toast.error('Veuillez sélectionner une classe.', {
                position: 'top-right',
            });
            return;
        }
        if (!formData.matiere_id) {
            toast.error('Veuillez sélectionner une matière.', {
                position: 'top-right',
            });
            return;
        }
        router.post(
            '/administration/pedagogie/competences',
            {
                mode: formData.mode,
                etablissement_id: selectedEtab,
                niveau_id:
                    formData.mode === 'niveau' ? formData.niveau_id : null,
                classe_id:
                    formData.mode === 'classe' ? formData.classe_id : null,
                matiere_id: formData.matiere_id,
                periode_id: formData.periode_id || null,
                evaluation_id: formData.evaluation_id || null,
                libelle_competence: formData.libelle_competence,
                description: formData.description || null,
            },
            {
                onSuccess: () => {
                    setIsCreateOpen(false);
                    setFormData({
                        mode: 'classe',
                        niveau_id: '',
                        classe_id: '',
                        matiere_id: '',
                        periode_id: '',
                        evaluation_id: '',
                        libelle_competence: '',
                        description: '',
                    });
                    toast.success(
                        'Compétence périodique enregistrée avec succès.',
                        {
                            position: 'top-right',
                        },
                    );
                },
                onError: (errs) => {
                    toast.error(
                        Object.values(errs)[0] || 'Erreur lors de la création.',
                        {
                            position: 'top-right',
                        },
                    );
                },
            },
        );
    };

    /**
     * Met à jour une compétence existante.
     */
    const handleUpdateCompetence = (e: React.FormEvent) => {
        e.preventDefault();
        if (!editingCompetence) return;

        router.put(
            `/administration/pedagogie/competences/${editingCompetence.id}`,
            {
                libelle_competence: formData.libelle_competence,
                description: formData.description || null,
            },
            {
                onSuccess: () => {
                    setIsEditOpen(false);
                    setEditingCompetence(null);
                    toast.success('Compétence mise à jour avec succès.', {
                        position: 'top-right',
                    });
                },
                onError: (errs) => {
                    toast.error(
                        Object.values(errs)[0] ||
                            'Erreur lors de la mise à jour.',
                        {
                            position: 'top-right',
                        },
                    );
                },
            },
        );
    };

    /**
     * Supprime une compétence.
     */
    const handleDeleteCompetence = (comp: CompetencePeriodiqueItem) => {
        if (
            !confirm(`Supprimer la compétence : "${comp.libelle_competence}" ?`)
        )
            return;

        router.delete(`/administration/pedagogie/competences/${comp.id}`, {
            onSuccess: () => {
                toast.success('Compétence supprimée.', {
                    position: 'top-right',
                });
            },
        });
    };

    /**
     * Exécute le transfert et la duplication inter-classes.
     */
    const handleTransfer = (e: React.FormEvent) => {
        e.preventDefault();
        if (!transferData.classe_source_id) {
            toast.error('Veuillez sélectionner une classe source.', {
                position: 'top-right',
            });
            return;
        }
        if (transferData.classes_cibles_ids.length === 0) {
            toast.error('Veuillez sélectionner au moins une classe cible.', {
                position: 'top-right',
            });
            return;
        }

        router.post(
            '/administration/pedagogie/competences/transferer',
            {
                classe_source_id: transferData.classe_source_id,
                classes_cibles_ids: transferData.classes_cibles_ids,
                periode_id: transferData.periode_id || null,
                ecraser_existant: transferData.ecraser_existant,
            },
            {
                onSuccess: () => {
                    setIsTransferOpen(false);
                    setTransferData({
                        classe_source_id: '',
                        classes_cibles_ids: [],
                        periode_id: '',
                        ecraser_existant: false,
                    });
                    toast.success(
                        'Compétences dupliquées avec succès vers les classes sélectionnées.',
                        {
                            position: 'top-right',
                        },
                    );
                },
                onError: (errs) => {
                    toast.error(
                        Object.values(errs)[0] ||
                            'Erreur lors de la duplication.',
                        {
                            position: 'top-right',
                        },
                    );
                },
            },
        );
    };

    /**
     * Enregistre ou modifie une cote d'acquisition.
     */
    const handleSaveCote = (e: React.FormEvent) => {
        e.preventDefault();
        router.post(
            '/administration/pedagogie/competences/cotes',
            {
                etablissement_id: selectedEtab,
                ...coteFormData,
            },
            {
                onSuccess: () => {
                    setIsCoteModalOpen(false);
                    setCoteFormData({
                        code_cote: '',
                        libelle: '',
                        libelle_en: '',
                        borne_minimale: 0,
                        borne_maximale: 20,
                        couleur: '#10B981',
                        ordre: 1,
                    });
                    toast.success("Cote d'acquisition enregistrée.", {
                        position: 'top-right',
                    });
                },
                onError: (errs) => {
                    toast.error(
                        Object.values(errs)[0] ||
                            "Erreur lors de l'enregistrement de la cote.",
                        {
                            position: 'top-right',
                        },
                    );
                },
            },
        );
    };

    /**
     * Supprime une cote d'acquisition.
     */
    const handleDeleteCote = (cote: CoteConfigurationItem) => {
        if (
            !confirm(
                `Supprimer la cote "${cote.code_cote}" ? Le barème officiel MINESEC s'appliquera.`,
            )
        )
            return;

        router.delete(
            `/administration/pedagogie/competences/cotes/${cote.id}`,
            {
                onSuccess: () => {
                    toast.success('Cote personnalisée supprimée.', {
                        position: 'top-right',
                    });
                },
            },
        );
    };

    // Configuration TanStack Table
    const [sorting, setSorting] = useState<SortingState>([]);

    const columns: ColumnDef<CompetencePeriodiqueItem>[] = useMemo(
        () => [
            {
                accessorKey: 'classe.nom',
                header: 'Classe',
                cell: ({ row }) => (
                    <Badge
                        variant="outline"
                        className="border-teal-200 bg-teal-50/60 text-xs font-semibold text-teal-700"
                    >
                        {row.original.classe?.nom || 'N/A'}
                    </Badge>
                ),
            },
            {
                accessorKey: 'matiere.nom',
                header: 'Matière',
                cell: ({ row }) => (
                    <div>
                        <span className="text-foreground text-sm font-medium">
                            {row.original.matiere?.nom || 'Matière'}
                        </span>
                        <span className="text-muted-foreground ml-1.5 text-xs uppercase">
                            ({row.original.matiere?.code})
                        </span>
                    </div>
                ),
            },
            {
                accessorKey: 'periode.nom',
                header: 'Période / Éval',
                cell: ({ row }) => (
                    <div className="flex flex-col gap-0.5">
                        <span className="text-foreground text-xs font-medium">
                            {row.original.periode?.nom || "Toute l'année"}
                        </span>
                        {row.original.evaluation && (
                            <span className="text-muted-foreground text-[11px]">
                                Éval: {row.original.evaluation.nom}
                            </span>
                        )}
                    </div>
                ),
            },
            {
                accessorKey: 'libelle_competence',
                header: 'Énoncé de la Compétence (APC)',
                cell: ({ row }) => (
                    <div className="max-w-md whitespace-normal">
                        <p className="text-foreground text-sm leading-snug font-medium">
                            {row.original.libelle_competence}
                        </p>
                        {row.original.description && (
                            <p className="text-muted-foreground mt-0.5 line-clamp-1 text-xs">
                                {row.original.description}
                            </p>
                        )}
                    </div>
                ),
            },
            {
                accessorKey: 'is_active',
                header: 'Statut',
                cell: ({ row }) => (
                    <Badge
                        variant="secondary"
                        className={
                            row.original.is_active
                                ? 'border border-emerald-300 bg-emerald-100 text-emerald-800'
                                : 'bg-gray-100 text-gray-700'
                        }
                    >
                        {row.original.is_active ? 'Actif' : 'Désactivé'}
                    </Badge>
                ),
            },
            {
                id: 'actions',
                header: 'Actions',
                cell: ({ row }) => (
                    <div className="flex items-center gap-1.5">
                        <Button
                            variant="ghost"
                            size="icon"
                            className="size-8 text-blue-600 hover:bg-blue-50 hover:text-blue-700"
                            onClick={() => {
                                setEditingCompetence(row.original);
                                setFormData({
                                    mode: 'classe',
                                    niveau_id: '',
                                    classe_id: String(row.original.classe_id),
                                    matiere_id: String(row.original.matiere_id),
                                    periode_id: row.original.periode_id
                                        ? String(row.original.periode_id)
                                        : '',
                                    evaluation_id: row.original.evaluation_id
                                        ? String(row.original.evaluation_id)
                                        : '',
                                    libelle_competence:
                                        row.original.libelle_competence,
                                    description: row.original.description || '',
                                });
                                setIsEditOpen(true);
                            }}
                            title="Modifier"
                        >
                            <Edit2 className="size-4" />
                        </Button>
                        <Button
                            variant="ghost"
                            size="icon"
                            className="size-8 text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                            onClick={() => handleDeleteCompetence(row.original)}
                            title="Supprimer"
                        >
                            <Trash2 className="size-4" />
                        </Button>
                    </div>
                ),
            },
        ],
        [],
    );

    const table = useReactTable({
        data: competences,
        columns,
        state: {
            sorting,
        },
        onSortingChange: setSorting,
        getCoreRowModel: getCoreRowModel(),
        getSortedRowModel: getSortedRowModel(),
        getPaginationRowModel: getPaginationRowModel(),
        getRowId: (row) => String(row.id),
        initialState: {
            pagination: {
                pageSize: 15,
            },
        },
    });

    /**
     * Colonnes TanStack Table pour la grille des cotes d'acquisition APC.
     */
    const cotesColumns: ColumnDef<CoteConfigurationItem>[] = useMemo(
        () => [
            {
                accessorKey: 'code_cote',
                header: 'Code',
                cell: ({ row }) => (
                    <Badge
                        style={{ backgroundColor: row.original.couleur }}
                        className="text-xs font-bold text-white"
                    >
                        {row.original.code_cote}
                    </Badge>
                ),
            },
            {
                accessorKey: 'libelle',
                header: 'Libellé Français',
                cell: ({ row }) => (
                    <span className="text-foreground font-medium">
                        {row.original.libelle}
                    </span>
                ),
            },
            {
                accessorKey: 'libelle_en',
                header: 'Libellé Anglais',
                cell: ({ row }) => (
                    <span className="text-muted-foreground">
                        {row.original.libelle_en || '-'}
                    </span>
                ),
            },
            {
                id: 'intervalle',
                header: 'Intervalle de Note',
                cell: ({ row }) => (
                    <span className="font-mono font-semibold whitespace-nowrap">
                        [{row.original.borne_minimale} -{' '}
                        {row.original.borne_maximale}] / 20
                    </span>
                ),
            },
            {
                accessorKey: 'couleur',
                header: 'Couleur',
                cell: ({ row }) => (
                    <div className="flex items-center gap-1.5">
                        <span
                            className="size-3.5 shrink-0 rounded-full border border-gray-300 shadow-sm"
                            style={{ backgroundColor: row.original.couleur }}
                        />
                        <span className="text-muted-foreground font-mono text-[11px]">
                            {row.original.couleur}
                        </span>
                    </div>
                ),
            },
            {
                accessorKey: 'ordre',
                header: 'Ordre',
                cell: ({ row }) => (
                    <span className="text-muted-foreground tabular-nums">
                        {row.original.ordre}
                    </span>
                ),
            },
            {
                id: 'actions',
                header: () => <span className="block text-right">Actions</span>,
                cell: ({ row }) => (
                    <div className="flex justify-end">
                        <Button
                            variant="ghost"
                            size="icon"
                            className="size-7 text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                            onClick={() => handleDeleteCote(row.original)}
                            title="Supprimer la cote"
                        >
                            <Trash2 className="size-3.5" />
                        </Button>
                    </div>
                ),
            },
        ],
        [],
    );

    const cotesTable = useReactTable({
        data: cotes,
        columns: cotesColumns,
        getCoreRowModel: getCoreRowModel(),
        getRowId: (row) => String(row.id),
    });

    return (
        <>
            <Head title="Pédagogie APC - Compétences & Cotes" />

            <div className="flex h-full w-full min-w-0 flex-1 flex-col gap-6 p-4 sm:p-6 lg:p-8">
                {/* En-tête de page & navigation */}
                <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                    <div className="min-w-0">
                        <div className="mb-1 flex items-center gap-2">
                            <Button
                                variant="ghost"
                                size="sm"
                                asChild
                                className="text-muted-foreground hover:text-foreground h-8 gap-1.5 px-2 text-xs"
                            >
                                <Link href="/administration/notes">
                                    <ArrowLeft className="size-3.5 shrink-0" />
                                    Retour aux Évaluations & Notes
                                </Link>
                            </Button>
                        </div>
                        <div className="flex items-start gap-2.5 sm:items-center">
                            <div className="shrink-0 rounded-xl bg-linear-to-br from-teal-600 to-emerald-700 p-2.5 text-white shadow-md shadow-teal-500/20">
                                <Award className="size-6" />
                            </div>
                            <div className="min-w-0">
                                <h1 className="text-foreground text-xl font-bold tracking-tight sm:text-3xl">
                                    Pédagogie APC & Cotes d'Acquisition
                                </h1>
                                <p className="text-muted-foreground text-xs sm:text-sm">
                                    Gestion du référentiel officiel des
                                    compétences périodiques, duplication
                                    inter-classes et barèmes de cotes.
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Actions principales */}
                    <div className="flex flex-wrap items-center gap-2">
                        <Button
                            variant="outline"
                            onClick={() => setIsTransferOpen(true)}
                            className="h-9 gap-2 border-teal-300 text-xs font-semibold text-teal-700 hover:bg-teal-50"
                        >
                            <Copy className="size-3.5 shrink-0" />
                            Dupliquer / Transférer
                        </Button>
                        <Button
                            onClick={() => {
                                const defaultClasse =
                                    selectedClasse ||
                                    (allClasses[0]?.id
                                        ? String(allClasses[0].id)
                                        : '');
                                const allowedIds = defaultClasse
                                    ? classeMatieresMap[
                                          Number(defaultClasse)
                                      ] || []
                                    : [];
                                const defaultMatiere =
                                    selectedMatiere &&
                                    allowedIds.includes(Number(selectedMatiere))
                                        ? selectedMatiere
                                        : allowedIds[0]
                                          ? String(allowedIds[0])
                                          : '';
                                setFormData({
                                    mode: 'classe',
                                    niveau_id: '',
                                    classe_id: defaultClasse,
                                    matiere_id: defaultMatiere,
                                    periode_id: selectedPeriode || '',
                                    evaluation_id: selectedEvaluation || '',
                                    libelle_competence: '',
                                    description: '',
                                });
                                setIsCreateOpen(true);
                            }}
                            className="h-9 gap-2 bg-teal-600 text-xs font-semibold text-white shadow-sm hover:bg-teal-700"
                        >
                            <Plus className="size-4 shrink-0" />
                            Nouvelle Compétence
                        </Button>
                    </div>
                </div>

                {/* Onglets : Compétences APC vs Cotes d'acquisition */}
                <Tabs defaultValue="competences" className="w-full min-w-0">
                    <TabsList className="grid h-auto w-full grid-cols-1 gap-1 p-1 min-[420px]:grid-cols-2 sm:inline-grid sm:w-auto">
                        <TabsTrigger
                            value="competences"
                            className="px-3 py-1.5 text-xs font-medium"
                        >
                            <BookOpen className="mr-1.5 size-3.5 shrink-0" />
                            Compétences ({competences.length})
                        </TabsTrigger>
                        <TabsTrigger
                            value="cotes"
                            className="px-3 py-1.5 text-xs font-medium"
                        >
                            <SlidersHorizontal className="mr-1.5 size-3.5 shrink-0" />
                            Barème des Cotes ({cotes.length})
                        </TabsTrigger>
                    </TabsList>

                    {/* ONGLET 1 : COMPÉTENCES */}
                    <TabsContent
                        value="competences"
                        className="mt-4 min-w-0 space-y-4"
                    >
                        {/* Barre de filtres */}
                        <Card className="border-border/60 shadow-sm">
                            <CardContent className="p-4 sm:p-5">
                                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
                                    {/* Sélecteur de Classe avec réinitialisation intelligente de la matière si non enseignée */}
                                    <div className="min-w-0">
                                        <label className="text-muted-foreground mb-1 block text-xs font-medium">
                                            Classe
                                        </label>
                                        <SearchableSelect
                                            options={[
                                                {
                                                    value: '',
                                                    label: 'Toutes les classes',
                                                },
                                                ...allClasses.map((c) => ({
                                                    value: String(c.id),
                                                    label: c.nom,
                                                })),
                                            ]}
                                            value={selectedClasse}
                                            onValueChange={(newClasse) => {
                                                setSelectedClasse(newClasse);
                                                let nextMatiere =
                                                    selectedMatiere;
                                                if (
                                                    newClasse &&
                                                    selectedMatiere &&
                                                    classeMatieresMap
                                                ) {
                                                    const allowed =
                                                        classeMatieresMap[
                                                            Number(newClasse)
                                                        ];
                                                    if (
                                                        allowed &&
                                                        !allowed.includes(
                                                            Number(
                                                                selectedMatiere,
                                                            ),
                                                        )
                                                    ) {
                                                        nextMatiere = '';
                                                        setSelectedMatiere('');
                                                    }
                                                }
                                                handleFilterChange({
                                                    classe_id: newClasse,
                                                    matiere_id: nextMatiere,
                                                });
                                            }}
                                            placeholder="Toutes les classes"
                                            searchPlaceholder="Rechercher une classe..."
                                            emptyMessage="Aucune classe trouvée."
                                            className="h-9 w-full min-w-0 text-xs font-normal"
                                        />
                                    </div>

                                    {/* Sélecteur de Matière avec champ de recherche intégré SearchableSelect */}
                                    <div className="min-w-0">
                                        <label className="text-muted-foreground mb-1 block text-xs font-medium">
                                            Matière
                                        </label>
                                        <SearchableSelect
                                            value={selectedMatiere}
                                            onValueChange={(val) => {
                                                setSelectedMatiere(val);
                                                handleFilterChange({
                                                    matiere_id: val,
                                                });
                                            }}
                                            options={matiereFilterOptions}
                                            placeholder={
                                                selectedClasse
                                                    ? 'Disciplines de la classe'
                                                    : 'Toutes les matières'
                                            }
                                            searchPlaceholder="Rechercher une matière..."
                                            emptyMessage="Aucune matière correspondante"
                                            className="h-9 w-full min-w-0 text-xs font-normal"
                                        />
                                    </div>

                                    {/* Période (Trimestre) */}
                                    <div>
                                        <label className="text-muted-foreground mb-1 block text-xs font-medium">
                                            Période
                                        </label>
                                        <select
                                            value={selectedPeriode}
                                            onChange={(e) => {
                                                const newPeriode =
                                                    e.target.value;
                                                setSelectedPeriode(newPeriode);
                                                let nextEval =
                                                    selectedEvaluation;
                                                if (
                                                    newPeriode &&
                                                    selectedEvaluation
                                                ) {
                                                    const pObj = periodes.find(
                                                        (p) =>
                                                            String(p.id) ===
                                                            newPeriode,
                                                    );
                                                    const evIds =
                                                        pObj?.evaluations?.map(
                                                            (ev) =>
                                                                String(ev.id),
                                                        ) || [];
                                                    if (
                                                        !evIds.includes(
                                                            selectedEvaluation,
                                                        )
                                                    ) {
                                                        nextEval = '';
                                                        setSelectedEvaluation(
                                                            '',
                                                        );
                                                    }
                                                }
                                                handleFilterChange({
                                                    periode_id: newPeriode,
                                                    evaluation_id: nextEval,
                                                });
                                            }}
                                            className="border-input bg-background focus:ring-ring h-9 w-full rounded-md border px-3 text-xs focus:ring-1"
                                        >
                                            <option value="">
                                                Toute l'année
                                            </option>
                                            {periodes.map((p) => (
                                                <option key={p.id} value={p.id}>
                                                    {p.nom}
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                    {/* Évaluation / Séquence liée à la période */}
                                    <div>
                                        <label className="text-muted-foreground mb-1 block text-xs font-medium">
                                            Évaluation
                                        </label>
                                        <select
                                            value={selectedEvaluation}
                                            onChange={(e) => {
                                                const newEval = e.target.value;
                                                setSelectedEvaluation(newEval);
                                                handleFilterChange({
                                                    evaluation_id: newEval,
                                                });
                                            }}
                                            className="border-input bg-background focus:ring-ring h-9 w-full rounded-md border px-3 text-xs focus:ring-1"
                                        >
                                            <option value="">
                                                Toutes les évaluations
                                            </option>
                                            {availableEvaluationsForFilter.map(
                                                (ev) => (
                                                    <option
                                                        key={ev.id}
                                                        value={ev.id}
                                                    >
                                                        {ev.nom} ({ev.code})
                                                    </option>
                                                ),
                                            )}
                                        </select>
                                    </div>

                                    {/* Recherche par mot clé dans les compétences */}
                                    <div className="sm:col-span-2 lg:col-span-2 xl:col-span-2">
                                        <label className="text-muted-foreground mb-1 block text-xs font-medium">
                                            Recherche
                                        </label>
                                        <div className="relative">
                                            <Search className="text-muted-foreground absolute top-2.5 left-2.5 size-4" />
                                            <Input
                                                placeholder="Rechercher un intitulé..."
                                                value={searchTerm}
                                                onChange={(e) =>
                                                    setSearchTerm(
                                                        e.target.value,
                                                    )
                                                }
                                                onKeyDown={(e) => {
                                                    if (e.key === 'Enter') {
                                                        handleFilterChange({
                                                            search: searchTerm,
                                                        });
                                                    }
                                                }}
                                                className="h-9 pl-8 text-xs"
                                            />
                                        </div>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>

                        {/* Tableau TanStack Table */}
                        <Card className="border-border/60 min-w-0 overflow-hidden shadow-sm">
                            <div className="overflow-x-auto">
                                <table className="w-full min-w-170 border-collapse text-left text-sm">
                                    <thead>
                                        {table
                                            .getHeaderGroups()
                                            .map((headerGroup) => (
                                                <tr
                                                    key={headerGroup.id}
                                                    className="bg-muted/40 text-muted-foreground border-b text-xs font-semibold"
                                                >
                                                    {headerGroup.headers.map(
                                                        (header) => (
                                                            <th
                                                                key={header.id}
                                                                className="p-3.5"
                                                            >
                                                                {header.isPlaceholder
                                                                    ? null
                                                                    : flexRender(
                                                                          header
                                                                              .column
                                                                              .columnDef
                                                                              .header,
                                                                          header.getContext(),
                                                                      )}
                                                            </th>
                                                        ),
                                                    )}
                                                </tr>
                                            ))}
                                    </thead>
                                    <tbody className="divide-border/50 divide-y">
                                        {table.getRowModel().rows.length > 0 ? (
                                            table
                                                .getRowModel()
                                                .rows.map((row) => (
                                                    <tr
                                                        key={row.id}
                                                        className="hover:bg-muted/30 transition-colors"
                                                    >
                                                        {row
                                                            .getVisibleCells()
                                                            .map((cell) => (
                                                                <td
                                                                    key={
                                                                        cell.id
                                                                    }
                                                                    className="p-3.5"
                                                                >
                                                                    {flexRender(
                                                                        cell
                                                                            .column
                                                                            .columnDef
                                                                            .cell,
                                                                        cell.getContext(),
                                                                    )}
                                                                </td>
                                                            ))}
                                                    </tr>
                                                ))
                                        ) : (
                                            <tr>
                                                <td
                                                    colSpan={columns.length}
                                                    className="text-muted-foreground py-12 text-center"
                                                >
                                                    <div className="flex flex-col items-center justify-center gap-2">
                                                        <BookOpen className="text-muted-foreground/40 size-8" />
                                                        <p className="text-sm font-medium">
                                                            Aucune compétence
                                                            trouvée pour ces
                                                            critères.
                                                        </p>
                                                        <p className="text-xs">
                                                            Cliquez sur «
                                                            Nouvelle Compétence
                                                            » pour alimenter le
                                                            référentiel.
                                                        </p>
                                                    </div>
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>

                            {/* Pagination TanStack Table */}
                            {table.getPageCount() > 1 && (
                                <div className="text-muted-foreground flex flex-col items-center justify-between gap-2 border-t p-4 text-xs sm:flex-row">
                                    <span>
                                        Page{' '}
                                        {table.getState().pagination.pageIndex +
                                            1}{' '}
                                        sur {table.getPageCount()} (
                                        {competences.length} au total)
                                    </span>
                                    <div className="flex items-center gap-1">
                                        <Button
                                            variant="outline"
                                            size="icon"
                                            className="size-7"
                                            onClick={() =>
                                                table.setPageIndex(0)
                                            }
                                            disabled={
                                                !table.getCanPreviousPage()
                                            }
                                        >
                                            <ChevronsLeft className="size-3.5" />
                                        </Button>
                                        <Button
                                            variant="outline"
                                            size="icon"
                                            className="size-7"
                                            onClick={() => table.previousPage()}
                                            disabled={
                                                !table.getCanPreviousPage()
                                            }
                                        >
                                            <ChevronLeft className="size-3.5" />
                                        </Button>
                                        <Button
                                            variant="outline"
                                            size="icon"
                                            className="size-7"
                                            onClick={() => table.nextPage()}
                                            disabled={!table.getCanNextPage()}
                                        >
                                            <ChevronRight className="size-3.5" />
                                        </Button>
                                        <Button
                                            variant="outline"
                                            size="icon"
                                            className="size-7"
                                            onClick={() =>
                                                table.setPageIndex(
                                                    table.getPageCount() - 1,
                                                )
                                            }
                                            disabled={!table.getCanNextPage()}
                                        >
                                            <ChevronsRight className="size-3.5" />
                                        </Button>
                                    </div>
                                </div>
                            )}
                        </Card>
                    </TabsContent>

                    {/* ONGLET 2 : COTES D'ACQUISITION */}
                    <TabsContent
                        value="cotes"
                        className="mt-4 min-w-0 space-y-4"
                    >
                        <Card className="border-border/60 min-w-0 overflow-hidden shadow-sm">
                            <CardHeader className="flex flex-col justify-between gap-3 pb-3 sm:flex-row sm:items-center">
                                <div className="min-w-0">
                                    <CardTitle className="text-base font-semibold">
                                        Grille des Cotes d'Acquisition APC
                                    </CardTitle>
                                    <CardDescription className="text-xs">
                                        Barème appliqué sur les bulletins
                                        officiels pour traduire les notes
                                        chiffrées en cotes qualitatives.
                                    </CardDescription>
                                </div>
                                <Button
                                    size="sm"
                                    onClick={() => {
                                        setCoteFormData({
                                            code_cote: '',
                                            libelle: '',
                                            libelle_en: '',
                                            borne_minimale: 0,
                                            borne_maximale: 20,
                                            couleur: '#10B981',
                                            ordre: cotes.length + 1,
                                        });
                                        setIsCoteModalOpen(true);
                                    }}
                                    className="h-8 w-full shrink-0 gap-1.5 bg-teal-600 text-xs text-white hover:bg-teal-700 sm:w-auto"
                                >
                                    <Plus className="size-3.5 shrink-0" />
                                    Ajouter une Cote
                                </Button>
                            </CardHeader>
                            <CardContent>
                                {cotes.length === 0 ? (
                                    <div className="rounded-lg border border-sky-200 bg-sky-50 p-4 text-xs leading-relaxed text-sky-900">
                                        <div className="flex items-start gap-2.5">
                                            <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-sky-600" />
                                            <div>
                                                <p className="mb-1 font-semibold">
                                                    Barème National MINESEC par
                                                    Défaut Actif :
                                                </p>
                                                <ul className="text-muted-foreground list-inside list-disc space-y-1">
                                                    <li>
                                                        <strong>
                                                            CTBA (Compétence
                                                            Très Bien Acquise)
                                                        </strong>{' '}
                                                        : Note [18,00 - 20,00]
                                                        (Vert émeraude)
                                                    </li>
                                                    <li>
                                                        <strong>
                                                            CBA (Compétence Bien
                                                            Acquise)
                                                        </strong>{' '}
                                                        : Note [14,00 - 17,99]
                                                        (Bleu océan)
                                                    </li>
                                                    <li>
                                                        <strong>
                                                            CMA (Compétence
                                                            Moyennement Acquise)
                                                        </strong>{' '}
                                                        : Note [10,00 - 13,99]
                                                        (Ambre / Jaune)
                                                    </li>
                                                    <li>
                                                        <strong>
                                                            CNA (Compétence Non
                                                            Acquise)
                                                        </strong>{' '}
                                                        : Note [0,00 - 9,99]
                                                        (Rouge corail)
                                                    </li>
                                                </ul>
                                                <p className="mt-2 text-[11px]">
                                                    Vous pouvez ajouter
                                                    ci-dessus des cotes
                                                    alphabétiques (A, B, C, D)
                                                    si votre établissement suit
                                                    ce standard.
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="overflow-x-auto">
                                        <table className="w-full min-w-160 border-collapse text-left text-xs">
                                            <thead>
                                                {cotesTable
                                                    .getHeaderGroups()
                                                    .map((headerGroup) => (
                                                        <tr
                                                            key={headerGroup.id}
                                                            className="bg-muted/40 text-muted-foreground border-b font-semibold"
                                                        >
                                                            {headerGroup.headers.map(
                                                                (header) => (
                                                                    <th
                                                                        key={
                                                                            header.id
                                                                        }
                                                                        className="p-3"
                                                                    >
                                                                        {header.isPlaceholder
                                                                            ? null
                                                                            : flexRender(
                                                                                  header
                                                                                      .column
                                                                                      .columnDef
                                                                                      .header,
                                                                                  header.getContext(),
                                                                              )}
                                                                    </th>
                                                                ),
                                                            )}
                                                        </tr>
                                                    ))}
                                            </thead>
                                            <tbody className="divide-border/50 divide-y">
                                                {cotesTable
                                                    .getRowModel()
                                                    .rows.map((row) => (
                                                        <tr
                                                            key={row.id}
                                                            className="hover:bg-muted/30"
                                                        >
                                                            {row
                                                                .getVisibleCells()
                                                                .map((cell) => (
                                                                    <td
                                                                        key={
                                                                            cell.id
                                                                        }
                                                                        className="p-3"
                                                                    >
                                                                        {flexRender(
                                                                            cell
                                                                                .column
                                                                                .columnDef
                                                                                .cell,
                                                                            cell.getContext(),
                                                                        )}
                                                                    </td>
                                                                ))}
                                                        </tr>
                                                    ))}
                                            </tbody>
                                        </table>
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    </TabsContent>
                </Tabs>
            </div>

            {/* MODAL 1 : NOUVELLE COMPÉTENCE */}
            <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
                <DialogContent className="sm:max-w-lg">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2 text-base font-bold">
                            <Plus className="size-4 text-teal-600" />
                            Ajouter une Compétence Périodique (APC)
                        </DialogTitle>
                        <DialogDescription className="text-xs">
                            Associe une compétence officielle du programme à une
                            classe, une matière et une période.
                        </DialogDescription>
                    </DialogHeader>

                    <form
                        onSubmit={handleCreateCompetence}
                        className="space-y-3.5 py-2"
                    >
                        {/* Sélecteur de mode d'affectation si habilité (Directeur des Études / Chef de Département) */}
                        {can?.programmer_niveau && (
                            <div className="bg-muted/40 border-border/60 rounded-lg border p-1.5">
                                <label className="text-muted-foreground mb-1 block text-[11px] font-semibold tracking-wider uppercase">
                                    Périmètre de programmation
                                </label>
                                <div className="grid grid-cols-2 gap-1.5">
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setFormData({
                                                ...formData,
                                                mode: 'classe',
                                                niveau_id: '',
                                                matiere_id: '',
                                            })
                                        }
                                        className={`rounded-md px-2 py-1.5 text-xs font-semibold transition-all ${
                                            formData.mode === 'classe'
                                                ? 'bg-background text-foreground shadow-sm'
                                                : 'text-muted-foreground hover:text-foreground'
                                        }`}
                                    >
                                        Par classe spécifique
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setFormData({
                                                ...formData,
                                                mode: 'niveau',
                                                classe_id: '',
                                                matiere_id: '',
                                            })
                                        }
                                        className={`rounded-md px-2 py-1.5 text-xs font-semibold transition-all ${
                                            formData.mode === 'niveau'
                                                ? 'bg-teal-600 text-white shadow-sm'
                                                : 'text-muted-foreground hover:text-foreground'
                                        }`}
                                    >
                                        Par niveau (Toutes les classes)
                                    </button>
                                </div>
                            </div>
                        )}

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            {/* Choix de la Cible (Niveau ou Classe) */}
                            {formData.mode === 'niveau' ? (
                                <div className="min-w-0">
                                    <label className="text-foreground mb-1 block text-xs font-semibold">
                                        Niveau d'enseignement *
                                    </label>
                                    <SearchableSelect
                                        options={niveaux.map((n) => {
                                            const nbClasses =
                                                n.classes?.length ?? 0;
                                            return {
                                                value: String(n.id),
                                                label: n.nom,
                                                description: `${nbClasses} classe${nbClasses > 1 ? 's' : ''}`,
                                            };
                                        })}
                                        value={formData.niveau_id}
                                        onValueChange={(newNivId) => {
                                            setFormData({
                                                ...formData,
                                                niveau_id: newNivId,
                                                matiere_id: '',
                                            });
                                        }}
                                        placeholder="Sélectionner un niveau..."
                                        searchPlaceholder="Rechercher un niveau..."
                                        emptyMessage="Aucun niveau trouvé."
                                        className="h-9 text-xs font-normal"
                                    />
                                    {formData.niveau_id && (
                                        <p className="mt-1 text-[10px] text-teal-700">
                                            S'appliquera à :{' '}
                                            {niveaux
                                                .find(
                                                    (n) =>
                                                        String(n.id) ===
                                                        formData.niveau_id,
                                                )
                                                ?.classes?.map((c) => c.nom)
                                                .join(', ') || 'aucune classe'}
                                        </p>
                                    )}
                                </div>
                            ) : (
                                <div className="min-w-0">
                                    <label className="text-foreground mb-1 block text-xs font-semibold">
                                        Classe *
                                    </label>
                                    <SearchableSelect
                                        options={allClasses.map((c) => ({
                                            value: String(c.id),
                                            label: c.nom,
                                        }))}
                                        value={formData.classe_id}
                                        onValueChange={(newClasseId) => {
                                            let nextMatiereId =
                                                formData.matiere_id;
                                            if (
                                                newClasseId &&
                                                nextMatiereId &&
                                                classeMatieresMap
                                            ) {
                                                const allowed =
                                                    classeMatieresMap[
                                                        Number(newClasseId)
                                                    ];
                                                if (
                                                    allowed &&
                                                    !allowed.includes(
                                                        Number(nextMatiereId),
                                                    )
                                                ) {
                                                    nextMatiereId = '';
                                                }
                                            } else if (!newClasseId) {
                                                nextMatiereId = '';
                                            }
                                            setFormData({
                                                ...formData,
                                                classe_id: newClasseId,
                                                matiere_id: nextMatiereId,
                                            });
                                        }}
                                        placeholder="Sélectionner une classe..."
                                        searchPlaceholder="Rechercher une classe..."
                                        emptyMessage="Aucune classe trouvée."
                                        className="h-9 text-xs font-normal"
                                    />
                                </div>
                            )}

                            {/* Choix de la Matière via SearchableSelect */}
                            <div className="min-w-0">
                                <label className="text-foreground mb-1 block text-xs font-semibold">
                                    Matière *
                                </label>
                                <SearchableSelect
                                    disabled={
                                        formData.mode === 'niveau'
                                            ? !formData.niveau_id
                                            : !formData.classe_id
                                    }
                                    value={formData.matiere_id}
                                    onValueChange={(val) =>
                                        setFormData({
                                            ...formData,
                                            matiere_id: val,
                                        })
                                    }
                                    options={createMatiereOptions}
                                    placeholder={
                                        formData.mode === 'niveau'
                                            ? !formData.niveau_id
                                                ? "Choisir d'abord un niveau"
                                                : 'Sélectionner la discipline...'
                                            : !formData.classe_id
                                              ? "Choisir d'abord une classe"
                                              : 'Sélectionner la discipline...'
                                    }
                                    searchPlaceholder="Rechercher une matière au programme..."
                                    emptyMessage={
                                        formData.mode === 'niveau'
                                            ? !formData.niveau_id
                                                ? "Veuillez d'abord choisir un niveau"
                                                : 'Aucune matière pour ce niveau'
                                            : !formData.classe_id
                                              ? "Veuillez d'abord choisir une classe"
                                              : 'Aucune matière pour cette classe'
                                    }
                                    className="h-9 w-full min-w-0 text-xs font-normal"
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <div>
                                <label className="text-muted-foreground mb-1 block text-xs font-medium">
                                    Période (Trimestre)
                                </label>
                                <select
                                    value={formData.periode_id}
                                    onChange={(e) =>
                                        setFormData({
                                            ...formData,
                                            periode_id: e.target.value,
                                        })
                                    }
                                    className="border-input bg-background h-9 w-full rounded-md border px-3 text-xs"
                                >
                                    <option value="">Toute l'année</option>
                                    {periodes.map((p) => (
                                        <option key={p.id} value={p.id}>
                                            {p.nom}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label className="text-muted-foreground mb-1 block text-xs font-medium">
                                    Évaluation (Optionnelle)
                                </label>
                                <select
                                    value={formData.evaluation_id}
                                    onChange={(e) =>
                                        setFormData({
                                            ...formData,
                                            evaluation_id: e.target.value,
                                        })
                                    }
                                    className="border-input bg-background h-9 w-full rounded-md border px-3 text-xs"
                                >
                                    <option value="">
                                        Toutes les séquences
                                    </option>
                                    {periodes
                                        .find(
                                            (p) =>
                                                String(p.id) ===
                                                formData.periode_id,
                                        )
                                        ?.evaluations?.map((ev) => (
                                            <option key={ev.id} value={ev.id}>
                                                {ev.nom} ({ev.code})
                                            </option>
                                        ))}
                                </select>
                            </div>
                        </div>

                        <div>
                            <label className="text-foreground mb-1 block text-xs font-semibold">
                                Énoncé de la Compétence Périodique *
                            </label>
                            <Input
                                required
                                placeholder="Ex: Résoudre un problème de la vie courante faisant appel aux équations du 1er degré..."
                                value={formData.libelle_competence}
                                onChange={(e) =>
                                    setFormData({
                                        ...formData,
                                        libelle_competence: e.target.value,
                                    })
                                }
                                className="h-9 text-xs"
                            />
                        </div>

                        <div>
                            <label className="text-muted-foreground mb-1 block text-xs font-medium">
                                Description détaillée ou critères d'évaluation
                                (Optionnel)
                            </label>
                            <textarea
                                rows={3}
                                placeholder="Précisions pédagogiques, indicateurs de réussite..."
                                value={formData.description}
                                onChange={(e) =>
                                    setFormData({
                                        ...formData,
                                        description: e.target.value,
                                    })
                                }
                                className="border-input bg-background w-full rounded-md border p-2.5 text-xs"
                            />
                        </div>

                        <DialogFooter className="pt-2">
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => setIsCreateOpen(false)}
                            >
                                Annuler
                            </Button>
                            <Button
                                type="submit"
                                size="sm"
                                className="bg-teal-600 text-white hover:bg-teal-700"
                            >
                                Enregistrer
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* MODAL 2 : MODIFIER UNE COMPÉTENCE */}
            <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2 text-base font-bold">
                            <Edit2 className="size-4 text-blue-600" />
                            Modifier la Compétence
                        </DialogTitle>
                    </DialogHeader>

                    <form
                        onSubmit={handleUpdateCompetence}
                        className="space-y-3.5 py-2"
                    >
                        <div>
                            <label className="text-foreground mb-1 block text-xs font-semibold">
                                Énoncé de la Compétence *
                            </label>
                            <Input
                                required
                                value={formData.libelle_competence}
                                onChange={(e) =>
                                    setFormData({
                                        ...formData,
                                        libelle_competence: e.target.value,
                                    })
                                }
                                className="h-9 text-xs"
                            />
                        </div>

                        <div>
                            <label className="text-muted-foreground mb-1 block text-xs font-medium">
                                Description
                            </label>
                            <textarea
                                rows={3}
                                value={formData.description}
                                onChange={(e) =>
                                    setFormData({
                                        ...formData,
                                        description: e.target.value,
                                    })
                                }
                                className="border-input bg-background w-full rounded-md border p-2.5 text-xs"
                            />
                        </div>

                        <DialogFooter className="pt-2">
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => setIsEditOpen(false)}
                            >
                                Annuler
                            </Button>
                            <Button
                                type="submit"
                                size="sm"
                                className="bg-blue-600 text-white hover:bg-blue-700"
                            >
                                Mettre à jour
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* MODAL 3 : TRANSFERT & DUPLICATION INTER-CLASSES */}
            <Dialog open={isTransferOpen} onOpenChange={setIsTransferOpen}>
                <DialogContent className="sm:max-w-lg">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2 text-base font-bold">
                            <Copy className="size-4 text-teal-600" />
                            Duplication Inter-Classes des Compétences APC
                        </DialogTitle>
                        <DialogDescription className="text-xs">
                            Copiez instantanément toutes les compétences d'une
                            classe source vers une ou plusieurs classes
                            parallèles (ex: de 6e A vers 6e B, 6e C).
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={handleTransfer} className="space-y-4 py-2">
                        <div className="min-w-0">
                            <label className="text-foreground mb-1 block text-xs font-semibold">
                                Classe Source (Modèle) *
                            </label>
                            <SearchableSelect
                                options={allClasses.map((c) => ({
                                    value: String(c.id),
                                    label: c.nom,
                                }))}
                                value={transferData.classe_source_id}
                                onValueChange={(v) =>
                                    setTransferData({
                                        ...transferData,
                                        classe_source_id: v,
                                    })
                                }
                                placeholder="Sélectionner la classe source..."
                                searchPlaceholder="Rechercher une classe source..."
                                emptyMessage="Aucune classe trouvée."
                                className="h-9 text-xs font-medium"
                            />
                        </div>

                        <div>
                            <label className="text-muted-foreground mb-1 block text-xs font-medium">
                                Période concernée
                            </label>
                            <select
                                value={transferData.periode_id}
                                onChange={(e) =>
                                    setTransferData({
                                        ...transferData,
                                        periode_id: e.target.value,
                                    })
                                }
                                className="border-input bg-background h-9 w-full rounded-md border px-3 text-xs"
                            >
                                <option value="">Toutes les périodes</option>
                                {periodes.map((p) => (
                                    <option key={p.id} value={p.id}>
                                        {p.nom}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label className="text-foreground mb-1.5 block text-xs font-semibold">
                                Classes Cibles (Cocher les classes à alimenter)
                                *
                            </label>
                            <div className="divide-border/40 bg-muted/20 max-h-48 space-y-1.5 divide-y overflow-y-auto rounded-md border p-3">
                                {allClasses
                                    .filter(
                                        (c) =>
                                            String(c.id) !==
                                            transferData.classe_source_id,
                                    )
                                    .map((c) => {
                                        const isChecked =
                                            transferData.classes_cibles_ids.includes(
                                                c.id,
                                            );
                                        return (
                                            <label
                                                key={c.id}
                                                className="text-foreground flex cursor-pointer items-center gap-2 pt-1.5 text-xs font-medium hover:text-teal-600"
                                            >
                                                <Checkbox
                                                    checked={isChecked}
                                                    onCheckedChange={(
                                                        checked,
                                                    ) => {
                                                        if (checked) {
                                                            setTransferData({
                                                                ...transferData,
                                                                classes_cibles_ids:
                                                                    [
                                                                        ...transferData.classes_cibles_ids,
                                                                        c.id,
                                                                    ],
                                                            });
                                                        } else {
                                                            setTransferData({
                                                                ...transferData,
                                                                classes_cibles_ids:
                                                                    transferData.classes_cibles_ids.filter(
                                                                        (id) =>
                                                                            id !==
                                                                            c.id,
                                                                    ),
                                                            });
                                                        }
                                                    }}
                                                />
                                                <span>{c.nom}</span>
                                            </label>
                                        );
                                    })}
                            </div>
                        </div>

                        <div className="flex items-center gap-2 rounded-md border border-amber-200 bg-amber-50 p-2.5">
                            <Checkbox
                                id="ecraser"
                                checked={transferData.ecraser_existant}
                                onCheckedChange={(c) =>
                                    setTransferData({
                                        ...transferData,
                                        ecraser_existant: !!c,
                                    })
                                }
                            />
                            <label
                                htmlFor="ecraser"
                                className="cursor-pointer text-xs text-amber-900"
                            >
                                Écraser et remplacer les compétences existantes
                                dans les classes cibles
                            </label>
                        </div>

                        <DialogFooter className="pt-2">
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => setIsTransferOpen(false)}
                            >
                                Annuler
                            </Button>
                            <Button
                                type="submit"
                                size="sm"
                                className="bg-teal-600 text-white hover:bg-teal-700"
                            >
                                Lancer la Duplication
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* MODAL 4 : AJOUTER / CONFIGURER UNE COTE */}
            <Dialog open={isCoteModalOpen} onOpenChange={setIsCoteModalOpen}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2 text-base font-bold">
                            <SlidersHorizontal className="size-4 text-teal-600" />
                            Configurer une Cote d'Acquisition
                        </DialogTitle>
                        <DialogDescription className="text-xs">
                            Définissez le code (ex: A, B+, CTBA), les bornes de
                            notes et la couleur associée.
                        </DialogDescription>
                    </DialogHeader>

                    <form
                        onSubmit={handleSaveCote}
                        className="space-y-3.5 py-2"
                    >
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <div>
                                <label className="text-foreground mb-1 block text-xs font-semibold">
                                    Code Cote *
                                </label>
                                <Input
                                    required
                                    placeholder="Ex: A, B, CTBA..."
                                    value={coteFormData.code_cote}
                                    onChange={(e) =>
                                        setCoteFormData({
                                            ...coteFormData,
                                            code_cote:
                                                e.target.value.toUpperCase(),
                                        })
                                    }
                                    className="h-9 text-xs font-bold uppercase"
                                />
                            </div>

                            <div>
                                <label className="text-foreground mb-1 block text-xs font-semibold">
                                    Couleur du Badge *
                                </label>
                                <div className="flex items-center gap-2">
                                    <input
                                        type="color"
                                        value={coteFormData.couleur}
                                        onChange={(e) =>
                                            setCoteFormData({
                                                ...coteFormData,
                                                couleur: e.target.value,
                                            })
                                        }
                                        className="size-9 cursor-pointer rounded border p-0.5"
                                    />
                                    <Input
                                        value={coteFormData.couleur}
                                        onChange={(e) =>
                                            setCoteFormData({
                                                ...coteFormData,
                                                couleur: e.target.value,
                                            })
                                        }
                                        className="h-9 font-mono text-xs"
                                    />
                                </div>
                            </div>
                        </div>

                        <div>
                            <label className="text-foreground mb-1 block text-xs font-semibold">
                                Libellé (Français) *
                            </label>
                            <Input
                                required
                                placeholder="Ex: Compétence Parfaitement Acquise"
                                value={coteFormData.libelle}
                                onChange={(e) =>
                                    setCoteFormData({
                                        ...coteFormData,
                                        libelle: e.target.value,
                                    })
                                }
                                className="h-9 text-xs"
                            />
                        </div>

                        <div>
                            <label className="text-muted-foreground mb-1 block text-xs font-medium">
                                Libellé (Anglais / Bilingue)
                            </label>
                            <Input
                                placeholder="Ex: Mastered Competence"
                                value={coteFormData.libelle_en}
                                onChange={(e) =>
                                    setCoteFormData({
                                        ...coteFormData,
                                        libelle_en: e.target.value,
                                    })
                                }
                                className="h-9 text-xs"
                            />
                        </div>

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <div>
                                <label className="text-foreground mb-1 block text-xs font-semibold">
                                    Borne Min (Note /20) *
                                </label>
                                <Input
                                    type="number"
                                    step="0.01"
                                    min="0"
                                    max="20"
                                    required
                                    value={coteFormData.borne_minimale}
                                    onChange={(e) =>
                                        setCoteFormData({
                                            ...coteFormData,
                                            borne_minimale:
                                                parseFloat(e.target.value) || 0,
                                        })
                                    }
                                    className="h-9 text-xs"
                                />
                            </div>

                            <div>
                                <label className="text-foreground mb-1 block text-xs font-semibold">
                                    Borne Max (Note /20) *
                                </label>
                                <Input
                                    type="number"
                                    step="0.01"
                                    min="0"
                                    max="20"
                                    required
                                    value={coteFormData.borne_maximale}
                                    onChange={(e) =>
                                        setCoteFormData({
                                            ...coteFormData,
                                            borne_maximale:
                                                parseFloat(e.target.value) || 0,
                                        })
                                    }
                                    className="h-9 text-xs"
                                />
                            </div>
                        </div>

                        <DialogFooter className="pt-2">
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => setIsCoteModalOpen(false)}
                            >
                                Annuler
                            </Button>
                            <Button
                                type="submit"
                                size="sm"
                                className="bg-teal-600 text-white hover:bg-teal-700"
                            >
                                Sauvegarder la Cote
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </>
    );
}

/**
 * Configuration du layout applicatif et du fil d'Ariane.
 */
CompetencesIndex.layout = {
    breadcrumbs: [
        {
            title: 'Administration',
            href: '/administration',
        },
        {
            title: 'Pédagogie & Évaluations',
            href: '/administration/notes',
        },
        {
            title: 'Compétences APC & Cotes',
            href: '/administration/pedagogie/competences',
        },
    ],
};
