import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    type ColumnDef,
    type SortingState,
    flexRender,
    getCoreRowModel,
    getPaginationRowModel,
    getSortedRowModel,
    useReactTable,
} from '@tanstack/react-table';
import {
    AlertCircle,
    ArrowLeft,
    ArrowLeftRight,
    Camera,
    Check,
    CheckCircle2,
    ChevronLeft,
    ChevronRight,
    ChevronsLeft,
    ChevronsRight,
    CreditCard,
    Eye,
    FileDown,
    Globe,
    Loader2,
    PenTool,
    Printer,
    QrCode,
    RotateCw,
    Search,
    Settings2,
    Stamp,
    Users,
} from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { CarteScolaireConfigDialog } from '@/components/eleves/carte-scolaire-config-dialog';
import {
    CarteScolairePreview,
    resolveEleveDisplayMatricule,
} from '@/components/eleves/carte-scolaire-preview';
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
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { SearchableSelect } from '@/components/ui/searchable-select';
import { formatDate } from '@/lib/utils';
import type {
    AnneeScolaireRef,
    EtablissementRef,
    Inscription,
} from '@/types/eleve';

/**
 * Propriétés reçues par la page des Cartes Scolaires depuis CarteScolaireController.
 */
interface CartesScolairesPageProps {
    inscriptions: Inscription[];
    etablissements: EtablissementRef[];
    selectedEtabId: number;
    selectedAnneeId: number;
    anneesScolaires: AnneeScolaireRef[];
    canConfigureCard?: boolean;
    maxCardsPerBatch?: number;
    stats: {
        total_inscrits: number;
        total_avec_photo: number;
        total_sans_photo: number;
        taux_couverture_photo: number;
    };
    filters: {
        etablissement_id?: string;
        classe_id?: string;
        has_photo?: string;
        search?: string;
    };
}

/**
 * Page de gestion, prévisualisation fidèle au PDF, configuration (cachet, signature, couleurs)
 * et impression en planches A4 de 10 cartes scolaires SYGES (2 colonnes × 5 lignes).
 *
 * Implémente TanStack Table (`@tanstack/react-table`), les filtres hiérarchiques,
 * le format de date francophone `jj-mm-aaaa` et des toasts verts en haut à droite.
 *
 * @param {CartesScolairesPageProps} props Données filtrées des inscriptions et configuration des campus.
 * @returns {JSX.Element}
 */
export default function CartesScolairesIndex({
    inscriptions,
    etablissements,
    selectedEtabId,
    selectedAnneeId,
    anneesScolaires,
    canConfigureCard = false,
    maxCardsPerBatch = 200,
    stats,
    filters,
}: CartesScolairesPageProps) {
    const { props: pageProps } = usePage();

    // État du tri et de la sélection des lignes pour TanStack Table
    const [sorting, setSorting] = useState<SortingState>([]);
    const [rowSelection, setRowSelection] = useState<Record<string, boolean>>(
        {},
    );
    // Identifiant de l'élève affiché dans l'aperçu dynamique (se rabat sur le 1er élève filtré)
    const [previewId, setPreviewId] = useState<number | null>(null);
    // Face affichée dans le prévisualisateur ('recto' ou 'verso')
    const [cardSide, setCardSide] = useState<'recto' | 'verso'>('recto');
    // Ouverture du modal de configuration rapide (cachet, signature, portée, couleurs)
    const [configOpen, setConfigOpen] = useState<boolean>(false);
    // Face PDF en cours de génération côté serveur (évite les doubles clics et affiche un spinner)
    const [printingFace, setPrintingFace] = useState<
        'recto' | 'verso' | 'recto_verso' | null
    >(null);
    // Mise en évidence temporaire du sélecteur de classe lorsqu'un utilisateur clique sans sélection
    const [highlightClassFilter, setHighlightClassFilter] =
        useState<boolean>(false);
    const classFilterRef = useRef<HTMLDivElement | null>(null);
    const highlightTimerRef = useRef<number | null>(null);

    const hasSelectedClass = Boolean(
        filters.classe_id && filters.classe_id.trim() !== '',
    );

    // Élève actif pour l'aperçu : reste synchronisé automatiquement après chaque changement de filtre/campus
    const previewInscription = useMemo<Inscription | null>(() => {
        if (inscriptions.length === 0) return null;
        if (previewId !== null) {
            const match = inscriptions.find((i) => i.id === previewId);
            if (match) return match;
        }
        return inscriptions[0];
    }, [inscriptions, previewId]);

    // Établissement actif sélectionné
    const activeEtablissement = useMemo(() => {
        return (
            etablissements.find((e) => e.id === selectedEtabId) ||
            etablissements[0]
        );
    }, [etablissements, selectedEtabId]);

    // Année scolaire active (repli si la liste d'inscriptions filtrée est vide)
    const activeAnneeNom = useMemo(() => {
        const found =
            anneesScolaires.find((a) => a.id === selectedAnneeId) ||
            anneesScolaires[0];
        return found?.nom || found?.code || '';
    }, [anneesScolaires, selectedAnneeId]);

    // Liste aplatie de toutes les classes de l'établissement actif pour le filtre
    const classesList = useMemo(() => {
        const list: { id: number; nom: string; niveauNom?: string }[] = [];
        activeEtablissement?.sections?.forEach((s) => {
            s.cycles?.forEach((c) => {
                c.niveaux?.forEach((n) => {
                    n.classes?.forEach((cls) => {
                        list.push({
                            id: cls.id,
                            nom: cls.nom,
                            niveauNom: n.nom,
                        });
                    });
                });
            });
        });
        return list;
    }, [activeEtablissement]);

    /**
     * Applique les filtres en rechargeant la page via Inertia et réinitialise la sélection
     * afin d'éviter d'imprimer accidentellement des élèves masqués d'une autre classe.
     *
     * @param {Partial<CartesScolairesPageProps['filters']>} newFilters Filtres mis à jour.
     */
    const handleFilterChange = (newFilters: Partial<typeof filters>) => {
        setRowSelection({});

        if (newFilters.classe_id) {
            setHighlightClassFilter(false);
            if (highlightTimerRef.current !== null) {
                window.clearTimeout(highlightTimerRef.current);
                highlightTimerRef.current = null;
            }
        }

        router.get(
            '/administration/eleves/cartes-scolaires',
            {
                ...filters,
                ...newFilters,
                annee_scolaire_id: selectedAnneeId,
                etablissement_id: selectedEtabId,
            },
            {
                preserveState: true,
                preserveScroll: true,
            },
        );
    };

    /**
     * Identifiants valides des inscriptions actuellement cochées dans la liste affichée.
     */
    const selectedIds = useMemo(() => {
        const visibleIds = new Set(inscriptions.map((i) => i.id));
        return Object.keys(rowSelection)
            .filter((key) => rowSelection[key])
            .map((key) => Number(key))
            .filter((id) => visibleIds.has(id));
    }, [rowSelection, inscriptions]);

    /**
     * Met temporairement en évidence le sélecteur de classe pour guider l'utilisateur.
     */
    const focusClassSelectorHint = () => {
        setHighlightClassFilter(true);
        classFilterRef.current?.scrollIntoView({
            behavior: 'smooth',
            block: 'center',
        });

        if (highlightTimerRef.current !== null) {
            window.clearTimeout(highlightTimerRef.current);
        }
        highlightTimerRef.current = window.setTimeout(() => {
            setHighlightClassFilter(false);
            highlightTimerRef.current = null;
        }, 3500);
    };

    /**
     * Génère et ouvre le PDF des planches A4 (10 cartes/page : 2 × 5) via `fetch` afin de :
     * - Bloquer proprement l'impression si aucune classe ni aucun élève n'est sélectionné ;
     * - Vérifier la limite maximale par lot (`maxCardsPerBatch`) avant l'appel serveur ;
     * - Éviter les échecs silencieux en n'affichant le toast vert de succès qu'une fois
     *   le flux `application/pdf` réellement renvoyé par DomPDF.
     *
     * @param {'recto' | 'verso' | 'recto_verso'} face Mode d'impression demandé.
     */
    const handlePrintPlanche = async (
        face: 'recto' | 'verso' | 'recto_verso',
    ) => {
        if (printingFace !== null) {
            return;
        }

        // Garde-fou métier : interdit le lancement « tout établissement » sans classe ni élève coché
        if (!hasSelectedClass && selectedIds.length === 0) {
            focusClassSelectorHint();
            toast.warning(
                'Veuillez sélectionner une classe (ou cocher des élèves dans le tableau) avant de générer une planche PDF.',
                {
                    position: 'top-right',
                    duration: 5000,
                },
            );
            return;
        }

        const idsToPrint =
            selectedIds.length > 0
                ? selectedIds
                : inscriptions.map((i) => i.id);

        if (idsToPrint.length === 0) {
            toast.error(
                'Aucun élève disponible pour l’impression des cartes scolaires.',
                {
                    position: 'top-right',
                },
            );
            return;
        }

        if (idsToPrint.length > maxCardsPerBatch) {
            const maxSheets = Math.floor(maxCardsPerBatch / 10);
            toast.warning(
                `Maximum ${maxCardsPerBatch} cartes par génération PDF (${maxSheets} planches A4). Cette sélection en contient ${idsToPrint.length} : cochez les élèves par lots.`,
                {
                    position: 'top-right',
                    duration: 6000,
                },
            );
            return;
        }

        // Ouvre l'onglet de destination de façon synchrone dans le clic (évite le blocage des pop-ups)
        const previewTab = window.open('about:blank', '_blank');
        if (previewTab?.document?.body) {
            previewTab.document.title = 'Génération de la planche PDF…';
            const loadingText = previewTab.document.createElement('p');
            loadingText.textContent = `Génération de la planche A4 en cours pour ${idsToPrint.length} élève(s)… Veuillez patienter.`;
            loadingText.style.fontFamily =
                'system-ui, -apple-system, sans-serif';
            loadingText.style.fontSize = '14px';
            loadingText.style.color = '#334155';
            loadingText.style.padding = '32px';
            loadingText.style.textAlign = 'center';
            previewTab.document.body.appendChild(loadingText);
        }

        const faceLabel =
            face === 'recto'
                ? 'Recto'
                : face === 'verso'
                  ? 'Verso'
                  : 'Recto-Verso alternés';

        // Résolution propre des jetons CSRF Laravel (balise meta / props Inertia / cookie XSRF)
        const headers: Record<string, string> = {
            'Content-Type': 'application/json',
            Accept: 'application/pdf, application/json',
            'X-Requested-With': 'XMLHttpRequest',
        };

        const metaCsrf = (
            document.querySelector('meta[name="csrf-token"]') as HTMLMetaElement
        )?.content;
        const propCsrf = (pageProps as Record<string, unknown>)?.csrf_token;
        if (metaCsrf) {
            headers['X-CSRF-TOKEN'] = metaCsrf;
        } else if (typeof propCsrf === 'string' && propCsrf !== '') {
            headers['X-CSRF-TOKEN'] = propCsrf;
        } else {
            const xsrfMatch = document.cookie.match(
                /(^|;\s*)XSRF-TOKEN=([^;]*)/,
            );
            if (xsrfMatch?.[2]) {
                headers['X-XSRF-TOKEN'] = decodeURIComponent(xsrfMatch[2]);
            }
        }

        setPrintingFace(face);

        try {
            const response = await fetch(
                '/administration/eleves/cartes-scolaires/imprimer-planche',
                {
                    method: 'POST',
                    credentials: 'same-origin',
                    headers,
                    body: JSON.stringify({
                        face,
                        inscription_ids: idsToPrint,
                    }),
                },
            );

            const contentType = response.headers.get('content-type') || '';

            if (!response.ok || !contentType.includes('application/pdf')) {
                if (previewTab && !previewTab.closed) {
                    previewTab.close();
                }

                let errorMessage =
                    response.status === 419
                        ? 'Votre session a expiré. Actualisez la page puis réessayez.'
                        : 'Impossible de générer la planche PDF. Veuillez vérifier votre sélection et réessayer.';

                if (contentType.includes('application/json')) {
                    const payload = (await response
                        .json()
                        .catch(() => null)) as {
                        message?: string;
                        errors?: Record<string, string[]>;
                    } | null;
                    const firstValidationError = payload?.errors
                        ? Object.values(payload.errors).flat()[0]
                        : undefined;
                    if (firstValidationError) {
                        errorMessage = firstValidationError;
                    } else if (payload?.message) {
                        errorMessage = payload.message;
                    }
                }

                toast.error(errorMessage, {
                    position: 'top-right',
                    duration: 6000,
                });
                return;
            }

            const pdfBlob = await response.blob();
            const blobUrl = URL.createObjectURL(pdfBlob);

            if (previewTab && !previewTab.closed) {
                previewTab.opener = null;
                previewTab.location.href = blobUrl;
            } else {
                // Repli automatique en téléchargement direct si les pop-ups sont bloqués par le navigateur
                const disposition =
                    response.headers.get('content-disposition') || '';
                const filenameMatch = disposition.match(
                    /filename="?([^";]+)"?/i,
                );
                const filename =
                    filenameMatch?.[1] || `Cartes_Scolaires_${face}.pdf`;
                const link = document.createElement('a');
                link.href = blobUrl;
                link.download = filename;
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
            }

            // Libère l'URL mémoire après chargement du PDF dans l'onglet
            window.setTimeout(() => URL.revokeObjectURL(blobUrl), 120_000);

            const sheetCount = Math.ceil(idsToPrint.length / 10);
            const pageCount =
                face === 'recto_verso' ? sheetCount * 2 : sheetCount;

            toast.success(
                `Planche A4 ${faceLabel} générée pour ${idsToPrint.length} élève(s) (${pageCount} page(s)).`,
                {
                    position: 'top-right',
                    style: {
                        backgroundColor: '#10b981',
                        color: '#ffffff',
                        border: '1px solid #059669',
                    },
                },
            );
        } catch {
            if (previewTab && !previewTab.closed) {
                previewTab.close();
            }
            toast.error(
                'Erreur réseau lors de la génération du PDF. Vérifiez votre connexion et réessayez.',
                {
                    position: 'top-right',
                },
            );
        } finally {
            setPrintingFace(null);
        }
    };

    /**
     * Définition des colonnes du tableau TanStack Table.
     */
    const columns = useMemo<ColumnDef<Inscription>[]>(
        () => [
            {
                id: 'select',
                header: ({ table }) => (
                    <Checkbox
                        checked={
                            table.getIsAllPageRowsSelected() ||
                            (table.getIsSomePageRowsSelected() &&
                                'indeterminate')
                        }
                        onCheckedChange={(val) =>
                            table.toggleAllPageRowsSelected(!!val)
                        }
                        aria-label="Tout sélectionner"
                        className="translate-y-0.5"
                    />
                ),
                cell: ({ row }) => (
                    <Checkbox
                        checked={row.getIsSelected()}
                        onCheckedChange={(val) => row.toggleSelected(!!val)}
                        onClick={(e) => e.stopPropagation()}
                        aria-label="Sélectionner la ligne"
                        className="translate-y-0.5"
                    />
                ),
                enableSorting: false,
                enableHiding: false,
            },
            {
                id: 'photo',
                header: 'Photo',
                cell: ({ row }) => {
                    const eleve = row.original.eleve;
                    return (
                        <div className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-md border border-slate-200 bg-slate-100">
                            <EleveAvatar
                                photoUrl={eleve.photo_url}
                                alt={eleve.nom}
                                imgClassName="w-full h-full object-cover"
                                fallback={
                                    <Camera className="size-4 text-slate-400" />
                                }
                            />
                        </div>
                    );
                },
            },
            {
                id: 'matricule',
                accessorFn: (row) =>
                    resolveEleveDisplayMatricule(
                        row.eleve,
                        row.eleve.matricule,
                    ),
                header: 'Matricule',
                cell: ({ row }) => {
                    const eleve = row.original.eleve;
                    const displayMatricule = resolveEleveDisplayMatricule(
                        eleve,
                        eleve.matricule,
                    );
                    const hasNational =
                        Boolean(eleve.matricule_national?.trim()) &&
                        displayMatricule !== eleve.matricule.trim();

                    return (
                        <div className="leading-tight">
                            <span
                                className="font-mono text-xs font-bold text-rose-600"
                                title={
                                    hasNational
                                        ? 'Matricule national (affiché en priorité sur la carte scolaire)'
                                        : 'Matricule interne SYGES'
                                }
                            >
                                {displayMatricule}
                            </span>
                            {hasNational && (
                                <div className="text-muted-foreground mt-0.5 font-mono text-[10px]">
                                    Int. : {eleve.matricule}
                                </div>
                            )}
                        </div>
                    );
                },
            },
            {
                accessorKey: 'eleve.nom',
                header: 'Nom & Prénoms',
                cell: ({ row }) => {
                    const e = row.original.eleve;
                    return (
                        <div>
                            <div className="text-foreground leading-snug font-semibold">
                                {e.nom} {e.prenom || ''}
                            </div>
                            <div className="text-muted-foreground text-[11px]">
                                Né(e) le {formatDate(e.date_naissance)}{' '}
                                {e.lieu_naissance
                                    ? `à ${e.lieu_naissance}`
                                    : ''}
                            </div>
                        </div>
                    );
                },
            },
            {
                accessorKey: 'classe.nom',
                header: 'Classe',
                cell: ({ row }) => (
                    <div className="flex flex-wrap items-center gap-1">
                        <Badge
                            variant="outline"
                            className="border-sky-200 bg-sky-50/60 font-semibold text-sky-800"
                        >
                            {row.original.classe?.nom || 'N/A'}
                        </Badge>
                        <span className="text-[10px] font-bold text-slate-500 uppercase">
                            {row.original.langue_carte === 'en' ? 'EN' : 'FR'}
                        </span>
                    </div>
                ),
            },
            {
                id: 'status_photo',
                header: 'Statut',
                cell: ({ row }) => {
                    const hasPhoto = !emptyCheck(row.original.eleve.photo_url);
                    return hasPhoto ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600">
                            <CheckCircle2 className="size-3.5" />
                            Prête
                        </span>
                    ) : (
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-600">
                            <AlertCircle className="size-3.5" />
                            Manquante
                        </span>
                    );
                },
            },
            {
                id: 'actions',
                header: 'Actions',
                cell: ({ row }) => {
                    const insc = row.original;
                    const isSelected = previewInscription?.id === insc.id;
                    return (
                        <div
                            className="flex items-center gap-1.5"
                            onClick={(e) => e.stopPropagation()}
                        >
                            <Button
                                size="sm"
                                variant={isSelected ? 'default' : 'outline'}
                                className="h-7 cursor-pointer gap-1 text-xs"
                                onClick={() => setPreviewId(insc.id)}
                            >
                                <Eye className="size-3.5" />
                                <span>Aperçu</span>
                            </Button>
                            <Button
                                size="sm"
                                variant="ghost"
                                className="h-7 text-xs text-sky-700 hover:bg-sky-50"
                                asChild
                            >
                                <a
                                    href={`/administration/eleves/${insc.id}/carte-scolaire-pdf`}
                                    target="_blank"
                                    rel="noreferrer"
                                >
                                    <FileDown className="mr-1 size-3.5" />
                                    PDF
                                </a>
                            </Button>
                        </div>
                    );
                },
            },
        ],
        [previewInscription],
    );

    /**
     * Initialisation de l'instance TanStack Table (10 lignes par page = 1 planche A4).
     */
    const table = useReactTable({
        data: inscriptions,
        columns,
        state: {
            sorting,
            rowSelection,
        },
        onSortingChange: setSorting,
        onRowSelectionChange: setRowSelection,
        getCoreRowModel: getCoreRowModel(),
        getSortedRowModel: getSortedRowModel(),
        getPaginationRowModel: getPaginationRowModel(),
        getRowId: (row) => String(row.id),
        initialState: {
            pagination: {
                pageSize: 10,
            },
        },
    });

    // Statuts d'authenticité configurés sur le campus actif
    const hasCachet = Boolean(activeEtablissement?.cachet_path);
    const cachetActiveOnCards =
        hasCachet && (activeEtablissement?.afficher_cachet_cartes ?? true);
    const hasSignature = Boolean(activeEtablissement?.signature_chef_path);
    const signatureActiveOnCards =
        hasSignature &&
        (activeEtablissement?.afficher_signature_cartes ?? true);

    return (
        <>
            <Head title="Générateur de Cartes Scolaires & Badges" />

            <div className="flex h-full w-full min-w-0 flex-1 flex-col gap-6 p-4 sm:p-6 lg:p-8">
                {/* En-tête de page & actions principales */}
                <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                    <div>
                        <div className="mb-1 flex items-center gap-2">
                            <Button
                                variant="ghost"
                                size="sm"
                                asChild
                                className="text-muted-foreground hover:text-foreground h-8 gap-1.5 px-2 text-xs"
                            >
                                <Link href="/administration/eleves">
                                    <ArrowLeft className="size-3.5" />
                                    Retour à la Base Élèves
                                </Link>
                            </Button>
                        </div>
                        <div className="flex items-center gap-2.5">
                            <div className="shrink-0 rounded-xl bg-linear-to-br from-sky-600 to-teal-700 p-2.5 text-white shadow-md shadow-sky-500/20">
                                <CreditCard className="size-6" />
                            </div>
                            <div>
                                <h1 className="text-foreground text-xl font-bold tracking-tight sm:text-2xl lg:text-3xl">
                                    Cartes d’Identité Scolaires
                                </h1>
                                <p className="text-muted-foreground text-xs sm:text-sm">
                                    Modèle officiel uniforme SYGES, planches A4
                                    de 10 cartes prêtes pour massicot et
                                    contrôle par QR code.
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Bouton de configuration + actions d'impression PDF */}
                    <div className="flex w-full flex-wrap items-center gap-2 lg:w-auto">
                        {canConfigureCard && activeEtablissement && (
                            <Button
                                variant="outline"
                                onClick={() => setConfigOpen(true)}
                                className="h-9 cursor-pointer gap-2 border-slate-300 text-xs font-semibold text-slate-800 hover:bg-slate-100"
                            >
                                <Settings2 className="size-4 text-sky-600" />
                                <span>Cachet, signature & style</span>
                            </Button>
                        )}

                        <Button
                            variant="outline"
                            disabled={printingFace !== null}
                            onClick={() => void handlePrintPlanche('recto')}
                            className="h-9 cursor-pointer gap-2 border-sky-300 text-xs font-semibold text-sky-700 hover:bg-sky-50"
                            title={
                                !hasSelectedClass && selectedIds.length === 0
                                    ? 'Sélectionnez d’abord une classe ou cochez des élèves'
                                    : 'Générer les planches A4 Recto (10 cartes/page)'
                            }
                        >
                            {printingFace === 'recto' ? (
                                <Loader2 className="size-4 animate-spin" />
                            ) : (
                                <Printer className="size-4" />
                            )}
                            <span>
                                {printingFace === 'recto'
                                    ? 'Génération…'
                                    : 'Planche Recto (A4)'}
                            </span>
                        </Button>

                        <Button
                            variant="outline"
                            disabled={printingFace !== null}
                            onClick={() => void handlePrintPlanche('verso')}
                            className="h-9 cursor-pointer gap-2 border-teal-300 text-xs font-semibold text-teal-700 hover:bg-teal-50"
                            title={
                                !hasSelectedClass && selectedIds.length === 0
                                    ? 'Sélectionnez d’abord une classe ou cochez des élèves'
                                    : 'Générer les planches A4 Verso en miroir duplex (10 cartes/page)'
                            }
                        >
                            {printingFace === 'verso' ? (
                                <Loader2 className="size-4 animate-spin" />
                            ) : (
                                <QrCode className="size-4" />
                            )}
                            <span>
                                {printingFace === 'verso'
                                    ? 'Génération…'
                                    : 'Planche Verso (A4)'}
                            </span>
                        </Button>

                        <Button
                            disabled={printingFace !== null}
                            onClick={() =>
                                void handlePrintPlanche('recto_verso')
                            }
                            className="h-9 cursor-pointer gap-2 bg-linear-to-r from-teal-600 to-emerald-600 text-xs font-semibold text-white shadow-sm hover:from-teal-700 hover:to-emerald-700"
                            title={
                                !hasSelectedClass && selectedIds.length === 0
                                    ? 'Sélectionnez d’abord une classe ou cochez des élèves'
                                    : 'Générer les planches A4 Recto et Verso alternés (10 cartes/page)'
                            }
                        >
                            {printingFace === 'recto_verso' ? (
                                <Loader2 className="size-4 animate-spin" />
                            ) : (
                                <ArrowLeftRight className="size-4" />
                            )}
                            <span>
                                {printingFace === 'recto_verso'
                                    ? 'Génération…'
                                    : 'Recto & Verso Alternés'}
                            </span>
                        </Button>
                    </div>
                </div>

                {/* 4 Cartes KPI de couverture */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <Card className="border-slate-200 shadow-sm">
                        <CardContent className="flex items-center justify-between p-4">
                            <div>
                                <p className="text-muted-foreground text-xs font-medium">
                                    Élèves Inscrits
                                </p>
                                <p className="text-foreground mt-1 text-2xl font-bold">
                                    {stats.total_inscrits}
                                </p>
                                <p className="text-muted-foreground mt-0.5 text-[11px]">
                                    {Math.ceil(stats.total_inscrits / 10) || 0}{' '}
                                    planche(s) A4 (10/page)
                                </p>
                            </div>
                            <div className="rounded-xl bg-sky-50 p-3 text-sky-600">
                                <Users className="size-5" />
                            </div>
                        </CardContent>
                    </Card>

                    <Card className="border-slate-200 shadow-sm">
                        <CardContent className="flex items-center justify-between p-4">
                            <div>
                                <p className="text-muted-foreground text-xs font-medium">
                                    Avec Photo Numérique
                                </p>
                                <p className="mt-1 text-2xl font-bold text-emerald-600">
                                    {stats.total_avec_photo}
                                </p>
                                <p className="mt-0.5 text-[11px] font-medium text-emerald-600/80">
                                    Badges prêts
                                </p>
                            </div>
                            <div className="rounded-xl bg-emerald-50 p-3 text-emerald-600">
                                <CheckCircle2 className="size-5" />
                            </div>
                        </CardContent>
                    </Card>

                    <Card className="border-slate-200 shadow-sm">
                        <CardContent className="flex items-center justify-between p-4">
                            <div>
                                <p className="text-muted-foreground text-xs font-medium">
                                    Sans Photo
                                </p>
                                <p className="mt-1 text-2xl font-bold text-amber-600">
                                    {stats.total_sans_photo}
                                </p>
                                <p className="mt-0.5 text-[11px] font-medium text-amber-600/80">
                                    À compléter
                                </p>
                            </div>
                            <div className="rounded-xl bg-amber-50 p-3 text-amber-600">
                                <AlertCircle className="size-5" />
                            </div>
                        </CardContent>
                    </Card>

                    <Card className="border-slate-200 shadow-sm">
                        <CardContent className="flex items-center justify-between p-4">
                            <div className="mr-3 flex-1">
                                <p className="text-muted-foreground text-xs font-medium">
                                    Taux de Couverture
                                </p>
                                <p className="mt-1 text-2xl font-bold text-teal-600 tabular-nums">
                                    {stats.taux_couverture_photo}%
                                </p>
                                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                                    <div
                                        className="h-full rounded-full bg-teal-600 transition-all duration-500"
                                        style={{
                                            width: `${stats.taux_couverture_photo}%`,
                                        }}
                                    />
                                </div>
                            </div>
                            <div className="shrink-0 rounded-xl bg-teal-50 p-3 text-teal-600">
                                <Camera className="size-5" />
                            </div>
                        </CardContent>
                    </Card>
                </div>

                {/* Grille Principale : Tableau TanStack (7/12) + Aperçu Fidèle PDF (5/12) */}
                <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-12">
                    {/* Colonne Tableau TanStack */}
                    <div className="flex min-w-0 flex-col gap-4 xl:col-span-7">
                        {/* Barre des Filtres */}
                        <Card className="border-slate-200 shadow-sm">
                            <CardContent className="flex flex-col items-center gap-3 p-4 md:flex-row">
                                <div
                                    ref={classFilterRef}
                                    className={`w-full min-w-0 rounded-md transition-all md:w-64 ${
                                        highlightClassFilter
                                            ? 'ring-2 ring-amber-500 ring-offset-2'
                                            : ''
                                    }`}
                                >
                                    <SearchableSelect
                                        options={[
                                            {
                                                value: '',
                                                label: 'Toutes les classes',
                                            },
                                            ...classesList.map((c) => ({
                                                value: String(c.id),
                                                label: c.niveauNom
                                                    ? `${c.nom} (${c.niveauNom})`
                                                    : c.nom,
                                                group: c.niveauNom || 'Classes',
                                            })),
                                        ]}
                                        value={filters.classe_id || ''}
                                        onValueChange={(val) =>
                                            handleFilterChange({
                                                classe_id: val,
                                            })
                                        }
                                        placeholder="Toutes les classes"
                                        searchPlaceholder="Rechercher une classe..."
                                        emptyMessage="Aucune classe trouvée pour"
                                        className="bg-background h-9 text-xs"
                                    />
                                </div>

                                <div className="w-full md:w-44">
                                    <select
                                        value={filters.has_photo || 'all'}
                                        onChange={(e) =>
                                            handleFilterChange({
                                                has_photo: e.target.value,
                                            })
                                        }
                                        className="border-input bg-background focus:ring-ring h-9 w-full rounded-md border px-3 text-xs font-medium focus:ring-2 focus:outline-none"
                                    >
                                        <option value="all">
                                            Toutes les photos
                                        </option>
                                        <option value="with_photo">
                                            Avec photo uniquement
                                        </option>
                                        <option value="without_photo">
                                            Sans photo uniquement
                                        </option>
                                    </select>
                                </div>

                                <div className="relative w-full md:flex-1">
                                    <Search className="text-muted-foreground absolute top-2.5 left-2.5 size-4" />
                                    <Input
                                        placeholder="Rechercher par nom, mat. national ou interne..."
                                        value={filters.search || ''}
                                        onChange={(e) =>
                                            handleFilterChange({
                                                search: e.target.value,
                                            })
                                        }
                                        className="h-9 pl-8 text-xs"
                                    />
                                </div>
                            </CardContent>
                        </Card>

                        {/* Indication claire lorsqu'aucune classe ni aucun élève n'est sélectionné */}
                        {!hasSelectedClass && selectedIds.length === 0 && (
                            <div
                                className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs transition-colors ${
                                    highlightClassFilter
                                        ? 'border-amber-400 bg-amber-50 font-semibold text-amber-900'
                                        : 'border-slate-200 bg-slate-50 text-slate-600'
                                }`}
                            >
                                <AlertCircle
                                    className={`size-4 shrink-0 ${
                                        highlightClassFilter
                                            ? 'text-amber-600'
                                            : 'text-sky-600'
                                    }`}
                                />
                                <span>
                                    Pour imprimer une planche A4, sélectionnez
                                    d’abord une{' '}
                                    <strong className="font-semibold">
                                        classe
                                    </strong>{' '}
                                    ci-dessus ou{' '}
                                    <strong className="font-semibold">
                                        cochez des élèves
                                    </strong>{' '}
                                    dans le tableau (max. {maxCardsPerBatch}{' '}
                                    cartes par PDF).
                                </span>
                            </div>
                        )}

                        {/* Bandeau d'actions groupées */}
                        {selectedIds.length > 0 && (
                            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-sky-200 bg-sky-50 p-3 text-sky-950">
                                <span className="flex items-center gap-2 text-xs font-semibold">
                                    <Check className="size-4 text-sky-600" />
                                    {selectedIds.length} élève(s) sélectionné(s)
                                </span>
                                <div className="flex flex-wrap items-center gap-2">
                                    <Button
                                        size="sm"
                                        variant="outline"
                                        disabled={printingFace !== null}
                                        className="h-7 cursor-pointer gap-1 border-sky-300 bg-white text-xs text-sky-800 hover:bg-sky-100"
                                        onClick={() =>
                                            void handlePrintPlanche('recto')
                                        }
                                    >
                                        {printingFace === 'recto' ? (
                                            <Loader2 className="size-3.5 animate-spin" />
                                        ) : (
                                            <Printer className="size-3.5" />
                                        )}
                                        Recto
                                    </Button>
                                    <Button
                                        size="sm"
                                        variant="outline"
                                        disabled={printingFace !== null}
                                        className="h-7 cursor-pointer gap-1 border-teal-300 bg-white text-xs text-teal-800 hover:bg-teal-100"
                                        onClick={() =>
                                            void handlePrintPlanche('verso')
                                        }
                                    >
                                        {printingFace === 'verso' ? (
                                            <Loader2 className="size-3.5 animate-spin" />
                                        ) : (
                                            <QrCode className="size-3.5" />
                                        )}
                                        Verso
                                    </Button>
                                    <Button
                                        size="sm"
                                        variant="default"
                                        disabled={printingFace !== null}
                                        className="h-7 cursor-pointer gap-1 bg-sky-600 text-xs hover:bg-sky-700"
                                        onClick={() =>
                                            void handlePrintPlanche(
                                                'recto_verso',
                                            )
                                        }
                                    >
                                        {printingFace === 'recto_verso' ? (
                                            <Loader2 className="size-3.5 animate-spin" />
                                        ) : (
                                            <ArrowLeftRight className="size-3.5" />
                                        )}
                                        Recto-Verso
                                    </Button>
                                </div>
                            </div>
                        )}

                        {/* Tableau TanStack Table */}
                        <Card className="overflow-hidden border-slate-200 shadow-sm">
                            <div className="overflow-x-auto">
                                <table className="w-full border-collapse text-left text-xs">
                                    <thead>
                                        {table
                                            .getHeaderGroups()
                                            .map((headerGroup) => (
                                                <tr
                                                    key={headerGroup.id}
                                                    className="border-border bg-muted/40 text-muted-foreground border-b font-semibold"
                                                >
                                                    {headerGroup.headers.map(
                                                        (header) => (
                                                            <th
                                                                key={header.id}
                                                                className="px-3 py-2.5"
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
                                    <tbody className="divide-border divide-y">
                                        {table.getRowModel().rows.length > 0 ? (
                                            table
                                                .getRowModel()
                                                .rows.map((row) => (
                                                    <tr
                                                        key={row.id}
                                                        className={`hover:bg-muted/30 cursor-pointer transition-colors ${
                                                            previewInscription?.id ===
                                                            row.original.id
                                                                ? 'bg-sky-50/70'
                                                                : ''
                                                        }`}
                                                        onClick={() =>
                                                            setPreviewId(
                                                                row.original.id,
                                                            )
                                                        }
                                                    >
                                                        {row
                                                            .getVisibleCells()
                                                            .map((cell) => (
                                                                <td
                                                                    key={
                                                                        cell.id
                                                                    }
                                                                    className="px-3 py-2"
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
                                                    className="text-muted-foreground h-32 text-center"
                                                >
                                                    Aucun élève ne correspond
                                                    aux critères de filtre
                                                    sélectionnés.
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>

                            {/* Pagination TanStack Table */}
                            <div className="border-border bg-card flex items-center justify-between border-t p-3">
                                <div className="text-muted-foreground text-xs">
                                    {
                                        table.getFilteredSelectedRowModel().rows
                                            .length
                                    }{' '}
                                    sur{' '}
                                    {table.getFilteredRowModel().rows.length}{' '}
                                    ligne(s) sélectionnée(s)
                                </div>
                                <div className="flex items-center gap-1.5">
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => table.setPageIndex(0)}
                                        disabled={!table.getCanPreviousPage()}
                                        className="size-7 cursor-pointer p-0"
                                    >
                                        <ChevronsLeft className="size-3.5" />
                                    </Button>
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => table.previousPage()}
                                        disabled={!table.getCanPreviousPage()}
                                        className="size-7 cursor-pointer p-0"
                                    >
                                        <ChevronLeft className="size-3.5" />
                                    </Button>
                                    <span className="px-2 text-xs font-medium">
                                        Page{' '}
                                        {table.getState().pagination.pageIndex +
                                            1}{' '}
                                        sur {table.getPageCount() || 1}
                                    </span>
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => table.nextPage()}
                                        disabled={!table.getCanNextPage()}
                                        className="size-7 cursor-pointer p-0"
                                    >
                                        <ChevronRight className="size-3.5" />
                                    </Button>
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() =>
                                            table.setPageIndex(
                                                table.getPageCount() - 1,
                                            )
                                        }
                                        disabled={!table.getCanNextPage()}
                                        className="size-7 cursor-pointer p-0"
                                    >
                                        <ChevronsRight className="size-3.5" />
                                    </Button>
                                </div>
                            </div>
                        </Card>
                    </div>

                    {/* Colonne Aperçu Dynamique HD (miroir 1:1 du PDF généré) */}
                    <div className="sticky top-6 flex min-w-0 flex-col gap-4 xl:col-span-5">
                        <Card className="overflow-hidden border-slate-200 bg-slate-50/60 shadow-md">
                            <CardHeader className="border-border/60 border-b bg-white/80 p-4 pb-3">
                                <div className="flex items-center justify-between gap-2">
                                    <div className="min-w-0">
                                        <CardTitle className="text-foreground flex items-center gap-2 text-base font-bold">
                                            <Eye className="size-4 shrink-0 text-sky-600" />
                                            Aperçu Dynamique HD
                                        </CardTitle>
                                        <CardDescription className="text-xs">
                                            Rendu fidèle au format PDF imprimé
                                            (ISO CR-80 : 86 × 53,5 mm)
                                        </CardDescription>
                                    </div>

                                    <Button
                                        size="sm"
                                        variant="outline"
                                        className="h-8 shrink-0 cursor-pointer gap-1.5 text-xs font-semibold shadow-xs"
                                        onClick={() =>
                                            setCardSide(
                                                cardSide === 'recto'
                                                    ? 'verso'
                                                    : 'recto',
                                            )
                                        }
                                    >
                                        <RotateCw className="size-3.5 text-sky-600" />
                                        <span>
                                            {cardSide === 'recto'
                                                ? 'Voir Verso'
                                                : 'Voir Recto'}
                                        </span>
                                    </Button>
                                </div>
                            </CardHeader>

                            <CardContent className="flex min-w-0 flex-col items-center justify-center p-4 sm:p-5">
                                {/* Carte au ratio exact 86 / 53.5 miroir des partials Blade */}
                                <div className="mx-auto w-full max-w-[430px] py-1">
                                    <CarteScolairePreview
                                        inscription={previewInscription}
                                        etablissement={activeEtablissement}
                                        side={cardSide}
                                        anneeNomFallback={activeAnneeNom}
                                        onClick={() =>
                                            setCardSide(
                                                cardSide === 'recto'
                                                    ? 'verso'
                                                    : 'recto',
                                            )
                                        }
                                    />
                                </div>

                                <p className="text-muted-foreground mt-3 flex items-center gap-1.5 text-[11px]">
                                    <RotateCw className="size-3 text-sky-600" />
                                    Cliquez sur la carte pour basculer Recto /
                                    Verso
                                </p>

                                {/* Indicateurs d'état du cachet, de la signature et de la langue auto */}
                                <div className="mt-3 flex w-full flex-wrap items-center justify-center gap-1.5">
                                    <Badge
                                        variant="outline"
                                        className={`gap-1 text-[10px] ${
                                            cachetActiveOnCards
                                                ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                                                : 'border-slate-200 bg-slate-100 text-slate-600'
                                        }`}
                                    >
                                        <Stamp className="size-3" />
                                        Cachet :{' '}
                                        {cachetActiveOnCards
                                            ? 'Actif'
                                            : hasCachet
                                              ? 'Masqué'
                                              : 'Non défini'}
                                    </Badge>
                                    <Badge
                                        variant="outline"
                                        className={`gap-1 text-[10px] ${
                                            signatureActiveOnCards
                                                ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                                                : 'border-slate-200 bg-slate-100 text-slate-600'
                                        }`}
                                    >
                                        <PenTool className="size-3" />
                                        Signature :{' '}
                                        {signatureActiveOnCards
                                            ? 'Active'
                                            : hasSignature
                                              ? 'Masquée'
                                              : 'Non définie'}
                                    </Badge>
                                    <Badge
                                        variant="outline"
                                        className="gap-1 border-sky-200 bg-sky-50 text-[10px] text-sky-800"
                                    >
                                        <Globe className="size-3" />
                                        Section :{' '}
                                        {previewInscription?.langue_carte ===
                                        'en'
                                            ? 'Anglophone (EN)'
                                            : 'Francophone (FR)'}
                                    </Badge>
                                </div>

                                {/* Actions rapides sous l'aperçu */}
                                <div className="mt-4 flex w-full flex-col items-center justify-center gap-2 sm:flex-row">
                                    {previewInscription && (
                                        <Button
                                            variant="secondary"
                                            size="sm"
                                            className="h-8 w-full flex-1 gap-1.5 text-xs sm:w-auto"
                                            asChild
                                        >
                                            <a
                                                href={`/administration/eleves/${previewInscription.id}/carte-scolaire-pdf`}
                                                target="_blank"
                                                rel="noreferrer"
                                            >
                                                <FileDown className="size-3.5" />
                                                Télécharger badge unitaire (PDF)
                                            </a>
                                        </Button>
                                    )}
                                    {canConfigureCard &&
                                        activeEtablissement && (
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                onClick={() =>
                                                    setConfigOpen(true)
                                                }
                                                className="h-8 w-full cursor-pointer gap-1.5 bg-white text-xs sm:w-auto"
                                            >
                                                <Settings2 className="size-3.5 text-sky-600" />
                                                Configurer
                                            </Button>
                                        )}
                                </div>
                            </CardContent>
                        </Card>
                    </div>
                </div>
            </div>

            {/* Modal de configuration rapide cachet, signature, portée et couleurs */}
            {canConfigureCard && activeEtablissement && (
                <CarteScolaireConfigDialog
                    open={configOpen}
                    onOpenChange={setConfigOpen}
                    etablissement={activeEtablissement}
                    sampleInscription={previewInscription}
                    anneeNomFallback={activeAnneeNom}
                />
            )}
        </>
    );
}

/**
 * Vérifie si une chaîne de caractères est nulle, indéfinie ou composée uniquement d'espaces.
 *
 * @param {string | null | undefined} val Valeur à tester.
 * @returns {boolean} `true` si la valeur est vide.
 */
function emptyCheck(val: string | null | undefined): boolean {
    return !val || val.trim() === '';
}

/**
 * Configuration du layout applicatif et des fils d'Ariane.
 */
CartesScolairesIndex.layout = {
    breadcrumbs: [
        {
            title: 'Administration',
            href: '/administration',
        },
        {
            title: 'Élèves & Inscriptions',
            href: '/administration/eleves',
        },
        {
            title: 'Cartes Scolaires & Badges',
            href: '/administration/eleves/cartes-scolaires',
        },
    ],
};
