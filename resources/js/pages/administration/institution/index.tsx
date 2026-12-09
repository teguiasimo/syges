import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import { type ColumnDef } from '@tanstack/react-table';
import {
    School,
    Building2,
    Layers,
    GraduationCap,
    BookOpen,
    Users,
    Plus,
    Edit2,
    Trash2,
    ChevronRight,
    Home,
    MapPin,
    Phone,
    FileText,
    Printer,
    ArrowUpDown,
    Shield,
    Sliders,
    Lock,
    Calendar,
    Tag,
    UploadCloud,
    Image as ImageIcon,
} from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { usePermission } from '@/hooks/use-permission';
import { useConfirmDelete } from '@/components/confirm-delete-dialog';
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
import { SearchableSelect } from '@/components/ui/searchable-select';
import { DIPLOMES_CYCLE_CAMEROUN } from '@/constants/academic-referentials';

/**
 * Types TypeScript pour la structure académique.
 */
interface InstitutionItem {
    id: number;
    code: string;
    sigle?: string | null;
    logo?: string | null;
    logo_filigrane?: string | null;
    nom: string;
    nom_en?: string | null;
    devise?: string | null;
    devise_en?: string | null;
    email?: string | null;
    telephone_1?: string | null;
    telephone_2?: string | null;
    boite_postale?: string | null;
    site_web?: string | null;
    region?: string | null;
    region_en?: string | null;
    departement?: string | null;
    departement_en?: string | null;
    arrondissement?: string | null;
    arrondissement_en?: string | null;
    ville?: string | null;
    delegation_regionale?: string | null;
    delegation_regionale_en?: string | null;
    delegation_departementale?: string | null;
    delegation_departementale_en?: string | null;
}

interface EtablissementItem {
    id: number;
    institution_id: number;
    code: string;
    nom: string;
    nom_en?: string | null;
    statut_juridique: string;
    ordre_enseignement: string;
    decret_creation?: string | null;
    nom_chef_etablissement?: string | null;
    titre_chef?: string | null;
    titre_chef_en?: string | null;
    titre_responsable_classe?: string | null;
    titre_responsable_classe_en?: string | null;
    email?: string | null;
    telephone_1?: string | null;
    telephone_2?: string | null;
    adresse?: string | null;
    logo?: string | null;
    logo_filigrane?: string | null;
    effective_logo?: string | null;
    effective_filigrane?: string | null;
    logo_url?: string | null;
    filigrane_url?: string | null;
    sections_count?: number;
    cycles_count?: number;
    niveaux_count?: number;
    classes_count?: number;
    inscriptions_count?: number;
    personnels_count?: number;
    users_count?: number;
    periodes_count?: number;
    frais_scolaires_count?: number;
    comptes_financiers_count?: number;
    depenses_count?: number;
}

interface SectionItem {
    id: number;
    etablissement_id: number;
    code: string;
    nom: string;
    nom_en?: string | null;
    langue: string;
    cycles_count?: number;
}

interface CycleItem {
    id: number;
    section_id: number;
    code: string;
    nom: string;
    nom_en?: string | null;
    diplome_fin_cycle?: string | null;
    ordre: number;
    niveaux_count?: number;
}

interface NiveauItem {
    id: number;
    cycle_id: number;
    code: string;
    nom: string;
    nom_en?: string | null;
    ordre: number;
    classes_count?: number;
    frais_scolaires_count?: number;
    matiere_niveaux_count?: number;
}

interface SerieItem {
    id: number;
    etablissement_id: number;
    nom: string;
    classes_count?: number;
}

interface ClasseItem {
    id: number;
    niveau_id: number;
    code: string;
    nom: string;
    serie?: string | null;
    capacite_max: number;
    is_active: boolean;
    attributions_count?: number;
    inscriptions_count?: number;
    seances_emploi_temps_count?: number;
}

interface BreadcrumbStep {
    label: string;
    level: 'institution' | 'etablissement' | 'section' | 'cycle' | 'niveau';
    params: Record<string, any>;
}

interface InstitutionPageProps {
    institution: InstitutionItem;
    etablissements: EtablissementItem[];
    sections: SectionItem[];
    cycles: CycleItem[];
    niveaux: NiveauItem[];
    classes: ClasseItem[];
    series?: SerieItem[];
    selectedEtablissement?: EtablissementItem | null;
    selectedSection?: SectionItem | null;
    selectedCycle?: CycleItem | null;
    selectedNiveau?: NiveauItem | null;
    breadcrumbs: BreadcrumbStep[];
    can: {
        institutions_edit: boolean;
        etablissements_manage: boolean;
        structures_manage: boolean;
        classes_manage: boolean;
    };
    flash?: {
        success?: string | null;
        error?: string | null;
    };
}

/**
 * Vue d'administration de l'Institution et du parcours pédagogique complet (Approche A - Drill-Down).
 *
 * Permet de naviguer de l'organisme faîtier jusqu'aux classes d'élèves
 * avec des tableaux TanStack Table interactifs, des modales dédiées et un fil d'Ariane réactif.
 */
export default function InstitutionIndex({
    institution,
    etablissements,
    sections,
    cycles,
    niveaux,
    classes,
    series = [],
    selectedEtablissement,
    selectedSection,
    selectedCycle,
    selectedNiveau,
    breadcrumbs,
    can: propCan,
}: InstitutionPageProps) {
    const { can: checkPerm } = usePermission();
    const can = {
        institutions_edit:
            propCan?.institutions_edit ?? checkPerm('institutions.edit'),
        etablissements_manage:
            propCan?.etablissements_manage ??
            checkPerm('etablissements.manage'),
        structures_manage:
            propCan?.structures_manage ?? checkPerm('structures.manage'),
        classes_manage: propCan?.classes_manage ?? checkPerm('classes.manage'),
    };

    const { flash } = usePage<{
        flash?: { success?: string | null; error?: string | null };
    }>().props;

    // Référence pour mémoriser le dernier message affiché et éviter les doublons (notamment en React StrictMode)
    const lastToastRef = React.useRef<string | null>(null);

    // Notifications Toasts avec déduplication stricte (position haut à droite et fond vert sur succès)
    React.useEffect(() => {
        if (flash?.success && lastToastRef.current !== flash.success) {
            lastToastRef.current = flash.success;
            toast.success(flash.success, {
                id: 'institution-flash-success',
                position: 'top-right',
                style: {
                    backgroundColor: '#10b981',
                    color: '#ffffff',
                    border: '1px solid #059669',
                },
            });
        }
        if (flash?.error && lastToastRef.current !== flash.error) {
            lastToastRef.current = flash.error;
            toast.error(flash.error, {
                id: 'institution-flash-error',
                position: 'top-right',
            });
        }
    }, [flash]);

    // Hook universel de confirmation de suppression (boîte modale personnalisée)
    const { confirmDelete, ConfirmDialog } = useConfirmDelete();

    // États des modales d'édition / création
    const [isEtablissementModalOpen, setIsEtablissementModalOpen] =
        useState(false);
    const [editingEtablissement, setEditingEtablissement] =
        useState<EtablissementItem | null>(null);

    const [isSectionModalOpen, setIsSectionModalOpen] = useState(false);
    const [editingSection, setEditingSection] = useState<SectionItem | null>(
        null,
    );

    const [isCycleModalOpen, setIsCycleModalOpen] = useState(false);
    const [editingCycle, setEditingCycle] = useState<CycleItem | null>(null);

    const [isNiveauModalOpen, setIsNiveauModalOpen] = useState(false);
    const [editingNiveau, setEditingNiveau] = useState<NiveauItem | null>(null);

    const [isClasseModalOpen, setIsClasseModalOpen] = useState(false);
    const [editingClasse, setEditingClasse] = useState<ClasseItem | null>(null);

    // Formulaires Inertia

    // Interface et valeurs initiales vierges du formulaire établissement
    interface EtablissementFormData {
        [key: string]: any;
        code: string;
        nom: string;
        nom_en: string;
        statut_juridique: string;
        ordre_enseignement: string;
        decret_creation: string;
        nom_chef_etablissement: string;
        titre_chef: string;
        titre_chef_en: string;
        titre_responsable_classe: string;
        titre_responsable_classe_en: string;
        email: string;
        telephone_1: string;
        telephone_2: string;
        adresse: string;
        logo: string;
        logo_file: File | null;
        logo_filigrane: string;
        logo_filigrane_file: File | null;
    }

    const initialEtablissementFormValues: EtablissementFormData = {
        code: '',
        nom: '',
        nom_en: '',
        statut_juridique: 'Prive_Confessionnel',
        ordre_enseignement: 'Secondaire_General',
        decret_creation: '',
        nom_chef_etablissement: '',
        titre_chef: '',
        titre_chef_en: '',
        titre_responsable_classe: '',
        titre_responsable_classe_en: '',
        email: '',
        telephone_1: '',
        telephone_2: '',
        adresse: '',
        logo: '',
        logo_file: null,
        logo_filigrane: '',
        logo_filigrane_file: null,
    };

    const etablissementForm = useForm<EtablissementFormData>(
        initialEtablissementFormValues,
    );

    // Prévisualisation des logos (principal + filigrane) du campus et références vers les inputs fichier
    const [etablissementLogoPreview, setEtablissementLogoPreview] = useState<
        string | null
    >(null);
    const [etablissementFiligranePreview, setEtablissementFiligranePreview] =
        useState<string | null>(null);
    const etablissementFileInputRef = React.useRef<HTMLInputElement | null>(
        null,
    );
    const etablissementFiligraneInputRef =
        React.useRef<HTMLInputElement | null>(null);

    /**
     * Valide la taille d'une image (<= 2 Mo) et met à jour le champ et son aperçu pour le campus.
     *
     * @param {React.ChangeEvent<HTMLInputElement>} e Événement de sélection de fichier.
     * @param {'logo_file' | 'logo_filigrane_file'} field Champ fichier Inertia cible.
     * @param {React.Dispatch<React.SetStateAction<string | null>>} setPreview Mutateur d'aperçu.
     */
    const handleEtablissementImageChange = (
        e: React.ChangeEvent<HTMLInputElement>,
        field: 'logo_file' | 'logo_filigrane_file',
        setPreview: React.Dispatch<React.SetStateAction<string | null>>,
    ) => {
        const file = e.target.files?.[0];
        if (!file) return;
        if (file.size > 2 * 1024 * 1024) {
            toast.error(
                'Le fichier est trop volumineux. Taille maximale : 2 Mo.',
            );
            return;
        }
        etablissementForm.setData(field, file);
        setPreview(URL.createObjectURL(file));
    };

    /**
     * Suppression d'un visuel propre à l'établissement (repli automatique sur le visuel de l'institution).
     *
     * @param {'logo' | 'logo_filigrane'} pathField Champ chemin texte.
     * @param {'logo_file' | 'logo_filigrane_file'} fileField Champ fichier multipart.
     * @param {React.Dispatch<React.SetStateAction<string | null>>} setPreview Mutateur d'aperçu.
     * @param {React.RefObject<HTMLInputElement | null>} inputRef Référence vers l'input fichier.
     */
    const handleRemoveEtablissementImage = (
        pathField: 'logo' | 'logo_filigrane',
        fileField: 'logo_file' | 'logo_filigrane_file',
        setPreview: React.Dispatch<React.SetStateAction<string | null>>,
        inputRef: React.RefObject<HTMLInputElement | null>,
    ) => {
        etablissementForm.setData(pathField, '');
        etablissementForm.setData(fileField, null);
        setPreview(null);
        if (inputRef.current) {
            inputRef.current.value = '';
        }
    };

    /**
     * Réinitialise complètement les champs du formulaire d'établissement et efface les erreurs.
     */
    const resetEtablissementForm = () => {
        setEditingEtablissement(null);
        setEtablissementLogoPreview(null);
        setEtablissementFiligranePreview(null);
        if (etablissementFileInputRef.current) {
            etablissementFileInputRef.current.value = '';
        }
        if (etablissementFiligraneInputRef.current) {
            etablissementFiligraneInputRef.current.value = '';
        }
        etablissementForm.clearErrors();
        etablissementForm.setData(initialEtablissementFormValues);
    };

    /**
     * Ouvre la modale pour l'ajout d'un nouvel établissement vierge.
     */
    const handleOpenCreateEtablissement = () => {
        resetEtablissementForm();
        setIsEtablissementModalOpen(true);
    };

    /**
     * Ouvre la modale pour modifier un établissement existant avec ses données chargées.
     *
     * @param {EtablissementItem} item L'établissement à éditer.
     */
    const handleOpenEditEtablissement = (item: EtablissementItem) => {
        setEditingEtablissement(item);
        setEtablissementLogoPreview(item.logo || null);
        setEtablissementFiligranePreview(item.logo_filigrane || null);
        etablissementForm.clearErrors();
        etablissementForm.setData({
            code: item.code,
            nom: item.nom,
            nom_en: item.nom_en || '',
            statut_juridique: item.statut_juridique,
            ordre_enseignement: item.ordre_enseignement,
            decret_creation: item.decret_creation || '',
            nom_chef_etablissement: item.nom_chef_etablissement || '',
            titre_chef: item.titre_chef || '',
            titre_chef_en: item.titre_chef_en || '',
            titre_responsable_classe: item.titre_responsable_classe || '',
            titre_responsable_classe_en: item.titre_responsable_classe_en || '',
            email: item.email || '',
            telephone_1: item.telephone_1 || '',
            telephone_2: item.telephone_2 || '',
            adresse: item.adresse || '',
            logo: item.logo || '',
            logo_file: null,
            logo_filigrane: item.logo_filigrane || '',
            logo_filigrane_file: null,
        });
        setIsEtablissementModalOpen(true);
    };

    const sectionForm = useForm({
        etablissement_id: selectedEtablissement?.id || 0,
        code: '',
        nom: '',
        nom_en: '',
        langue: 'fr',
    });

    const cycleForm = useForm({
        section_id: selectedSection?.id || 0,
        code: '',
        nom: '',
        nom_en: '',
        diplome_fin_cycle: '',
        ordre: 1,
    });

    const niveauForm = useForm({
        cycle_id: selectedCycle?.id || 0,
        code: '',
        nom: '',
        nom_en: '',
        ordre: 1,
    });

    const classeForm = useForm({
        niveau_id: selectedNiveau?.id || 0,
        code: '',
        nom: '',
        serie: 'GENERAL',
        capacite_max: 50,
        is_active: true,
    });

    // Gestion autonome des Séries d'orientation de l'établissement
    const [isSerieModalOpen, setIsSerieModalOpen] = useState(false);
    const [editingSerie, setEditingSerie] = useState<SerieItem | null>(null);
    const serieForm = useForm({
        etablissement_id: selectedEtablissement?.id || 0,
        nom: '',
    });

    // Gestion du fil d'ariane
    const handleNavigateBreadcrumb = (params: Record<string, any>) => {
        router.get('/administration/institution', params, {
            preserveScroll: true,
        });
    };

    /* =========================================================================
     * COLONNES TANSTACK TABLE
     * ========================================================================= */

    // 1. Tableau Établissements
    const etablissementColumns: ColumnDef<EtablissementItem>[] = useMemo(
        () => [
            {
                accessorKey: 'code',
                header: ({ column }) => (
                    <button
                        type="button"
                        onClick={() =>
                            column.toggleSorting(column.getIsSorted() === 'asc')
                        }
                        className="hover:text-foreground flex cursor-pointer items-center gap-1 font-semibold"
                    >
                        <span>Code</span>
                        <ArrowUpDown className="size-3.5" />
                    </button>
                ),
                cell: ({ row }) => (
                    <span className="text-primary bg-primary/10 rounded-md px-2 py-0.5 font-mono text-xs font-bold">
                        {row.original.code}
                    </span>
                ),
            },
            {
                accessorKey: 'nom',
                header: "Nom de l'Établissement",
                cell: ({ row }) => {
                    const item = row.original;
                    const displayLogo =
                        item.logo || item.effective_logo || institution.logo;
                    const hasOwnLogo = Boolean(item.logo);

                    return (
                        <div className="flex items-center gap-3">
                            <div
                                className="border-border/80 relative flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border bg-slate-50 p-1 shadow-xs"
                                title={
                                    hasOwnLogo
                                        ? 'Logo propre à cet établissement'
                                        : "Logo hérité de l'institution faîtière (repli automatique)"
                                }
                            >
                                {displayLogo ? (
                                    <img
                                        src={displayLogo}
                                        alt={`Logo ${item.nom}`}
                                        className="max-h-full max-w-full object-contain"
                                    />
                                ) : (
                                    <Building2 className="size-5 text-emerald-600" />
                                )}
                                {hasOwnLogo && (
                                    <span
                                        title="Logo propre à l'établissement"
                                        className="ring-background absolute -top-0.5 -right-0.5 size-2 rounded-full bg-emerald-500 ring-2"
                                    />
                                )}
                            </div>
                            <div>
                                <div className="text-foreground flex flex-wrap items-center gap-1.5 text-sm font-semibold">
                                    <span>{item.nom}</span>
                                    {hasOwnLogo ? (
                                        <Badge
                                            variant="outline"
                                            className="border-emerald-200 bg-emerald-50 px-1.5 py-0 text-[10px] font-medium text-emerald-700"
                                        >
                                            Logo propre
                                        </Badge>
                                    ) : institution.logo ? (
                                        <Badge
                                            variant="outline"
                                            className="text-muted-foreground bg-muted/40 border-border/60 px-1.5 py-0 text-[10px] font-normal"
                                        >
                                            Logo faîtier
                                        </Badge>
                                    ) : null}
                                </div>
                                {item.nom_en && (
                                    <div className="text-muted-foreground text-xs italic">
                                        {item.nom_en}
                                    </div>
                                )}
                            </div>
                        </div>
                    );
                },
            },
            {
                accessorKey: 'statut_juridique',
                header: 'Statut & Ordre',
                cell: ({ row }) => (
                    <div className="flex flex-col gap-1">
                        <Badge variant="outline" className="w-fit text-[11px]">
                            {row.original.statut_juridique.replace('_', ' ')}
                        </Badge>
                        <span className="text-muted-foreground text-[11px]">
                            {row.original.ordre_enseignement.replace('_', ' ')}
                        </span>
                    </div>
                ),
            },
            {
                accessorKey: 'nom_chef_etablissement',
                header: "Chef d'Établissement",
                cell: ({ row }) => (
                    <span className="text-foreground text-xs font-medium">
                        {row.original.nom_chef_etablissement || '—'}
                    </span>
                ),
            },
            {
                accessorKey: 'sections_count',
                header: 'Sections',
                cell: ({ row }) => (
                    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700">
                        <Layers className="size-3" />
                        {row.original.sections_count || 0} section(s)
                    </span>
                ),
            },
            {
                id: 'actions',
                header: () => (
                    <div className="pr-2 text-right font-medium">Actions</div>
                ),
                cell: ({ row }) => {
                    const item = row.original;
                    return (
                        <div className="flex items-center justify-end gap-1.5">
                            {/* Bouton d'exploration Drill-down */}
                            <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                title="Explorer les sections de cet établissement"
                                onClick={() =>
                                    handleNavigateBreadcrumb({
                                        etablissement_id: item.id,
                                    })
                                }
                                className="size-8 cursor-pointer rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-700 shadow-xs hover:bg-emerald-100 hover:text-emerald-800"
                            >
                                <ChevronRight className="size-4" />
                                <span className="sr-only">Explorer</span>
                            </Button>

                            {can.etablissements_manage && (
                                <>
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        asChild
                                        title="Paramètres & Règles de l'établissement"
                                        className="size-8 cursor-pointer rounded-lg border border-amber-200 bg-amber-50 text-amber-700 shadow-xs hover:bg-amber-100 hover:text-amber-800"
                                    >
                                        <Link
                                            href={`/administration/etablissements/${item.id}/settings`}
                                        >
                                            <Sliders className="size-4" />
                                            <span className="sr-only">
                                                Paramètres & Règles
                                            </span>
                                        </Link>
                                    </Button>

                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon"
                                        title="Modifier l'établissement"
                                        onClick={() =>
                                            handleOpenEditEtablissement(item)
                                        }
                                        className="size-8 cursor-pointer rounded-lg border border-blue-200 bg-blue-50 text-blue-600 shadow-xs hover:bg-blue-100 hover:text-blue-700"
                                    >
                                        <Edit2 className="size-4" />
                                        <span className="sr-only">
                                            Modifier
                                        </span>
                                    </Button>

                                    {(() => {
                                        // Recense les dépendances pédagogiques, RH et financières bloquant la suppression du campus
                                        const blockers: {
                                            label: string;
                                            count: number;
                                        }[] = [
                                            {
                                                label: 'section(s) pédagogique(s)',
                                                count: item.sections_count ?? 0,
                                            },
                                            {
                                                label: 'cycle(s)',
                                                count: item.cycles_count ?? 0,
                                            },
                                            {
                                                label: "niveau(x) d'étude",
                                                count: item.niveaux_count ?? 0,
                                            },
                                            {
                                                label: 'classe(s)',
                                                count: item.classes_count ?? 0,
                                            },
                                            {
                                                label: "inscription(s) d'élève(s)",
                                                count:
                                                    item.inscriptions_count ??
                                                    0,
                                            },
                                            {
                                                label: 'membre(s) du personnel',
                                                count:
                                                    item.personnels_count ?? 0,
                                            },
                                            {
                                                label: 'compte(s) utilisateur(s)',
                                                count: item.users_count ?? 0,
                                            },
                                            {
                                                label: 'période(s) / trimestre(s)',
                                                count: item.periodes_count ?? 0,
                                            },
                                            {
                                                label: 'tarif(s) de frais scolaires',
                                                count:
                                                    item.frais_scolaires_count ??
                                                    0,
                                            },
                                            {
                                                label: 'compte(s) financier(s) élève(s)',
                                                count:
                                                    item.comptes_financiers_count ??
                                                    0,
                                            },
                                            {
                                                label: 'dépense(s) de caisse',
                                                count: item.depenses_count ?? 0,
                                            },
                                        ].filter((b) => b.count > 0);

                                        if (blockers.length > 0) {
                                            return (
                                                <Button
                                                    type="button"
                                                    variant="ghost"
                                                    size="icon"
                                                    title="Suppression verrouillée : cet établissement contient encore des données actives. Cliquez pour voir le détail."
                                                    onClick={() => {
                                                        confirmDelete({
                                                            title: 'Suppression verrouillée',
                                                            variant: 'warning',
                                                            itemType:
                                                                "l'établissement",
                                                            itemName: item.nom,
                                                            confirmLabel:
                                                                'Compris',
                                                            cancelLabel:
                                                                'Fermer',
                                                            description: (
                                                                <div className="space-y-3 text-left text-sm">
                                                                    <p>
                                                                        L'établissement{' '}
                                                                        <strong>
                                                                            «{' '}
                                                                            {
                                                                                item.nom
                                                                            }{' '}
                                                                            »
                                                                        </strong>{' '}
                                                                        ne peut
                                                                        pas être
                                                                        supprimé
                                                                        car il
                                                                        contient
                                                                        encore
                                                                        des
                                                                        éléments
                                                                        actifs :
                                                                    </p>
                                                                    <div className="text-foreground space-y-1.5 rounded-lg border border-amber-200 bg-amber-500/10 p-3 text-xs">
                                                                        {blockers.map(
                                                                            (
                                                                                blocker,
                                                                            ) => (
                                                                                <div
                                                                                    key={
                                                                                        blocker.label
                                                                                    }
                                                                                    className="flex items-center gap-2"
                                                                                >
                                                                                    <Lock className="size-3.5 shrink-0 text-amber-600" />
                                                                                    <span>
                                                                                        <strong>
                                                                                            {
                                                                                                blocker.count
                                                                                            }
                                                                                        </strong>{' '}
                                                                                        {
                                                                                            blocker.label
                                                                                        }
                                                                                    </span>
                                                                                </div>
                                                                            ),
                                                                        )}
                                                                    </div>
                                                                    <p className="text-muted-foreground text-xs">
                                                                        Par
                                                                        sécurité,
                                                                        un
                                                                        établissement
                                                                        doit
                                                                        être
                                                                        totalement
                                                                        vidé de
                                                                        ses
                                                                        structures
                                                                        pédagogiques,
                                                                        personnels,
                                                                        comptes
                                                                        et
                                                                        données
                                                                        financières
                                                                        avant
                                                                        toute
                                                                        suppression.
                                                                    </p>
                                                                </div>
                                                            ),
                                                            onConfirm: () => {},
                                                        });
                                                    }}
                                                    className="size-8 cursor-pointer rounded-lg border border-amber-200 bg-amber-50 text-amber-600 shadow-xs hover:bg-amber-100 hover:text-amber-700"
                                                >
                                                    <Lock className="size-4" />
                                                    <span className="sr-only">
                                                        Suppression verrouillée
                                                    </span>
                                                </Button>
                                            );
                                        }

                                        return (
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="icon"
                                                title="Supprimer l'établissement"
                                                onClick={() => {
                                                    confirmDelete({
                                                        title: "Supprimer l'établissement",
                                                        itemType:
                                                            "l'établissement",
                                                        itemName: item.nom,
                                                        description:
                                                            'Cet établissement est vierge (aucune section, personnel, élève ni donnée financière). Il sera définitivement supprimé.',
                                                        onConfirm: () =>
                                                            router.delete(
                                                                `/administration/etablissements/${item.id}`,
                                                            ),
                                                    });
                                                }}
                                                className="size-8 cursor-pointer rounded-lg border border-rose-200 bg-rose-50 text-rose-600 shadow-xs hover:bg-rose-100 hover:text-rose-700"
                                            >
                                                <Trash2 className="size-4" />
                                                <span className="sr-only">
                                                    Supprimer
                                                </span>
                                            </Button>
                                        );
                                    })()}
                                </>
                            )}
                        </div>
                    );
                },
            },
        ],
        [can.etablissements_manage, institution.logo],
    );

    // 2. Tableau Sections
    const sectionColumns: ColumnDef<SectionItem>[] = useMemo(
        () => [
            {
                accessorKey: 'code',
                header: 'Code',
                cell: ({ row }) => (
                    <span className="text-primary bg-primary/10 rounded-md px-2 py-0.5 font-mono text-xs font-bold">
                        {row.original.code}
                    </span>
                ),
            },
            {
                accessorKey: 'nom',
                header: 'Section',
                cell: ({ row }) => (
                    <div className="text-foreground text-sm font-semibold">
                        {row.original.nom}
                    </div>
                ),
            },
            {
                accessorKey: 'langue',
                header: "Langue d'enseignement",
                cell: ({ row }) => (
                    <Badge
                        variant="outline"
                        className={`font-semibold uppercase ${
                            row.original.langue === 'fr'
                                ? 'border-blue-200 bg-blue-50 text-blue-700'
                                : 'border-amber-200 bg-amber-50 text-amber-700'
                        }`}
                    >
                        {row.original.langue === 'fr'
                            ? 'Français (FR)'
                            : 'English (EN)'}
                    </Badge>
                ),
            },
            {
                accessorKey: 'cycles_count',
                header: 'Cycles',
                cell: ({ row }) => (
                    <span className="inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-xs font-semibold text-indigo-700">
                        <GraduationCap className="size-3" />
                        {row.original.cycles_count || 0} cycle(s)
                    </span>
                ),
            },
            {
                id: 'actions',
                header: () => (
                    <div className="pr-2 text-right font-medium">Actions</div>
                ),
                cell: ({ row }) => {
                    const item = row.original;
                    return (
                        <div className="flex items-center justify-end gap-1.5">
                            <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                title="Explorer les cycles de cette section"
                                onClick={() =>
                                    handleNavigateBreadcrumb({
                                        etablissement_id:
                                            selectedEtablissement?.id,
                                        section_id: item.id,
                                    })
                                }
                                className="size-8 cursor-pointer rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-700 shadow-xs hover:bg-emerald-100 hover:text-emerald-800"
                            >
                                <ChevronRight className="size-4" />
                                <span className="sr-only">Explorer</span>
                            </Button>

                            {can.structures_manage && (
                                <>
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon"
                                        title="Modifier la section"
                                        onClick={() => {
                                            setEditingSection(item);
                                            sectionForm.setData({
                                                etablissement_id:
                                                    item.etablissement_id,
                                                code: item.code,
                                                nom: item.nom,
                                                nom_en: item.nom_en || '',
                                                langue: item.langue,
                                            });
                                            setIsSectionModalOpen(true);
                                        }}
                                        className="size-8 cursor-pointer rounded-lg border border-blue-200 bg-blue-50 text-blue-600 shadow-xs hover:bg-blue-100 hover:text-blue-700"
                                    >
                                        <Edit2 className="size-4" />
                                        <span className="sr-only">
                                            Modifier
                                        </span>
                                    </Button>

                                    {(item.cycles_count ?? 0) > 0 ? (
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon"
                                            title={`Suppression verrouillée : cette section contient encore ${item.cycles_count} cycle(s).`}
                                            onClick={() => {
                                                confirmDelete({
                                                    title: 'Suppression verrouillée',
                                                    variant: 'warning',
                                                    itemType: 'la section',
                                                    itemName: item.nom,
                                                    confirmLabel: 'Compris',
                                                    cancelLabel: 'Fermer',
                                                    description: (
                                                        <div className="space-y-2.5 text-left text-sm">
                                                            <p>
                                                                La section{' '}
                                                                <strong>
                                                                    « {item.nom}{' '}
                                                                    »
                                                                </strong>{' '}
                                                                ne peut pas être
                                                                supprimée car
                                                                elle contient
                                                                encore{' '}
                                                                <strong>
                                                                    {
                                                                        item.cycles_count
                                                                    }{' '}
                                                                    cycle(s)
                                                                    pédagogique(s)
                                                                </strong>
                                                                .
                                                            </p>
                                                            <p className="text-muted-foreground text-xs">
                                                                Supprimez ou
                                                                videz d'abord
                                                                les cycles
                                                                rattachés à
                                                                cette section
                                                                avant de pouvoir
                                                                la supprimer.
                                                            </p>
                                                        </div>
                                                    ),
                                                    onConfirm: () => {},
                                                });
                                            }}
                                            className="size-8 cursor-pointer rounded-lg border border-amber-200 bg-amber-50 text-amber-600 shadow-xs hover:bg-amber-100 hover:text-amber-700"
                                        >
                                            <Lock className="size-4" />
                                            <span className="sr-only">
                                                Suppression verrouillée
                                            </span>
                                        </Button>
                                    ) : (
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon"
                                            title="Supprimer la section"
                                            onClick={() => {
                                                confirmDelete({
                                                    title: 'Supprimer la section',
                                                    itemType: 'la section',
                                                    itemName: item.nom,
                                                    description:
                                                        'Cette section est vide (aucun cycle rattaché). Elle sera définitivement supprimée.',
                                                    onConfirm: () =>
                                                        router.delete(
                                                            `/administration/sections/${item.id}`,
                                                        ),
                                                });
                                            }}
                                            className="size-8 cursor-pointer rounded-lg border border-rose-200 bg-rose-50 text-rose-600 shadow-xs hover:bg-rose-100 hover:text-rose-700"
                                        >
                                            <Trash2 className="size-4" />
                                            <span className="sr-only">
                                                Supprimer
                                            </span>
                                        </Button>
                                    )}
                                </>
                            )}
                        </div>
                    );
                },
            },
        ],
        [selectedEtablissement, can.structures_manage],
    );

    // 3. Tableau Cycles
    const cycleColumns: ColumnDef<CycleItem>[] = useMemo(
        () => [
            {
                accessorKey: 'ordre',
                header: 'Ordre',
                cell: ({ row }) => (
                    <span className="text-muted-foreground bg-muted/60 rounded px-2 py-0.5 font-mono text-xs font-bold">
                        #{row.original.ordre}
                    </span>
                ),
            },
            {
                accessorKey: 'nom',
                header: 'Nom du Cycle',
                cell: ({ row }) => (
                    <div>
                        <div className="text-foreground text-sm font-semibold">
                            {row.original.nom}
                        </div>
                        {row.original.nom_en && (
                            <div className="text-muted-foreground text-xs italic">
                                {row.original.nom_en}
                            </div>
                        )}
                    </div>
                ),
            },
            {
                accessorKey: 'diplome_fin_cycle',
                header: 'Diplôme Officiel',
                cell: ({ row }) =>
                    row.original.diplome_fin_cycle ? (
                        <Badge
                            variant="secondary"
                            className="border-indigo-200 bg-indigo-50 text-xs font-semibold text-indigo-700"
                        >
                            {row.original.diplome_fin_cycle}
                        </Badge>
                    ) : (
                        <span className="text-muted-foreground text-xs italic">
                            Aucun
                        </span>
                    ),
            },
            {
                accessorKey: 'niveaux_count',
                header: 'Niveaux',
                cell: ({ row }) => (
                    <span className="inline-flex items-center gap-1 rounded-full border border-violet-200 bg-violet-50 px-2 py-0.5 text-xs font-semibold text-violet-700">
                        <BookOpen className="size-3" />
                        {row.original.niveaux_count || 0} niveau(x)
                    </span>
                ),
            },
            {
                id: 'actions',
                header: () => (
                    <div className="pr-2 text-right font-medium">Actions</div>
                ),
                cell: ({ row }) => {
                    const item = row.original;
                    return (
                        <div className="flex items-center justify-end gap-1.5">
                            <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                title="Explorer les niveaux de ce cycle"
                                onClick={() =>
                                    handleNavigateBreadcrumb({
                                        etablissement_id:
                                            selectedEtablissement?.id,
                                        section_id: selectedSection?.id,
                                        cycle_id: item.id,
                                    })
                                }
                                className="size-8 cursor-pointer rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-700 shadow-xs hover:bg-emerald-100 hover:text-emerald-800"
                            >
                                <ChevronRight className="size-4" />
                                <span className="sr-only">Explorer</span>
                            </Button>

                            {can.structures_manage && (
                                <>
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon"
                                        title="Modifier le cycle"
                                        onClick={() => {
                                            setEditingCycle(item);
                                            cycleForm.setData({
                                                section_id: item.section_id,
                                                code: item.code,
                                                nom: item.nom,
                                                nom_en: item.nom_en || '',
                                                diplome_fin_cycle:
                                                    item.diplome_fin_cycle ||
                                                    'AUCUN',
                                                ordre: item.ordre,
                                            });
                                            setIsCycleModalOpen(true);
                                        }}
                                        className="size-8 cursor-pointer rounded-lg border border-blue-200 bg-blue-50 text-blue-600 shadow-xs hover:bg-blue-100 hover:text-blue-700"
                                    >
                                        <Edit2 className="size-4" />
                                        <span className="sr-only">
                                            Modifier
                                        </span>
                                    </Button>

                                    {(item.niveaux_count ?? 0) > 0 ? (
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon"
                                            title={`Suppression verrouillée : ce cycle contient encore ${item.niveaux_count} niveau(x) d'étude.`}
                                            onClick={() => {
                                                confirmDelete({
                                                    title: 'Suppression verrouillée',
                                                    variant: 'warning',
                                                    itemType: 'le cycle',
                                                    itemName: item.nom,
                                                    confirmLabel: 'Compris',
                                                    cancelLabel: 'Fermer',
                                                    description: (
                                                        <div className="space-y-2.5 text-left text-sm">
                                                            <p>
                                                                Le cycle{' '}
                                                                <strong>
                                                                    « {item.nom}{' '}
                                                                    »
                                                                </strong>{' '}
                                                                ne peut pas être
                                                                supprimé car il
                                                                contient encore{' '}
                                                                <strong>
                                                                    {
                                                                        item.niveaux_count
                                                                    }{' '}
                                                                    niveau(x)
                                                                    d'étude
                                                                </strong>
                                                                .
                                                            </p>
                                                            <p className="text-muted-foreground text-xs">
                                                                Supprimez
                                                                d'abord les
                                                                niveaux
                                                                rattachés à ce
                                                                cycle avant de
                                                                pouvoir le
                                                                supprimer.
                                                            </p>
                                                        </div>
                                                    ),
                                                    onConfirm: () => {},
                                                });
                                            }}
                                            className="size-8 cursor-pointer rounded-lg border border-amber-200 bg-amber-50 text-amber-600 shadow-xs hover:bg-amber-100 hover:text-amber-700"
                                        >
                                            <Lock className="size-4" />
                                            <span className="sr-only">
                                                Suppression verrouillée
                                            </span>
                                        </Button>
                                    ) : (
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon"
                                            title="Supprimer le cycle"
                                            onClick={() => {
                                                confirmDelete({
                                                    title: 'Supprimer le cycle',
                                                    itemType: 'le cycle',
                                                    itemName: item.nom,
                                                    description:
                                                        'Ce cycle est vide (aucun niveau rattaché). Il sera définitivement supprimé.',
                                                    onConfirm: () =>
                                                        router.delete(
                                                            `/administration/cycles/${item.id}`,
                                                        ),
                                                });
                                            }}
                                            className="size-8 cursor-pointer rounded-lg border border-rose-200 bg-rose-50 text-rose-600 shadow-xs hover:bg-rose-100 hover:text-rose-700"
                                        >
                                            <Trash2 className="size-4" />
                                            <span className="sr-only">
                                                Supprimer
                                            </span>
                                        </Button>
                                    )}
                                </>
                            )}
                        </div>
                    );
                },
            },
        ],
        [selectedEtablissement, selectedSection, can.structures_manage],
    );

    // 4. Tableau Niveaux
    const niveauColumns: ColumnDef<NiveauItem>[] = useMemo(
        () => [
            {
                accessorKey: 'ordre',
                header: 'Ordre',
                cell: ({ row }) => (
                    <span className="text-muted-foreground bg-muted/60 rounded px-2 py-0.5 font-mono text-xs font-bold">
                        #{row.original.ordre}
                    </span>
                ),
            },
            {
                accessorKey: 'nom',
                header: 'Nom du Niveau',
                cell: ({ row }) => (
                    <div>
                        <div className="text-foreground text-sm font-semibold">
                            {row.original.nom}
                        </div>
                        {row.original.nom_en && (
                            <div className="text-muted-foreground text-xs italic">
                                {row.original.nom_en}
                            </div>
                        )}
                    </div>
                ),
            },
            {
                accessorKey: 'classes_count',
                header: 'Classes rattachées',
                cell: ({ row }) => (
                    <span className="inline-flex items-center gap-1 rounded-full border border-cyan-200 bg-cyan-50 px-2 py-0.5 text-xs font-semibold text-cyan-700">
                        <Users className="size-3" />
                        {row.original.classes_count || 0} classe(s)
                    </span>
                ),
            },
            {
                id: 'actions',
                header: () => (
                    <div className="pr-2 text-right font-medium">Actions</div>
                ),
                cell: ({ row }) => {
                    const item = row.original;
                    return (
                        <div className="flex items-center justify-end gap-1.5">
                            <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                title="Explorer les classes de ce niveau"
                                onClick={() =>
                                    handleNavigateBreadcrumb({
                                        etablissement_id:
                                            selectedEtablissement?.id,
                                        section_id: selectedSection?.id,
                                        cycle_id: selectedCycle?.id,
                                        niveau_id: item.id,
                                    })
                                }
                                className="size-8 cursor-pointer rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-700 shadow-xs hover:bg-emerald-100 hover:text-emerald-800"
                            >
                                <ChevronRight className="size-4" />
                                <span className="sr-only">Explorer</span>
                            </Button>

                            {can.structures_manage && (
                                <>
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon"
                                        title="Modifier le niveau"
                                        onClick={() => {
                                            setEditingNiveau(item);
                                            niveauForm.setData({
                                                cycle_id: item.cycle_id,
                                                code: item.code,
                                                nom: item.nom,
                                                nom_en: item.nom_en || '',
                                                ordre: item.ordre,
                                            });
                                            setIsNiveauModalOpen(true);
                                        }}
                                        className="size-8 cursor-pointer rounded-lg border border-blue-200 bg-blue-50 text-blue-600 shadow-xs hover:bg-blue-100 hover:text-blue-700"
                                    >
                                        <Edit2 className="size-4" />
                                        <span className="sr-only">
                                            Modifier
                                        </span>
                                    </Button>

                                    {(() => {
                                        // Vérifie toutes les liaisons bloquantes du niveau (classes, tarifs, coefficients)
                                        const niveauBlockers: {
                                            label: string;
                                            count: number;
                                        }[] = [
                                            {
                                                label: 'classe(s) active(s)',
                                                count: item.classes_count ?? 0,
                                            },
                                            {
                                                label: 'tarif(s) de frais scolaires',
                                                count:
                                                    item.frais_scolaires_count ??
                                                    0,
                                            },
                                            {
                                                label: 'coefficient(s) de matière(s)',
                                                count:
                                                    item.matiere_niveaux_count ??
                                                    0,
                                            },
                                        ].filter((b) => b.count > 0);

                                        if (niveauBlockers.length > 0) {
                                            return (
                                                <Button
                                                    type="button"
                                                    variant="ghost"
                                                    size="icon"
                                                    title="Suppression verrouillée : ce niveau possède encore des classes, tarifs ou coefficients rattachés."
                                                    onClick={() => {
                                                        confirmDelete({
                                                            title: 'Suppression verrouillée',
                                                            variant: 'warning',
                                                            itemType:
                                                                'le niveau',
                                                            itemName: item.nom,
                                                            confirmLabel:
                                                                'Compris',
                                                            cancelLabel:
                                                                'Fermer',
                                                            description: (
                                                                <div className="space-y-3 text-left text-sm">
                                                                    <p>
                                                                        Le
                                                                        niveau{' '}
                                                                        <strong>
                                                                            «{' '}
                                                                            {
                                                                                item.nom
                                                                            }{' '}
                                                                            »
                                                                        </strong>{' '}
                                                                        ne peut
                                                                        pas être
                                                                        supprimé
                                                                        car il
                                                                        possède
                                                                        encore
                                                                        des
                                                                        dépendances
                                                                        actives
                                                                        :
                                                                    </p>
                                                                    <div className="text-foreground space-y-1.5 rounded-lg border border-amber-200 bg-amber-500/10 p-3 text-xs">
                                                                        {niveauBlockers.map(
                                                                            (
                                                                                blocker,
                                                                            ) => (
                                                                                <div
                                                                                    key={
                                                                                        blocker.label
                                                                                    }
                                                                                    className="flex items-center gap-2"
                                                                                >
                                                                                    <Lock className="size-3.5 shrink-0 text-amber-600" />
                                                                                    <span>
                                                                                        <strong>
                                                                                            {
                                                                                                blocker.count
                                                                                            }
                                                                                        </strong>{' '}
                                                                                        {
                                                                                            blocker.label
                                                                                        }
                                                                                    </span>
                                                                                </div>
                                                                            ),
                                                                        )}
                                                                    </div>
                                                                    <p className="text-muted-foreground text-xs">
                                                                        Retirez
                                                                        d'abord
                                                                        ces
                                                                        liaisons
                                                                        avant de
                                                                        pouvoir
                                                                        supprimer
                                                                        ce
                                                                        niveau.
                                                                    </p>
                                                                </div>
                                                            ),
                                                            onConfirm: () => {},
                                                        });
                                                    }}
                                                    className="size-8 cursor-pointer rounded-lg border border-amber-200 bg-amber-50 text-amber-600 shadow-xs hover:bg-amber-100 hover:text-amber-700"
                                                >
                                                    <Lock className="size-4" />
                                                    <span className="sr-only">
                                                        Suppression verrouillée
                                                    </span>
                                                </Button>
                                            );
                                        }

                                        return (
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="icon"
                                                title="Supprimer le niveau"
                                                onClick={() => {
                                                    confirmDelete({
                                                        title: 'Supprimer le niveau',
                                                        itemType: 'le niveau',
                                                        itemName: item.nom,
                                                        description:
                                                            'Ce niveau est vierge (aucune classe, frais scolaire ni coefficient). Il sera définitivement supprimé.',
                                                        onConfirm: () =>
                                                            router.delete(
                                                                `/administration/niveaux/${item.id}`,
                                                            ),
                                                    });
                                                }}
                                                className="size-8 cursor-pointer rounded-lg border border-rose-200 bg-rose-50 text-rose-600 shadow-xs hover:bg-rose-100 hover:text-rose-700"
                                            >
                                                <Trash2 className="size-4" />
                                                <span className="sr-only">
                                                    Supprimer
                                                </span>
                                            </Button>
                                        );
                                    })()}
                                </>
                            )}
                        </div>
                    );
                },
            },
        ],
        [
            selectedEtablissement,
            selectedSection,
            selectedCycle,
            can.structures_manage,
        ],
    );

    // 5. Tableau Classes
    const classeColumns: ColumnDef<ClasseItem>[] = useMemo(
        () => [
            {
                accessorKey: 'code',
                header: 'Code',
                cell: ({ row }) => (
                    <span className="text-primary bg-primary/10 rounded-md px-2 py-0.5 font-mono text-xs font-bold">
                        {row.original.code}
                    </span>
                ),
            },
            {
                accessorKey: 'nom',
                header: 'Nom de la Classe',
                cell: ({ row }) => (
                    <span className="text-foreground text-sm font-semibold">
                        {row.original.nom}
                    </span>
                ),
            },
            {
                accessorKey: 'serie',
                header: 'Série',
                cell: ({ row }) => {
                    const serie = row.original.serie;
                    if (!serie) {
                        return (
                            <span className="text-muted-foreground text-xs italic">
                                Tronc commun
                            </span>
                        );
                    }
                    return (
                        <Badge
                            variant="outline"
                            className="text-primary bg-primary/10 border-primary/20 font-mono text-xs font-bold"
                        >
                            {serie}
                        </Badge>
                    );
                },
            },
            {
                accessorKey: 'capacite_max',
                header: 'Capacité max',
                cell: ({ row }) => (
                    <span className="text-muted-foreground text-xs font-semibold">
                        {row.original.capacite_max} élèves
                    </span>
                ),
            },
            {
                id: 'donnees_pedagogiques',
                header: 'Données rattachées',
                cell: ({ row }) => {
                    const item = row.original;
                    const inscriptions = item.inscriptions_count ?? 0;
                    const attributions = item.attributions_count ?? 0;
                    const hasData = inscriptions > 0 || attributions > 0;

                    if (!hasData) {
                        return (
                            <span className="text-muted-foreground inline-flex items-center text-xs italic">
                                Classe vierge (0 élève, 0 cours)
                            </span>
                        );
                    }

                    return (
                        <div className="flex flex-wrap items-center gap-1.5">
                            <span
                                title={`${inscriptions} élève(s) inscrit(s)`}
                                className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-medium ${
                                    inscriptions > 0
                                        ? 'border-blue-200 bg-blue-50 text-blue-700'
                                        : 'bg-muted/50 text-muted-foreground border-muted'
                                }`}
                            >
                                <Users className="size-3" />
                                {inscriptions} élève
                                {inscriptions > 1 ? 's' : ''}
                            </span>
                            <span
                                title={`${attributions} matière(s) / enseignant(s) attribué(s)`}
                                className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-medium ${
                                    attributions > 0
                                        ? 'border-amber-200 bg-amber-50 text-amber-700'
                                        : 'bg-muted/50 text-muted-foreground border-muted'
                                }`}
                            >
                                <BookOpen className="size-3" />
                                {attributions} cours
                            </span>
                        </div>
                    );
                },
            },
            {
                accessorKey: 'is_active',
                header: 'Statut',
                cell: ({ row }) => {
                    const item = row.original;
                    return (
                        <button
                            type="button"
                            onClick={() => {
                                if (can.classes_manage) {
                                    router.patch(
                                        `/administration/classes/${item.id}/toggle-active`,
                                        {},
                                        { preserveScroll: true },
                                    );
                                }
                            }}
                            title={
                                can.classes_manage
                                    ? `Cliquer pour ${item.is_active ? 'désactiver' : 'activer'} cette classe`
                                    : undefined
                            }
                            className={`inline-flex items-center gap-2 rounded-full border px-2.5 py-1 text-xs font-semibold transition-all ${
                                can.classes_manage
                                    ? 'cursor-pointer hover:shadow-xs'
                                    : 'cursor-default'
                            } ${
                                item.is_active
                                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                                    : 'border-rose-200 bg-rose-50 text-rose-700'
                            }`}
                        >
                            {/* Commutateur visuel miniature */}
                            <span
                                className={`relative inline-flex h-3.5 w-6 shrink-0 rounded-full transition-colors duration-200 ease-in-out ${
                                    item.is_active
                                        ? 'bg-emerald-600'
                                        : 'bg-rose-400'
                                }`}
                            >
                                <span
                                    className={`mt-0.5 inline-block size-2.5 transform rounded-full bg-white shadow-xs transition duration-200 ease-in-out ${
                                        item.is_active
                                            ? 'translate-x-3'
                                            : 'translate-x-0.5'
                                    }`}
                                />
                            </span>
                            <span>
                                {item.is_active ? 'Active' : 'Inactive'}
                            </span>
                        </button>
                    );
                },
            },
            {
                id: 'actions',
                header: () => (
                    <div className="pr-2 text-right font-medium">Actions</div>
                ),
                cell: ({ row }) => {
                    const item = row.original;
                    if (!can.classes_manage) return null;

                    const hasDependencies =
                        (item.attributions_count ?? 0) > 0 ||
                        (item.inscriptions_count ?? 0) > 0 ||
                        (item.seances_emploi_temps_count ?? 0) > 0;

                    return (
                        <div className="flex items-center justify-end gap-1.5">
                            <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                title="Imprimer la fiche d'appel de cette classe (PDF)"
                                onClick={() =>
                                    window.open(
                                        `/administration/documents/fiche-appel/${item.id}`,
                                        '_blank',
                                    )
                                }
                                className="size-8 cursor-pointer rounded-lg border border-sky-200 bg-sky-50 text-sky-600 shadow-xs hover:bg-sky-100 hover:text-sky-700"
                            >
                                <Printer className="size-4" />
                                <span className="sr-only">Fiche d'appel</span>
                            </Button>

                            <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                title="Imprimer la liste officielle des élèves de cette classe (PDF)"
                                onClick={() =>
                                    window.open(
                                        `/administration/documents/liste-eleves/${item.id}?type=definitive`,
                                        '_blank',
                                    )
                                }
                                className="size-8 cursor-pointer rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-600 shadow-xs hover:bg-emerald-100 hover:text-emerald-700"
                            >
                                <FileText className="size-4" />
                                <span className="sr-only">
                                    Liste des élèves
                                </span>
                            </Button>

                            <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                title="Modifier la classe"
                                onClick={() => {
                                    setEditingClasse(item);
                                    classeForm.setData({
                                        niveau_id: item.niveau_id,
                                        code: item.code,
                                        nom: item.nom,
                                        serie: item.serie || '',
                                        capacite_max: item.capacite_max,
                                        is_active: item.is_active,
                                    });
                                    setIsClasseModalOpen(true);
                                }}
                                className="size-8 cursor-pointer rounded-lg border border-blue-200 bg-blue-50 text-blue-600 shadow-xs hover:bg-blue-100 hover:text-blue-700"
                            >
                                <Edit2 className="size-4" />
                                <span className="sr-only">Modifier</span>
                            </Button>

                            {hasDependencies ? (
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    title="Suppression verrouillée : des matières/enseignants ou des élèves y sont déjà associés. Cliquez pour plus de détails."
                                    onClick={() => {
                                        confirmDelete({
                                            title: 'Suppression verrouillée',
                                            variant: 'warning',
                                            itemType: 'la classe',
                                            itemName: item.nom,
                                            confirmLabel: item.is_active
                                                ? 'Désactiver la classe'
                                                : 'Compris',
                                            cancelLabel: 'Fermer',
                                            description: (
                                                <div className="space-y-3 text-left text-sm">
                                                    <p>
                                                        La classe{' '}
                                                        <strong>
                                                            « {item.nom} »
                                                        </strong>{' '}
                                                        ne peut pas être
                                                        supprimée car elle
                                                        contient des données
                                                        pédagogiques actives :
                                                    </p>
                                                    <div className="text-foreground space-y-1.5 rounded-lg border border-amber-200 bg-amber-500/10 p-3 text-xs">
                                                        {(item.attributions_count ??
                                                            0) > 0 && (
                                                            <div className="flex items-center gap-2">
                                                                <BookOpen className="size-3.5 shrink-0 text-amber-600" />
                                                                <span>
                                                                    <strong>
                                                                        {
                                                                            item.attributions_count
                                                                        }
                                                                    </strong>{' '}
                                                                    matière(s)
                                                                    et
                                                                    enseignant(s)
                                                                    attribué(s)
                                                                </span>
                                                            </div>
                                                        )}
                                                        {(item.inscriptions_count ??
                                                            0) > 0 && (
                                                            <div className="flex items-center gap-2">
                                                                <Users className="size-3.5 shrink-0 text-blue-600" />
                                                                <span>
                                                                    <strong>
                                                                        {
                                                                            item.inscriptions_count
                                                                        }
                                                                    </strong>{' '}
                                                                    élève(s)
                                                                    inscrit(s)
                                                                </span>
                                                            </div>
                                                        )}
                                                        {(item.seances_emploi_temps_count ??
                                                            0) > 0 && (
                                                            <div className="flex items-center gap-2">
                                                                <Calendar className="size-3.5 shrink-0 text-emerald-600" />
                                                                <span>
                                                                    <strong>
                                                                        {
                                                                            item.seances_emploi_temps_count
                                                                        }
                                                                    </strong>{' '}
                                                                    cours à
                                                                    l'emploi du
                                                                    temps
                                                                </span>
                                                            </div>
                                                        )}
                                                    </div>
                                                    <p className="text-muted-foreground text-xs">
                                                        Pour préserver
                                                        l'historique scolaire,
                                                        les notes et les
                                                        bulletins officiels, la
                                                        suppression définitive
                                                        est protégée. Vous
                                                        pouvez{' '}
                                                        <strong>
                                                            désactiver la classe
                                                        </strong>{' '}
                                                        pour qu'elle
                                                        n'apparaisse plus dans
                                                        les activités courantes.
                                                    </p>
                                                </div>
                                            ),
                                            onConfirm: () => {
                                                if (item.is_active) {
                                                    router.patch(
                                                        `/administration/classes/${item.id}/toggle-active`,
                                                        {},
                                                        {
                                                            preserveScroll: true,
                                                        },
                                                    );
                                                }
                                            },
                                        });
                                    }}
                                    className="size-8 cursor-pointer rounded-lg border border-amber-200 bg-amber-50 text-amber-600 shadow-xs hover:bg-amber-100 hover:text-amber-700"
                                >
                                    <Lock className="size-4" />
                                    <span className="sr-only">
                                        Suppression verrouillée
                                    </span>
                                </Button>
                            ) : (
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    title="Supprimer la classe"
                                    onClick={() => {
                                        confirmDelete({
                                            title: 'Supprimer la classe',
                                            itemType: 'la classe',
                                            itemName: item.nom,
                                            description:
                                                'Cette classe est vierge (aucune matière attribuée, aucun élève inscrit). Elle sera définitivement supprimée.',
                                            onConfirm: () =>
                                                router.delete(
                                                    `/administration/classes/${item.id}`,
                                                ),
                                        });
                                    }}
                                    className="size-8 cursor-pointer rounded-lg border border-rose-200 bg-rose-50 text-rose-600 shadow-xs hover:bg-rose-100 hover:text-rose-700"
                                >
                                    <Trash2 className="size-4" />
                                    <span className="sr-only">Supprimer</span>
                                </Button>
                            )}
                        </div>
                    );
                },
            },
        ],
        [can.classes_manage],
    );

    /* =========================================================================
     * SOUMISSION DES FORMULAIRES
     * ========================================================================= */

    /**
     * Soumet le formulaire d'établissement (création ou mise à jour) avec support multipart pour le logo.
     *
     * @param {React.FormEvent} e Événement de soumission.
     */
    const submitEtablissement = (e: React.FormEvent) => {
        e.preventDefault();
        if (editingEtablissement) {
            router.post(
                `/administration/etablissements/${editingEtablissement.id}`,
                {
                    _method: 'put',
                    ...etablissementForm.data,
                } as Record<string, any>,
                {
                    preserveScroll: true,
                    forceFormData: true,
                    onSuccess: () => {
                        setIsEtablissementModalOpen(false);
                        resetEtablissementForm();
                    },
                    onError: (errs) => {
                        etablissementForm.setError(errs);
                    },
                },
            );
        } else {
            etablissementForm.post('/administration/etablissements', {
                preserveScroll: true,
                forceFormData: true,
                onSuccess: () => {
                    setIsEtablissementModalOpen(false);
                    resetEtablissementForm();
                },
            });
        }
    };

    const submitSection = (e: React.FormEvent) => {
        e.preventDefault();
        if (editingSection) {
            sectionForm.put(`/administration/sections/${editingSection.id}`, {
                preserveScroll: true,
                onSuccess: () => {
                    setIsSectionModalOpen(false);
                    setEditingSection(null);
                },
            });
        } else {
            sectionForm.post('/administration/sections', {
                preserveScroll: true,
                onSuccess: () => {
                    setIsSectionModalOpen(false);
                    sectionForm.reset();
                },
            });
        }
    };

    const submitCycle = (e: React.FormEvent) => {
        e.preventDefault();
        if (editingCycle) {
            cycleForm.put(`/administration/cycles/${editingCycle.id}`, {
                preserveScroll: true,
                onSuccess: () => {
                    setIsCycleModalOpen(false);
                    setEditingCycle(null);
                },
            });
        } else {
            cycleForm.post('/administration/cycles', {
                preserveScroll: true,
                onSuccess: () => {
                    setIsCycleModalOpen(false);
                    cycleForm.reset();
                },
            });
        }
    };

    const submitNiveau = (e: React.FormEvent) => {
        e.preventDefault();
        if (editingNiveau) {
            niveauForm.put(`/administration/niveaux/${editingNiveau.id}`, {
                preserveScroll: true,
                onSuccess: () => {
                    setIsNiveauModalOpen(false);
                    setEditingNiveau(null);
                },
            });
        } else {
            niveauForm.post('/administration/niveaux', {
                preserveScroll: true,
                onSuccess: () => {
                    setIsNiveauModalOpen(false);
                    niveauForm.reset();
                },
            });
        }
    };

    const submitClasse = (e: React.FormEvent) => {
        e.preventDefault();
        if (editingClasse) {
            classeForm.put(`/administration/classes/${editingClasse.id}`, {
                preserveScroll: true,
                onSuccess: () => {
                    setIsClasseModalOpen(false);
                    setEditingClasse(null);
                },
            });
        } else {
            classeForm.post('/administration/classes', {
                preserveScroll: true,
                onSuccess: () => {
                    setIsClasseModalOpen(false);
                    classeForm.reset();
                },
            });
        }
    };

    /**
     * Ouvre la modale pour créer une nouvelle série pour l'établissement actif.
     */
    const handleOpenCreateSerie = () => {
        setEditingSerie(null);
        serieForm.clearErrors();
        serieForm.setData({
            etablissement_id: selectedEtablissement?.id || 0,
            nom: '',
        });
        setIsSerieModalOpen(true);
    };

    /**
     * Ouvre la modale pour modifier une série existante.
     *
     * @param {SerieItem} s La série à éditer.
     */
    const handleOpenEditSerie = (s: SerieItem) => {
        setEditingSerie(s);
        serieForm.clearErrors();
        serieForm.setData({
            etablissement_id: s.etablissement_id,
            nom: s.nom,
        });
        setIsSerieModalOpen(true);
    };

    /**
     * Soumission du formulaire d'enregistrement ou de modification d'une série.
     */
    const submitSerie = (e: React.FormEvent) => {
        e.preventDefault();
        if (editingSerie) {
            serieForm.put(`/administration/series/${editingSerie.id}`, {
                preserveScroll: true,
                onSuccess: () => {
                    setIsSerieModalOpen(false);
                    setEditingSerie(null);
                    serieForm.reset();
                },
            });
        } else {
            serieForm.post('/administration/series', {
                preserveScroll: true,
                onSuccess: () => {
                    // Présélectionne directement la nouvelle série dans la modale de classe si ouverte
                    if (isClasseModalOpen && serieForm.data.nom) {
                        classeForm.setData(
                            'serie',
                            serieForm.data.nom.toUpperCase(),
                        );
                    }
                    setIsSerieModalOpen(false);
                    setEditingSerie(null);
                    serieForm.reset();
                },
            });
        }
    };

    return (
        <>
            <Head title="Institution & Campus - Administration" />

            {/* Conteneur principal plein écran fluide et responsive sans contrainte artificielle de largeur */}
            <div className="flex h-full w-full min-w-0 flex-1 flex-col gap-6 p-4 sm:p-6 lg:p-8">
                {/* 1. EN-TÊTE ET FIL D'ARIANE DYNAMIQUE (DRILL-DOWN) */}
                <div className="flex flex-col gap-3">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                        <div>
                            <h1 className="text-foreground flex items-center gap-2.5 text-2xl font-bold tracking-tight sm:text-3xl">
                                <School className="size-7 text-indigo-600" />
                                Institution & Structure Pédagogique
                            </h1>
                            <p className="text-muted-foreground mt-1 text-sm">
                                Organisez votre groupe scolaire, campus,
                                sections, cycles, niveaux et classes.
                            </p>
                        </div>
                    </div>

                    {/* Fil d'Ariane interactif (Approche A) harmonisé avec style contrasté et troncature anti-débordement */}
                    <nav className="flex flex-wrap items-center gap-2 rounded-2xl border-2 border-slate-300/90 bg-linear-to-r from-slate-200/90 via-slate-100/95 to-slate-200/80 p-3.5 text-xs text-slate-700 shadow-xs">
                        <button
                            type="button"
                            onClick={() => handleNavigateBreadcrumb({})}
                            title={`Institution faîtière : ${institution.nom}`}
                            className="hover:text-primary flex max-w-45 cursor-pointer items-center gap-1.5 font-semibold text-slate-800 transition-colors sm:max-w-60 md:max-w-75"
                        >
                            <Home className="size-3.5 shrink-0 text-indigo-600" />
                            <span className="truncate">{institution.nom}</span>
                        </button>

                        {breadcrumbs.slice(1).map((step, idx) => (
                            <React.Fragment key={idx}>
                                <ChevronRight className="size-3 shrink-0 text-slate-400" />
                                <button
                                    type="button"
                                    onClick={() =>
                                        handleNavigateBreadcrumb(step.params)
                                    }
                                    title={step.label}
                                    className={`max-w-35 cursor-pointer transition-colors sm:max-w-50 md:max-w-65 ${
                                        idx === breadcrumbs.length - 2
                                            ? 'rounded-lg border border-slate-300 bg-white px-2.5 py-0.5 font-bold text-slate-900 shadow-xs'
                                            : 'font-medium text-slate-600 hover:text-slate-900'
                                    }`}
                                >
                                    <span className="block truncate">
                                        {step.label}
                                    </span>
                                </button>
                            </React.Fragment>
                        ))}
                    </nav>
                </div>

                {/* 2. SI NOUS SOMMES AU NIVEAU RACINE : FICHE INSTITUTION + TABLEAU ÉTABLISSEMENTS */}
                {!selectedEtablissement && (
                    <div className="space-y-6">
                        {/* Fiche d'identité de l'institution avec en-tête contrasté */}
                        <div className="bg-card overflow-hidden rounded-2xl border-2 border-slate-300/90 shadow-sm transition-all duration-200 hover:border-slate-400 hover:shadow-md">
                            {/* Bandeau d'en-tête contrasté */}
                            <div className="flex flex-wrap items-center justify-between gap-4 border-b-2 border-slate-300 bg-linear-to-r from-slate-200/95 via-indigo-100/70 to-slate-200/80 px-6 py-4">
                                <div className="flex items-center gap-3">
                                    <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-linear-to-br from-indigo-600 to-violet-700 font-bold text-white shadow-xs">
                                        <School className="size-4" />
                                    </div>
                                    <div>
                                        <span className="text-xs font-bold tracking-wider text-slate-900 uppercase">
                                            Groupe Scolaire & Institution
                                            Faîtière
                                        </span>
                                        <p className="text-xs text-slate-600">
                                            Organisme faîtier, tutelles
                                            administratives et siège social de
                                            référence
                                        </p>
                                    </div>
                                </div>

                                {can.institutions_edit && (
                                    <Button
                                        size="sm"
                                        variant="outline"
                                        asChild
                                        className="h-9 cursor-pointer gap-2 text-xs shadow-sm"
                                    >
                                        <Link href="/administration/institution/login-appearance">
                                            <ImageIcon className="size-3.5" />
                                            <span>Apparence page login</span>
                                        </Link>
                                    </Button>
                                )}
                                {can.institutions_edit && (
                                    <Button
                                        size="sm"
                                        asChild
                                        className="bg-primary text-primary-foreground hover:bg-primary/90 h-9 cursor-pointer gap-2 text-xs shadow-sm"
                                    >
                                        <Link href="/administration/institution/edit">
                                            <Edit2 className="size-3.5" />
                                            <span>Modifier l'institution</span>
                                        </Link>
                                    </Button>
                                )}
                            </div>

                            {/* Corps de la fiche (espacement et empilement adaptatifs sur mobile) */}
                            <div className="bg-card p-4 sm:p-6">
                                <div className="flex flex-wrap items-start justify-between gap-4">
                                    <div className="flex max-w-3xl min-w-0 flex-col items-start gap-4 sm:flex-row sm:gap-5">
                                        {institution.logo && (
                                            <div className="border-border/80 flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl border bg-slate-50 p-1.5 shadow-xs sm:size-20">
                                                <img
                                                    src={institution.logo}
                                                    alt={`Logo de ${institution.nom}`}
                                                    className="max-h-full max-w-full object-contain"
                                                />
                                            </div>
                                        )}

                                        <div className="space-y-1">
                                            <div className="flex flex-wrap items-center gap-2">
                                                {institution.sigle && (
                                                    <Badge
                                                        variant="secondary"
                                                        className="text-primary font-mono text-xs font-bold"
                                                    >
                                                        {institution.sigle}
                                                    </Badge>
                                                )}
                                                <h2 className="text-foreground text-xl font-bold sm:text-2xl">
                                                    {institution.nom}
                                                </h2>
                                            </div>
                                            {institution.nom_en && (
                                                <p className="text-muted-foreground text-xs italic sm:text-sm">
                                                    {institution.nom_en}
                                                </p>
                                            )}
                                            {institution.devise && (
                                                <p className="pt-1 text-xs font-medium text-emerald-600">
                                                    « {institution.devise} »{' '}
                                                    {institution.devise_en
                                                        ? `/ "${institution.devise_en}"`
                                                        : ''}
                                                </p>
                                            )}
                                        </div>
                                    </div>
                                </div>

                                {/* Coordonnées & Tutelles */}
                                <div className="border-border/60 text-muted-foreground mt-5 grid grid-cols-1 gap-4 border-t pt-5 text-xs md:grid-cols-3">
                                    <div className="space-y-1.5">
                                        <span className="text-foreground flex items-center gap-1.5 font-semibold">
                                            <MapPin className="size-3.5 text-rose-500" />{' '}
                                            Localisation & Siège
                                        </span>
                                        <p>
                                            {institution.ville ||
                                                'Ville non définie'}{' '}
                                            • Région {institution.region || '—'}
                                        </p>
                                        <p>
                                            Département du{' '}
                                            {institution.departement || '—'}{' '}
                                            {institution.boite_postale
                                                ? `(${institution.boite_postale})`
                                                : ''}
                                        </p>
                                    </div>

                                    <div className="space-y-1.5">
                                        <span className="text-foreground flex items-center gap-1.5 font-semibold">
                                            <Phone className="size-3.5 text-emerald-500" />{' '}
                                            Contacts & Web
                                        </span>
                                        <p>
                                            Tél :{' '}
                                            {institution.telephone_1 || '—'}{' '}
                                            {institution.telephone_2
                                                ? `/ ${institution.telephone_2}`
                                                : ''}
                                        </p>
                                        <p className="break-all">
                                            Email : {institution.email || '—'}
                                        </p>
                                    </div>

                                    <div className="space-y-1.5">
                                        <span className="text-foreground flex items-center gap-1.5 font-semibold">
                                            <Shield className="size-3.5 text-indigo-500" />{' '}
                                            Tutelle Officielle (MINESEC/MINEDUB)
                                        </span>
                                        <p>
                                            {institution.delegation_regionale ||
                                                'Délégation Régionale non renseignée'}
                                        </p>
                                        <p>
                                            {institution.delegation_departementale ||
                                                'Délégation Départementale non renseignée'}
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Liste des campus et établissements encadrée dans une carte avec bandeau d'en-tête contrasté */}
                        <div className="bg-card overflow-hidden rounded-2xl border-2 border-slate-300/90 shadow-sm transition-all duration-200 hover:border-slate-400 hover:shadow-md">
                            <div className="flex flex-wrap items-center justify-between gap-4 border-b-2 border-slate-300 bg-linear-to-r from-slate-200/95 via-emerald-100/70 to-slate-200/80 px-6 py-4">
                                <div className="flex items-center gap-3">
                                    <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-linear-to-br from-emerald-600 to-teal-700 font-bold text-white shadow-xs">
                                        <Building2 className="size-4" />
                                    </div>
                                    <div>
                                        <h3 className="text-base font-bold tracking-tight text-slate-900">
                                            Campus & Établissements Scolaires
                                        </h3>
                                        <p className="text-xs text-slate-600">
                                            Cliquez sur la flèche verte d'un
                                            établissement pour explorer ses
                                            sections, cycles et classes.
                                        </p>
                                    </div>
                                </div>

                                {can.etablissements_manage && (
                                    <Button
                                        type="button"
                                        size="sm"
                                        onClick={handleOpenCreateEtablissement}
                                        className="h-9 cursor-pointer gap-2 bg-emerald-600 text-xs text-white shadow-xs hover:bg-emerald-700"
                                    >
                                        <Plus className="size-4" />
                                        <span>Ajouter un Établissement</span>
                                    </Button>
                                )}
                            </div>

                            <div className="bg-card p-5 sm:p-6">
                                <DataTable
                                    columns={etablissementColumns}
                                    data={etablissements}
                                    searchPlaceholder="Rechercher un établissement par code ou nom..."
                                />
                            </div>
                        </div>
                    </div>
                )}

                {/* 3. NIVEAU 2 : SECTIONS DE L'ÉTABLISSEMENT SÉLECTIONNÉ */}
                {selectedEtablissement && !selectedSection && (
                    <div className="space-y-6">
                        {/* En-tête de l'établissement actif */}
                        <div className="bg-card overflow-hidden rounded-2xl border-2 border-slate-300/90 shadow-sm transition-all duration-200 hover:border-slate-400 hover:shadow-md">
                            <div className="flex flex-wrap items-center justify-between gap-4 border-b-2 border-slate-300 bg-linear-to-r from-slate-200/95 via-emerald-100/70 to-slate-200/80 px-6 py-4.5">
                                <div className="flex items-center gap-3.5">
                                    <div
                                        className="relative flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-300 bg-slate-50 p-1 shadow-xs"
                                        title={
                                            selectedEtablissement.logo
                                                ? "Logo propre à l'établissement"
                                                : "Logo hérité de l'institution (repli automatique)"
                                        }
                                    >
                                        {selectedEtablissement.logo ||
                                        selectedEtablissement.effective_logo ||
                                        institution.logo ? (
                                            <img
                                                src={
                                                    selectedEtablissement.logo ||
                                                    selectedEtablissement.effective_logo ||
                                                    institution.logo ||
                                                    ''
                                                }
                                                alt={`Logo ${selectedEtablissement.nom}`}
                                                className="max-h-full max-w-full object-contain"
                                            />
                                        ) : (
                                            <Building2 className="size-6 text-emerald-600" />
                                        )}
                                        {selectedEtablissement.logo && (
                                            <span
                                                title="Logo propre à l'établissement"
                                                className="ring-background absolute -top-0.5 -right-0.5 size-2.5 rounded-full bg-emerald-500 ring-2"
                                            />
                                        )}
                                    </div>

                                    <div className="space-y-1">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <span className="rounded-md border border-slate-300 bg-white px-2.5 py-0.5 font-mono text-xs font-bold text-emerald-800 shadow-xs">
                                                {selectedEtablissement.code}
                                            </span>
                                            <h2 className="text-lg font-bold tracking-tight text-slate-900 sm:text-xl">
                                                {selectedEtablissement.nom}
                                            </h2>
                                            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-300 bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
                                                Établissement Actif
                                            </span>
                                            {selectedEtablissement.logo ? (
                                                <Badge
                                                    variant="outline"
                                                    className="border-emerald-200 bg-emerald-50 px-1.5 py-0 text-[10px] font-medium text-emerald-700"
                                                >
                                                    Logo propre
                                                </Badge>
                                            ) : institution.logo ? (
                                                <Badge
                                                    variant="outline"
                                                    className="text-muted-foreground bg-muted/40 border-border/60 px-1.5 py-0 text-[10px] font-normal"
                                                    title="En l'absence de logo propre, le logo de l'institution faîtière s'applique automatiquement"
                                                >
                                                    Logo faîtier (repli)
                                                </Badge>
                                            ) : null}
                                        </div>
                                        <p className="text-xs text-slate-600">
                                            Chef d'établissement :{' '}
                                            <span className="font-medium text-slate-900">
                                                {selectedEtablissement.nom_chef_etablissement ||
                                                    'Non désigné'}
                                            </span>{' '}
                                            • Statut :{' '}
                                            <span className="font-medium text-slate-900">
                                                {selectedEtablissement.statut_juridique.replace(
                                                    '_',
                                                    ' ',
                                                )}
                                            </span>
                                        </p>
                                    </div>
                                </div>

                                {/* Actions de gestion des séries et classes avec retour à la ligne sur mobile */}
                                <div className="flex flex-wrap items-center gap-2">
                                    {can.structures_manage && (
                                        <Button
                                            type="button"
                                            size="sm"
                                            onClick={() => {
                                                setEditingSection(null);
                                                sectionForm.setData({
                                                    etablissement_id:
                                                        selectedEtablissement.id,
                                                    code: '',
                                                    nom: '',
                                                    nom_en: '',
                                                    langue: 'fr',
                                                });
                                                setIsSectionModalOpen(true);
                                            }}
                                            className="h-9 cursor-pointer gap-2 bg-emerald-600 text-xs text-white hover:bg-emerald-700"
                                        >
                                            <Plus className="size-4" />
                                            <span>Ajouter une Section</span>
                                        </Button>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Tableau des sections encadré dans une carte avec bandeau d'en-tête */}
                        <div className="bg-card overflow-hidden rounded-2xl border-2 border-slate-300/90 shadow-sm transition-all duration-200 hover:border-slate-400 hover:shadow-md">
                            <div className="flex flex-wrap items-center justify-between gap-4 border-b-2 border-slate-300 bg-linear-to-r from-slate-200/95 via-teal-100/70 to-slate-200/80 px-6 py-4">
                                <div className="flex items-center gap-3">
                                    <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-linear-to-br from-teal-600 to-emerald-700 font-bold text-white shadow-xs">
                                        <Layers className="size-4" />
                                    </div>
                                    <div>
                                        <h3 className="text-base font-bold tracking-tight text-slate-900">
                                            Sections d'Enseignement
                                            (Sous-systèmes)
                                        </h3>
                                        <p className="text-xs text-slate-600">
                                            Sous-systèmes éducatifs francophone,
                                            anglophone ou technique de
                                            l'établissement.
                                        </p>
                                    </div>
                                </div>
                            </div>

                            <div className="bg-card p-5 sm:p-6">
                                <DataTable
                                    columns={sectionColumns}
                                    data={sections}
                                    searchPlaceholder="Rechercher une section..."
                                />
                            </div>
                        </div>
                    </div>
                )}

                {/* 4. NIVEAU 3 : CYCLES DE LA SECTION SÉLECTIONNÉE */}
                {selectedSection && !selectedCycle && (
                    <div className="space-y-6">
                        {/* En-tête de la section active */}
                        <div className="bg-card overflow-hidden rounded-2xl border-2 border-slate-300/90 shadow-sm transition-all duration-200 hover:border-slate-400 hover:shadow-md">
                            <div className="flex flex-wrap items-center justify-between gap-4 border-b-2 border-slate-300 bg-linear-to-r from-slate-200/95 via-teal-100/70 to-slate-200/80 px-6 py-4.5">
                                <div className="flex items-center gap-3.5">
                                    <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-linear-to-br from-teal-600 to-emerald-700 text-sm font-bold text-white shadow-xs">
                                        <Layers className="size-5" />
                                    </div>

                                    <div className="space-y-1">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <span className="rounded-md border border-slate-300 bg-white px-2.5 py-0.5 font-mono text-xs font-bold text-teal-800 uppercase shadow-xs">
                                                {selectedSection.langue}
                                            </span>
                                            <h2 className="text-lg font-bold tracking-tight text-slate-900 sm:text-xl">
                                                {selectedSection.nom}
                                            </h2>
                                            <span className="inline-flex items-center gap-1 rounded-full border border-teal-300 bg-teal-100 px-2 py-0.5 text-[11px] font-semibold text-teal-800">
                                                Section Active
                                            </span>
                                        </div>
                                        <p className="text-xs text-slate-600">
                                            Sous-système d'enseignement de
                                            l'établissement{' '}
                                            <span className="font-medium text-slate-900">
                                                {selectedEtablissement?.nom}
                                            </span>
                                        </p>
                                    </div>
                                </div>

                                {can.structures_manage && (
                                    <Button
                                        type="button"
                                        size="sm"
                                        onClick={() => {
                                            setEditingCycle(null);
                                            cycleForm.setData({
                                                section_id: selectedSection.id,
                                                code: '',
                                                nom: '',
                                                nom_en: '',
                                                diplome_fin_cycle: 'AUCUN',
                                                ordre: (cycles.length || 0) + 1,
                                            });
                                            setIsCycleModalOpen(true);
                                        }}
                                        className="bg-primary text-primary-foreground hover:bg-primary/90 h-9 cursor-pointer gap-2 text-xs"
                                    >
                                        <Plus className="size-4" />
                                        <span>Ajouter un Cycle</span>
                                    </Button>
                                )}
                            </div>
                        </div>

                        {/* Tableau des cycles encadré dans une carte avec bandeau d'en-tête */}
                        <div className="bg-card overflow-hidden rounded-2xl border-2 border-slate-300/90 shadow-sm transition-all duration-200 hover:border-slate-400 hover:shadow-md">
                            <div className="flex flex-wrap items-center justify-between gap-4 border-b-2 border-slate-300 bg-linear-to-r from-slate-200/95 via-indigo-100/70 to-slate-200/80 px-6 py-4">
                                <div className="flex items-center gap-3">
                                    <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-linear-to-br from-indigo-600 to-violet-700 font-bold text-white shadow-xs">
                                        <GraduationCap className="size-4" />
                                    </div>
                                    <div>
                                        <h3 className="text-base font-bold tracking-tight text-slate-900">
                                            Cycles d'Enseignement
                                        </h3>
                                        <p className="text-xs text-slate-600">
                                            Cycles officiels (1er Cycle, 2nd
                                            Cycle...) et diplômes de fin de
                                            cursus préparés.
                                        </p>
                                    </div>
                                </div>
                            </div>

                            <div className="bg-card p-5 sm:p-6">
                                <DataTable
                                    columns={cycleColumns}
                                    data={cycles}
                                    searchPlaceholder="Rechercher un cycle..."
                                />
                            </div>
                        </div>
                    </div>
                )}

                {/* 5. NIVEAU 4 : NIVEAUX DU CYCLE SÉLECTIONNÉ */}
                {selectedCycle && !selectedNiveau && (
                    <div className="space-y-6">
                        {/* En-tête du cycle actif */}
                        <div className="bg-card overflow-hidden rounded-2xl border-2 border-slate-300/90 shadow-sm transition-all duration-200 hover:border-slate-400 hover:shadow-md">
                            <div className="flex flex-wrap items-center justify-between gap-4 border-b-2 border-slate-300 bg-linear-to-r from-slate-200/95 via-indigo-100/70 to-slate-200/80 px-6 py-4.5">
                                <div className="flex items-center gap-3.5">
                                    <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-linear-to-br from-indigo-600 to-violet-700 text-sm font-bold text-white shadow-xs">
                                        <GraduationCap className="size-5" />
                                    </div>

                                    <div className="space-y-1">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <span className="rounded-md border border-slate-300 bg-white px-2.5 py-0.5 font-mono text-xs font-bold text-indigo-800 shadow-xs">
                                                {selectedCycle.code}
                                            </span>
                                            <h2 className="text-lg font-bold tracking-tight text-slate-900 sm:text-xl">
                                                {selectedCycle.nom}
                                            </h2>
                                            {selectedCycle.diplome_fin_cycle && (
                                                <span className="rounded-md border border-indigo-300 bg-indigo-100 px-2 py-0.5 font-mono text-xs font-semibold text-indigo-800">
                                                    {
                                                        selectedCycle.diplome_fin_cycle
                                                    }
                                                </span>
                                            )}
                                            <span className="inline-flex items-center gap-1 rounded-full border border-indigo-300 bg-indigo-100 px-2 py-0.5 text-[11px] font-semibold text-indigo-800">
                                                Cycle Actif
                                            </span>
                                        </div>
                                        <p className="text-xs text-slate-600">
                                            Cycle d'enseignement au sein de{' '}
                                            {selectedSection?.nom
                                                ?.toLowerCase()
                                                .startsWith('section')
                                                ? 'la '
                                                : 'la section '}
                                            <span className="font-medium text-slate-900">
                                                {selectedSection?.nom}
                                            </span>
                                        </p>
                                    </div>
                                </div>

                                {can.structures_manage && (
                                    <Button
                                        type="button"
                                        size="sm"
                                        onClick={() => {
                                            setEditingNiveau(null);
                                            niveauForm.setData({
                                                cycle_id: selectedCycle.id,
                                                code: '',
                                                nom: '',
                                                nom_en: '',
                                                ordre:
                                                    (niveaux.length || 0) + 1,
                                            });
                                            setIsNiveauModalOpen(true);
                                        }}
                                        className="bg-primary text-primary-foreground hover:bg-primary/90 h-9 cursor-pointer gap-2 text-xs"
                                    >
                                        <Plus className="size-4" />
                                        <span>Ajouter un Niveau</span>
                                    </Button>
                                )}
                            </div>
                        </div>

                        {/* Tableau des niveaux encadré dans une carte avec bandeau d'en-tête */}
                        <div className="bg-card overflow-hidden rounded-2xl border-2 border-slate-300/90 shadow-sm transition-all duration-200 hover:border-slate-400 hover:shadow-md">
                            <div className="flex flex-wrap items-center justify-between gap-4 border-b-2 border-slate-300 bg-linear-to-r from-slate-200/95 via-violet-100/70 to-slate-200/80 px-6 py-4">
                                <div className="flex items-center gap-3">
                                    <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-linear-to-br from-violet-600 to-purple-700 font-bold text-white shadow-xs">
                                        <BookOpen className="size-4" />
                                    </div>
                                    <div>
                                        <h3 className="text-base font-bold tracking-tight text-slate-900">
                                            Niveaux d'Étude (Paliers
                                            académiques)
                                        </h3>
                                        <p className="text-xs text-slate-600">
                                            Paliers académiques et hiérarchie de
                                            progression des élèves.
                                        </p>
                                    </div>
                                </div>
                            </div>

                            <div className="bg-card p-5 sm:p-6">
                                <DataTable
                                    columns={niveauColumns}
                                    data={niveaux}
                                    searchPlaceholder="Rechercher un niveau..."
                                />
                            </div>
                        </div>
                    </div>
                )}

                {/* 6. NIVEAU 5 : CLASSES DU NIVEAU SÉLECTIONNÉ */}
                {selectedNiveau && (
                    <div className="space-y-6">
                        {/* En-tête du niveau actif */}
                        <div className="bg-card overflow-hidden rounded-2xl border-2 border-slate-300/90 shadow-sm transition-all duration-200 hover:border-slate-400 hover:shadow-md">
                            <div className="flex flex-wrap items-center justify-between gap-4 border-b-2 border-slate-300 bg-linear-to-r from-slate-200/95 via-violet-100/70 to-slate-200/80 px-6 py-4.5">
                                <div className="flex items-center gap-3.5">
                                    <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-linear-to-br from-violet-600 to-purple-700 text-sm font-bold text-white shadow-xs">
                                        <BookOpen className="size-5" />
                                    </div>

                                    <div className="space-y-1">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <span className="rounded-md border border-slate-300 bg-white px-2.5 py-0.5 font-mono text-xs font-bold text-violet-800 shadow-xs">
                                                #{selectedNiveau.ordre}
                                            </span>
                                            <h2 className="text-lg font-bold tracking-tight text-slate-900 sm:text-xl">
                                                {selectedNiveau.nom
                                                    .toLowerCase()
                                                    .startsWith('niveau')
                                                    ? selectedNiveau.nom
                                                    : `Niveau ${selectedNiveau.nom}`}
                                            </h2>
                                            <span className="inline-flex items-center gap-1 rounded-full border border-violet-300 bg-violet-100 px-2 py-0.5 text-[11px] font-semibold text-violet-800">
                                                Niveau Actif
                                            </span>
                                        </div>
                                        <p className="text-xs text-slate-600">
                                            Paliers d'enseignement au sein du{' '}
                                            {selectedCycle?.nom
                                                ?.toLowerCase()
                                                .includes('cycle')
                                                ? ''
                                                : 'cycle '}
                                            <span className="font-medium text-slate-900">
                                                {selectedCycle?.nom}
                                            </span>
                                        </p>
                                    </div>
                                </div>

                                {/* Actions de gestion des séries et classes avec retour à la ligne sur mobile */}
                                <div className="flex flex-wrap items-center gap-2">
                                    {can.structures_manage && (
                                        <Button
                                            type="button"
                                            size="sm"
                                            variant="outline"
                                            onClick={handleOpenCreateSerie}
                                            className="h-9 cursor-pointer gap-2 border-slate-300 bg-white text-xs text-slate-700 hover:bg-slate-100"
                                        >
                                            <Tag className="text-primary size-3.5" />
                                            <span>
                                                Gérer les Séries (
                                                {series.length})
                                            </span>
                                        </Button>
                                    )}

                                    {can.classes_manage && (
                                        <Button
                                            type="button"
                                            size="sm"
                                            onClick={() => {
                                                setEditingClasse(null);
                                                classeForm.setData({
                                                    niveau_id:
                                                        selectedNiveau.id,
                                                    code: '',
                                                    nom: '',
                                                    serie: 'GENERAL',
                                                    capacite_max: 50,
                                                    is_active: true,
                                                });
                                                setIsClasseModalOpen(true);
                                            }}
                                            className="bg-primary text-primary-foreground hover:bg-primary/90 h-9 cursor-pointer gap-2 text-xs"
                                        >
                                            <Plus className="size-4" />
                                            <span>Créer une Classe</span>
                                        </Button>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Tableau des classes encadré dans une carte avec bandeau d'en-tête */}
                        <div className="bg-card overflow-hidden rounded-2xl border-2 border-slate-300/90 shadow-sm transition-all duration-200 hover:border-slate-400 hover:shadow-md">
                            <div className="flex flex-wrap items-center justify-between gap-4 border-b-2 border-slate-300 bg-linear-to-r from-slate-200/95 via-sky-100/70 to-slate-200/80 px-6 py-4">
                                <div className="flex items-center gap-3">
                                    <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-linear-to-br from-sky-600 to-indigo-600 font-bold text-white shadow-xs">
                                        <Users className="size-4" />
                                    </div>
                                    <div>
                                        <h3 className="text-base font-bold tracking-tight text-slate-900">
                                            Classes d'Élèves
                                        </h3>
                                        <p className="text-xs text-slate-600">
                                            Divisions pédagogiques, effectifs
                                            maximaux et cours dispensés.
                                        </p>
                                    </div>
                                </div>

                                {/* Actions de gestion des séries et classes avec retour à la ligne sur mobile */}
                                <div className="flex flex-wrap items-center gap-2">
                                    <Button
                                        type="button"
                                        size="sm"
                                        variant="outline"
                                        onClick={() => {
                                            const etabParam =
                                                selectedEtablissement
                                                    ? `?etablissement_id=${selectedEtablissement.id}`
                                                    : '';
                                            window.open(
                                                `/administration/documents/liste-classes${etabParam}`,
                                                '_blank',
                                            );
                                        }}
                                        className="h-9 cursor-pointer gap-2 border-slate-300 bg-white text-xs text-slate-700 shadow-xs hover:bg-slate-100"
                                        title="Imprimer le tableau récapitulatif officiel des classes (PDF)"
                                    >
                                        <Printer className="size-3.5 text-indigo-600" />
                                        <span>Liste des Classes (PDF)</span>
                                    </Button>
                                </div>
                            </div>

                            <div className="bg-card p-5 sm:p-6">
                                <DataTable
                                    columns={classeColumns}
                                    data={classes}
                                    searchPlaceholder="Rechercher une classe..."
                                />
                            </div>
                        </div>
                    </div>
                )}
            </div>

            {/* =========================================================================
             * MODALES CRUD
             * ========================================================================= */}

            {/* Modale Établissement */}
            <Dialog
                open={isEtablissementModalOpen}
                onOpenChange={(open) => {
                    setIsEtablissementModalOpen(open);
                    if (!open) {
                        resetEtablissementForm();
                    }
                }}
            >
                <DialogContent className="max-h-[90vh] max-w-xl overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>
                            {editingEtablissement
                                ? "Modifier l'Établissement"
                                : 'Créer un nouvel Établissement (Campus)'}
                        </DialogTitle>
                    </DialogHeader>

                    <form
                        onSubmit={submitEtablissement}
                        className="space-y-4 pt-2"
                    >
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                            <div className="space-y-1">
                                <Label className="text-xs font-semibold">
                                    Code MINESEC/DUB *
                                </Label>
                                <Input
                                    value={etablissementForm.data.code}
                                    onChange={(e) =>
                                        etablissementForm.setData(
                                            'code',
                                            e.target.value,
                                        )
                                    }
                                    placeholder="ex: CSJB"
                                    required
                                />
                            </div>
                            <div className="space-y-1 sm:col-span-2">
                                <Label className="text-xs font-semibold">
                                    Nom de l'établissement (FR) *
                                </Label>
                                <Input
                                    value={etablissementForm.data.nom}
                                    onChange={(e) =>
                                        etablissementForm.setData(
                                            'nom',
                                            e.target.value,
                                        )
                                    }
                                    required
                                />
                            </div>
                        </div>

                        <div className="space-y-1">
                            <Label className="text-xs font-semibold">
                                Nom de l'établissement (EN)
                            </Label>
                            <Input
                                value={etablissementForm.data.nom_en}
                                onChange={(e) =>
                                    etablissementForm.setData(
                                        'nom_en',
                                        e.target.value,
                                    )
                                }
                            />
                        </div>

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <div className="space-y-1">
                                <Label className="text-xs font-semibold">
                                    Statut juridique
                                </Label>
                                <Select
                                    value={
                                        etablissementForm.data.statut_juridique
                                    }
                                    onValueChange={(val) =>
                                        etablissementForm.setData(
                                            'statut_juridique',
                                            val,
                                        )
                                    }
                                >
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="Prive_Confessionnel">
                                            Privé Confessionnel
                                        </SelectItem>
                                        <SelectItem value="Prive_Laic">
                                            Privé Laïc
                                        </SelectItem>
                                        <SelectItem value="Public">
                                            Public
                                        </SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>

                            <div className="space-y-1">
                                <Label className="text-xs font-semibold">
                                    Ordre d'enseignement
                                </Label>
                                <Select
                                    value={
                                        etablissementForm.data
                                            .ordre_enseignement
                                    }
                                    onValueChange={(val) =>
                                        etablissementForm.setData(
                                            'ordre_enseignement',
                                            val,
                                        )
                                    }
                                >
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="Secondaire_General">
                                            Secondaire Général
                                        </SelectItem>
                                        <SelectItem value="Secondaire_Technique">
                                            Secondaire Technique
                                        </SelectItem>
                                        <SelectItem value="Primaire">
                                            Primaire
                                        </SelectItem>
                                        <SelectItem value="Maternelle">
                                            Maternelle
                                        </SelectItem>
                                        <SelectItem value="Polyvalent">
                                            Polyvalent
                                        </SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <div className="space-y-1">
                                <Label className="text-xs font-semibold">
                                    Nom du Chef d'Établissement
                                </Label>
                                <Input
                                    value={
                                        etablissementForm.data
                                            .nom_chef_etablissement
                                    }
                                    onChange={(e) =>
                                        etablissementForm.setData(
                                            'nom_chef_etablissement',
                                            e.target.value,
                                        )
                                    }
                                    placeholder="Ex: M. Paul Atangana"
                                />
                            </div>
                            <div className="space-y-1">
                                <Label className="text-xs font-semibold">
                                    Décret / Arrêté d'ouverture
                                </Label>
                                <Input
                                    value={
                                        etablissementForm.data.decret_creation
                                    }
                                    onChange={(e) =>
                                        etablissementForm.setData(
                                            'decret_creation',
                                            e.target.value,
                                        )
                                    }
                                    placeholder="Arrêté N°..."
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <div className="space-y-1">
                                <Label className="text-xs font-semibold">
                                    Titre officiel du Chef (FR)
                                </Label>
                                <Input
                                    value={etablissementForm.data.titre_chef}
                                    onChange={(e) =>
                                        etablissementForm.setData(
                                            'titre_chef',
                                            e.target.value,
                                        )
                                    }
                                    placeholder="Ex: Le Directeur, La Directrice, Le Proviseur"
                                />
                            </div>
                            <div className="space-y-1">
                                <Label className="text-xs font-semibold">
                                    Titre en anglais (EN)
                                </Label>
                                <Input
                                    value={etablissementForm.data.titre_chef_en}
                                    onChange={(e) =>
                                        etablissementForm.setData(
                                            'titre_chef_en',
                                            e.target.value,
                                        )
                                    }
                                    placeholder="Ex: The Director, The Headmistress"
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <div className="space-y-1">
                                <Label className="text-xs font-semibold">
                                    Appellation du Titulaire de Classe (FR)
                                </Label>
                                <Input
                                    value={
                                        etablissementForm.data
                                            .titre_responsable_classe
                                    }
                                    onChange={(e) =>
                                        etablissementForm.setData(
                                            'titre_responsable_classe',
                                            e.target.value,
                                        )
                                    }
                                    placeholder="Ex: Le Maître / La Maîtresse, Le Professeur Principal"
                                />
                            </div>
                            <div className="space-y-1">
                                <Label className="text-xs font-semibold">
                                    Class Teacher Title (EN)
                                </Label>
                                <Input
                                    value={
                                        etablissementForm.data
                                            .titre_responsable_classe_en
                                    }
                                    onChange={(e) =>
                                        etablissementForm.setData(
                                            'titre_responsable_classe_en',
                                            e.target.value,
                                        )
                                    }
                                    placeholder="Ex: Class Teacher, Head Teacher"
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <div className="space-y-1">
                                <Label className="text-xs font-semibold">
                                    Téléphone
                                </Label>
                                <Input
                                    value={etablissementForm.data.telephone_1}
                                    onChange={(e) =>
                                        etablissementForm.setData(
                                            'telephone_1',
                                            e.target.value,
                                        )
                                    }
                                />
                            </div>
                            <div className="space-y-1">
                                <Label className="text-xs font-semibold">
                                    Email du campus
                                </Label>
                                <Input
                                    type="email"
                                    value={etablissementForm.data.email}
                                    onChange={(e) =>
                                        etablissementForm.setData(
                                            'email',
                                            e.target.value,
                                        )
                                    }
                                />
                            </div>
                        </div>

                        {/* Champ Logo propre au campus avec fallback institution */}
                        <div className="space-y-1.5 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                            <Label className="text-foreground flex items-center justify-between text-xs font-semibold">
                                <span>Logo / Blason du Campus</span>
                                {etablissementLogoPreview ? (
                                    <Badge
                                        variant="outline"
                                        className="border-emerald-200 bg-emerald-50 text-[10px] text-emerald-700"
                                    >
                                        Logo propre au campus
                                    </Badge>
                                ) : institution.logo ? (
                                    <Badge
                                        variant="outline"
                                        className="text-muted-foreground bg-muted/40 border-border/60 text-[10px]"
                                    >
                                        Repli sur le logo faîtier
                                    </Badge>
                                ) : null}
                            </Label>

                            <input
                                type="file"
                                ref={etablissementFileInputRef}
                                onChange={(e) =>
                                    handleEtablissementImageChange(
                                        e,
                                        'logo_file',
                                        setEtablissementLogoPreview,
                                    )
                                }
                                accept="image/png,image/jpeg,image/jpg,image/webp,image/svg+xml"
                                className="hidden"
                            />

                            {/* Zone d'aperçu et téléversement du logo adaptative sur petits écrans */}
                            <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:items-center">
                                {etablissementLogoPreview ? (
                                    <div className="group border-border relative flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border bg-white p-1 shadow-xs">
                                        <img
                                            src={etablissementLogoPreview}
                                            alt="Logo établissement"
                                            className="max-h-full max-w-full object-contain"
                                        />
                                        <button
                                            type="button"
                                            onClick={() =>
                                                handleRemoveEtablissementImage(
                                                    'logo',
                                                    'logo_file',
                                                    setEtablissementLogoPreview,
                                                    etablissementFileInputRef,
                                                )
                                            }
                                            className="absolute inset-0 flex cursor-pointer items-center justify-center rounded-xl bg-black/60 text-white opacity-0 transition-opacity group-hover:opacity-100"
                                            title="Supprimer le logo (revenir au logo de l'institution)"
                                        >
                                            <Trash2 className="size-4" />
                                        </button>
                                    </div>
                                ) : institution.logo ? (
                                    <div
                                        onClick={() =>
                                            etablissementFileInputRef.current?.click()
                                        }
                                        className="group border-border/80 hover:border-primary/60 bg-muted/20 relative flex size-14 shrink-0 cursor-pointer items-center justify-center rounded-xl border-2 border-dashed p-1 transition-colors"
                                        title="Logo actuel de l'institution (cliquer pour téléverser un logo spécifique)"
                                    >
                                        <img
                                            src={institution.logo}
                                            alt="Logo institution (repli)"
                                            className="max-h-full max-w-full object-contain opacity-60 transition-opacity group-hover:opacity-40"
                                        />
                                        <div className="absolute inset-0 flex items-center justify-center rounded-xl bg-black/30 text-white opacity-0 transition-opacity group-hover:opacity-100">
                                            <UploadCloud className="size-4" />
                                        </div>
                                    </div>
                                ) : (
                                    <div
                                        onClick={() =>
                                            etablissementFileInputRef.current?.click()
                                        }
                                        className="border-border hover:border-primary/60 bg-muted/20 flex size-14 shrink-0 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed transition-colors"
                                        title="Cliquer pour importer un logo"
                                    >
                                        <UploadCloud className="text-muted-foreground size-5" />
                                    </div>
                                )}

                                <div className="flex min-w-0 flex-col gap-1">
                                    {/* Actions de gestion des séries et classes avec retour à la ligne sur mobile */}
                                    <div className="flex flex-wrap items-center gap-2">
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            onClick={() =>
                                                etablissementFileInputRef.current?.click()
                                            }
                                            className="h-8 w-fit cursor-pointer justify-start gap-1.5 text-xs"
                                        >
                                            <UploadCloud className="size-3.5" />
                                            <span>
                                                {etablissementLogoPreview
                                                    ? 'Changer le logo'
                                                    : 'Téléverser un logo propre'}
                                            </span>
                                        </Button>
                                        {etablissementLogoPreview && (
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="sm"
                                                onClick={() =>
                                                    handleRemoveEtablissementImage(
                                                        'logo',
                                                        'logo_file',
                                                        setEtablissementLogoPreview,
                                                        etablissementFileInputRef,
                                                    )
                                                }
                                                className="h-8 cursor-pointer gap-1 text-xs text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                                            >
                                                <Trash2 className="size-3.5" />
                                                <span>Supprimer</span>
                                            </Button>
                                        )}
                                    </div>
                                    <p className="text-muted-foreground text-[11px]">
                                        {etablissementLogoPreview
                                            ? 'Logo propre au campus enregistré (remplace le logo institutionnel pour tous les états de ce campus).'
                                            : institution.logo
                                              ? 'Optionnel. En l’absence de logo propre, le logo de l’institution s’applique automatiquement.'
                                              : 'PNG, JPG, SVG ou WEBP (max 2 Mo).'}
                                    </p>
                                </div>
                            </div>
                            {etablissementForm.errors.logo && (
                                <p className="text-[11px] font-medium text-rose-500">
                                    {etablissementForm.errors.logo}
                                </p>
                            )}
                        </div>

                        {/* Section Filigrane Officiel (Fond des États PDF du Campus) */}
                        <div className="border-border bg-muted/20 space-y-2 rounded-xl border border-dashed p-3">
                            <div className="flex items-center justify-between gap-2">
                                <Label className="text-xs font-semibold">
                                    Logo Filigrane Officiel (Optionnel)
                                </Label>
                                {etablissementFiligranePreview ? (
                                    <Badge
                                        variant="outline"
                                        className="border-emerald-200 bg-emerald-50 text-[10px] text-emerald-700"
                                    >
                                        Filigrane propre
                                    </Badge>
                                ) : institution.logo_filigrane ? (
                                    <Badge
                                        variant="outline"
                                        className="text-muted-foreground text-[10px]"
                                    >
                                        Hérité de l'institution
                                    </Badge>
                                ) : null}
                            </div>
                            <input
                                type="file"
                                ref={etablissementFiligraneInputRef}
                                onChange={(e) =>
                                    handleEtablissementImageChange(
                                        e,
                                        'logo_filigrane_file',
                                        setEtablissementFiligranePreview,
                                    )
                                }
                                accept="image/png,image/jpeg,image/jpg,image/webp,image/svg+xml"
                                className="hidden"
                            />
                            <div className="flex items-center gap-3">
                                {etablissementFiligranePreview ? (
                                    <div className="group border-border relative flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border bg-white p-1 shadow-xs">
                                        <img
                                            src={etablissementFiligranePreview}
                                            alt="Filigrane campus"
                                            className="max-h-full max-w-full object-contain opacity-65"
                                        />
                                        <button
                                            type="button"
                                            onClick={() =>
                                                handleRemoveEtablissementImage(
                                                    'logo_filigrane',
                                                    'logo_filigrane_file',
                                                    setEtablissementFiligranePreview,
                                                    etablissementFiligraneInputRef,
                                                )
                                            }
                                            className="absolute inset-0 flex cursor-pointer items-center justify-center rounded-xl bg-black/60 text-white opacity-0 transition-opacity group-hover:opacity-100"
                                            title="Supprimer le filigrane du campus"
                                        >
                                            <Trash2 className="size-4" />
                                        </button>
                                    </div>
                                ) : institution.logo_filigrane ? (
                                    <div
                                        onClick={() =>
                                            etablissementFiligraneInputRef.current?.click()
                                        }
                                        className="group border-border/80 hover:border-primary/60 bg-muted/20 relative flex size-14 shrink-0 cursor-pointer items-center justify-center rounded-xl border-2 border-dashed p-1 transition-colors"
                                        title="Filigrane hérité de l'institution (cliquer pour personnaliser)"
                                    >
                                        <img
                                            src={institution.logo_filigrane}
                                            alt="Filigrane institution (repli)"
                                            className="max-h-full max-w-full object-contain opacity-45 transition-opacity group-hover:opacity-30"
                                        />
                                    </div>
                                ) : (
                                    <div
                                        onClick={() =>
                                            etablissementFiligraneInputRef.current?.click()
                                        }
                                        className="border-border hover:border-primary/60 bg-background flex size-14 shrink-0 cursor-pointer items-center justify-center rounded-xl border-2 border-dashed transition-colors"
                                    >
                                        <UploadCloud className="text-muted-foreground size-5" />
                                    </div>
                                )}
                                <div className="flex min-w-0 flex-col gap-1">
                                    <div className="flex items-center gap-2">
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            onClick={() =>
                                                etablissementFiligraneInputRef.current?.click()
                                            }
                                            className="h-8 cursor-pointer gap-1.5 text-xs"
                                        >
                                            <UploadCloud className="size-3.5" />
                                            <span>
                                                {etablissementFiligranePreview
                                                    ? 'Changer'
                                                    : 'Téléverser'}
                                            </span>
                                        </Button>
                                        {etablissementFiligranePreview && (
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="sm"
                                                onClick={() =>
                                                    handleRemoveEtablissementImage(
                                                        'logo_filigrane',
                                                        'logo_filigrane_file',
                                                        setEtablissementFiligranePreview,
                                                        etablissementFiligraneInputRef,
                                                    )
                                                }
                                                className="h-8 cursor-pointer gap-1 text-xs text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                                            >
                                                <Trash2 className="size-3.5" />
                                                <span>Supprimer</span>
                                            </Button>
                                        )}
                                    </div>
                                    <p className="text-muted-foreground text-[11px]">
                                        PNG transparent recommandé (max 2 Mo).
                                    </p>
                                </div>
                            </div>
                            {etablissementForm.errors.logo_filigrane && (
                                <p className="text-[11px] font-medium text-rose-500">
                                    {etablissementForm.errors.logo_filigrane}
                                </p>
                            )}
                        </div>

                        <DialogFooter>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => {
                                    setIsEtablissementModalOpen(false);
                                    resetEtablissementForm();
                                }}
                            >
                                Annuler
                            </Button>
                            <Button
                                type="submit"
                                disabled={etablissementForm.processing}
                            >
                                {editingEtablissement
                                    ? 'Mettre à jour'
                                    : "Créer l'établissement"}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Modale Section */}
            <Dialog
                open={isSectionModalOpen}
                onOpenChange={setIsSectionModalOpen}
            >
                <DialogContent className="max-w-md">
                    <DialogHeader>
                        <DialogTitle>
                            {editingSection
                                ? 'Modifier la Section'
                                : 'Ajouter une Section'}
                        </DialogTitle>
                    </DialogHeader>

                    <form onSubmit={submitSection} className="space-y-4 pt-2">
                        {/* Champ 1 : Nom de la Section */}
                        <div className="space-y-1.5">
                            <Label className="text-xs font-semibold">
                                Nom de la Section *
                            </Label>
                            <Input
                                value={sectionForm.data.nom}
                                onChange={(e) => {
                                    sectionForm.setData('nom', e.target.value);
                                    if (sectionForm.errors.nom) {
                                        sectionForm.clearErrors('nom');
                                    }
                                }}
                                placeholder="ex: Section Francophone, Section Technique, etc."
                                required
                                autoFocus
                            />
                            {sectionForm.errors.nom && (
                                <p className="text-[11px] font-medium text-rose-500">
                                    {sectionForm.errors.nom}
                                </p>
                            )}
                            <p className="text-muted-foreground text-[11px]">
                                Saisissez l'intitulé de la section souhaitée
                                (doit être unique pour cet établissement).
                            </p>
                        </div>

                        {/* Champ 2 : Langue d'enseignement */}
                        <div className="space-y-1.5">
                            <Label className="text-xs font-semibold">
                                Langue d'enseignement *
                            </Label>
                            <Select
                                value={sectionForm.data.langue}
                                onValueChange={(val) => {
                                    sectionForm.setData('langue', val);
                                    if (sectionForm.errors.langue) {
                                        sectionForm.clearErrors('langue');
                                    }
                                }}
                            >
                                <SelectTrigger>
                                    <SelectValue placeholder="Sélectionner la langue..." />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="fr">
                                        Français (FR)
                                    </SelectItem>
                                    <SelectItem value="en">
                                        Anglais (EN)
                                    </SelectItem>
                                </SelectContent>
                            </Select>
                            {sectionForm.errors.langue && (
                                <p className="text-[11px] font-medium text-rose-500">
                                    {sectionForm.errors.langue}
                                </p>
                            )}
                        </div>

                        <DialogFooter>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setIsSectionModalOpen(false)}
                            >
                                Annuler
                            </Button>
                            <Button
                                type="submit"
                                disabled={sectionForm.processing}
                            >
                                {editingSection
                                    ? 'Mettre à jour'
                                    : 'Enregistrer la section'}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Modale Cycle */}
            <Dialog open={isCycleModalOpen} onOpenChange={setIsCycleModalOpen}>
                <DialogContent className="max-w-md">
                    <DialogHeader>
                        <DialogTitle>
                            {editingCycle
                                ? 'Modifier le Cycle'
                                : 'Ajouter un Cycle'}
                        </DialogTitle>
                        <DialogDescription className="text-muted-foreground text-xs">
                            Définissez le cycle d'enseignement, son diplôme
                            officiel préparé et sa position dans le cursus.
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={submitCycle} className="space-y-4 pt-2">
                        {/* Champ 1 : Nom du Cycle */}
                        <div className="space-y-1.5">
                            <Label className="text-xs font-semibold">
                                Nom du Cycle *
                            </Label>
                            <Input
                                value={cycleForm.data.nom}
                                onChange={(e) => {
                                    cycleForm.setData('nom', e.target.value);
                                    if (cycleForm.errors.nom) {
                                        cycleForm.clearErrors('nom');
                                    }
                                }}
                                placeholder="ex: Premier Cycle, Second Cycle, Cycle Primaire..."
                                required
                                autoFocus
                            />
                            {cycleForm.errors.nom && (
                                <p className="text-[11px] font-medium text-rose-500">
                                    {cycleForm.errors.nom}
                                </p>
                            )}
                            <p className="text-muted-foreground text-[11px]">
                                Le nom du cycle doit être unique au sein de cet
                                établissement.
                            </p>
                        </div>

                        {/* Champ 2 : Diplôme Officiel Préparé avec zone de recherche instantanée */}
                        <div className="space-y-1.5">
                            <Label className="text-xs font-semibold">
                                Diplôme Officiel Préparé
                            </Label>
                            <SearchableSelect
                                options={DIPLOMES_CYCLE_CAMEROUN}
                                value={
                                    cycleForm.data.diplome_fin_cycle || 'AUCUN'
                                }
                                onChange={(val) => {
                                    cycleForm.setData(
                                        'diplome_fin_cycle',
                                        val === 'AUCUN' ? '' : val,
                                    );
                                }}
                                placeholder="Sélectionner ou rechercher un diplôme..."
                                searchPlaceholder="Rechercher par nom, sigle ou ordre (ex: BEPC, Bac, CAP, CEP, BTS...)"
                            />
                            <p className="text-muted-foreground text-[11px]">
                                Classés par ordre d'enseignement (Secondaire
                                Général, Technique, Primaire...) avec filtre de
                                recherche en temps réel.
                            </p>
                        </div>

                        {/* Champ 3 : Ordre chronologique */}
                        <div className="space-y-1.5">
                            <Label className="text-xs font-semibold">
                                Ordre chronologique *
                            </Label>
                            <Input
                                type="number"
                                min={1}
                                value={cycleForm.data.ordre}
                                onChange={(e) =>
                                    cycleForm.setData(
                                        'ordre',
                                        parseInt(e.target.value) || 1,
                                    )
                                }
                                required
                            />
                            {cycleForm.errors.ordre && (
                                <p className="text-[11px] font-medium text-rose-500">
                                    {cycleForm.errors.ordre}
                                </p>
                            )}
                            <p className="text-muted-foreground text-[11px]">
                                Séquence d'enchaînement des cycles dans le
                                cursus (ex: 1 pour Premier Cycle, 2 pour Second
                                Cycle).
                            </p>
                        </div>

                        <DialogFooter>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setIsCycleModalOpen(false)}
                            >
                                Annuler
                            </Button>
                            <Button
                                type="submit"
                                disabled={cycleForm.processing}
                            >
                                {editingCycle
                                    ? 'Mettre à jour'
                                    : 'Enregistrer le cycle'}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Modale Niveau */}
            <Dialog
                open={isNiveauModalOpen}
                onOpenChange={setIsNiveauModalOpen}
            >
                <DialogContent className="max-w-md">
                    <DialogHeader>
                        <DialogTitle>
                            {editingNiveau
                                ? "Modifier le Niveau d'étude"
                                : "Ajouter un Niveau d'étude"}
                        </DialogTitle>
                        <DialogDescription className="text-muted-foreground text-xs">
                            Configurez le niveau d'enseignement et son ordre
                            chronologique de progression.
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={submitNiveau} className="space-y-4 pt-2">
                        {/* Champ 1 : Nom du Niveau */}
                        <div className="space-y-1.5">
                            <Label className="text-xs font-semibold">
                                Nom du Niveau *
                            </Label>
                            <Input
                                value={niveauForm.data.nom}
                                onChange={(e) => {
                                    niveauForm.setData('nom', e.target.value);
                                    if (niveauForm.errors.nom) {
                                        niveauForm.clearErrors('nom');
                                    }
                                }}
                                placeholder="ex: Sixième, Troisième, Form 1, Terminale, CM2..."
                                required
                                autoFocus
                            />
                            {niveauForm.errors.nom && (
                                <p className="text-[11px] font-medium text-rose-500">
                                    {niveauForm.errors.nom}
                                </p>
                            )}
                            <p className="text-muted-foreground text-[11px]">
                                Le nom du niveau doit être unique au sein de cet
                                établissement.
                            </p>
                        </div>

                        {/* Champ 2 : Ordre de progression */}
                        <div className="space-y-1.5">
                            <Label className="text-xs font-semibold">
                                Ordre de progression (1, 2, 3...) *
                            </Label>
                            <Input
                                type="number"
                                min={1}
                                value={niveauForm.data.ordre}
                                onChange={(e) =>
                                    niveauForm.setData(
                                        'ordre',
                                        parseInt(e.target.value) || 1,
                                    )
                                }
                                required
                            />
                            {niveauForm.errors.ordre && (
                                <p className="text-[11px] font-medium text-rose-500">
                                    {niveauForm.errors.ordre}
                                </p>
                            )}
                            <p className="text-muted-foreground text-[11px]">
                                Définit la hiérarchie du cursus et le moteur de
                                passage en classe supérieure.
                            </p>
                        </div>

                        <DialogFooter>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setIsNiveauModalOpen(false)}
                            >
                                Annuler
                            </Button>
                            <Button
                                type="submit"
                                disabled={niveauForm.processing}
                            >
                                {editingNiveau
                                    ? 'Mettre à jour'
                                    : 'Enregistrer le niveau'}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Modale Classe */}
            <Dialog
                open={isClasseModalOpen}
                onOpenChange={setIsClasseModalOpen}
            >
                <DialogContent className="max-w-md">
                    <DialogHeader>
                        <DialogTitle>
                            {editingClasse
                                ? 'Modifier la Classe'
                                : 'Créer une nouvelle Classe'}
                        </DialogTitle>
                        <DialogDescription>
                            Configurez le code court, l'intitulé et la série
                            d'orientation de la classe.
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={submitClasse} className="space-y-4 pt-2">
                        {/* Grille adaptative : 1 colonne sur mobile, 3 colonnes dès 640px */}
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                            <div className="space-y-1">
                                <Label className="text-xs font-semibold">
                                    Code *
                                </Label>
                                <Input
                                    value={classeForm.data.code}
                                    onChange={(e) =>
                                        classeForm.setData(
                                            'code',
                                            e.target.value,
                                        )
                                    }
                                    placeholder="ex: TLE-A4-ALL"
                                    required
                                />
                                {classeForm.errors.code && (
                                    <p className="text-xs font-medium text-rose-500">
                                        {classeForm.errors.code}
                                    </p>
                                )}
                            </div>
                            <div className="space-y-1 sm:col-span-2">
                                <Label className="text-xs font-semibold">
                                    Nom de la Classe *
                                </Label>
                                <Input
                                    value={classeForm.data.nom}
                                    onChange={(e) =>
                                        classeForm.setData(
                                            'nom',
                                            e.target.value,
                                        )
                                    }
                                    placeholder="ex: Terminale A4 Allemand"
                                    required
                                />
                                {classeForm.errors.nom && (
                                    <p className="text-xs font-medium text-rose-500">
                                        {classeForm.errors.nom}
                                    </p>
                                )}
                            </div>
                        </div>

                        {/* Sélecteur de Série avec GENERAL par défaut */}
                        <div className="space-y-1.5">
                            <div className="flex items-center justify-between">
                                <Label className="text-xs font-semibold">
                                    Série de la classe
                                </Label>
                                <button
                                    type="button"
                                    onClick={handleOpenCreateSerie}
                                    className="text-primary inline-flex cursor-pointer items-center gap-1 text-xs font-semibold hover:underline"
                                >
                                    <Plus className="size-3" />
                                    Ajouter / Gérer les séries
                                </button>
                            </div>

                            <Select
                                value={classeForm.data.serie || 'GENERAL'}
                                onValueChange={(val) =>
                                    classeForm.setData('serie', val)
                                }
                            >
                                <SelectTrigger className="w-full">
                                    <SelectValue placeholder="Sélectionner une série..." />
                                </SelectTrigger>
                                <SelectContent>
                                    {series.map((s) => (
                                        <SelectItem key={s.id} value={s.nom}>
                                            <span className="mr-1.5 font-mono font-bold">
                                                {s.nom}
                                            </span>
                                            {s.nom === 'GENERAL' && (
                                                <span className="text-muted-foreground text-xs italic">
                                                    (Par défaut)
                                                </span>
                                            )}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            {classeForm.errors.serie && (
                                <p className="text-xs font-medium text-rose-500">
                                    {classeForm.errors.serie}
                                </p>
                            )}
                        </div>

                        {/* Capacité maximale */}
                        <div className="space-y-1">
                            <Label className="text-xs font-semibold">
                                Capacité maximale de la salle (élèves) *
                            </Label>
                            <Input
                                type="number"
                                min={1}
                                max={150}
                                value={classeForm.data.capacite_max}
                                onChange={(e) =>
                                    classeForm.setData(
                                        'capacite_max',
                                        parseInt(e.target.value) || 50,
                                    )
                                }
                                required
                            />
                        </div>

                        {/* Commutateur Statut Actif / Inactif (notamment lors de l'édition) */}
                        {editingClasse && (
                            <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                                <div className="space-y-0.5 pr-2">
                                    <Label
                                        className="flex cursor-pointer items-center gap-1.5 text-xs font-semibold"
                                        htmlFor="classe-status-switch"
                                    >
                                        <span>
                                            Statut d'activité de la classe
                                        </span>
                                        <Badge
                                            variant="outline"
                                            className={`px-1.5 py-0 text-[10px] font-medium ${
                                                classeForm.data.is_active
                                                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                                                    : 'border-rose-200 bg-rose-50 text-rose-700'
                                            }`}
                                        >
                                            {classeForm.data.is_active
                                                ? 'Active'
                                                : 'Inactive'}
                                        </Badge>
                                    </Label>
                                    <p className="text-muted-foreground text-[11px]">
                                        {classeForm.data.is_active
                                            ? 'Classe ouverte aux inscriptions et emplois du temps de l’année courante.'
                                            : 'Classe archivée et masquée des opérations courantes sans suppression des données historiques.'}
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    id="classe-status-switch"
                                    role="switch"
                                    aria-checked={classeForm.data.is_active}
                                    onClick={() =>
                                        classeForm.setData(
                                            'is_active',
                                            !classeForm.data.is_active,
                                        )
                                    }
                                    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-hidden ${
                                        classeForm.data.is_active
                                            ? 'bg-emerald-600'
                                            : 'bg-slate-300'
                                    }`}
                                >
                                    <span
                                        className={`pointer-events-none inline-block size-5 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out ${
                                            classeForm.data.is_active
                                                ? 'translate-x-5'
                                                : 'translate-x-0'
                                        }`}
                                    />
                                </button>
                            </div>
                        )}

                        <DialogFooter className="pt-2">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setIsClasseModalOpen(false)}
                            >
                                Annuler
                            </Button>
                            <Button
                                type="submit"
                                disabled={classeForm.processing}
                            >
                                {editingClasse
                                    ? 'Mettre à jour'
                                    : 'Créer la classe'}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Modale de Gestion des Séries de l'Établissement (champ unique nom) */}
            <Dialog open={isSerieModalOpen} onOpenChange={setIsSerieModalOpen}>
                <DialogContent className="max-w-md">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                            <Tag className="text-primary size-5" />
                            <span>
                                {editingSerie
                                    ? 'Modifier la Série'
                                    : 'Séries de l’Établissement'}
                            </span>
                        </DialogTitle>
                        <DialogDescription>
                            Séries proposées (GENERAL par défaut, C, D, E, TI,
                            ALLEMAND, ESPAGNOL, A4 ALL, A4 ESP). Ajoutez-en
                            d'autres au besoin.
                        </DialogDescription>
                    </DialogHeader>

                    <div className="space-y-4 pt-1">
                        {/* Formulaire d'ajout rapide (uniquement le nom) */}
                        <form
                            onSubmit={submitSerie}
                            className="bg-muted/40 border-border/80 space-y-2 rounded-xl border p-3.5"
                        >
                            <div className="flex items-center justify-between">
                                <Label className="text-foreground text-xs font-bold tracking-wider uppercase">
                                    {editingSerie
                                        ? 'Modifier le nom de la série'
                                        : 'Ajouter une nouvelle série'}
                                </Label>
                                {editingSerie && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setEditingSerie(null);
                                            serieForm.reset();
                                        }}
                                        className="text-muted-foreground hover:text-foreground cursor-pointer text-[11px] underline"
                                    >
                                        Mode ajout
                                    </button>
                                )}
                            </div>

                            {/* Champ de saisie et boutons d'action empilés sur mobile */}
                            <div className="flex flex-col items-stretch gap-2 sm:flex-row sm:items-center">
                                <Input
                                    value={serieForm.data.nom}
                                    onChange={(e) =>
                                        serieForm.setData(
                                            'nom',
                                            e.target.value.toUpperCase(),
                                        )
                                    }
                                    placeholder="ex: SES, F4, A4 ALL..."
                                    required
                                    className="font-mono font-bold"
                                />
                                {editingSerie && (
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => {
                                            setEditingSerie(null);
                                            serieForm.reset();
                                        }}
                                    >
                                        Annuler
                                    </Button>
                                )}
                                <Button
                                    type="submit"
                                    size="sm"
                                    disabled={serieForm.processing}
                                    className="shrink-0 cursor-pointer gap-1.5"
                                >
                                    <Plus className="size-3.5" />
                                    <span>
                                        {editingSerie ? 'Modifier' : 'Ajouter'}
                                    </span>
                                </Button>
                            </div>
                            {serieForm.errors.nom && (
                                <p className="text-[11px] font-medium text-rose-500">
                                    {serieForm.errors.nom}
                                </p>
                            )}
                        </form>

                        {/* Liste des séries configurées */}
                        <div className="space-y-2">
                            <h4 className="text-muted-foreground flex items-center justify-between text-xs font-semibold">
                                <span>
                                    Séries enregistrées ({series.length})
                                </span>
                            </h4>
                            {series.length === 0 ? (
                                <p className="text-muted-foreground rounded-lg border border-dashed py-3 text-center text-xs italic">
                                    Aucune série enregistrée pour cet
                                    établissement.
                                </p>
                            ) : (
                                <div className="max-h-56 space-y-1.5 overflow-y-auto pr-1">
                                    {series.map((s) => (
                                        <div
                                            key={s.id}
                                            className="bg-card border-border/80 hover:bg-muted/30 flex items-center justify-between rounded-lg border p-2 transition-colors"
                                        >
                                            {/* Actions de gestion des séries et classes avec retour à la ligne sur mobile */}
                                            <div className="flex flex-wrap items-center gap-2">
                                                <Badge
                                                    variant="outline"
                                                    className="text-primary bg-primary/10 font-mono text-xs font-bold"
                                                >
                                                    {s.nom}
                                                </Badge>
                                                {s.nom === 'GENERAL' && (
                                                    <span className="text-muted-foreground text-[11px] italic">
                                                        (Par défaut)
                                                    </span>
                                                )}
                                            </div>
                                            <div className="flex items-center gap-1">
                                                <Button
                                                    type="button"
                                                    variant="ghost"
                                                    size="icon"
                                                    onClick={() =>
                                                        handleOpenEditSerie(s)
                                                    }
                                                    className="size-7 cursor-pointer text-blue-600 hover:bg-blue-50"
                                                    title="Modifier cette série"
                                                >
                                                    <Edit2 className="size-3.5" />
                                                    <span className="sr-only">
                                                        Modifier
                                                    </span>
                                                </Button>
                                                {(s.classes_count ?? 0) > 0 ? (
                                                    <Button
                                                        type="button"
                                                        variant="ghost"
                                                        size="icon"
                                                        onClick={() => {
                                                            confirmDelete({
                                                                title: 'Suppression verrouillée',
                                                                variant:
                                                                    'warning',
                                                                itemType:
                                                                    'la série',
                                                                itemName: s.nom,
                                                                confirmLabel:
                                                                    'Compris',
                                                                cancelLabel:
                                                                    'Fermer',
                                                                description: (
                                                                    <div className="space-y-2 text-left text-sm">
                                                                        <p>
                                                                            La
                                                                            série{' '}
                                                                            <strong>
                                                                                «{' '}
                                                                                {
                                                                                    s.nom
                                                                                }{' '}
                                                                                »
                                                                            </strong>{' '}
                                                                            est
                                                                            actuellement
                                                                            assignée
                                                                            à{' '}
                                                                            <strong>
                                                                                {
                                                                                    s.classes_count
                                                                                }{' '}
                                                                                classe(s)
                                                                            </strong>{' '}
                                                                            et
                                                                            ne
                                                                            peut
                                                                            pas
                                                                            être
                                                                            supprimée.
                                                                        </p>
                                                                    </div>
                                                                ),
                                                                onConfirm:
                                                                    () => {},
                                                            });
                                                        }}
                                                        className="size-7 cursor-pointer text-amber-600 hover:bg-amber-50"
                                                        title={`Suppression verrouillée : assignée à ${s.classes_count} classe(s).`}
                                                    >
                                                        <Lock className="size-3.5" />
                                                        <span className="sr-only">
                                                            Suppression
                                                            verrouillée
                                                        </span>
                                                    </Button>
                                                ) : (
                                                    <Button
                                                        type="button"
                                                        variant="ghost"
                                                        size="icon"
                                                        onClick={() => {
                                                            confirmDelete({
                                                                title: 'Supprimer la série',
                                                                itemType:
                                                                    'la série',
                                                                itemName: s.nom,
                                                                description:
                                                                    "Cette série n'est assignée à aucune classe. Elle sera définitivement supprimée.",
                                                                onConfirm: () =>
                                                                    router.delete(
                                                                        `/administration/series/${s.id}`,
                                                                    ),
                                                            });
                                                        }}
                                                        className="size-7 cursor-pointer text-rose-600 hover:bg-rose-50"
                                                        title="Supprimer cette série"
                                                    >
                                                        <Trash2 className="size-3.5" />
                                                        <span className="sr-only">
                                                            Supprimer
                                                        </span>
                                                    </Button>
                                                )}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>

                    <DialogFooter className="pt-2">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setIsSerieModalOpen(false)}
                        >
                            Fermer
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Boîte modale globale de confirmation de suppression */}
            <ConfirmDialog />
        </>
    );
}

/**
 * Fil d'Ariane du Layout racine.
 */
InstitutionIndex.layout = {
    breadcrumbs: [
        {
            title: 'Administration',
            href: '/administration',
        },
        {
            title: 'Institution & Campus',
            href: '/administration/institution',
        },
    ],
};
