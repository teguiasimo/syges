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
    Wallet,
    TrendingDown,
    TrendingUp,
    Scale,
    FileSpreadsheet,
    Plus,
    Printer,
    Edit2,
    Trash2,
    Search,
    ArrowLeft,
    Tag,
    ChevronLeft,
    ChevronRight,
    ChevronsLeft,
    ChevronsRight,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { toast } from 'sonner';
import { SearchableSelect } from '@/components/ui/searchable-select';
import { formatDate, formatDateForInput } from '@/lib/utils';
import type {
    DepenseItem,
    CategorieDepenseItem,
    CaisseRef,
    FinanceDepenseStats,
    ModeReglement,
    StatutDepense,
} from '@/types/depense';
import type { EtablissementRef, AnneeScolaireRef } from '@/types/eleve';
import GenerateurEtatsFinanciersModal from '../modals/generateur-etats-modal';

/**
 * Propriétés passées par le contrôleur DepenseController.
 */
interface DepensesPageProps {
    depenses: DepenseItem[];
    categories: CategorieDepenseItem[];
    caisses: CaisseRef[];
    stats: FinanceDepenseStats;
    etablissements: EtablissementRef[];
    selectedEtabId: number;
    selectedAnneeId: number;
    isSuperAdmin?: boolean;
    anneesScolaires: AnneeScolaireRef[];
    filters: {
        etablissement_id?: string;
        annee_scolaire_id?: string;
        caisse_id?: string;
        categorie_depense_id?: string;
        statut?: string;
        search?: string;
    };
    can?: {
        view?: boolean;
        create?: boolean;
        edit?: boolean;
        delete?: boolean;
        bilan?: boolean;
        categories?: boolean;
    };
}

/**
 * Page principale de gestion des Dépenses, Charges et Fiches de Décharge (Phase 1).
 *
 * Fonctionnalités :
 * - Suivi de l'ensemble des décaissements et imputations budgétaires.
 * - Génération certifiée des Fiches de Décharge / Bons de décaissement de caisse.
 * - Suivi du solde net d'exploitation (Recettes vs Dépenses) et édition du Bilan Financier.
 */
export default function DepensesIndex({
    depenses,
    categories,
    caisses,
    stats,
    etablissements,
    selectedEtabId,
    selectedAnneeId,
    isSuperAdmin = false,
    anneesScolaires,
    filters,
    can,
}: DepensesPageProps) {
    const [selectedEtab] = useState<number>(selectedEtabId);
    const [selectedAnnee] = useState<number>(selectedAnneeId);
    const [selectedCaisse, setSelectedCaisse] = useState<string>(
        filters.caisse_id || '',
    );
    const [selectedCategorie, setSelectedCategorie] = useState<string>(
        filters.categorie_depense_id || '',
    );
    const [selectedStatut, setSelectedStatut] = useState<string>(
        filters.statut || '',
    );
    const [searchTerm, setSearchTerm] = useState<string>(filters.search || '');

    // États des dialogues
    const [isCreateOpen, setIsCreateOpen] = useState<boolean>(false);
    const [, setIsEditOpen] = useState<boolean>(false);
    const [isCategoryModalOpen, setIsCategoryModalOpen] =
        useState<boolean>(false);
    const [isBilanModalOpen, setIsBilanModalOpen] = useState<boolean>(false);
    const [, setEditingDepense] = useState<DepenseItem | null>(null);

    // Droits d'accès résolus côté serveur
    const canCreate = can?.create ?? true;
    const canEdit = can?.edit ?? true;
    const canDelete = can?.delete ?? true;
    const canBilan = can?.bilan ?? true;
    const canCategories = can?.categories ?? true;

    const currentAnneeObj = useMemo(
        () =>
            anneesScolaires.find((a) => a.id === selectedAnnee) ??
            anneesScolaires[0] ??
            null,
        [anneesScolaires, selectedAnnee],
    );
    const currentEtabObj = useMemo(
        () =>
            etablissements.find((e) => e.id === selectedEtab) ??
            etablissements[0] ??
            null,
        [etablissements, selectedEtab],
    );

    // Formulaire de dépense
    const [formData, setFormData] = useState({
        caisse_id: caisses[0]?.id ? String(caisses[0].id) : '',
        categorie_depense_id: categories[0]?.id ? String(categories[0].id) : '',
        beneficiaire: '',
        montant: '',
        date_depense: formatDateForInput(new Date()),
        motif: '',
        mode_reglement: 'especes' as ModeReglement,
        reference_paiement: '',
        statut: 'validee' as StatutDepense,
    });

    // Formulaire de catégorie
    const [catFormData, setCatFormData] = useState({
        code: '',
        nom: '',
        description: '',
        couleur: '#64748b',
    });

    // Filtrage dynamique
    const handleFilterChange = (params: Record<string, string | number>) => {
        router.get(
            '/administration/finances/depenses',
            {
                etablissement_id: selectedEtab,
                annee_scolaire_id: selectedAnnee,
                caisse_id: selectedCaisse,
                categorie_depense_id: selectedCategorie,
                statut: selectedStatut,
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
     * Enregistre une nouvelle dépense.
     */
    const handleCreateDepense = (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.caisse_id || !formData.categorie_depense_id) {
            toast.error(
                'Veuillez sélectionner une caisse et une catégorie budgétaire.',
                {
                    position: 'top-right',
                },
            );
            return;
        }
        router.post(
            '/administration/finances/depenses',
            {
                etablissement_id: selectedEtab,
                annee_scolaire_id: selectedAnnee,
                caisse_id: formData.caisse_id,
                categorie_depense_id: formData.categorie_depense_id,
                beneficiaire: formData.beneficiaire,
                montant: parseFloat(formData.montant),
                date_depense: formData.date_depense,
                motif: formData.motif,
                mode_reglement: formData.mode_reglement,
                reference_paiement: formData.reference_paiement || null,
                statut: formData.statut,
            },
            {
                onSuccess: () => {
                    setIsCreateOpen(false);
                    setFormData({
                        caisse_id: caisses[0]?.id ? String(caisses[0].id) : '',
                        categorie_depense_id: categories[0]?.id
                            ? String(categories[0].id)
                            : '',
                        beneficiaire: '',
                        montant: '',
                        date_depense: formatDateForInput(new Date()),
                        motif: '',
                        mode_reglement: 'especes',
                        reference_paiement: '',
                        statut: 'validee',
                    });
                    toast.success(
                        'Dépense enregistrée. Bon de décaissement prêt pour émargement.',
                        {
                            position: 'top-right',
                        },
                    );
                },
                onError: (errs) => {
                    toast.error(
                        Object.values(errs)[0] ||
                            'Erreur lors de l’enregistrement.',
                        {
                            position: 'top-right',
                        },
                    );
                },
            },
        );
    };

    /**
     * Supprime une dépense.
     */
    const handleDeleteDepense = (dep: DepenseItem) => {
        if (
            !confirm(
                `Supprimer la dépense ${dep.numero_piece} (${dep.montant} FCFA) ?`,
            )
        )
            return;

        router.delete(`/administration/finances/depenses/${dep.id}`, {
            onSuccess: () => {
                toast.success('Dépense supprimée.', {
                    position: 'top-right',
                });
            },
        });
    };

    /**
     * Enregistre une nouvelle catégorie budgétaire.
     */
    const handleCreateCategory = (e: React.FormEvent) => {
        e.preventDefault();
        router.post(
            '/administration/finances/depenses/categories',
            {
                etablissement_id: selectedEtab,
                ...catFormData,
            },
            {
                onSuccess: () => {
                    setIsCategoryModalOpen(false);
                    setCatFormData({
                        code: '',
                        nom: '',
                        description: '',
                        couleur: '#64748b',
                    });
                    toast.success('Catégorie budgétaire créée.', {
                        position: 'top-right',
                    });
                },
                onError: (errs) => {
                    toast.error(
                        Object.values(errs)[0] ||
                            'Erreur de création de catégorie.',
                        {
                            position: 'top-right',
                        },
                    );
                },
            },
        );
    };

    // Configuration TanStack Table
    const [sorting, setSorting] = useState<SortingState>([]);

    const columns: ColumnDef<DepenseItem>[] = useMemo(
        () => [
            {
                accessorKey: 'numero_piece',
                header: 'N° Pièce',
                cell: ({ row }) => (
                    <span className="text-foreground font-mono text-xs font-bold whitespace-nowrap">
                        {row.original.numero_piece}
                    </span>
                ),
            },
            {
                accessorKey: 'date_depense',
                header: 'Date',
                cell: ({ row }) => (
                    <span className="text-foreground text-xs font-medium whitespace-nowrap">
                        {formatDate(row.original.date_depense)}
                    </span>
                ),
            },
            {
                accessorKey: 'beneficiaire',
                header: 'Bénéficiaire & Motif',
                cell: ({ row }) => (
                    <div className="max-w-xs min-w-44">
                        <div className="text-foreground text-sm font-semibold">
                            {row.original.beneficiaire}
                        </div>
                        <p className="text-muted-foreground mt-0.5 line-clamp-1 text-xs">
                            {row.original.motif}
                        </p>
                    </div>
                ),
            },
            {
                accessorKey: 'categorieDepense.nom',
                header: 'Imputation Budgétaire',
                cell: ({ row }) => (
                    <Badge
                        variant="outline"
                        style={{
                            borderColor: row.original.categorieDepense?.couleur,
                        }}
                        className="text-xs font-semibold"
                    >
                        <span
                            className="mr-1.5 size-2 rounded-full"
                            style={{
                                backgroundColor:
                                    row.original.categorieDepense?.couleur ||
                                    '#64748b',
                            }}
                        />
                        {row.original.categorieDepense?.nom ||
                            'Dépenses diverses'}
                    </Badge>
                ),
            },
            {
                accessorKey: 'caisse.nom',
                header: 'Caisse',
                cell: ({ row }) => (
                    <span className="text-muted-foreground text-xs font-medium">
                        {row.original.caisse?.nom || 'Caisse Principale'}
                    </span>
                ),
            },
            {
                accessorKey: 'mode_reglement',
                header: 'Règlement',
                cell: ({ row }) => (
                    <div className="text-xs">
                        <span className="text-foreground font-medium uppercase">
                            {row.original.mode_reglement}
                        </span>
                        {row.original.reference_paiement && (
                            <div className="text-muted-foreground font-mono text-[11px]">
                                {row.original.reference_paiement}
                            </div>
                        )}
                    </div>
                ),
            },
            {
                accessorKey: 'montant',
                header: 'Montant Décaissé',
                cell: ({ row }) => (
                    <span className="font-mono text-sm font-bold whitespace-nowrap text-rose-600 tabular-nums">
                        {new Intl.NumberFormat('fr-FR').format(
                            row.original.montant,
                        )}{' '}
                        FCFA
                    </span>
                ),
            },
            {
                accessorKey: 'statut',
                header: 'Statut',
                cell: ({ row }) => {
                    const st = row.original.statut;
                    if (st === 'validee') {
                        return (
                            <Badge className="border-emerald-300 bg-emerald-100 whitespace-nowrap text-emerald-800">
                                Validée
                            </Badge>
                        );
                    }
                    if (st === 'en_attente') {
                        return (
                            <Badge className="border-amber-300 bg-amber-100 whitespace-nowrap text-amber-800">
                                En attente
                            </Badge>
                        );
                    }
                    return (
                        <Badge className="border-rose-300 bg-rose-100 whitespace-nowrap text-rose-800">
                            Annulée
                        </Badge>
                    );
                },
            },
            {
                id: 'actions',
                header: 'Actions',
                cell: ({ row }) => (
                    <div className="flex items-center gap-1.5 whitespace-nowrap">
                        <Button
                            variant="outline"
                            size="sm"
                            className="h-7 gap-1 border-teal-200 px-2 text-[11px] font-medium text-teal-700 hover:bg-teal-50"
                            onClick={() => {
                                window.open(
                                    `/administration/finances/depenses/${row.original.id}/decharge-pdf`,
                                    '_blank',
                                );
                                toast.success(
                                    'Fiche de décharge générée en PDF.',
                                    { position: 'top-right' },
                                );
                            }}
                            title="Imprimer la Fiche de Décharge (Bon de décaissement)"
                        >
                            <Printer className="size-3" />
                            Décharge (PDF)
                        </Button>

                        {canEdit && (
                            <Button
                                variant="ghost"
                                size="icon"
                                className="size-7 text-blue-600 hover:bg-blue-50 hover:text-blue-700"
                                onClick={() => {
                                    setEditingDepense(row.original);
                                    setFormData({
                                        caisse_id: String(
                                            row.original.caisse_id,
                                        ),
                                        categorie_depense_id: String(
                                            row.original.categorie_depense_id,
                                        ),
                                        beneficiaire: row.original.beneficiaire,
                                        montant: String(row.original.montant),
                                        date_depense: formatDateForInput(
                                            row.original.date_depense,
                                        ),
                                        motif: row.original.motif,
                                        mode_reglement:
                                            row.original.mode_reglement,
                                        reference_paiement:
                                            row.original.reference_paiement ||
                                            '',
                                        statut: row.original.statut,
                                    });
                                    setIsEditOpen(true);
                                }}
                                title="Modifier"
                            >
                                <Edit2 className="size-3.5" />
                            </Button>
                        )}

                        {canDelete && (
                            <Button
                                variant="ghost"
                                size="icon"
                                className="size-7 text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                                onClick={() =>
                                    handleDeleteDepense(row.original)
                                }
                                title="Supprimer"
                            >
                                <Trash2 className="size-3.5" />
                            </Button>
                        )}
                    </div>
                ),
            },
        ],
        [canDelete, canEdit],
    );

    const table = useReactTable({
        data: depenses,
        columns,
        state: { sorting },
        onSortingChange: setSorting,
        getCoreRowModel: getCoreRowModel(),
        getSortedRowModel: getSortedRowModel(),
        getPaginationRowModel: getPaginationRowModel(),
        getRowId: (row) => String(row.id),
        initialState: {
            pagination: { pageSize: 15 },
        },
    });

    /**
     * Ouvre le générateur du Bilan Financier Synthétique Entrées/Sorties filtrable par période (date_debut / date_fin).
     */
    const handlePrintBilan = () => {
        setIsBilanModalOpen(true);
    };

    return (
        <>
            <Head title="Gestion des Dépenses & Bilan Financier" />

            {/* Conteneur principal responsive adapté aux mobiles, tablettes et laptops */}
            <div className="flex h-full min-w-0 flex-1 flex-col gap-6 p-4 sm:p-6 lg:p-8">
                {/* En-tête & navigation */}
                <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
                    <div className="min-w-0">
                        <div className="mb-1 flex items-center gap-2">
                            <Button
                                variant="ghost"
                                size="sm"
                                asChild
                                className="text-muted-foreground hover:text-foreground h-8 gap-1.5 px-2 text-xs"
                            >
                                <Link href="/administration/finances">
                                    <ArrowLeft className="size-3.5 shrink-0" />
                                    Retour au Grand Livre Financier
                                </Link>
                            </Button>
                        </div>
                        <div className="flex min-w-0 items-start gap-2.5 sm:items-center">
                            <div className="shrink-0 rounded-xl bg-linear-to-br from-amber-600 to-orange-700 p-2.5 text-white shadow-md shadow-amber-500/20">
                                <Wallet className="size-6" />
                            </div>
                            <div className="min-w-0">
                                <h1 className="text-foreground text-xl font-bold tracking-tight sm:text-2xl lg:text-3xl">
                                    Gestion des Dépenses & Bilan Financier
                                </h1>
                                <p className="text-muted-foreground text-xs sm:text-sm">
                                    Suivi des sorties de caisse, bons de
                                    décaissement certifiés et compte
                                    d'exploitation synthétique.
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Actions d'ajout & Bilan */}
                    <div className="flex w-full flex-col flex-wrap gap-2 sm:w-auto sm:flex-row sm:items-center">
                        {canBilan && (
                            <Button
                                variant="outline"
                                onClick={handlePrintBilan}
                                className="h-9 w-full justify-center gap-2 border-teal-300 text-xs font-semibold text-teal-700 hover:bg-teal-50 sm:w-auto"
                            >
                                <FileSpreadsheet className="size-3.5 shrink-0" />
                                Bilan Entrées/Sorties Filtré (PDF)
                            </Button>
                        )}
                        {canCategories && (
                            <Button
                                variant="outline"
                                onClick={() => {
                                    setCatFormData({
                                        code: `CHG-${categories.length + 1}`,
                                        nom: '',
                                        description: '',
                                        couleur: '#0284c7',
                                    });
                                    setIsCategoryModalOpen(true);
                                }}
                                className="border-border text-foreground hover:bg-muted h-9 w-full justify-center gap-2 text-xs font-semibold sm:w-auto"
                            >
                                <Tag className="size-3.5 shrink-0" />
                                Nouvelle Catégorie
                            </Button>
                        )}
                        {canCreate && (
                            <Button
                                onClick={() => {
                                    setFormData({
                                        caisse_id: caisses[0]?.id
                                            ? String(caisses[0].id)
                                            : '',
                                        categorie_depense_id: categories[0]?.id
                                            ? String(categories[0].id)
                                            : '',
                                        beneficiaire: '',
                                        montant: '',
                                        date_depense: formatDateForInput(
                                            new Date(),
                                        ),
                                        motif: '',
                                        mode_reglement: 'especes',
                                        reference_paiement: '',
                                        statut: 'validee',
                                    });
                                    setIsCreateOpen(true);
                                }}
                                className="h-9 w-full justify-center gap-2 bg-rose-600 text-xs font-semibold text-white shadow-sm hover:bg-rose-700 sm:w-auto"
                            >
                                <Plus className="size-4 shrink-0" />
                                Enregistrer une Dépense
                            </Button>
                        )}
                    </div>
                </div>

                {/* Cartes KPI Synthèse Entrées vs Sorties */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-4">
                    <Card className="border-border/60 shadow-sm">
                        <CardContent className="flex items-start justify-between gap-2 p-4 sm:items-center">
                            <div className="min-w-0 flex-1">
                                <p className="text-muted-foreground text-xs font-medium">
                                    Total Recettes Encaissées
                                </p>
                                <h3 className="mt-0.5 font-mono text-lg leading-tight font-bold tracking-tight wrap-break-word text-blue-600 tabular-nums sm:text-xl 2xl:text-2xl">
                                    {new Intl.NumberFormat('fr-FR').format(
                                        stats.total_recettes,
                                    )}
                                </h3>
                                <p className="text-muted-foreground text-[10px]">
                                    Scolarité + Divers
                                </p>
                            </div>
                            <div className="shrink-0 rounded-lg bg-blue-100 p-2.5 text-blue-700">
                                <TrendingUp className="size-5" />
                            </div>
                        </CardContent>
                    </Card>

                    <Card className="border-border/60 shadow-sm">
                        <CardContent className="flex items-start justify-between gap-2 p-4 sm:items-center">
                            <div className="min-w-0 flex-1">
                                <p className="text-muted-foreground text-xs font-medium">
                                    Total Dépenses Décaissées
                                </p>
                                <h3 className="mt-0.5 font-mono text-lg leading-tight font-bold tracking-tight wrap-break-word text-rose-600 tabular-nums sm:text-xl 2xl:text-2xl">
                                    {new Intl.NumberFormat('fr-FR').format(
                                        stats.total_depenses,
                                    )}
                                </h3>
                                <p className="text-muted-foreground text-[10px]">
                                    {stats.nb_depenses} opération(s)
                                </p>
                            </div>
                            <div className="shrink-0 rounded-lg bg-rose-100 p-2.5 text-rose-700">
                                <TrendingDown className="size-5" />
                            </div>
                        </CardContent>
                    </Card>

                    <Card className="border-border/60 shadow-sm">
                        <CardContent className="flex items-start justify-between gap-2 p-4 sm:items-center">
                            <div className="min-w-0 flex-1">
                                <p className="text-muted-foreground text-xs font-medium">
                                    Résultat Net d'Exploitation
                                </p>
                                <h3
                                    className={`mt-0.5 font-mono text-lg leading-tight font-bold tracking-tight wrap-break-word tabular-nums sm:text-xl 2xl:text-2xl ${stats.solde_net >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}
                                >
                                    {new Intl.NumberFormat('fr-FR').format(
                                        stats.solde_net,
                                    )}
                                </h3>
                                <p className="text-muted-foreground text-[10px] font-semibold">
                                    {stats.solde_net >= 0
                                        ? 'Excédent budgétaire'
                                        : 'Déficit budgétaire'}
                                </p>
                            </div>
                            <div
                                className={`shrink-0 rounded-lg p-2.5 ${stats.solde_net >= 0 ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}
                            >
                                <Scale className="size-5" />
                            </div>
                        </CardContent>
                    </Card>

                    <Card className="border-border/60 shadow-sm">
                        <CardContent className="flex items-start justify-between gap-2 p-4 sm:items-center">
                            <div className="min-w-0 flex-1">
                                <p className="text-muted-foreground text-xs font-medium">
                                    Caisses Actives
                                </p>
                                <h3 className="text-foreground mt-0.5 font-mono text-lg leading-tight font-bold tracking-tight tabular-nums sm:text-xl 2xl:text-2xl">
                                    {caisses.length}
                                </h3>
                                <p className="text-muted-foreground text-[10px]">
                                    {categories.length} catégories budgétaires
                                </p>
                            </div>
                            <div className="shrink-0 rounded-lg bg-amber-100 p-2.5 text-amber-700">
                                <Wallet className="size-5" />
                            </div>
                        </CardContent>
                    </Card>
                </div>

                {/* Filtres */}
                <Card className="border-border/60 shadow-sm">
                    <CardContent className="p-4 sm:p-5">
                        <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-2 xl:grid-cols-5">
                            <div className="min-w-0">
                                <label className="text-muted-foreground mb-1 block text-xs font-medium">
                                    Caisse
                                </label>
                                <SearchableSelect
                                    value={selectedCaisse}
                                    onValueChange={(val) => {
                                        setSelectedCaisse(val);
                                        handleFilterChange({ caisse_id: val });
                                    }}
                                    options={[
                                        {
                                            value: '',
                                            label: 'Toutes les caisses',
                                        },
                                        ...caisses.map((c) => ({
                                            value: String(c.id),
                                            label: c.nom,
                                        })),
                                    ]}
                                    placeholder="Toutes les caisses"
                                    searchPlaceholder="Rechercher une caisse..."
                                    emptyMessage="Aucune caisse trouvée pour"
                                    className="bg-background h-9 text-xs"
                                />
                            </div>

                            <div className="min-w-0">
                                <label className="text-muted-foreground mb-1 block text-xs font-medium">
                                    Catégorie Budgétaire
                                </label>
                                <SearchableSelect
                                    value={selectedCategorie}
                                    onValueChange={(val) => {
                                        setSelectedCategorie(val);
                                        handleFilterChange({
                                            categorie_depense_id: val,
                                        });
                                    }}
                                    options={[
                                        {
                                            value: '',
                                            label: 'Toutes les catégories',
                                        },
                                        ...categories.map((cat) => ({
                                            value: String(cat.id),
                                            label: cat.nom,
                                        })),
                                    ]}
                                    placeholder="Toutes les catégories"
                                    searchPlaceholder="Rechercher une catégorie..."
                                    emptyMessage="Aucune catégorie trouvée pour"
                                    className="bg-background h-9 text-xs"
                                />
                            </div>

                            <div className="min-w-0">
                                <label className="text-muted-foreground mb-1 block text-xs font-medium">
                                    Statut
                                </label>
                                <select
                                    value={selectedStatut}
                                    onChange={(e) => {
                                        setSelectedStatut(e.target.value);
                                        handleFilterChange({
                                            statut: e.target.value,
                                        });
                                    }}
                                    className="border-input bg-background h-9 w-full min-w-0 rounded-md border px-3 text-xs"
                                >
                                    <option value="">Tous les statuts</option>
                                    <option value="validee">Validée</option>
                                    <option value="en_attente">
                                        En attente
                                    </option>
                                    <option value="annulee">Annulée</option>
                                </select>
                            </div>

                            <div className="sm:col-span-2 xl:col-span-2">
                                <label className="text-muted-foreground mb-1 block text-xs font-medium">
                                    Recherche
                                </label>
                                <div className="relative">
                                    <Search className="text-muted-foreground absolute top-2.5 left-2.5 size-4" />
                                    <Input
                                        placeholder="N° Pièce, bénéficiaire, motif..."
                                        value={searchTerm}
                                        onChange={(e) =>
                                            setSearchTerm(e.target.value)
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
                <Card className="border-border/60 overflow-hidden shadow-sm">
                    <div className="overflow-x-auto">
                        <table className="w-full border-collapse text-left text-sm">
                            <thead>
                                {table.getHeaderGroups().map((headerGroup) => (
                                    <tr
                                        key={headerGroup.id}
                                        className="bg-muted/40 text-muted-foreground border-b text-xs font-semibold"
                                    >
                                        {headerGroup.headers.map((header) => (
                                            <th
                                                key={header.id}
                                                className="px-3 py-2.5 whitespace-nowrap sm:p-3.5"
                                            >
                                                {header.isPlaceholder
                                                    ? null
                                                    : flexRender(
                                                          header.column
                                                              .columnDef.header,
                                                          header.getContext(),
                                                      )}
                                            </th>
                                        ))}
                                    </tr>
                                ))}
                            </thead>
                            <tbody className="divide-border/50 divide-y">
                                {table.getRowModel().rows.length > 0 ? (
                                    table.getRowModel().rows.map((row) => (
                                        <tr
                                            key={row.id}
                                            className="hover:bg-muted/30 transition-colors"
                                        >
                                            {row
                                                .getVisibleCells()
                                                .map((cell) => (
                                                    <td
                                                        key={cell.id}
                                                        className="px-3 py-2.5 sm:p-3.5"
                                                    >
                                                        {flexRender(
                                                            cell.column
                                                                .columnDef.cell,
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
                                            className="text-muted-foreground px-4 py-12 text-center"
                                        >
                                            <div className="flex flex-col items-center justify-center gap-2">
                                                <Wallet className="text-muted-foreground/40 size-8" />
                                                <p className="text-sm font-medium">
                                                    Aucune dépense enregistrée
                                                    pour cette sélection.
                                                </p>
                                                <p className="text-xs">
                                                    Cliquez sur « Enregistrer
                                                    une Dépense » pour saisir un
                                                    décaissement de caisse.
                                                </p>
                                            </div>
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* Pagination TanStack Table responsive */}
                    {table.getPageCount() > 1 && (
                        <div className="text-muted-foreground flex flex-col items-center justify-between gap-3 border-t p-3 text-xs sm:flex-row sm:p-4">
                            <span>
                                Page {table.getState().pagination.pageIndex + 1}{' '}
                                sur {table.getPageCount()} ({depenses.length} au
                                total)
                            </span>
                            <div className="flex items-center gap-1">
                                <Button
                                    variant="outline"
                                    size="icon"
                                    className="size-7"
                                    onClick={() => table.setPageIndex(0)}
                                    disabled={!table.getCanPreviousPage()}
                                >
                                    <ChevronsLeft className="size-3.5" />
                                </Button>
                                <Button
                                    variant="outline"
                                    size="icon"
                                    className="size-7"
                                    onClick={() => table.previousPage()}
                                    disabled={!table.getCanPreviousPage()}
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
            </div>

            {/* MODAL 1 : NOUVELLE DÉPENSE */}
            <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
                <DialogContent className="sm:max-w-lg">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2 text-base font-bold">
                            <Wallet className="size-4 shrink-0 text-rose-600" />
                            Enregistrer un Décaissement / Dépense de Caisse
                        </DialogTitle>
                        <DialogDescription className="text-xs">
                            Saisie de la sortie de fonds et génération de la
                            Fiche de Décharge officielle.
                        </DialogDescription>
                    </DialogHeader>

                    <form
                        onSubmit={handleCreateDepense}
                        className="space-y-3.5 py-2"
                    >
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <div className="min-w-0">
                                <label className="text-foreground mb-1 block text-xs font-semibold">
                                    Caisse Débitée *
                                </label>
                                <SearchableSelect
                                    options={caisses.map((c) => ({
                                        value: String(c.id),
                                        label: c.nom,
                                    }))}
                                    value={formData.caisse_id}
                                    onValueChange={(v) =>
                                        setFormData({
                                            ...formData,
                                            caisse_id: v,
                                        })
                                    }
                                    placeholder="Sélectionner une caisse..."
                                    searchPlaceholder="Rechercher une caisse..."
                                    emptyMessage="Aucune caisse trouvée."
                                />
                            </div>

                            <div className="min-w-0">
                                <label className="text-foreground mb-1 block text-xs font-semibold">
                                    Catégorie Budgétaire *
                                </label>
                                <SearchableSelect
                                    options={categories.map((cat) => ({
                                        value: String(cat.id),
                                        label: cat.nom,
                                    }))}
                                    value={formData.categorie_depense_id}
                                    onValueChange={(v) =>
                                        setFormData({
                                            ...formData,
                                            categorie_depense_id: v,
                                        })
                                    }
                                    placeholder="Sélectionner une catégorie..."
                                    searchPlaceholder="Rechercher une catégorie..."
                                    emptyMessage="Aucune catégorie trouvée."
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <div>
                                <label className="text-foreground mb-1 block text-xs font-semibold">
                                    Bénéficiaire des fonds *
                                </label>
                                <Input
                                    required
                                    placeholder="Nom du prestataire, employé..."
                                    value={formData.beneficiaire}
                                    onChange={(e) =>
                                        setFormData({
                                            ...formData,
                                            beneficiaire: e.target.value,
                                        })
                                    }
                                    className="h-9 text-xs"
                                />
                            </div>

                            <div>
                                <label className="text-foreground mb-1 block text-xs font-semibold">
                                    Montant (FCFA) *
                                </label>
                                <Input
                                    type="number"
                                    min="1"
                                    required
                                    placeholder="Ex: 50000"
                                    value={formData.montant}
                                    onChange={(e) =>
                                        setFormData({
                                            ...formData,
                                            montant: e.target.value,
                                        })
                                    }
                                    className="h-9 font-mono text-xs font-bold"
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <div>
                                <label className="text-foreground mb-1 block text-xs font-semibold">
                                    Date décaissement *
                                </label>
                                <Input
                                    type="date"
                                    required
                                    value={formData.date_depense}
                                    onChange={(e) =>
                                        setFormData({
                                            ...formData,
                                            date_depense: e.target.value,
                                        })
                                    }
                                    className="h-9 text-xs"
                                />
                            </div>

                            <div>
                                <label className="text-foreground mb-1 block text-xs font-semibold">
                                    Mode de règlement *
                                </label>
                                <select
                                    value={formData.mode_reglement}
                                    onChange={(e) =>
                                        setFormData({
                                            ...formData,
                                            mode_reglement: e.target
                                                .value as ModeReglement,
                                        })
                                    }
                                    className="border-input bg-background h-9 w-full rounded-md border px-3 text-xs"
                                >
                                    <option value="especes">
                                        Espèces (Caisse)
                                    </option>
                                    <option value="virement">
                                        Virement bancaire
                                    </option>
                                    <option value="cheque">Chèque</option>
                                    <option value="orange_money">
                                        Orange Money
                                    </option>
                                    <option value="mtn_momo">
                                        MTN Mobile Money
                                    </option>
                                </select>
                            </div>
                        </div>

                        <div>
                            <label className="text-foreground mb-1 block text-xs font-semibold">
                                Motif circonstancié de la dépense *
                            </label>
                            <textarea
                                required
                                rows={2}
                                placeholder="Achat de 10 cartons de craies, vacation des enseignants d'EPS..."
                                value={formData.motif}
                                onChange={(e) =>
                                    setFormData({
                                        ...formData,
                                        motif: e.target.value,
                                    })
                                }
                                className="border-input bg-background w-full rounded-md border p-2.5 text-xs"
                            />
                        </div>

                        <div>
                            <label className="text-muted-foreground mb-1 block text-xs font-medium">
                                Référence de paiement (Optionnel)
                            </label>
                            <Input
                                placeholder="N° de chèque, transaction ID Mobile Money..."
                                value={formData.reference_paiement}
                                onChange={(e) =>
                                    setFormData({
                                        ...formData,
                                        reference_paiement: e.target.value,
                                    })
                                }
                                className="h-9 font-mono text-xs"
                            />
                        </div>

                        <DialogFooter className="pt-2">
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                className="w-full sm:w-auto"
                                onClick={() => setIsCreateOpen(false)}
                            >
                                Annuler
                            </Button>
                            <Button
                                type="submit"
                                size="sm"
                                className="w-full bg-rose-600 text-white hover:bg-rose-700 sm:w-auto"
                            >
                                Valider et Générer Décharge
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* MODAL 2 : NOUVELLE CATÉGORIE BUDGÉTAIRE */}
            <Dialog
                open={isCategoryModalOpen}
                onOpenChange={setIsCategoryModalOpen}
            >
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2 text-base font-bold">
                            <Tag className="size-4 shrink-0 text-blue-600" />
                            Nouvelle Catégorie Budgétaire
                        </DialogTitle>
                    </DialogHeader>

                    <form
                        onSubmit={handleCreateCategory}
                        className="space-y-3.5 py-2"
                    >
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <div>
                                <label className="text-foreground mb-1 block text-xs font-semibold">
                                    Code *
                                </label>
                                <Input
                                    required
                                    placeholder="Ex: CHG-EAU"
                                    value={catFormData.code}
                                    onChange={(e) =>
                                        setCatFormData({
                                            ...catFormData,
                                            code: e.target.value.toUpperCase(),
                                        })
                                    }
                                    className="h-9 font-mono text-xs font-bold"
                                />
                            </div>

                            <div>
                                <label className="text-foreground mb-1 block text-xs font-semibold">
                                    Couleur du Badge *
                                </label>
                                <div className="flex items-center gap-2">
                                    <input
                                        type="color"
                                        value={catFormData.couleur}
                                        onChange={(e) =>
                                            setCatFormData({
                                                ...catFormData,
                                                couleur: e.target.value,
                                            })
                                        }
                                        className="size-9 shrink-0 cursor-pointer rounded border p-0.5"
                                    />
                                    <Input
                                        value={catFormData.couleur}
                                        onChange={(e) =>
                                            setCatFormData({
                                                ...catFormData,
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
                                Nom de la catégorie *
                            </label>
                            <Input
                                required
                                placeholder="Ex: Eau, Électricité & Gaz"
                                value={catFormData.nom}
                                onChange={(e) =>
                                    setCatFormData({
                                        ...catFormData,
                                        nom: e.target.value,
                                    })
                                }
                                className="h-9 text-xs"
                            />
                        </div>

                        <div>
                            <label className="text-muted-foreground mb-1 block text-xs font-medium">
                                Description
                            </label>
                            <Input
                                placeholder="Factures Eneo, Camwater..."
                                value={catFormData.description}
                                onChange={(e) =>
                                    setCatFormData({
                                        ...catFormData,
                                        description: e.target.value,
                                    })
                                }
                                className="h-9 text-xs"
                            />
                        </div>

                        <DialogFooter className="pt-2">
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                className="w-full sm:w-auto"
                                onClick={() => setIsCategoryModalOpen(false)}
                            >
                                Annuler
                            </Button>
                            <Button
                                type="submit"
                                size="sm"
                                className="w-full bg-blue-600 text-white hover:bg-blue-700 sm:w-auto"
                            >
                                Créer la Catégorie
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* MODAL 3 : GÉNÉRATEUR DU BILAN ENTRÉES / SORTIES FILTRABLE PAR DATES & ÉTABLISSEMENT */}
            {canBilan && (
                <GenerateurEtatsFinanciersModal
                    open={isBilanModalOpen}
                    onOpenChange={setIsBilanModalOpen}
                    etablissements={etablissements}
                    currentEtablissementId={selectedEtab}
                    currentEtablissementNom={currentEtabObj?.nom ?? null}
                    isSuperAdmin={isSuperAdmin}
                    currentAnnee={currentAnneeObj}
                    initialType="bilan_entrees_sorties"
                    initialPreset="mois"
                    allowBilanEntreesSorties={true}
                />
            )}
        </>
    );
}

/**
 * Configuration du layout applicatif et des fils d'Ariane.
 */
DepensesIndex.layout = {
    breadcrumbs: [
        {
            title: 'Administration',
            href: '/administration',
        },
        {
            title: 'Gestion Financière & Caisse',
            href: '/administration/finances',
        },
        {
            title: 'Dépenses & Bilan Financier',
            href: '/administration/finances/depenses',
        },
    ],
};
