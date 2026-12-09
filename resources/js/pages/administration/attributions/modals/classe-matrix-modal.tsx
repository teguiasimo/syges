import { router } from '@inertiajs/react';
import {
    flexRender,
    getCoreRowModel,
    useReactTable,
    type ColumnDef,
} from '@tanstack/react-table';
import { Layers, Save } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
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
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { truncateText } from '@/lib/utils';
import type {
    ClasseWithAttributions,
    EnseignantWithWorkload,
    MatiereNiveauRef,
} from '@/types/attribution';

/**
 * Propriétés attendues par la matrice d'attribution par classe.
 */
interface ClasseMatrixModalProps {
    classe: ClasseWithAttributions | null;
    isOpen: boolean;
    onClose: () => void;
    anneeScolaireId: number;
    enseignants: EnseignantWithWorkload[];
    matieres: { id: number; code: string; nom: string }[];
    matiereNiveaux: MatiereNiveauRef[];
}

/**
 * Ligne d'affectation dans la matrice de classe.
 */
interface MatrixRowState {
    matiere_id: number;
    code: string;
    nom: string;
    coefficient: number;
    groupe_nom: string;
    personnel_id: number | null;
    volume_horaire_reel: number;
}

/**
 * Modale de matrice d'attribution par classe (Outil principal du Censeur).
 * Permet de visualiser et de compléter en une seule vue l'ensemble des matières au programme
 * pour une classe donnée.
 */
export function ClasseMatrixModal({
    classe,
    isOpen,
    onClose,
    anneeScolaireId,
    enseignants,
    matieres: _matieres,
    matiereNiveaux,
}: ClasseMatrixModalProps) {
    const [rows, setRows] = useState<MatrixRowState[]>([]);
    const [isSubmitting, setIsSubmitting] = useState(false);

    // Construction dynamique des lignes de matières de la classe
    useEffect(() => {
        if (!classe) {
            setRows([]);
            return;
        }

        const niveauId = classe.niveau_id;
        const serie = classe.serie;

        // Matières requises pour le niveau et la série
        const relevantMatiereNiveaux = matiereNiveaux.filter((mn) => {
            return (
                mn.niveau_id === niveauId &&
                (mn.serie === 'Toutes' ||
                    mn.serie === null ||
                    mn.serie === '' ||
                    mn.serie === serie)
            );
        });

        const newRows: MatrixRowState[] = relevantMatiereNiveaux.map((mn) => {
            // Recherche si une attribution existe déjà dans cette classe
            const existingAttr = classe.attributions.find(
                (a) => a.matiere_id === mn.matiere_id,
            );

            return {
                matiere_id: mn.matiere_id,
                code: mn.matiere?.code || 'DISC',
                nom: mn.matiere?.nom || 'Matière inconnue',
                coefficient: mn.coefficient,
                groupe_nom: mn.groupe_matiere?.nom || 'Général',
                personnel_id: existingAttr ? existingAttr.personnel_id : null,
                volume_horaire_reel: existingAttr
                    ? Number(existingAttr.volume_horaire_reel)
                    : mn.coefficient >= 3
                      ? 4.0
                      : 2.0,
            };
        });

        // Tri par groupe et coefficient
        newRows.sort((a, b) => b.coefficient - a.coefficient);
        setRows(newRows);
    }, [classe, matiereNiveaux, isOpen]);

    /**
     * Modification d'un enseignant ou volume horaire dans une ligne.
     */
    const handleRowChange = useCallback(
        (
            matiereId: number,
            field: 'personnel_id' | 'volume_horaire_reel',
            value: number | null,
        ) => {
            setRows((prev) =>
                prev.map((r) => {
                    if (r.matiere_id === matiereId) {
                        return { ...r, [field]: value };
                    }
                    return r;
                }),
            );
        },
        [],
    );

    /**
     * Colonnes TanStack Table pour la matrice des matières de la classe.
     */
    const matrixColumns = useMemo<ColumnDef<MatrixRowState>[]>(
        () => [
            {
                id: 'matiere',
                header: 'Matière au programme',
                cell: ({ row }) => {
                    const r = row.original;
                    return (
                        <div className="py-0.5">
                            <div
                                className="text-foreground max-w-55 truncate text-xs font-semibold"
                                title={r.nom}
                            >
                                {truncateText(r.nom, 40)}
                            </div>
                            <div className="text-muted-foreground mt-0.5 flex items-center gap-1.5 text-[11px]">
                                <span className="bg-muted rounded border px-1 font-mono">
                                    {r.code}
                                </span>
                                <span>•</span>
                                <span className="max-w-37.5 truncate">
                                    {r.groupe_nom}
                                </span>
                            </div>
                        </div>
                    );
                },
            },
            {
                accessorKey: 'coefficient',
                header: () => <div className="text-center">Coeff</div>,
                cell: ({ row }) => (
                    <div className="text-foreground text-center text-xs font-bold">
                        {Number(row.original.coefficient).toFixed(1)}
                    </div>
                ),
            },
            {
                id: 'enseignant',
                header: 'Enseignant Affecté',
                cell: ({ row }) => {
                    const r = row.original;
                    return (
                        <div className="min-w-56">
                            <SearchableSelect
                                options={[
                                    {
                                        value: 'none',
                                        label: 'Non attribué (vacant)',
                                        group: 'Statut',
                                    },
                                    ...enseignants.map((ens) => ({
                                        value: String(ens.id),
                                        label: `${[ens.nom, ens.prenom].filter(Boolean).join(' ')} (${ens.matricule})`,
                                        description: `${ens.specialite || 'Enseignement'} • [${ens.heures_attribuees}h / ${ens.volume_horaire_hebdo}h]`,
                                        group:
                                            ens.departement?.nom ||
                                            'Corps professoral',
                                    })),
                                ]}
                                value={
                                    r.personnel_id
                                        ? String(r.personnel_id)
                                        : 'none'
                                }
                                onValueChange={(val) =>
                                    handleRowChange(
                                        r.matiere_id,
                                        'personnel_id',
                                        !val || val === 'none'
                                            ? null
                                            : Number(val),
                                    )
                                }
                                placeholder="Choisir un enseignant"
                                searchPlaceholder="Rechercher un enseignant..."
                                emptyMessage="Aucun enseignant trouvé."
                                className="bg-background h-8 text-xs font-normal"
                            />
                        </div>
                    );
                },
            },
            {
                id: 'heures',
                header: () => <div className="text-center">Heures/sem</div>,
                cell: ({ row }) => {
                    const r = row.original;
                    return (
                        <div className="text-center">
                            <Input
                                type="number"
                                step="0.5"
                                min="0"
                                max="30"
                                value={r.volume_horaire_reel}
                                onChange={(e) =>
                                    handleRowChange(
                                        r.matiere_id,
                                        'volume_horaire_reel',
                                        parseFloat(e.target.value) || 0,
                                    )
                                }
                                className="mx-auto h-8 w-20 text-center font-mono text-xs"
                            />
                        </div>
                    );
                },
            },
            {
                id: 'statut',
                header: () => <div className="text-right">Statut</div>,
                cell: ({ row }) => (
                    <div className="text-right">
                        {row.original.personnel_id ? (
                            <Badge className="border-emerald-200 bg-emerald-50 text-[10px] font-semibold text-emerald-700">
                                Pourvu
                            </Badge>
                        ) : (
                            <Badge
                                variant="outline"
                                className="border-amber-200 bg-amber-50 text-[10px] font-semibold text-amber-700"
                            >
                                Non pourvu
                            </Badge>
                        )}
                    </div>
                ),
            },
        ],
        [enseignants, handleRowChange],
    );

    const matrixTable = useReactTable({
        data: rows,
        columns: matrixColumns,
        getCoreRowModel: getCoreRowModel(),
    });

    /**
     * Soumission de l'ensemble de la grille en une seule transaction.
     */
    const handleSaveBatch = () => {
        if (!classe) return;
        setIsSubmitting(true);

        const assignments = rows.map((r) => ({
            matiere_id: r.matiere_id,
            personnel_id: r.personnel_id,
            volume_horaire_reel: r.volume_horaire_reel,
        }));

        router.post(
            `/administration/attributions/classes/${classe.id}/batch`,
            {
                annee_scolaire_id: anneeScolaireId,
                assignments,
            },
            {
                onSuccess: () => {
                    toast.success('Répartition de la classe enregistrée !', {
                        description: `Les attributions pour la classe ${classe.nom} ont été mises à jour.`,
                    });
                    setIsSubmitting(false);
                    onClose();
                },
                onError: () => {
                    toast.error(
                        "Erreur lors de l'enregistrement de la matrice",
                    );
                    setIsSubmitting(false);
                },
            },
        );
    };

    if (!classe) return null;

    // Statistiques de pourvoi de la classe
    const pourvuesCount = rows.filter((r) => r.personnel_id !== null).length;
    const totalCount = rows.length;
    const pourvoiPercent =
        totalCount > 0 ? Math.round((pourvuesCount / totalCount) * 100) : 100;

    return (
        <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="sm:max-w-4xl">
                <DialogHeader className="border-b pb-4">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex min-w-0 items-start gap-3 sm:items-center">
                            <div className="shrink-0 rounded-xl border border-teal-200 bg-teal-50 p-2.5 text-teal-600">
                                <Layers className="size-6" />
                            </div>
                            <div className="min-w-0">
                                <DialogTitle className="text-foreground flex flex-wrap items-center gap-2 text-base font-bold sm:text-xl">
                                    <span>
                                        Grille des Attributions : {classe.nom}
                                    </span>
                                    {classe.serie && (
                                        <Badge
                                            variant="outline"
                                            className="text-xs"
                                        >
                                            Série {classe.serie}
                                        </Badge>
                                    )}
                                </DialogTitle>
                                <DialogDescription className="text-muted-foreground mt-0.5 text-xs">
                                    Niveau : {classe.niveau?.nom} | Campus :{' '}
                                    {classe.niveau?.cycle?.section
                                        ?.etablissement?.nom || 'Principal'}
                                </DialogDescription>
                            </div>
                        </div>

                        {/* Taux de couverture de la classe */}
                        <div className="bg-muted/60 flex w-fit shrink-0 items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-semibold">
                            <span className="text-muted-foreground">
                                Couverture :
                            </span>
                            <span
                                className={
                                    pourvoiPercent === 100
                                        ? 'text-emerald-600'
                                        : 'text-amber-600'
                                }
                            >
                                {pourvuesCount} / {totalCount} ({pourvoiPercent}
                                %)
                            </span>
                        </div>
                    </div>
                </DialogHeader>

                {/* TABLEAU TANSTACK TABLE DES MATIÈRES AU PROGRAMME */}
                <div className="min-w-0 space-y-4 pt-2">
                    <div className="overflow-hidden rounded-lg border">
                        <Table className="min-w-170 text-xs">
                            <TableHeader className="bg-muted/50 text-muted-foreground text-[10px] font-semibold tracking-wider uppercase">
                                {matrixTable
                                    .getHeaderGroups()
                                    .map((headerGroup) => (
                                        <TableRow key={headerGroup.id}>
                                            {headerGroup.headers.map(
                                                (header) => (
                                                    <TableHead
                                                        key={header.id}
                                                        className="px-3 py-2.5"
                                                    >
                                                        {header.isPlaceholder
                                                            ? null
                                                            : flexRender(
                                                                  header.column
                                                                      .columnDef
                                                                      .header,
                                                                  header.getContext(),
                                                              )}
                                                    </TableHead>
                                                ),
                                            )}
                                        </TableRow>
                                    ))}
                            </TableHeader>
                            <TableBody>
                                {matrixTable.getRowModel().rows.length > 0 ? (
                                    matrixTable
                                        .getRowModel()
                                        .rows.map((row) => (
                                            <TableRow
                                                key={row.id}
                                                className="hover:bg-muted/30 transition-colors"
                                            >
                                                {row
                                                    .getVisibleCells()
                                                    .map((cell) => (
                                                        <TableCell
                                                            key={cell.id}
                                                            className="px-3 py-2.5"
                                                        >
                                                            {flexRender(
                                                                cell.column
                                                                    .columnDef
                                                                    .cell,
                                                                cell.getContext(),
                                                            )}
                                                        </TableCell>
                                                    ))}
                                            </TableRow>
                                        ))
                                ) : (
                                    <TableRow>
                                        <TableCell
                                            colSpan={matrixColumns.length}
                                            className="text-muted-foreground h-20 text-center"
                                        >
                                            Aucune matière configurée pour ce
                                            niveau.
                                        </TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </div>
                </div>

                <DialogFooter className="gap-2 border-t pt-4">
                    <Button
                        type="button"
                        variant="outline"
                        onClick={onClose}
                        className="w-full cursor-pointer sm:w-auto"
                    >
                        Annuler
                    </Button>
                    <Button
                        type="button"
                        onClick={handleSaveBatch}
                        disabled={isSubmitting}
                        className="w-full cursor-pointer bg-teal-600 font-semibold text-white hover:bg-teal-700 sm:w-auto"
                    >
                        <Save className="mr-1.5 size-4" />
                        {isSubmitting
                            ? 'Enregistrement en cours...'
                            : 'Enregistrer la répartition'}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
