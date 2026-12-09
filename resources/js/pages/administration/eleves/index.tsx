import { useState, useMemo, useEffect } from 'react';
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
    GraduationCap,
    Plus,
    UserCheck,
    ArrowRightLeft,
    FileSpreadsheet,
    Search,
    Users,
    User,
    Phone,
    School,
    MoreHorizontal,
    Eye,
    Edit3,
    Trash2,
    CheckCircle2,
    Clock,
    Ban,
    AlertTriangle,
    ChevronLeft,
    ChevronRight,
    ChevronsLeft,
    ChevronsRight,
    FileText,
    Wallet,
    CreditCard,
    Download,
    Printer,
    RotateCcw,
    GitMerge,
} from 'lucide-react';
import {
    SearchableSelect,
    type SearchableOption,
} from '@/components/ui/searchable-select';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter,
} from '@/components/ui/dialog';
import { toast } from 'sonner';
import { formatDate } from '@/lib/utils';

import { EditEleveModal } from './modals/edit-eleve-modal';
import { EleveAvatar } from '@/components/eleves/eleve-avatar';
import { ReinscriptionModal } from './modals/reinscription-modal';
import { TransfertModal } from './modals/transfert-modal';
import { EleveDetailDrawer } from './modals/eleve-detail-drawer';
import { ImportCsvModal } from './modals/import-csv-modal';
import { ImprimerListesModal } from './modals/imprimer-listes-modal';

import type {
    Inscription,
    Eleve,
    EtablissementRef,
    AnneeScolaireRef,
    EleveStats,
} from '@/types/eleve';

/**
 * Propriétés reçues par la page Élèves depuis le contrôleur Laravel.
 */
interface ElevesPageProps {
    inscriptions: Inscription[];
    anneesScolaires: AnneeScolaireRef[];
    selectedAnneeId: number;
    etablissements: EtablissementRef[];
    stats: EleveStats;
    filters: {
        etablissement_id?: string;
        cycle_id?: string;
        niveau_id?: string;
        classe_id?: string;
        statut?: string;
        is_redoublant?: string;
        sexe?: string;
        search?: string;
    };
    can: {
        eleves_create: boolean;
        eleves_edit: boolean;
        eleves_delete: boolean;
        eleves_merge?: boolean;
        inscriptions_manage: boolean;
        inscriptions_transfer: boolean;
    };
}

/**
 * Page principale du Module 5 : Gestion des Élèves & Inscriptions (SYGES).
 * Implémentée avec TanStack Table pour le tri, la sélection groupée et la pagination.
 *
 * @param {ElevesPageProps} props
 * @returns {JSX.Element}
 */
export default function ElevesIndex({
    inscriptions,
    anneesScolaires,
    selectedAnneeId,
    etablissements,
    stats,
    filters,
    can,
}: ElevesPageProps) {
    const [editModalOpen, setEditModalOpen] = useState(false);
    const [selectedEleveForEdit, setSelectedEleveForEdit] = useState<
        (Eleve & { is_redoublant?: boolean; inscription_id?: number }) | null
    >(null);

    const [reinscriptionModalOpen, setReinscriptionModalOpen] = useState(false);
    const [transfertModalOpen, setTransfertModalOpen] = useState(false);
    const [importModalOpen, setImportModalOpen] = useState(false);
    const [imprimerModalOpen, setImprimerModalOpen] = useState(false);

    // État du tiroir de détails (resynchronisé en temps réel avec les props Inertia après édition)
    const [detailDrawerOpen, setDetailDrawerOpen] = useState(false);
    const [selectedInscriptionForDetail, setSelectedInscriptionForDetail] =
        useState<Inscription | null>(null);
    const activeDetailInscription = useMemo(() => {
        if (!selectedInscriptionForDetail) return null;
        return (
            inscriptions.find(
                (i) => i.id === selectedInscriptionForDetail.id,
            ) ?? selectedInscriptionForDetail
        );
    }, [inscriptions, selectedInscriptionForDetail]);

    // Dialogue de confirmation de suppression
    const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
    const [eleveToDelete, setEleveToDelete] = useState<Eleve | null>(null);
    const [deleting, setDeleting] = useState(false);
    const [deleteErrorMessage, setDeleteErrorMessage] = useState<string | null>(
        null,
    );

    // Sélection multiple de lignes pour le transfert
    const [rowSelection, setRowSelection] = useState<Record<string, boolean>>(
        {},
    );

    // État de tri TanStack
    const [sorting, setSorting] = useState<SortingState>([]);

    // Filtres dynamiques locaux (l'établissement est piloté par le sélecteur global d'en-tête)
    const [searchTerm, setSearchTerm] = useState(filters.search || '');
    const [selectedEtab, setSelectedEtab] = useState(
        filters.etablissement_id || '',
    );
    const [selectedClasse, setSelectedClasse] = useState(
        filters.classe_id || '',
    );
    const [selectedStatut, setSelectedStatut] = useState(filters.statut || '');
    const [selectedSexe, setSelectedSexe] = useState(filters.sexe || '');

    // Synchronise les filtres locaux lorsque le sélecteur global d'en-tête change ou après réinitialisation
    useEffect(() => {
        setSelectedEtab(filters.etablissement_id || '');
        setSelectedClasse(filters.classe_id || '');
        setSelectedStatut(filters.statut || '');
        setSelectedSexe(filters.sexe || '');
        setSearchTerm(filters.search || '');
    }, [
        filters.etablissement_id,
        filters.classe_id,
        filters.statut,
        filters.sexe,
        filters.search,
    ]);

    // Indique si au moins un critère de filtrage local ou URL est actif
    const hasActiveFilters = Boolean(
        searchTerm.trim() ||
        selectedClasse ||
        selectedStatut ||
        selectedSexe ||
        filters.cycle_id ||
        filters.niveau_id ||
        filters.is_redoublant,
    );

    // Application des filtres côté client ou navigation Inertia
    const handleFilterChange = (params: Record<string, string>) => {
        router.get(
            '/administration/eleves',
            {
                annee_scolaire_id: selectedAnneeId,
                classe_id: selectedClasse,
                statut: selectedStatut,
                sexe: selectedSexe,
                search: searchTerm,
                ...params,
            },
            {
                preserveState: true,
                replace: true,
            },
        );
    };

    /**
     * Réinitialise tous les filtres locaux (recherche, classe, statut, sexe, cycle/niveau éventuels)
     * tout en conservant l'année scolaire et le campus actifs.
     */
    const handleResetFilters = () => {
        setSearchTerm('');
        setSelectedClasse('');
        setSelectedStatut('');
        setSelectedSexe('');

        router.get(
            '/administration/eleves',
            {
                annee_scolaire_id: selectedAnneeId,
            },
            {
                preserveState: true,
                replace: true,
            },
        );
    };

    // Année scolaire active sélectionnée
    const currentAnneeObj = anneesScolaires.find(
        (a) => a.id === selectedAnneeId,
    );

    // Gestion du changement de statut d'inscription
    const handleStatutChange = (
        inscriptionId: number,
        nouveauStatut: string,
    ) => {
        router.patch(
            `/administration/inscriptions/${inscriptionId}/statut`,
            {
                statut: nouveauStatut,
            },
            {
                onSuccess: () => {
                    toast.success('Statut mis à jour avec succès !');
                },
                onError: () => {
                    toast.error('Erreur lors de la mise à jour du statut.');
                },
            },
        );
    };

    /**
     * Exécute la suppression définitive de l'élève sélectionné et affiche clairement
     * les éventuels blocages d'intégrité (versements valides, notes, sanctions...) dans la modale et en toast.
     */
    const confirmDelete = () => {
        if (!eleveToDelete) return;
        setDeleting(true);
        setDeleteErrorMessage(null);
        router.delete(`/administration/eleves/${eleveToDelete.id}`, {
            preserveScroll: true,
            onSuccess: () => {
                setDeleting(false);
                setDeleteDialogOpen(false);
                setEleveToDelete(null);
                setDeleteErrorMessage(null);
                toast.success('Élève supprimé avec succès.', {
                    position: 'top-right',
                    className: 'bg-emerald-600 text-white border-none',
                });
            },
            onError: (errors) => {
                setDeleting(false);
                const message = String(
                    (errors as Record<string, string>)?.error ||
                        Object.values(errors)[0] ||
                        'Suppression impossible : cet élève est lié à des opérations actives.',
                );
                setDeleteErrorMessage(message);
                toast.error(message, {
                    position: 'top-right',
                });
            },
        });
    };

    // Définition des colonnes TanStack Table
    const columns = useMemo<ColumnDef<Inscription>[]>(
        () => [
            {
                id: 'select',
                header: ({ table }) => (
                    <Checkbox
                        checked={table.getIsAllPageRowsSelected()}
                        onCheckedChange={(value) =>
                            table.toggleAllPageRowsSelected(!!value)
                        }
                        aria-label="Tout sélectionner"
                    />
                ),
                cell: ({ row }) => (
                    <Checkbox
                        checked={row.getIsSelected()}
                        onCheckedChange={(value) => row.toggleSelected(!!value)}
                        aria-label="Sélectionner la ligne"
                    />
                ),
                enableSorting: false,
                enableHiding: false,
            },
            {
                accessorKey: 'eleve.nom',
                header: 'Élève & Identification',
                cell: ({ row }) => {
                    const insc = row.original;
                    const el = insc.eleve;
                    return (
                        <div className="flex items-center gap-3">
                            <div className="bg-primary/10 border-primary/20 flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border shadow-xs">
                                <EleveAvatar
                                    photoUrl={el.photo_url}
                                    alt={el.nom_complet}
                                />
                            </div>
                            <div className="min-w-0">
                                <button
                                    type="button"
                                    onClick={() => {
                                        setSelectedInscriptionForDetail(insc);
                                        setDetailDrawerOpen(true);
                                    }}
                                    className="text-foreground hover:text-primary block truncate text-left text-sm font-bold transition-colors"
                                >
                                    {el.nom_complet}
                                </button>
                                <div className="mt-0.5 flex items-center gap-1.5">
                                    <Badge
                                        variant="outline"
                                        className="bg-muted/30 px-1.5 py-0 font-mono text-[10px]"
                                    >
                                        {el.matricule}
                                    </Badge>
                                    {el.matricule_national && (
                                        <span className="text-muted-foreground max-w-30 truncate font-mono text-[10px]">
                                            Nat: {el.matricule_national}
                                        </span>
                                    )}
                                </div>
                            </div>
                        </div>
                    );
                },
            },
            {
                accessorKey: 'eleve.sexe',
                header: 'Sexe & Âge',
                cell: ({ row }) => {
                    const el = row.original.eleve;
                    const age = el.date_naissance
                        ? Math.floor(
                              (new Date().getTime() -
                                  new Date(el.date_naissance).getTime()) /
                                  (365.25 * 24 * 60 * 60 * 1000),
                          )
                        : null;
                    return (
                        <div className="space-y-0.5 text-xs">
                            <div className="flex items-center gap-1.5">
                                <Badge
                                    variant="secondary"
                                    className={`px-1.5 py-0 text-[10px] font-semibold ${
                                        el.sexe === 'F'
                                            ? 'border border-rose-200 bg-rose-50 text-rose-700'
                                            : el.sexe === 'M'
                                              ? 'border border-blue-200 bg-blue-50 text-blue-700'
                                              : 'border border-amber-200 bg-amber-50 text-amber-700'
                                    }`}
                                >
                                    {el.sexe === 'F'
                                        ? 'Fille'
                                        : el.sexe === 'M'
                                          ? 'Garçon'
                                          : 'À compléter'}
                                </Badge>
                                {age !== null && (
                                    <span className="text-muted-foreground font-medium">
                                        {age} ans
                                    </span>
                                )}
                            </div>
                            {el.date_naissance && (
                                <span className="text-muted-foreground block truncate text-[11px]">
                                    {formatDate(el.date_naissance)}{' '}
                                    {el.lieu_naissance
                                        ? `(${el.lieu_naissance})`
                                        : ''}
                                </span>
                            )}
                        </div>
                    );
                },
            },
            {
                accessorKey: 'classe.nom',
                header: 'Classe & Établissement',
                cell: ({ row }) => {
                    const insc = row.original;
                    const cls = insc.classe;
                    return (
                        <div className="text-xs">
                            <span className="text-foreground block text-sm font-bold">
                                {cls?.nom ?? 'Non assignée'}
                            </span>
                            {/* Affichage compact : Niveau • Sigle de l'établissement */}
                            <span className="text-muted-foreground block truncate text-[11px]">
                                {cls?.niveau?.nom ? `${cls.niveau.nom} • ` : ''}
                                {insc.etablissement?.sigle ||
                                    insc.etablissement?.code ||
                                    cls?.niveau?.cycle?.section?.etablissement
                                        ?.code ||
                                    insc.etablissement?.nom ||
                                    ''}
                            </span>
                        </div>
                    );
                },
            },
            {
                accessorKey: 'eleve.telephone_parent',
                header: 'Parent / Tuteur',
                cell: ({ row }) => {
                    const el = row.original.eleve;
                    return (
                        <div className="space-y-0.5 text-xs">
                            <span className="text-foreground block truncate font-medium">
                                {el.nom_tuteur ||
                                    el.nom_pere ||
                                    el.nom_mere ||
                                    'Tuteur non spécifié'}
                            </span>
                            {el.telephone_parent ? (
                                <a
                                    href={`tel:${el.telephone_parent}`}
                                    className="text-primary flex items-center gap-1 font-mono text-[11px] hover:underline"
                                >
                                    <Phone className="size-3" />
                                    {el.telephone_parent}
                                </a>
                            ) : (
                                <span className="text-muted-foreground text-[11px]">
                                    Aucun numéro
                                </span>
                            )}
                        </div>
                    );
                },
            },
            {
                accessorKey: 'is_redoublant',
                header: 'Régime',
                cell: ({ row }) => {
                    const isRedoublant = row.original.is_redoublant;
                    return (
                        <Badge
                            variant="outline"
                            className={`text-[10px] font-semibold ${
                                isRedoublant
                                    ? 'border-amber-300 bg-amber-50 text-amber-800'
                                    : 'border-zinc-200 bg-zinc-50 text-zinc-700'
                            }`}
                        >
                            {isRedoublant ? 'Redoublant' : 'Nouveau'}
                        </Badge>
                    );
                },
            },
            {
                accessorKey: 'statut',
                header: 'Statut Inscription',
                cell: ({ row }) => {
                    const statut = row.original.statut;
                    const statusMap: Record<
                        string,
                        { label: string; className: string }
                    > = {
                        validee: {
                            label: 'Validée',
                            className:
                                'bg-emerald-500/15 text-emerald-700 border-emerald-300',
                        },
                        en_attente: {
                            label: 'En attente',
                            className:
                                'bg-amber-500/15 text-amber-700 border-amber-300',
                        },
                        suspendue: {
                            label: 'Suspendue',
                            className:
                                'bg-rose-500/15 text-rose-700 border-rose-300',
                        },
                        exclu: {
                            label: 'Exclu',
                            className:
                                'bg-red-700/15 text-red-800 border-red-400',
                        },
                        transfere: {
                            label: 'Transféré',
                            className:
                                'bg-blue-500/15 text-blue-700 border-blue-300',
                        },
                    };
                    const config = statusMap[statut] || {
                        label: statut,
                        className: 'bg-muted text-muted-foreground',
                    };

                    return (
                        <Badge
                            variant="outline"
                            className={`border px-2 py-0.5 text-[11px] font-bold ${config.className}`}
                        >
                            {config.label}
                        </Badge>
                    );
                },
            },
            {
                id: 'actions',
                header: () => <span className="block text-right">Actions</span>,
                cell: ({ row }) => {
                    const insc = row.original;
                    const el = insc.eleve;

                    return (
                        <div className="flex items-center justify-end gap-1">
                            <Button
                                variant="ghost"
                                size="icon"
                                className="size-8"
                                onClick={() => {
                                    setSelectedInscriptionForDetail(insc);
                                    setDetailDrawerOpen(true);
                                }}
                                title="Fiche complète"
                            >
                                <Eye className="text-muted-foreground hover:text-foreground size-4" />
                            </Button>

                            {can.eleves_edit && (
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    className="size-8"
                                    onClick={() => {
                                        setSelectedEleveForEdit({
                                            ...el,
                                            is_redoublant: Boolean(
                                                insc.is_redoublant,
                                            ),
                                            inscription_id: insc.id,
                                        });
                                        setEditModalOpen(true);
                                    }}
                                    title="Modifier"
                                >
                                    <Edit3 className="text-muted-foreground hover:text-primary size-4" />
                                </Button>
                            )}

                            {can.inscriptions_manage && (
                                <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            className="size-8"
                                        >
                                            <MoreHorizontal className="size-4" />
                                        </Button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent
                                        align="end"
                                        className="w-48"
                                    >
                                        <DropdownMenuLabel className="text-xs">
                                            Changer de statut
                                        </DropdownMenuLabel>
                                        {insc.statut !== 'validee' && (
                                            <DropdownMenuItem
                                                onClick={() =>
                                                    handleStatutChange(
                                                        insc.id,
                                                        'validee',
                                                    )
                                                }
                                                className="gap-2"
                                            >
                                                <CheckCircle2 className="size-4 text-emerald-600" />
                                                Valider l'inscription
                                            </DropdownMenuItem>
                                        )}
                                        {insc.statut !== 'suspendue' && (
                                            <DropdownMenuItem
                                                onClick={() =>
                                                    handleStatutChange(
                                                        insc.id,
                                                        'suspendue',
                                                    )
                                                }
                                                className="gap-2"
                                            >
                                                <Clock className="size-4 text-amber-600" />
                                                Suspendre temporairement
                                            </DropdownMenuItem>
                                        )}
                                        {insc.statut !== 'exclu' && (
                                            <DropdownMenuItem
                                                onClick={() =>
                                                    handleStatutChange(
                                                        insc.id,
                                                        'exclu',
                                                    )
                                                }
                                                className="text-destructive gap-2"
                                            >
                                                <Ban className="size-4" />
                                                Marquer Exclu
                                            </DropdownMenuItem>
                                        )}

                                        <DropdownMenuSeparator />
                                        <DropdownMenuLabel className="text-xs font-bold text-slate-500">
                                            États Imprimables Officiels
                                        </DropdownMenuLabel>
                                        <DropdownMenuItem
                                            onClick={() =>
                                                window.open(
                                                    `/administration/documents/certificat-scolarite/${insc.id}`,
                                                    '_blank',
                                                )
                                            }
                                            className="cursor-pointer gap-2 font-medium"
                                        >
                                            <FileText className="size-4 text-teal-600" />
                                            Certificat de Scolarité (PDF)
                                        </DropdownMenuItem>
                                        <DropdownMenuItem
                                            onClick={() =>
                                                window.open(
                                                    `/administration/eleves/${insc.id}/carte-scolaire-pdf`,
                                                    '_blank',
                                                )
                                            }
                                            className="cursor-pointer gap-2 font-medium"
                                        >
                                            <CreditCard className="size-4 text-sky-600" />
                                            Carte Scolaire (Badge PDF)
                                        </DropdownMenuItem>
                                        <DropdownMenuItem
                                            onClick={() =>
                                                window.open(
                                                    `/administration/documents/certificat-radiation/${insc.id}`,
                                                    '_blank',
                                                )
                                            }
                                            className="cursor-pointer gap-2 font-medium"
                                        >
                                            <FileText className="size-4 text-rose-600" />
                                            Certificat de Radiation (PDF)
                                        </DropdownMenuItem>
                                        <DropdownMenuItem
                                            onClick={() =>
                                                window.open(
                                                    `/administration/documents/situation-financiere/${insc.id}`,
                                                    '_blank',
                                                )
                                            }
                                            className="cursor-pointer gap-2 font-medium"
                                        >
                                            <Wallet className="size-4 text-emerald-600" />
                                            Situation Financière (PDF)
                                        </DropdownMenuItem>

                                        {can.eleves_delete && (
                                            <>
                                                <DropdownMenuSeparator />
                                                <DropdownMenuItem
                                                    onClick={() => {
                                                        setDeleteErrorMessage(
                                                            null,
                                                        );
                                                        setEleveToDelete(el);
                                                        setDeleteDialogOpen(
                                                            true,
                                                        );
                                                    }}
                                                    className="text-destructive gap-2"
                                                >
                                                    <Trash2 className="size-4" />
                                                    Supprimer l'élève
                                                </DropdownMenuItem>
                                            </>
                                        )}
                                    </DropdownMenuContent>
                                </DropdownMenu>
                            )}
                        </div>
                    );
                },
            },
        ],
        [can],
    );

    // Initialisation de TanStack Table
    const table = useReactTable({
        data: inscriptions,
        columns,
        state: {
            sorting,
            rowSelection,
        },
        enableRowSelection: true,
        onRowSelectionChange: setRowSelection,
        onSortingChange: setSorting,
        getCoreRowModel: getCoreRowModel(),
        getSortedRowModel: getSortedRowModel(),
        getPaginationRowModel: getPaginationRowModel(),
        initialState: {
            pagination: {
                pageSize: 50,
            },
        },
    });

    // Élèves sélectionnés via les cases à cocher
    const selectedInscriptions = useMemo(() => {
        return table.getSelectedRowModel().rows.map((r) => r.original);
    }, [rowSelection, inscriptions]);

    // Liste des classes pour le filtre et l'impression (avec nom d'établissement si vue consolidée)
    const filterClasses = useMemo(() => {
        const list: {
            id: number;
            nom: string;
            niveauId?: number;
            niveauNom?: string;
            etabNom?: string;
        }[] = [];
        etablissements.forEach((etab) => {
            if (!selectedEtab || String(etab.id) === selectedEtab) {
                etab.sections?.forEach((s) => {
                    s.cycles?.forEach((c) => {
                        c.niveaux?.forEach((n) => {
                            n.classes?.forEach((cls) => {
                                list.push({
                                    id: cls.id,
                                    nom: cls.nom,
                                    niveauId: n.id,
                                    niveauNom: n.nom,
                                    etabNom: etab.nom,
                                });
                            });
                        });
                    });
                });
            }
        });
        return list;
    }, [etablissements, selectedEtab]);

    // Liste consolidée des niveaux scolaires (pour impression officielle par niveau)
    const filterNiveaux = useMemo(() => {
        const list: { id: number; nom: string; code?: string }[] = [];
        const seen = new Set<number>();
        etablissements.forEach((etab) => {
            if (!selectedEtab || String(etab.id) === selectedEtab) {
                etab.sections?.forEach((s) => {
                    s.cycles?.forEach((c) => {
                        c.niveaux?.forEach((n) => {
                            if (!seen.has(n.id)) {
                                seen.add(n.id);
                                list.push({
                                    id: n.id,
                                    nom: n.nom,
                                    code: n.code,
                                });
                            }
                        });
                    });
                });
            }
        });
        return list;
    }, [etablissements, selectedEtab]);

    // Options formatées pour le sélecteur avec recherche de classe
    const classeOptions: SearchableOption[] = useMemo(
        () => [
            { value: '', label: 'Toutes les classes' },
            ...filterClasses.map((cls) => ({
                value: String(cls.id),
                label: `${cls.nom} (${cls.niveauNom})`,
                group: cls.niveauNom,
                description:
                    !selectedEtab && etablissements.length > 1
                        ? cls.etabNom
                        : undefined,
            })),
        ],
        [filterClasses, selectedEtab, etablissements.length],
    );

    return (
        <>
            <Head title="Gestion des Élèves & Inscriptions" />

            {/* Conteneur principal plein écran avec espacement adaptatif et débordement maîtrisé */}
            <div className="flex h-full w-full min-w-0 flex-1 flex-col gap-6 p-4 sm:p-6 lg:p-8">
                {/* En-tête de page & Année scolaire active responsive */}
                <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                    <div>
                        <div className="flex items-center gap-2.5">
                            <div className="shrink-0 rounded-xl border border-teal-100 bg-teal-50 p-2 text-teal-600">
                                <GraduationCap className="size-6" />
                            </div>
                            <div>
                                <h1 className="text-foreground text-xl font-bold tracking-tight sm:text-2xl lg:text-3xl">
                                    Élèves & Inscriptions
                                </h1>
                                <p className="text-muted-foreground mt-0.5 text-xs sm:text-sm">
                                    Base Élève Globale, admissions,
                                    réinscriptions et suivi de la scolarité.
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Sélecteur d'Année Scolaire & Boutons d'Action Principaux avec repli fluide */}
                    <div className="flex w-full flex-wrap items-center gap-2 lg:w-auto">
                        <select
                            value={selectedAnneeId}
                            onChange={(e) =>
                                handleFilterChange({
                                    annee_scolaire_id: e.target.value,
                                })
                            }
                            className="border-input bg-background focus:ring-ring h-9 rounded-md border px-3 text-xs font-semibold focus:ring-2 focus:outline-none"
                        >
                            {anneesScolaires.map((a) => {
                                const codeAnnee =
                                    a.code ||
                                    a.nom
                                        .replace(/^année\s*scolaire\s*/i, '')
                                        .trim();
                                return (
                                    <option key={a.id} value={a.id}>
                                        {codeAnnee} {a.is_current ? '★' : ''}
                                    </option>
                                );
                            })}
                        </select>

                        {can.inscriptions_manage && (
                            <>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => setImportModalOpen(true)}
                                    className="h-9 gap-1.5"
                                    title="Importer une liste d'élèves depuis un fichier CSV"
                                >
                                    <FileSpreadsheet className="size-4 text-emerald-600" />
                                    <span className="hidden sm:inline">
                                        Importer CSV
                                    </span>
                                </Button>

                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => {
                                        const params = new URLSearchParams();
                                        if (selectedAnneeId)
                                            params.append(
                                                'annee_scolaire_id',
                                                String(selectedAnneeId),
                                            );
                                        if (selectedEtab)
                                            params.append(
                                                'etablissement_id',
                                                selectedEtab,
                                            );
                                        if (selectedClasse)
                                            params.append(
                                                'classe_id',
                                                selectedClasse,
                                            );
                                        if (selectedStatut)
                                            params.append(
                                                'statut',
                                                selectedStatut,
                                            );
                                        if (selectedSexe)
                                            params.append('sexe', selectedSexe);
                                        if (searchTerm)
                                            params.append('search', searchTerm);
                                        window.open(
                                            `/administration/eleves/export-csv?${params.toString()}`,
                                            '_blank',
                                        );
                                    }}
                                    className="h-9 gap-1.5"
                                    title="Exporter la liste des élèves au format CSV (Excel)"
                                >
                                    <Download className="size-4 text-sky-600" />
                                    <span className="hidden sm:inline">
                                        Exporter CSV
                                    </span>
                                </Button>
                            </>
                        )}

                        <Button
                            variant="outline"
                            size="sm"
                            asChild
                            className="h-9 gap-1.5 border-sky-300 text-sky-700 hover:bg-sky-50"
                        >
                            <Link href="/administration/eleves/cartes-scolaires">
                                <CreditCard className="size-4 text-sky-600" />
                                <span className="hidden sm:inline">
                                    Cartes Scolaires
                                </span>
                            </Link>
                        </Button>

                        {/* Bouton d'accès direct à l'impression des listes et fiches officielles */}
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setImprimerModalOpen(true)}
                            className="h-9 cursor-pointer gap-1.5 border-teal-200 font-medium text-teal-700 hover:bg-teal-50"
                            title="Imprimer les listes d'élèves (par classe ou par niveau) et fiches d'appel (PDF)"
                        >
                            <Printer className="size-4 shrink-0 text-teal-600" />
                            <span>Listes & Fiches (PDF)</span>
                        </Button>

                        {can.eleves_merge && (
                            <Button
                                variant="outline"
                                size="sm"
                                asChild
                                className="h-9 gap-1.5 border-amber-300 text-amber-800 hover:bg-amber-50"
                                title="Détecter les élèves en doublon et fusionner deux dossiers en toute sécurité"
                            >
                                <Link href="/administration/eleves/doublons">
                                    <GitMerge className="size-4 text-amber-600" />
                                    <span className="hidden sm:inline">
                                        Doublons & Fusion
                                    </span>
                                </Link>
                            </Button>
                        )}

                        {can.inscriptions_transfer && (
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setTransfertModalOpen(true)}
                                disabled={selectedInscriptions.length === 0}
                                className="h-9 gap-1.5"
                            >
                                <ArrowRightLeft className="size-4 text-teal-600" />
                                <span>
                                    Transférer ({selectedInscriptions.length})
                                </span>
                            </Button>
                        )}

                        {can.inscriptions_manage && (
                            <Button
                                variant="secondary"
                                size="sm"
                                asChild
                                className="h-9 gap-1.5"
                            >
                                <Link href="/administration/eleves/reinscription">
                                    <UserCheck className="size-4 text-emerald-600" />
                                    <span className="hidden sm:inline">
                                        Réinscrire Ancien
                                    </span>
                                </Link>
                            </Button>
                        )}

                        {can.eleves_create && (
                            <Button size="sm" asChild className="h-9 gap-1.5">
                                <Link href="/administration/eleves/create">
                                    <Plus className="size-4" />
                                    Nouvel Élève
                                </Link>
                            </Button>
                        )}
                    </div>
                </div>

                {/* Indicateur discret de campus pour un utilisateur restreint à un seul établissement */}
                {etablissements.length === 1 ? (
                    <div className="bg-muted/40 border-border/60 flex items-center gap-2 rounded-xl border p-2.5">
                        <Badge
                            variant="outline"
                            className="bg-primary/10 text-primary border-primary/20 px-2.5 py-1 text-xs font-semibold"
                        >
                            {etablissements[0].code || 'Campus'}
                        </Badge>
                        <span className="text-foreground text-xs font-medium">
                            {etablissements[0].nom}
                        </span>
                        <span className="text-muted-foreground ml-auto text-xs">
                            (Votre campus assigné)
                        </span>
                    </div>
                ) : null}

                {/* Grille des 4 KPIs en temps réel avec responsive adaptatif */}
                <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 sm:gap-4 lg:grid-cols-4">
                    <div className="border-border/80 bg-card rounded-2xl border p-4 shadow-xs">
                        <div className="flex items-center justify-between">
                            <span className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">
                                Total Inscrits
                            </span>
                            <div className="rounded-lg bg-emerald-50 p-1.5 text-emerald-600">
                                <Users className="size-4" />
                            </div>
                        </div>
                        <div className="mt-2 flex items-baseline gap-2">
                            <span className="text-foreground text-2xl font-bold tabular-nums">
                                {stats.totalInscrits}
                            </span>
                            <Badge
                                variant="outline"
                                className="border-emerald-300 text-[10px] text-emerald-600"
                            >
                                Validés
                            </Badge>
                        </div>
                        <p className="text-muted-foreground mt-1 text-[11px]">
                            {currentAnneeObj?.nom ?? ''}
                        </p>
                    </div>

                    <div className="border-border/80 bg-card rounded-2xl border p-4 shadow-xs">
                        <div className="flex items-center justify-between">
                            <span className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">
                                Parité Filles / Garçons
                            </span>
                            <div className="rounded-lg bg-blue-50 p-1.5 text-blue-600">
                                <User className="size-4" />
                            </div>
                        </div>
                        <div className="mt-2 flex items-center justify-between">
                            <div>
                                <span className="text-base font-bold text-rose-600 tabular-nums">
                                    {stats.totalFilles} F
                                </span>
                                <span className="text-muted-foreground ml-1 text-xs">
                                    (
                                    {stats.totalInscrits > 0
                                        ? Math.round(
                                              (stats.totalFilles /
                                                  stats.totalInscrits) *
                                                  100,
                                          )
                                        : 0}
                                    %)
                                </span>
                            </div>
                            <div className="text-right">
                                <span className="text-base font-bold text-blue-600 tabular-nums">
                                    {stats.totalGarcons} G
                                </span>
                                <span className="text-muted-foreground ml-1 text-xs">
                                    (
                                    {stats.totalInscrits > 0
                                        ? Math.round(
                                              (stats.totalGarcons /
                                                  stats.totalInscrits) *
                                                  100,
                                          )
                                        : 0}
                                    %)
                                </span>
                            </div>
                        </div>
                        <div className="bg-muted mt-2 flex h-1.5 w-full overflow-hidden rounded-full">
                            <div
                                className="h-full bg-rose-500"
                                style={{
                                    width: `${stats.totalInscrits > 0 ? (stats.totalFilles / stats.totalInscrits) * 100 : 50}%`,
                                }}
                            />
                            <div
                                className="h-full bg-blue-500"
                                style={{
                                    width: `${stats.totalInscrits > 0 ? (stats.totalGarcons / stats.totalInscrits) * 100 : 50}%`,
                                }}
                            />
                        </div>
                        {Boolean(stats.totalNonDefinis) && (
                            <p className="mt-1.5 text-[10px] font-medium text-amber-600">
                                {stats.totalNonDefinis} dossier(s) à compléter
                                (sexe non défini)
                            </p>
                        )}
                    </div>

                    <div className="border-border/80 bg-card rounded-2xl border p-4 shadow-xs">
                        <div className="flex items-center justify-between">
                            <span className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">
                                Régime Scolaire
                            </span>
                            <div className="rounded-lg bg-teal-50 p-1.5 text-teal-600">
                                <School className="size-4" />
                            </div>
                        </div>
                        <div className="mt-2 flex items-baseline gap-2">
                            <span className="text-foreground text-2xl font-bold tabular-nums">
                                {stats.totalInscrits - stats.totalRedoublants}
                            </span>
                            <span className="text-muted-foreground text-xs">
                                Nouveaux
                            </span>
                            <span className="ml-auto text-xs font-semibold text-amber-600 tabular-nums">
                                {stats.totalRedoublants} Redoublant(s)
                            </span>
                        </div>
                        <p className="text-muted-foreground mt-1 text-[11px]">
                            Taux de redoublement :{' '}
                            {stats.totalInscrits > 0
                                ? Math.round(
                                      (stats.totalRedoublants /
                                          stats.totalInscrits) *
                                          100,
                                  )
                                : 0}
                            %
                        </p>
                    </div>

                    <div className="border-border/80 bg-card rounded-2xl border p-4 shadow-xs">
                        <div className="flex items-center justify-between">
                            <span className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">
                                En Attente & Non Inscrits
                            </span>
                            <div className="rounded-lg bg-amber-50 p-1.5 text-amber-600">
                                <Clock className="size-4" />
                            </div>
                        </div>
                        <div className="mt-2 flex items-baseline gap-2">
                            <span className="text-2xl font-bold text-amber-600">
                                {stats.totalEnAttente}
                            </span>
                            <span className="text-muted-foreground text-xs">
                                à valider
                            </span>
                            <span className="text-muted-foreground ml-auto text-xs font-medium">
                                {stats.nonInscritsCount} ancien(s) dispo
                            </span>
                        </div>
                        <p className="text-muted-foreground mt-1 text-[11px]">
                            Dossiers de pré-inscription
                        </p>
                    </div>
                </div>

                {/* Filtres Drill-down & Barre de recherche avec disposition responsive */}
                <div className="border-border/80 bg-card space-y-3 rounded-2xl border p-4 shadow-xs">
                    <div className="flex flex-col items-stretch gap-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3 lg:flex-nowrap">
                        {/* Barre de recherche avec largeur minimale responsive canonique (220px = 55 rem units) */}
                        <div className="relative w-full min-w-0 flex-1 sm:min-w-55">
                            <Search className="text-muted-foreground absolute top-1/2 left-3 size-4 -translate-y-1/2" />
                            <Input
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                onKeyDown={(e) =>
                                    e.key === 'Enter' &&
                                    handleFilterChange({ search: searchTerm })
                                }
                                placeholder="Rechercher par nom, prénom, matricule, téléphone du parent..."
                                className="h-9 w-full pl-9 text-xs"
                            />
                        </div>

                        {/* Filtre Classe avec recherche instantanée (filtré selon le campus actif en en-tête) */}
                        <div className="w-full min-w-0 sm:w-auto md:w-56">
                            <SearchableSelect
                                options={classeOptions}
                                value={selectedClasse}
                                onChange={(val) => {
                                    setSelectedClasse(val);
                                    handleFilterChange({ classe_id: val });
                                }}
                                placeholder="Toutes les classes"
                                searchPlaceholder="Rechercher une classe..."
                                className="h-9 w-full text-xs"
                            />
                        </div>

                        {/* Filtre Statut Inscription */}
                        <select
                            value={selectedStatut}
                            onChange={(e) => {
                                setSelectedStatut(e.target.value);
                                handleFilterChange({ statut: e.target.value });
                            }}
                            className="border-input bg-background focus:ring-ring h-9 w-full rounded-md border px-3 text-xs focus:ring-2 focus:outline-none sm:w-auto md:w-36"
                        >
                            <option value="">Tous les statuts</option>
                            <option value="validee">Validées</option>
                            <option value="en_attente">En attente</option>
                            <option value="suspendue">Suspendues</option>
                            <option value="exclu">Exclus</option>
                            <option value="transfere">Transférés</option>
                        </select>

                        {/* Filtre Sexe */}
                        <select
                            value={selectedSexe}
                            onChange={(e) => {
                                setSelectedSexe(e.target.value);
                                handleFilterChange({ sexe: e.target.value });
                            }}
                            className="border-input bg-background focus:ring-ring h-9 w-full rounded-md border px-3 text-xs focus:ring-2 focus:outline-none sm:w-auto md:w-28"
                        >
                            <option value="">Tous sexes</option>
                            <option value="M">Garçons (M)</option>
                            <option value="F">Filles (F)</option>
                            <option value="ND">Non défini (À compléter)</option>
                        </select>

                        <div className="flex w-full shrink-0 items-center gap-2 sm:w-auto">
                            <Button
                                type="button"
                                variant="secondary"
                                size="sm"
                                onClick={() => handleFilterChange({})}
                                className="h-9 flex-1 cursor-pointer px-4 sm:flex-initial"
                            >
                                Filtrer
                            </Button>

                            {/* Réinitialisation complète des critères de filtre tout en conservant année et campus */}
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={handleResetFilters}
                                disabled={!hasActiveFilters}
                                className="h-9 flex-1 cursor-pointer gap-1.5 px-3 disabled:cursor-not-allowed sm:flex-initial"
                                title="Réinitialiser tous les filtres (recherche, classe, statut, sexe)"
                            >
                                <RotateCcw className="size-3.5" />
                                <span>Réinitialiser</span>
                            </Button>
                        </div>
                    </div>
                </div>

                {/* Bandeau d'actions rapides pour la classe activement filtrée */}
                {selectedClasse && (
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-teal-200 bg-teal-50/70 p-3.5 shadow-xs">
                        <div className="flex items-center gap-2.5 text-xs font-semibold text-teal-950">
                            <div className="shrink-0 rounded-lg bg-teal-600 p-1.5 text-white shadow-xs">
                                <Printer className="size-3.5" />
                            </div>
                            <div>
                                <span>
                                    Documents officiels de la division :{' '}
                                </span>
                                <strong className="font-bold text-teal-800 underline">
                                    {filterClasses.find(
                                        (c) => String(c.id) === selectedClasse,
                                    )?.nom ?? 'Classe sélectionnée'}
                                </strong>
                            </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                            <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                className="h-8 cursor-pointer gap-1.5 border-teal-200 bg-white text-xs font-semibold text-emerald-700 shadow-xs hover:bg-teal-100"
                                onClick={() =>
                                    window.open(
                                        `/administration/documents/liste-eleves/${selectedClasse}?type=definitive&annee_id=${selectedAnneeId}`,
                                        '_blank',
                                    )
                                }
                                title="Télécharger la liste définitive officielle de cette classe"
                            >
                                <FileText className="size-3.5 text-emerald-600" />
                                <span>Liste Définitive (PDF)</span>
                            </Button>
                            <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                className="h-8 cursor-pointer gap-1.5 border-teal-200 bg-white text-xs font-semibold text-amber-700 shadow-xs hover:bg-teal-100"
                                onClick={() =>
                                    window.open(
                                        `/administration/documents/liste-eleves/${selectedClasse}?type=provisoire&annee_id=${selectedAnneeId}`,
                                        '_blank',
                                    )
                                }
                                title="Télécharger la liste provisoire de cette classe"
                            >
                                <FileText className="size-3.5 text-amber-600" />
                                <span>Liste Provisoire (PDF)</span>
                            </Button>
                            <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                className="h-8 cursor-pointer gap-1.5 border-teal-200 bg-white text-xs font-semibold text-sky-700 shadow-xs hover:bg-teal-100"
                                onClick={() =>
                                    window.open(
                                        `/administration/documents/fiche-appel/${selectedClasse}?annee_id=${selectedAnneeId}`,
                                        '_blank',
                                    )
                                }
                                title="Télécharger la fiche d'appel mensuelle d'émargement"
                            >
                                <Printer className="size-3.5 text-sky-600" />
                                <span>Fiche d'Appel (PDF)</span>
                            </Button>
                        </div>
                    </div>
                )}

                {/* TABLEAU DE DONNÉES TANSTACK TABLE */}
                <div className="border-border/80 bg-card min-w-0 overflow-hidden rounded-2xl border shadow-xs">
                    <div className="min-w-0 overflow-x-auto">
                        <table className="w-full min-w-212.5 border-collapse text-left">
                            <thead>
                                {table.getHeaderGroups().map((headerGroup) => (
                                    <tr
                                        key={headerGroup.id}
                                        className="border-border bg-muted/40 border-b"
                                    >
                                        {headerGroup.headers.map((header) => (
                                            <th
                                                key={header.id}
                                                className="text-muted-foreground px-4 py-3 text-xs font-semibold tracking-wider uppercase select-none"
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
                            <tbody className="divide-border divide-y">
                                {table.getRowModel().rows?.length ? (
                                    table.getRowModel().rows.map((row) => (
                                        <tr
                                            key={row.id}
                                            className={`hover:bg-muted/30 transition-colors ${
                                                row.getIsSelected()
                                                    ? 'bg-primary/5'
                                                    : ''
                                            }`}
                                        >
                                            {row
                                                .getVisibleCells()
                                                .map((cell) => (
                                                    <td
                                                        key={cell.id}
                                                        className="px-4 py-3 align-middle"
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
                                            className="text-muted-foreground h-32 text-center"
                                        >
                                            <div className="flex flex-col items-center justify-center gap-1.5">
                                                <Users className="text-muted-foreground/40 size-8" />
                                                <p className="text-sm font-medium">
                                                    Aucun élève trouvé
                                                </p>
                                                <p className="text-muted-foreground/70 text-xs">
                                                    Modifiez vos filtres ou
                                                    enregistrez un nouvel élève.
                                                </p>
                                            </div>
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* Pagination TanStack Table */}
                    <div className="border-border bg-muted/20 text-muted-foreground flex flex-col items-center justify-between gap-4 border-t p-4 text-xs sm:flex-row">
                        <div className="flex items-center gap-2">
                            <span>
                                {
                                    table.getFilteredSelectedRowModel().rows
                                        .length
                                }{' '}
                                sur {table.getFilteredRowModel().rows.length}{' '}
                                ligne(s) sélectionnée(s)
                            </span>
                        </div>

                        <div className="flex items-center gap-4">
                            <div className="flex items-center gap-1.5">
                                <span>Lignes par page :</span>
                                <select
                                    value={table.getState().pagination.pageSize}
                                    onChange={(e) =>
                                        table.setPageSize(
                                            Number(e.target.value),
                                        )
                                    }
                                    className="border-input bg-background h-8 rounded-md border px-2 text-xs"
                                >
                                    {[25, 50, 100, 200].map((size) => (
                                        <option key={size} value={size}>
                                            {size}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <span>
                                Page {table.getState().pagination.pageIndex + 1}{' '}
                                sur {table.getPageCount() || 1}
                            </span>

                            <div className="flex items-center gap-1">
                                <Button
                                    variant="outline"
                                    size="icon"
                                    className="size-8"
                                    onClick={() => table.setPageIndex(0)}
                                    disabled={!table.getCanPreviousPage()}
                                >
                                    <ChevronsLeft className="size-4" />
                                </Button>
                                <Button
                                    variant="outline"
                                    size="icon"
                                    className="size-8"
                                    onClick={() => table.previousPage()}
                                    disabled={!table.getCanPreviousPage()}
                                >
                                    <ChevronLeft className="size-4" />
                                </Button>
                                <Button
                                    variant="outline"
                                    size="icon"
                                    className="size-8"
                                    onClick={() => table.nextPage()}
                                    disabled={!table.getCanNextPage()}
                                >
                                    <ChevronRight className="size-4" />
                                </Button>
                                <Button
                                    variant="outline"
                                    size="icon"
                                    className="size-8"
                                    onClick={() =>
                                        table.setPageIndex(
                                            table.getPageCount() - 1,
                                        )
                                    }
                                    disabled={!table.getCanNextPage()}
                                >
                                    <ChevronsRight className="size-4" />
                                </Button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* MODALES & TIROIRS */}

            {can.eleves_edit && (
                <EditEleveModal
                    open={editModalOpen}
                    onOpenChange={setEditModalOpen}
                    eleve={selectedEleveForEdit}
                />
            )}

            {can.inscriptions_manage && (
                <ReinscriptionModal
                    open={reinscriptionModalOpen}
                    onOpenChange={setReinscriptionModalOpen}
                    etablissements={etablissements}
                    anneesScolaires={anneesScolaires}
                    selectedAnneeId={selectedAnneeId}
                />
            )}

            {can.inscriptions_transfer && (
                <TransfertModal
                    open={transfertModalOpen}
                    onOpenChange={setTransfertModalOpen}
                    inscriptions={selectedInscriptions}
                    etablissements={etablissements}
                />
            )}

            {can.inscriptions_manage && (
                <ImportCsvModal
                    open={importModalOpen}
                    onOpenChange={setImportModalOpen}
                    etablissements={etablissements}
                    anneesScolaires={anneesScolaires}
                    selectedAnneeId={selectedAnneeId}
                />
            )}

            {/* Modale d'impression officielle des listes d'élèves (par classe ou par niveau) et fiches d'appel */}
            <ImprimerListesModal
                open={imprimerModalOpen}
                onOpenChange={setImprimerModalOpen}
                classes={filterClasses}
                niveaux={filterNiveaux}
                selectedClasseId={selectedClasse}
                selectedAnneeId={selectedAnneeId}
                selectedEtabId={selectedEtab}
            />

            <EleveDetailDrawer
                open={detailDrawerOpen}
                onOpenChange={setDetailDrawerOpen}
                inscription={activeDetailInscription}
                onEdit={(el) => {
                    setSelectedEleveForEdit({
                        ...el,
                        is_redoublant: Boolean(
                            activeDetailInscription?.is_redoublant,
                        ),
                        inscription_id: activeDetailInscription?.id,
                    });
                    setEditModalOpen(true);
                }}
            />

            {/* Confirmation Dialog de suppression sécurisée */}
            <Dialog
                open={deleteDialogOpen}
                onOpenChange={(open) => {
                    setDeleteDialogOpen(open);
                    if (!open) {
                        setDeleteErrorMessage(null);
                    }
                }}
            >
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle className="text-destructive flex items-center gap-2">
                            <AlertTriangle className="size-5" />
                            Supprimer l'élève
                        </DialogTitle>
                        <DialogDescription className="space-y-2">
                            <span className="block">
                                Êtes-vous sûr de vouloir supprimer
                                définitivement l'élève{' '}
                                <strong>
                                    {eleveToDelete?.nom_complet}
                                </strong>{' '}
                                (Matricule : {eleveToDelete?.matricule}) ? Cette
                                action supprimera également son inscription de
                                l'année scolaire.
                            </span>
                            <span className="text-muted-foreground block text-[11px]">
                                Garde-fou d'intégrité : l'élève ne doit posséder
                                aucun versement valide actif, note, sanction
                                disciplinaire, bourse ou option active. Si un
                                versement a été saisi par erreur, annulez-le
                                d'abord dans Finances avant de supprimer la
                                fiche.
                            </span>
                        </DialogDescription>
                    </DialogHeader>
                    {deleteErrorMessage && (
                        <div className="border-destructive/40 bg-destructive/10 text-destructive rounded-lg border p-3 text-xs leading-relaxed font-medium">
                            {deleteErrorMessage}
                        </div>
                    )}
                    <DialogFooter className="gap-2">
                        <Button
                            variant="ghost"
                            onClick={() => setDeleteDialogOpen(false)}
                        >
                            Annuler
                        </Button>
                        <Button
                            variant="destructive"
                            disabled={deleting}
                            onClick={confirmDelete}
                        >
                            {deleting
                                ? 'Suppression...'
                                : 'Confirmer la suppression'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    );
}

/**
 * Configuration du layout et des fils d'Ariane pour la page Élèves.
 */
ElevesIndex.layout = {
    breadcrumbs: [
        {
            title: 'Administration',
            href: '/administration',
        },
        {
            title: 'Élèves & Inscriptions',
            href: '/administration/eleves',
        },
    ],
};
